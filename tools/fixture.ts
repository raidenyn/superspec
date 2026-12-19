import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { promisify } from 'node:util';

import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';
import { parse } from 'yaml';

import { SCHEMA_DIR, SCHEMA_MANIFEST } from './graph.ts';
import type { Output } from './render.ts';

/** The CLI contract the copied schema is validated against. */
const CLI = 'openspec';
const CLI_MINIMUM = [2, 4, 1] as const;
const CLI_MINIMUM_TEXT = CLI_MINIMUM.join('.');

function cliAtLeastMinimum(value: string): boolean {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(value);
  if (match === null) return false;
  const parts = [Number(match[1]), Number(match[2]), Number(match[3])];
  for (let index = 0; index < CLI_MINIMUM.length; index += 1) {
    const have = parts[index] ?? 0;
    const need = CLI_MINIMUM[index] ?? 0;
    if (have !== need) return have > need;
  }
  return true;
}
const SAMPLE = 'sample';
const SCHEMA_PREFIX = `${SCHEMA_DIR}/`;
const TEMPLATE_DIR = `${SCHEMA_DIR}/templates`;
/** A template is copied into this change directory before use. */
const SAMPLE_CHANGE_DIR = `openspec/changes/${SAMPLE}`;
const APPLY_RECEIPT_KEY = 'artifacts[id=apply].instruction';
const APPLY_COMMAND_KEY = 'apply:';
const RECEIPT_TEMPLATE = 'apply.md';
const LIFECYCLE_ACTION_ID = 'superspec-apply-completed';
const APPLY_COMPLETED_ENTRYPOINT = 'openspec/schemas/superspec/entrypoints/apply-completed.md';
const POST_TICK_PREFIX = 'After the last task:';

const EXTERNAL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

const SAMPLE_FILES: Readonly<Record<string, string>> = {
  'brainstorm.md': '# Brainstorm\n',
  'proposal.md': '# Proposal\n',
  'design.md': '# Design\n',
  'plan.md': '# Plan\n',
  'apply.md': '# Apply\n',
  'verify.md': '# Verify\n',
  'finalize.md': '# Finalize\n',
};

const SAMPLE_TASKS = [
  '## 1. Work',
  '',
  '- [ ] 1.1 Implement the change',
  '- [ ] 1.2 Verify the change',
  '',
].join('\n');

const SAMPLE_TASK_COUNT = SAMPLE_TASKS.split('\n').filter((line) => line.startsWith('- [ ]')).length;

const SAMPLE_SPEC = [
  '## ADDED Requirements',
  '',
  '### Requirement: Delivery',
  'The copied schema SHALL resolve without authoring tools.',
  '',
  '#### Scenario: copy',
  '- **WHEN** a consumer copies the schema',
  '- **THEN** the CLI resolves it',
  '',
].join('\n');

type Fields = Record<string, unknown>;

type ManifestArtifact = {
  id: string;
  generates: string;
  template: string;
  instruction: string;
};

type Manifest = {
  artifacts: ManifestArtifact[];
  apply: { instruction: string };
};

type CliResult = {
  status: number;
  stdout: string;
  stderr: string;
};

type CliJson = {
  instruction?: unknown;
  template?: unknown;
  state?: unknown;
  progress?: { remaining?: unknown } | unknown;
  tasks?: unknown;
  source?: unknown;
  name?: unknown;
  items?: unknown;
  summary?: unknown;
  lifecycle?: unknown;
};

const execFileAsync = promisify(execFile);

function isRecord(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Compare instruction text ignoring only a trailing newline the CLI trims. */
function sameText(left: string, right: string): boolean {
  return left.replace(/\r\n?/g, '\n').replace(/\n+$/, '') ===
    right.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
}

/** The parts of parsed Markdown this module reads. */
type MarkdownNode = {
  type: string;
  value?: string | null;
  url?: string | null;
  title?: string | null;
  alt?: string | null;
  label?: string | null;
  identifier?: string | null;
  children?: MarkdownNode[];
  position?: {
    start?: { offset?: number };
    end?: { offset?: number };
  };
};

function markdown(text: string): MarkdownNode {
  return fromMarkdown(text, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  }) as unknown as MarkdownNode;
}

function walk(node: MarkdownNode, visit: (node: MarkdownNode) => void): void {
  visit(node);
  for (const child of node.children ?? []) {
    walk(child, visit);
  }
}

function inlineText(node: MarkdownNode): string {
  if (node.type === 'text' || node.type === 'inlineCode') {
    return node.value ?? '';
  }
  if (node.type === 'break') {
    return ' ';
  }
  if (node.type === 'image') {
    return node.alt ?? '';
  }
  if (node.type === 'html') {
    return '';
  }
  return (node.children ?? []).map(inlineText).join('');
}

/** The GitHub-style fragment of a heading. */
function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

/** Every fragment a copied Markdown file offers, with GitHub's duplicate suffixes. */
function anchors(text: string): Set<string> {
  const result = new Set<string>();
  const seen = new Map<string, number>();
  walk(markdown(text), (node) => {
    if (node.type !== 'heading') {
      return;
    }
    const base = slug(inlineText(node));
    if (base.length === 0) {
      return;
    }
    const count = seen.get(base) ?? 0;
    result.add(count === 0 ? base : `${base}-${count}`);
    seen.set(base, count + 1);
  });
  return result;
}

/** The manifest key a rendered handoff title names, if any. */
function handoffInstruction(manifest: Fields, key: string): string | undefined {
  if (key === APPLY_COMMAND_KEY) {
    const block = manifest.apply;
    if (!isRecord(block) || typeof block.instruction !== 'string') {
      return undefined;
    }
    return block.instruction;
  }

  const match = /^artifacts\[id=([^\]]+)\]\.instruction$/.exec(key);
  if (!match) {
    return undefined;
  }
  const id = match[1] ?? '';
  const artifacts = manifest.artifacts;
  if (!Array.isArray(artifacts)) {
    return undefined;
  }
  for (const artifact of artifacts) {
    if (!isRecord(artifact) || artifact.id !== id) {
      continue;
    }
    return typeof artifact.instruction === 'string' ? artifact.instruction : undefined;
  }
  return undefined;
}

/** Read the generated manifest into the narrow shape the copy checks need. */
function readManifest(
  files: Map<string, string>,
  diagnostics: string[],
): Manifest | undefined {
  const text = files.get(SCHEMA_MANIFEST);
  if (text === undefined) {
    diagnostics.push(`${SCHEMA_MANIFEST}: the rendered output has no schema manifest`);
    return undefined;
  }

  let document: unknown;
  try {
    document = parse(text, { uniqueKeys: true });
  } catch (error) {
    diagnostics.push(`${SCHEMA_MANIFEST}: invalid YAML: ${(error as Error).message}`);
    return undefined;
  }
  if (!isRecord(document)) {
    diagnostics.push(`${SCHEMA_MANIFEST}: the schema manifest must be a mapping`);
    return undefined;
  }

  const artifacts: ManifestArtifact[] = [];
  const rawArtifacts = document.artifacts;
  if (!Array.isArray(rawArtifacts)) {
    diagnostics.push(`${SCHEMA_MANIFEST}: missing "artifacts" array`);
    return undefined;
  }
  for (const [index, rawArtifact] of rawArtifacts.entries()) {
    if (!isRecord(rawArtifact)) {
      diagnostics.push(`${SCHEMA_MANIFEST}: artifacts[${index}] must be a mapping`);
      continue;
    }
    if (typeof rawArtifact.id !== 'string') {
      diagnostics.push(`${SCHEMA_MANIFEST}: artifacts[${index}] has no string id`);
      continue;
    }
    artifacts.push({
      id: rawArtifact.id,
      generates: typeof rawArtifact.generates === 'string' ? rawArtifact.generates : '',
      template: typeof rawArtifact.template === 'string' ? rawArtifact.template : '',
      instruction: typeof rawArtifact.instruction === 'string' ? rawArtifact.instruction : '',
    });
  }

  const apply = document.apply;
  if (!isRecord(apply) || typeof apply.instruction !== 'string') {
    diagnostics.push(
      `${SCHEMA_MANIFEST} apply: missing top-level "apply" mapping with a string instruction`,
    );
    return { artifacts, apply: { instruction: '' } };
  }
  return { artifacts, apply: { instruction: apply.instruction } };
}

/** The unit ID whose delivery destination is a manifest key. */
function unitForKey(output: Output, key: string): string | undefined {
  for (const [id, destination] of output.destinations) {
    if (
      destination.kind === 'manifest' &&
      destination.path === SCHEMA_MANIFEST &&
      destination.key === key
    ) {
      return id;
    }
  }
  return undefined;
}

/** The unit ID whose delivery destination is a standalone file. */
function unitForPath(output: Output, path: string): string | undefined {
  for (const [id, destination] of output.destinations) {
    if (destination.kind === 'file' && destination.path === path) {
      return id;
    }
  }
  return undefined;
}

/** The rendered body of a unit, diagnosed when it is absent. */
function bodyOf(
  output: Output,
  id: string | undefined,
  label: string,
  diagnostics: string[],
): string | undefined {
  if (id === undefined) {
    diagnostics.push(`${label}: the rendered output has no delivery destination`);
    return undefined;
  }
  const body = output.bodies.get(id);
  if (body === undefined) {
    diagnostics.push(`${label}: the rendered output has no body for unit "${id}"`);
    return undefined;
  }
  return body;
}

type ApplyBodies = {
  command: string | undefined;
  receipt: string | undefined;
};

/** The rendered unit and the copied template file must agree. */
function checkTemplateContent(
  output: Output,
  files: Map<string, string>,
  templatePath: string,
  diagnostics: string[],
): void {
  if (!files.has(templatePath)) {
    return;
  }
  const templateId = unitForPath(output, templatePath);
  const templateBody = bodyOf(
    output,
    templateId,
    `${templatePath}: template`,
    diagnostics,
  );
  if (
    templateBody !== undefined &&
    !sameText(files.get(templatePath) ?? '', templateBody)
  ) {
    diagnostics.push(
      `${templatePath}: template content differs from unit "${templateId ?? ''}"`,
    );
  }
}

/**
 * Check the two apply roles independently from the copied manifest: the
 * `artifacts[id=apply]` receipt and its template, then the top-level `apply`
 * implementation command. Each role has its own diagnostic so a broken receipt
 * cannot hide behind a valid command, or the reverse.
 */
function checkApplySurfaces(
  output: Output,
  files: Map<string, string>,
  manifest: Manifest,
  diagnostics: string[],
): ApplyBodies {
  const receipts = manifest.artifacts.filter((artifact) => artifact.id === 'apply');
  if (receipts.length !== 1) {
    diagnostics.push(
      `${SCHEMA_MANIFEST} artifacts[id=apply]: expected exactly one apply receipt artifact, found ${receipts.length}`,
    );
  }
  const receipt = receipts[0];
  let receiptBody: string | undefined;

  if (receipt) {
    if (receipt.generates !== 'apply.md') {
      diagnostics.push(
        `${SCHEMA_MANIFEST} artifacts[id=apply].generates: expected "apply.md", found ${JSON.stringify(receipt.generates)}`,
      );
    }

    receiptBody = bodyOf(
      output,
      unitForKey(output, APPLY_RECEIPT_KEY),
      `${SCHEMA_MANIFEST} ${APPLY_RECEIPT_KEY}`,
      diagnostics,
    );
    if (receiptBody !== undefined && !sameText(receipt.instruction, receiptBody)) {
      diagnostics.push(
        `${SCHEMA_MANIFEST} artifacts[id=apply]: receipt instruction differs from unit "${unitForKey(output, APPLY_RECEIPT_KEY) ?? ''}"`,
      );
    }

    if (receipt.template !== RECEIPT_TEMPLATE) {
      diagnostics.push(
        `${SCHEMA_MANIFEST} artifacts[id=apply].template: expected ${JSON.stringify(RECEIPT_TEMPLATE)}, found ${JSON.stringify(receipt.template)}`,
      );
    }
    const templatePath = `${TEMPLATE_DIR}/${receipt.template}`;
    if (!files.has(templatePath)) {
      diagnostics.push(
        `${SCHEMA_MANIFEST} artifacts[id=apply].template: missing copied template "${templatePath}"`,
      );
    } else {
      checkTemplateContent(output, files, templatePath, diagnostics);
    }
  }

  const commandBody = bodyOf(
    output,
    unitForKey(output, APPLY_COMMAND_KEY),
    `${SCHEMA_MANIFEST} apply`,
    diagnostics,
  );
  if (commandBody !== undefined && !sameText(manifest.apply.instruction, commandBody)) {
    diagnostics.push(
      `${SCHEMA_MANIFEST} apply: implementation command differs from unit "${unitForKey(output, APPLY_COMMAND_KEY) ?? ''}"`,
    );
  }
  return { command: commandBody, receipt: receiptBody };
}

type LinkMode = 'file' | 'root' | 'change';

type Handoff = {
  source: string;
  label: string;
  key: string;
  value: string;
};

type LinkContext = {
  files: Map<string, string>;
  manifest: Fields;
  diagnostics: string[];
  anchors: Map<string, Set<string>>;
  handoffs: Handoff[];
};

function resolveLink(source: string, mode: LinkMode, reference: string): string {
  const base =
    mode === 'file' ? posix.dirname(source) : mode === 'change' ? SAMPLE_CHANGE_DIR : '.';
  const normalized = posix.normalize(posix.join(base, reference));
  return normalized.length > 1 ? normalized.replace(/\/+$/, '') : normalized;
}

function checkAnchor(
  context: LinkContext,
  source: string,
  target: string,
  anchor: string,
): void {
  const text = context.files.get(target);
  if (text === undefined || !target.endsWith('.md')) {
    context.diagnostics.push(
      `${source}: anchor "#${anchor}" is missing in "${target}"`,
    );
    return;
  }
  let fragments = context.anchors.get(target);
  if (fragments === undefined) {
    fragments = anchors(text);
    context.anchors.set(target, fragments);
  }
  if (!fragments.has(anchor)) {
    context.diagnostics.push(
      `${source}: anchor "#${anchor}" is missing in "${target}"`,
    );
  }
}

/** A copied file, or a directory that contains at least one copied file. */
function targetExists(context: LinkContext, target: string): boolean {
  if (context.files.has(target)) {
    return true;
  }
  const prefix = `${target}/`;
  for (const path of context.files.keys()) {
    if (path.startsWith(prefix)) {
      return true;
    }
  }
  return false;
}

function checkHandoff(
  context: LinkContext,
  source: string,
  mode: LinkMode,
  reference: string,
  title: string,
  anchor: string,
  label: string,
): void {
  if (anchor.length > 0) {
    context.diagnostics.push(
      `${source}: handoff "${label || title}" key "${title}" carries unsupported anchor "#${anchor}"; handoffs target the schema manifest`,
    );
  }
  const target = resolveLink(source, mode, reference);
  if (target !== SCHEMA_MANIFEST) {
    context.diagnostics.push(
      `${source}: handoff "${label || title}" key "${title}" targets "${target}", expected ${SCHEMA_MANIFEST}`,
    );
  }
  const value = handoffInstruction(context.manifest, title);
  if (value === undefined) {
    context.diagnostics.push(
      `${source}: handoff "${label || title}" key "${title}" does not resolve in ${SCHEMA_MANIFEST}`,
    );
    return;
  }
  context.handoffs.push({ source, label, key: title, value });
}

function checkLink(
  context: LinkContext,
  source: string,
  mode: LinkMode,
  url: string,
  title: string,
  label: string,
  doc: boolean,
): void {
  const reference = url.trim();
  if (reference.length === 0) {
    context.diagnostics.push(`${source}: link has an empty destination`);
    return;
  }
  if (reference.startsWith('//') || EXTERNAL_SCHEME.test(reference)) {
    if (!doc) {
      context.diagnostics.push(
        `${source}: external link "${reference}" must resolve inside the copied schema`,
      );
    }
    return;
  }

  const hash = reference.indexOf('#');
  const path = hash === -1 ? reference : reference.slice(0, hash);
  const anchor = hash === -1 ? '' : reference.slice(hash + 1);

  if (title.trim().length > 0) {
    checkHandoff(context, source, mode, path, title.trim(), anchor, label);
    return;
  }

  if (path.length === 0) {
    if (mode === 'root') {
      context.diagnostics.push(
        `${source}: anchor "#${anchor}" has no file to resolve in the manifest`,
      );
      return;
    }
    checkAnchor(context, source, source, anchor);
    return;
  }

  if (path.startsWith('/')) {
    context.diagnostics.push(`${source}: link "${reference}" is repository-absolute`);
    return;
  }

  const target = resolveLink(source, mode, path);
  if (
    target === '..' ||
    target.startsWith('../') ||
    posix.isAbsolute(target) ||
    !target.startsWith(SCHEMA_PREFIX)
  ) {
    context.diagnostics.push(
      `${source}: link "${reference}" resolves outside the copied schema to "${target}"`,
    );
    return;
  }
  if (!targetExists(context, target)) {
    context.diagnostics.push(
      `${source}: link "${reference}" targets missing copied file "${target}"`,
    );
    return;
  }
  if (anchor.length > 0) {
    checkAnchor(context, source, target, anchor);
  }
}

function checkMarkdownLinks(
  context: LinkContext,
  source: string,
  mode: LinkMode,
  text: string,
  doc: boolean,
): void {
  const tree = markdown(text);
  const definitions = new Set<string>();
  walk(tree, (node) => {
    if (node.type === 'definition') {
      const identifier = (node.identifier ?? '').trim();
      if (identifier.length > 0) {
        definitions.add(identifier);
      }
    }
  });

  walk(tree, (node) => {
    if (node.type === 'definition') {
      const identifier = (node.identifier ?? '').trim();
      const url = (node.url ?? '').trim();
      if (identifier.length > 0) {
        checkLink(context, `${source} definition "${identifier}"`, mode, url, '', identifier, doc);
      }
      return;
    }
    if (node.type === 'linkReference') {
      const identifier = (node.identifier ?? '').trim();
      if (!definitions.has(identifier)) {
        context.diagnostics.push(
          `${source}: reference-style link "${node.label ?? identifier}" has no definition`,
        );
      }
      return;
    }
    if (node.type === 'link') {
      checkLink(
        context,
        source,
        mode,
        node.url ?? '',
        node.title ?? '',
        inlineText(node).trim(),
        doc,
      );
    }
  });
}

/** Every link and handoff in the copied schema, resolved against the copy only. */
function checkCopiedLinks(
  files: Map<string, string>,
  manifest: Fields,
  diagnostics: string[],
): Handoff[] {
  const context: LinkContext = {
    files,
    manifest,
    diagnostics,
    anchors: new Map(),
    handoffs: [],
  };

  for (const [path, text] of files) {
    if (path.endsWith('.md')) {
      // Root-level Markdown is human documentation; runtime units live in
      // type directories and may never depend on an external destination.
      // A template is copied into openspec/changes/<change>/ before use, so
      // resolve its links from that copy, not from templates/.
      const doc = posix.dirname(path) === SCHEMA_DIR;
      const mode: LinkMode = path.startsWith(`${TEMPLATE_DIR}/`) ? 'change' : 'file';
      checkMarkdownLinks(context, path, mode, text, doc);
    }
  }

  const artifacts = manifest.artifacts;
  if (Array.isArray(artifacts)) {
    for (const artifact of artifacts) {
      if (!isRecord(artifact) || typeof artifact.id !== 'string') {
        continue;
      }
      if (typeof artifact.instruction === 'string') {
        checkMarkdownLinks(
          context,
          `${SCHEMA_MANIFEST} artifacts[id=${artifact.id}].instruction`,
          'root',
          artifact.instruction,
          false,
        );
      }
    }
  }
  if (isRecord(manifest.apply) && typeof manifest.apply.instruction === 'string') {
    checkMarkdownLinks(
      context,
      `${SCHEMA_MANIFEST} apply.instruction`,
      'root',
      manifest.apply.instruction,
      false,
    );
  }
  return context.handoffs;
}

/** Template names must resolve to a copied template file. */
function checkTemplatePaths(
  files: Map<string, string>,
  manifest: Manifest,
  diagnostics: string[],
): void {
  for (const artifact of manifest.artifacts) {
    if (artifact.template.length === 0) {
      diagnostics.push(
        `${SCHEMA_MANIFEST} artifacts[id=${artifact.id}].template: missing template name`,
      );
      continue;
    }
    if (posix.basename(artifact.template) !== artifact.template) {
      diagnostics.push(
        `${SCHEMA_MANIFEST} artifacts[id=${artifact.id}].template: "${artifact.template}" must be a template file name`,
      );
      continue;
    }
    const path = `${TEMPLATE_DIR}/${artifact.template}`;
    if (!files.has(path)) {
      diagnostics.push(
        `${SCHEMA_MANIFEST} artifacts[id=${artifact.id}].template: missing copied template "${path}"`,
      );
    }
  }
}

type HandoffRole = 'command' | 'receipt' | 'unknown';

/** The role a handoff label names, independent of its current destination. */
function handoffRole(handoff: Handoff): HandoffRole {
  if (/receipt/i.test(handoff.label)) {
    return 'receipt';
  }
  if (/(resume|command|apply|loop|implementation)/i.test(handoff.label)) {
    return 'command';
  }
  return 'unknown';
}

/**
 * After every task is ticked the CLI omits the implementation command, so the
 * copied tasks template keeps a plain-text repository-root fallback naming the
 * manifest path and the receipt and command keys. It must not rely on a
 * clickable relative link, which would resolve one level deeper after archive.
 */
function checkLifecycleTarget(files: Map<string, string>, diagnostics: string[]): void {
  const target = files.get(APPLY_COMPLETED_ENTRYPOINT);
  if (target === undefined) {
    diagnostics.push(
      `${APPLY_COMPLETED_ENTRYPOINT}: lifecycle target apply-completed.md is missing from the copied schema`,
    );
    return;
  }
  if (
    /\bdo nothing\b/i.test(target) ||
    !/\bquestion boundary\b/i.test(target) ||
    !/\bstop check\b/i.test(target) ||
    !/\bwhole-branch review\b/i.test(target) ||
    !/\breceipt\b/i.test(target) ||
    !/\bverify\b/i.test(target) ||
    !/\bconvergence\b/i.test(target)
  ) {
    diagnostics.push(
      `${APPLY_COMPLETED_ENTRYPOINT}: lifecycle target does not carry apply-completion instructions`,
    );
  }
}

function checkTasksPostTickFallback(
  files: Map<string, string>,
  manifest: Manifest,
  diagnostics: string[],
): void {
  const tasks = manifest.artifacts.find((artifact) => artifact.id === 'tasks');
  if (!tasks) {
    diagnostics.push(
      `${SCHEMA_MANIFEST} artifacts[id=tasks]: missing the task artifact that carries the post-tick fallback`,
    );
    return;
  }
  if (tasks.template.length === 0) {
    diagnostics.push(
      `${SCHEMA_MANIFEST} artifacts[id=tasks].template: missing template name`,
    );
    return;
  }
  const templatePath = `${TEMPLATE_DIR}/${tasks.template}`;
  if (!files.has(templatePath)) {
    diagnostics.push(
      `${templatePath}: plain-text post-tick fallback is missing; the copied schema has no task template`,
    );
    return;
  }
  const text = files.get(templatePath) ?? '';
  const lines = text
    .split(/\r?\n/)
    .filter((line) => line.startsWith(POST_TICK_PREFIX));
  if (lines.length !== 1) {
    diagnostics.push(
      `${templatePath}: expected one plain-text post-tick closing line starting "${POST_TICK_PREFIX}"`,
    );
    return;
  }
  const line = lines[0] ?? '';
  if (/\]\([^)]*\)/.test(line)) {
    diagnostics.push(`${templatePath}: post-tick fallback must be plain text, not a Markdown link`);
  }
  if (/\[[^\]]*\]\[[^\]]*\]/.test(line) || /^\s*\[[^\]]+\]:/m.test(text)) {
    diagnostics.push(`${templatePath}: post-tick fallback must not use a reference-style link`);
  }
  if (/(?:^|[^.\w])\.\.\//.test(line)) {
    diagnostics.push(
      `${templatePath}: post-tick fallback must use repository-root paths, not relative paths`,
    );
  }
  const lifecycleTarget = `\`${APPLY_COMPLETED_ENTRYPOINT}\``;
  if (!line.includes(lifecycleTarget)) {
    diagnostics.push(
      `${templatePath}: post-tick fallback is missing the exact lifecycle target "${lifecycleTarget}" inside backticks`,
    );
  }
  if (!/\bapply-completed\s+lifecycle\s+action\b/i.test(line)) {
    diagnostics.push(
      `${templatePath}: post-tick fallback is missing the apply-completed lifecycle clause`,
    );
  }
  if (!line.includes(SCHEMA_MANIFEST)) {
    diagnostics.push(
      `${templatePath}: post-tick fallback is missing the exact manifest path "${SCHEMA_MANIFEST}"`,
    );
  }
  const manifestPattern = SCHEMA_MANIFEST.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const receiptRole = new RegExp(
    '\\bwrite\\s+the\\s+receipt\\s+as\\s+(?:its\\s+)?`artifacts\\[id=apply\\]\\.instruction`',
    'i',
  ).test(line);
  const commandRole = new RegExp(
    `\\bfollow\\s+the\\s+\`apply:\`\\s+block\\s+of\\s+\`${manifestPattern}\``,
    'i',
  ).test(line);
  if (/\b(?:never|do not|don't|must not|cannot|skip|omit)\b[^.;]*\breceipt\b/i.test(line)) {
    diagnostics.push(
      `${templatePath}: post-tick fallback must tell the agent to write the receipt, not negate it`,
    );
  }
  if (!receiptRole) {
    diagnostics.push(
      `${templatePath}: post-tick fallback receipt role is missing; expected write the receipt as "${APPLY_RECEIPT_KEY}"`,
    );
  }
  if (!commandRole) {
    diagnostics.push(
      `${templatePath}: post-tick fallback command role is missing; expected follow the "apply:" block of "${SCHEMA_MANIFEST}"`,
    );
  }
  if (!/\bverify\b/i.test(line)) {
    diagnostics.push(`${templatePath}: post-tick fallback is missing the verify step`);
  }
  if (handoffInstruction(manifest, APPLY_RECEIPT_KEY) === undefined) {
    diagnostics.push(
      `${templatePath}: post-tick fallback key "${APPLY_RECEIPT_KEY}" does not resolve in ${SCHEMA_MANIFEST}`,
    );
  }
  if (handoffInstruction(manifest, APPLY_COMMAND_KEY) === undefined) {
    diagnostics.push(
      `${templatePath}: post-tick fallback key "${APPLY_COMMAND_KEY}" does not resolve in ${SCHEMA_MANIFEST}`,
    );
  }
}

/**
 * The tasks template carries a plain-text fallback; the verify instruction keeps
 * its Markdown command-role handoff to the top-level apply key. Validate the
 * verify handoff by its labelled role so pointing it at the receipt fails.
 */
function checkPostTickHandoffs(
  files: Map<string, string>,
  handoffs: Handoff[],
  manifest: Manifest,
  bodies: ApplyBodies,
  diagnostics: string[],
): void {
  checkLifecycleTarget(files, diagnostics);
  checkTasksPostTickFallback(files, manifest, diagnostics);

  const verifyArtifacts = manifest.artifacts.filter((artifact) => artifact.id === 'verify');
  if (verifyArtifacts.length === 0) {
    diagnostics.push(
      `${SCHEMA_MANIFEST} artifacts[id=verify]: missing the verify artifact that carries the post-tick handoff`,
    );
  } else if (verifyArtifacts.length > 1) {
    diagnostics.push(
      `${SCHEMA_MANIFEST} artifacts[id=verify]: expected one verify artifact, found ${verifyArtifacts.length}`,
    );
  }
  const verify = verifyArtifacts[0];
  if (verify) {
    const source = `${SCHEMA_MANIFEST} artifacts[id=verify].instruction`;
    const verifyHandoffs = handoffs.filter((handoff) => handoff.source === source);
    const commands = verifyHandoffs.filter((handoff) => handoffRole(handoff) === 'command');
    const receipts = verifyHandoffs.filter((handoff) => handoffRole(handoff) === 'receipt');

    if (commands.length === 0) {
      diagnostics.push(
        `${source}: command handoff is missing; expected ${SCHEMA_MANIFEST} "${APPLY_COMMAND_KEY}"`,
      );
    }
    for (const handoff of commands) {
      if (handoff.key !== APPLY_COMMAND_KEY) {
        diagnostics.push(
          `${source}: command handoff "${handoff.label}" targets "${handoff.key}", expected "${APPLY_COMMAND_KEY}" (top-level apply)`,
        );
      } else if (
        bodies.command !== undefined &&
        !sameText(handoff.value, bodies.command)
      ) {
        diagnostics.push(
          `${source}: command handoff "${handoff.label}" does not point at the top-level apply instruction`,
        );
      }
    }
    for (const handoff of receipts) {
      if (handoff.key !== APPLY_RECEIPT_KEY) {
        diagnostics.push(
          `${source}: receipt handoff "${handoff.label}" targets "${handoff.key}", expected "${APPLY_RECEIPT_KEY}"`,
        );
      } else if (bodies.receipt !== undefined && !sameText(handoff.value, bodies.receipt)) {
        diagnostics.push(
          `${source}: receipt handoff "${handoff.label}" does not point at the apply receipt instruction`,
        );
      }
    }
  }

  for (const handoff of handoffs) {
    if (handoff.key === APPLY_COMMAND_KEY && bodies.command !== undefined) {
      if (!sameText(handoff.value, bodies.command)) {
        diagnostics.push(
          `${handoff.source}: handoff "${handoff.label}" does not point at the top-level apply instruction`,
        );
      }
    }
    if (handoff.key === APPLY_RECEIPT_KEY && bodies.receipt !== undefined) {
      if (!sameText(handoff.value, bodies.receipt)) {
        diagnostics.push(
          `${handoff.source}: handoff "${handoff.label}" does not point at the apply receipt instruction`,
        );
      }
    }
  }
}

async function runCli(
  cwd: string,
  args: string[],
  env: NodeJS.ProcessEnv,
): Promise<CliResult> {
  try {
    const result = await execFileAsync(CLI, args, {
      cwd,
      encoding: 'utf8',
      timeout: 30_000,
      maxBuffer: 32 * 1024 * 1024,
      env,
    });
    return { status: 0, stdout: String(result.stdout), stderr: String(result.stderr) };
  } catch (error) {
    const failure = error as NodeJS.ErrnoException & {
      stdout?: string;
      stderr?: string;
      code?: number | string;
    };
    if (failure.code === 'ENOENT') {
      return {
        status: -1,
        stdout: '',
        stderr: `cannot run "${CLI}": ${failure.message}`,
      };
    }
    return {
      status: typeof failure.code === 'number' ? failure.code : 1,
      stdout: failure.stdout ?? '',
      stderr: failure.stderr ?? failure.message,
    };
  }
}

function cliFailure(args: string[], result: CliResult): string {
  const detail = (result.stderr || result.stdout).trim();
  return `${CLI} ${args.join(' ')} exited ${result.status}${detail.length > 0 ? `: ${detail}` : ''}`;
}

function parseCliJson(
  args: string[],
  result: CliResult,
  diagnostics: string[],
): CliJson | undefined {
  if (result.status !== 0) {
    diagnostics.push(cliFailure(args, result));
    return undefined;
  }
  try {
    return JSON.parse(result.stdout) as CliJson;
  } catch (error) {
    diagnostics.push(`${CLI} ${args.join(' ')} returned invalid JSON: ${(error as Error).message}`);
    return undefined;
  }
}

/** Write the initialized consumer with the copied schema and one sample change. */
async function prepareConsumer(root: string, files: Map<string, string>): Promise<string> {
  for (const [path, text] of files) {
    const target = join(root, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, text);
  }

  await writeFile(
    join(root, 'openspec/config.yaml'),
    `schema: superspec
lifecycle:
  actions:
    ${LIFECYCLE_ACTION_ID}:
      title: Finish Superspec apply
      description: Write the apply receipt and verify the change
      instructions: |
        After the last task, follow \`${APPLY_COMPLETED_ENTRYPOINT}\`.
  triggers:
    - on: change.apply.completed
      action: ${LIFECYCLE_ACTION_ID}
      mode: auto
`,
  );
  const change = join(root, `openspec/changes/${SAMPLE}`);
  await mkdir(join(change, 'specs/demo'), { recursive: true });
  await writeFile(join(change, '.openspec.yaml'), 'schema: superspec\ncreated: 2026-01-01\n');
  for (const [name, text] of Object.entries(SAMPLE_FILES)) {
    await writeFile(join(change, name), text);
  }
  await writeFile(join(change, 'tasks.md'), SAMPLE_TASKS);
  await writeFile(join(change, 'specs/demo/spec.md'), SAMPLE_SPEC);
  return change;
}

/** Isolate every CLI data path inside the temporary fixture and disable telemetry. */
async function prepareCliEnvironment(root: string): Promise<NodeJS.ProcessEnv> {
  const base = join(root, '.cli');
  const paths = {
    home: join(base, 'home'),
    config: join(base, 'xdg/config'),
    cache: join(base, 'xdg/cache'),
    data: join(base, 'xdg/data'),
    state: join(base, 'xdg/state'),
    runtime: join(base, 'xdg/runtime'),
    tmp: join(base, 'tmp'),
  };
  await Promise.all(
    Object.entries(paths).map(([name, path]) =>
      mkdir(path, { recursive: true, mode: name === 'runtime' ? 0o700 : 0o755 }),
    ),
  );

  // Never inherit a developer's OpenSpec configuration, store selection or
  // ambient Git hook environment (GIT_DIR/GIT_INDEX_FILE point at the caller's
  // repository when the suite runs from a hook).
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !key.startsWith('OPENSPEC_') && !key.startsWith('GIT_'),
    ),
  );
  return {
    ...inherited,
    OPENSPEC_TELEMETRY: '0',
    DO_NOT_TRACK: '1',
    CI: '1',
    NO_COLOR: '1',
    HOME: paths.home,
    USERPROFILE: paths.home,
    XDG_CONFIG_HOME: paths.config,
    XDG_CACHE_HOME: paths.cache,
    XDG_DATA_HOME: paths.data,
    XDG_STATE_HOME: paths.state,
    XDG_RUNTIME_DIR: paths.runtime,
    TMPDIR: paths.tmp,
  };
}

/** Run the real CLI against the prepared copy and prepared artifact states. */
async function checkCli(
  root: string,
  change: string,
  output: Output,
  files: Map<string, string>,
  manifest: Manifest,
  commandBody: string | undefined,
  diagnostics: string[],
): Promise<void> {
  const env = await prepareCliEnvironment(root);
  const versionArgs = ['--version'];
  const schemasArgs = ['schemas', '--json'];
  const validateArgs = ['validate', '--all', '--json'];
  const [version, schemas, validate] = await Promise.all([
    runCli(root, versionArgs, env),
    runCli(root, schemasArgs, env),
    runCli(root, validateArgs, env),
  ]);

  if (version.status !== 0) {
    diagnostics.push(cliFailure(versionArgs, version));
  } else {
    const value = version.stdout.trim();
    if (!cliAtLeastMinimum(value)) {
      diagnostics.push(
        `${CLI} --version reported "${value}"; the copied schema is validated against ${CLI_MINIMUM_TEXT} or newer`,
      );
    }
  }

  const schemasJson = parseCliJson(schemasArgs, schemas, diagnostics);
  if (schemasJson !== undefined) {
    const available: unknown[] = Array.isArray(schemasJson) ? schemasJson : [];
    const superspec = available.find(
      (entry): entry is Fields => isRecord(entry) && entry.name === 'superspec',
    );
    if (superspec === undefined) {
      diagnostics.push(`${CLI} schemas: the copied "superspec" schema is not available`);
    } else if (superspec.source !== 'project') {
      diagnostics.push(
        `${CLI} schemas: "superspec" resolves from ${JSON.stringify(superspec.source)}, expected the copied project schema`,
      );
    }
  }

  const validateJson = parseCliJson(validateArgs, validate, diagnostics);
  if (validateJson !== undefined) {
    const items = Array.isArray(validateJson.items) ? validateJson.items : [];
    for (const item of items) {
      if (!isRecord(item) || item.valid !== true) {
        diagnostics.push(
          `${CLI} ${validateArgs.join(' ')}: item ${JSON.stringify(isRecord(item) ? item.id : item)} is not valid`,
        );
      }
    }
    const summary = isRecord(validateJson.summary) ? validateJson.summary : undefined;
    const totals = summary !== undefined && isRecord(summary.totals) ? summary.totals : undefined;
    if (isRecord(totals) && totals.failed !== 0) {
      diagnostics.push(
        `${CLI} ${validateArgs.join(' ')}: ${String(totals.failed)} item(s) failed validation`,
      );
    }
  }

  const artifactCalls = manifest.artifacts
    .filter((artifact) => artifact.id !== 'apply')
    .map(async (artifact) => {
      const args = ['instructions', artifact.id, '--change', SAMPLE, '--json'];
      return { artifact, args, result: await runCli(root, args, env) };
    });
  const artifactResults = await Promise.all(artifactCalls);
  for (const { artifact, args, result } of artifactResults) {
    const json = parseCliJson(args, result, diagnostics);
    if (json === undefined) {
      continue;
    }
    if (typeof json.instruction !== 'string') {
      diagnostics.push(`${CLI} ${args.join(' ')}: the response has no instruction`);
    } else if (!sameText(json.instruction, artifact.instruction)) {
      diagnostics.push(
        `${CLI} ${args.join(' ')}: instruction differs from ${SCHEMA_MANIFEST} artifacts[id=${artifact.id}].instruction`,
      );
    }
    if (artifact.id === 'tasks') {
      const templatePath = `${TEMPLATE_DIR}/${artifact.template}`;
      if (typeof json.template !== 'string') {
        diagnostics.push(`${CLI} ${args.join(' ')}: the response has no template`);
      } else if (!files.has(templatePath)) {
        diagnostics.push(
          `${CLI} ${args.join(' ')}: delivered a template but the copied schema has no "${templatePath}"`,
        );
      } else if (!sameText(json.template, files.get(templatePath) ?? '')) {
        diagnostics.push(
          `${CLI} ${args.join(' ')}: delivered template differs from the copied "${templatePath}"`,
        );
      }
    }
  }

  const preArgs = ['instructions', 'apply', '--change', SAMPLE, '--json'];
  const pre = await runCli(root, preArgs, env);
  const preJson = parseCliJson(preArgs, pre, diagnostics);
  if (preJson !== undefined) {
    if (preJson.state !== 'ready') {
      diagnostics.push(
        `${CLI} ${preArgs.join(' ')}: expected state "ready", found ${JSON.stringify(preJson.state)}`,
      );
    }
    const progress = isRecord(preJson.progress) ? preJson.progress : undefined;
    if (
      progress === undefined ||
      progress.total !== SAMPLE_TASK_COUNT ||
      progress.complete !== 0 ||
      progress.remaining !== SAMPLE_TASK_COUNT
    ) {
      diagnostics.push(
        `${CLI} ${preArgs.join(' ')}: expected ${SAMPLE_TASK_COUNT} total, 0 complete and ${SAMPLE_TASK_COUNT} remaining before ticking`,
      );
    }
    checkCliTasks(preArgs, preJson.tasks, SAMPLE_TASK_COUNT, false, diagnostics);
    if (commandBody !== undefined && typeof preJson.instruction === 'string') {
      if (!sameText(preJson.instruction, commandBody)) {
        diagnostics.push(
          `${CLI} ${preArgs.join(' ')}: implementation instruction differs from unit "${unitForKey(output, APPLY_COMMAND_KEY) ?? ''}"`,
        );
      }
    } else if (typeof preJson.instruction !== 'string') {
      diagnostics.push(`${CLI} ${preArgs.join(' ')}: the response has no implementation instruction`);
    }
  }

  const tasksPath = join(change, 'tasks.md');
  const tasks = await readFile(tasksPath, 'utf8');
  await writeFile(tasksPath, tasks.replaceAll('- [ ]', '- [x]'));

  const postArgs = ['instructions', 'apply', '--change', SAMPLE, '--json'];
  const post = await runCli(root, postArgs, env);
  const postJson = parseCliJson(postArgs, post, diagnostics);
  if (postJson !== undefined) {
    if (postJson.state !== 'all_done') {
      diagnostics.push(
        `${CLI} ${postArgs.join(' ')}: expected state "all_done", found ${JSON.stringify(postJson.state)}`,
      );
    }
    const progress = isRecord(postJson.progress) ? postJson.progress : undefined;
    if (
      progress === undefined ||
      progress.total !== SAMPLE_TASK_COUNT ||
      progress.complete !== SAMPLE_TASK_COUNT ||
      progress.remaining !== 0
    ) {
      diagnostics.push(
        `${CLI} ${postArgs.join(' ')}: expected ${SAMPLE_TASK_COUNT} total, ${SAMPLE_TASK_COUNT} complete and 0 remaining after ticking`,
      );
    }
    checkCliTasks(postArgs, postJson.tasks, SAMPLE_TASK_COUNT, true, diagnostics);
    const lifecycle = isRecord(postJson.lifecycle) ? postJson.lifecycle : undefined;
    const completed =
      lifecycle !== undefined && Array.isArray(lifecycle.completed)
        ? lifecycle.completed
        : [];
    const action = completed.find(
      (entry): entry is Fields =>
        isRecord(entry) && entry.id === LIFECYCLE_ACTION_ID && entry.mode === 'auto',
    );
    if (action === undefined) {
      diagnostics.push(
        `${CLI} ${postArgs.join(' ')}: expected lifecycle.completed action "${LIFECYCLE_ACTION_ID}" in auto mode`,
      );
    } else if (
      typeof action.instructions !== 'string' ||
      !action.instructions.includes(`\`${APPLY_COMPLETED_ENTRYPOINT}\``)
    ) {
      diagnostics.push(
        `${CLI} ${postArgs.join(' ')}: lifecycle action "${LIFECYCLE_ACTION_ID}" does not name ${APPLY_COMPLETED_ENTRYPOINT} in backticks`,
      );
    }
    if (commandBody !== undefined) {
      if (typeof postJson.instruction !== 'string') {
        diagnostics.push(`${CLI} ${postArgs.join(' ')}: the response has no post-tick instruction`);
      } else if (sameText(postJson.instruction, commandBody)) {
        diagnostics.push(
          `${CLI} ${postArgs.join(' ')}: the implementation command is still delivered after every task is ticked`,
        );
      }
    }
  }
}

/** Assert the CLI parsed exactly the sample task count in the expected state. */
function checkCliTasks(
  args: string[],
  tasks: unknown,
  count: number,
  done: boolean,
  diagnostics: string[],
): void {
  if (!Array.isArray(tasks) || tasks.length !== count) {
    diagnostics.push(
      `${CLI} ${args.join(' ')}: expected ${count} parsed tasks, found ${Array.isArray(tasks) ? tasks.length : 'none'}`,
    );
    return;
  }
  for (const task of tasks) {
    if (!isRecord(task) || task.done !== done) {
      diagnostics.push(
        `${CLI} ${args.join(' ')}: task ${JSON.stringify(isRecord(task) ? task.id : task)} is ${done ? 'not marked done' : 'already marked done'}`,
      );
    }
  }
}

/** Copy only the generated schema out of the output. */
function copiedSchema(output: Output, diagnostics: string[]): Map<string, string> {
  const files = new Map<string, string>();
  for (const [path, text] of output.files) {
    if (!path.startsWith(SCHEMA_PREFIX)) {
      continue;
    }
    if (path.split('/').includes('..') || posix.isAbsolute(path)) {
      diagnostics.push(`${path}: invalid copied schema path`);
      continue;
    }
    files.set(path, text);
  }
  return files;
}

/**
 * Validate a rendered schema exactly as a consumer receives it: copy only
 * `openspec/schemas/superspec/` into a temporary initialized consumer, run the
 * real OpenSpec CLI against prepared artifact states, and resolve every copied
 * link, anchor, template and handoff against the copy alone. The authoring
 * sources and repository docs are never read. Returns diagnostics; an empty
 * array means the copy is valid.
 */
export async function verifyCopy(
  output: Output,
  options: { cli?: boolean } = {},
): Promise<string[]> {
  const diagnostics: string[] = [];
  const files = copiedSchema(output, diagnostics);
  if (files.size === 0) {
    diagnostics.push(`${SCHEMA_DIR}: the rendered output contains no copied schema files`);
    return diagnostics;
  }

  const manifest = readManifest(files, diagnostics);
  if (manifest === undefined) {
    return diagnostics;
  }
  const document = parse(files.get(SCHEMA_MANIFEST) ?? '') as Fields;
  const bodies = checkApplySurfaces(output, files, manifest, diagnostics);
  checkTemplatePaths(files, manifest, diagnostics);
  const tasks = manifest.artifacts.find((artifact) => artifact.id === 'tasks');
  if (tasks && tasks.template.length > 0) {
    checkTemplateContent(output, files, `${TEMPLATE_DIR}/${tasks.template}`, diagnostics);
  }
  const handoffs = checkCopiedLinks(files, document, diagnostics);
  checkPostTickHandoffs(files, handoffs, manifest, bodies, diagnostics);

  // A copy that already fails static resolution cannot become valid through
  // the CLI; report the actionable static findings without paying for it.
  if (diagnostics.length > 0 || options.cli === false) {
    return diagnostics;
  }

  const root = await mkdtemp(join(tmpdir(), 'superspec-fixture-'));
  try {
    const change = await prepareConsumer(root, files);
    await checkCli(root, change, output, files, manifest, bodies.command, diagnostics);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
  return diagnostics;
}
