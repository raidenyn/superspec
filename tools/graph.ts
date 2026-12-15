import { posix } from 'node:path';

import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';

import type { Kind, Project, Unit } from './source.ts';

/** Repository directory of the distributed schema. */
export const SCHEMA_DIR = 'openspec/schemas/superspec';
/** Repository path of the generated manifest that carries the instructions. */
export const SCHEMA_MANIFEST = `${SCHEMA_DIR}/schema.yaml`;

export type EdgeKind = 'include' | 'required' | 'conditional' | 'navigation' | 'handoff';

/** A source position inside a unit body (frontmatter excluded). */
export type Point = { line: number; column: number; offset: number };

export type Span = { start: Point; end: Point };

/** Where a workflow handoff sends the reader in the published schema. */
export type HandoffDestination =
  /** A key in the generated manifest, used for the two apply roles. */
  | { kind: 'manifest'; path: string; key: string }
  /** An OpenSpec CLI command that delivers another artifact instruction. */
  | { kind: 'cli'; artifact: string; command: string }
  /** An emitted external entry point. */
  | { kind: 'entrypoint'; path: string };

export type Edge = {
  from: string;
  to: string;
  kind: EdgeKind;
  /** Source-relative path of the unit that authored the reference. */
  origin: string;
  /** Span of the reference in the authoring body. */
  span: Span;
  /** Exact source text of the reference, for rebasing or stripping. */
  raw: string;
  /** Fragment of a navigation or execution link, without `#`. */
  anchor?: string;
  /** Present on handoffs only. */
  destination?: HandoffDestination;
};

export type Graph = {
  project: Project;
  edges: Edge[];
};

export class GraphError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GraphError';
  }
}

/**
 * What each authored kind may consume before include expansion. The same table
 * governs `{{include:id}}` and titled `required`/`conditional` links. After
 * expansion the renderer rechecks the substituted bodies.
 */
export const ALLOWED_DEPENDENCIES: Record<Kind, ReadonlySet<Kind>> = {
  instruction: new Set<Kind>(['procedure', 'rule', 'reference']),
  procedure: new Set<Kind>(['procedure', 'rule', 'reference']),
  rule: new Set<Kind>(['rule', 'reference']),
  reference: new Set<Kind>(['reference']),
  template: new Set<Kind>(),
  doc: new Set<Kind>(['procedure', 'rule', 'reference']),
};

const ARTICLES: Record<Kind, string> = {
  instruction: 'an instruction',
  template: 'a template',
  rule: 'a rule',
  procedure: 'a procedure',
  reference: 'a reference',
  doc: 'a doc',
};

/** Edges that compose runtime content; navigation and handoffs are exempt. */
export const CONTENT_EDGE_KINDS: ReadonlySet<EdgeKind> = new Set<EdgeKind>([
  'include',
  'required',
  'conditional',
]);

const INCLUDE_OPENING = /\{\{\s*include\b/g;
const TEMPLATE_SYNTAX = /\{\{[^{}]*\}\}/g;
const PLACEHOLDER = /<[A-Za-z][^<>\n]*>/g;
const REFERENCE_SYNTAX = /\[([^\]]*)\]\[([^\]]*)\]/g;
const PURE_NUMBERING = /^\d+(?:\.\d+)*\.?$/;
const FIELD_LABEL = /^[A-Z][A-Za-z0-9/_-]*(?: [A-Za-z0-9/_-]+){0,3}:$/;
const SCENARIO_MARKER = /^(?:GIVEN|WHEN|THEN|AND):?$/i;
const PLACEHOLDER_EVIDENCE = /<[A-Za-z][^<>\n]*>/;
const TEMPLATE_EVIDENCE = /\{\{[^{}]*\}\}/;
const HTML_TAG = /^<([A-Za-z][A-Za-z0-9-]*)[^<>\n]*>$/;
/**
 * Genuine HTML names are formatting/markup, not authoring placeholders. An
 * unknown, unpaired tag such as `<brief description>` is a template slot.
 */
const HTML_TAGS: ReadonlySet<string> = new Set([
  'a', 'abbr', 'article', 'aside', 'audio', 'b', 'blockquote', 'br', 'button',
  'canvas', 'caption', 'cite', 'code', 'dd', 'del', 'details', 'dfn', 'div', 'dl',
  'dt', 'em', 'embed', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3',
  'h4', 'h5', 'h6', 'header', 'hr', 'i', 'iframe', 'img', 'input', 'ins', 'kbd',
  'label', 'li', 'main', 'mark', 'math', 'nav', 'object', 'ol', 'option', 'p', 'pre',
  'q', 's', 'samp', 'section', 'select', 'small', 'source', 'span', 'strong', 'sub',
  'summary', 'sup', 'svg', 'table', 'tbody', 'td', 'textarea', 'tfoot', 'th', 'thead',
  'tr', 'u', 'ul', 'var', 'video',
]);
const EXTERNAL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

type RawPoint = { line?: number; column?: number; offset?: number };

/** The parts of mdast nodes this module reads, without importing `@types/mdast`. */
type MarkdownNode = {
  type: string;
  value?: string | null;
  url?: string | null;
  title?: string | null;
  alt?: string | null;
  identifier?: string | null;
  label?: string | null;
  children?: MarkdownNode[];
  position?: { start?: RawPoint; end?: RawPoint };
};

type Context = {
  project: Project;
  byPath: Map<string, Unit>;
  roots: Set<string>;
};

function parseMarkdown(body: string): MarkdownNode {
  return fromMarkdown(body, {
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

function toPoint(raw: RawPoint): Point {
  return {
    line: raw.line ?? 1,
    column: raw.column ?? 1,
    offset: raw.offset ?? 0,
  };
}

/** Offset of the first character of every physical line in `body`. */
function sourceLineStarts(body: string): number[] {
  const starts = [0];
  for (let index = 0; index < body.length; index += 1) {
    if (body[index] === '\n') {
      starts.push(index + 1);
    }
  }
  return starts;
}

/** Convert an offset in the original source to a line/column point. */
function pointAtOffset(starts: number[], offset: number): Point {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if ((starts[middle] ?? 0) <= offset) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  const lineStart = starts[low] ?? 0;
  return { line: low + 1, column: offset - lineStart + 1, offset };
}

function createContext(project: Project): Context {
  const byPath = new Map<string, Unit>();
  for (const unit of project.units.values()) {
    byPath.set(unit.path, unit);
  }
  return { project, byPath, roots: new Set(project.roots) };
}

/** Resolve a relative link against the authoring path, rejecting escapes. */
function resolveSourcePath(unit: Unit, reference: string): string {
  const target = posix.normalize(posix.join(posix.dirname(unit.path), reference));
  if (target === '..' || target.startsWith('../') || posix.isAbsolute(target)) {
    throw new GraphError(`${unit.path}: link "${reference}" escapes the source root`);
  }
  return target;
}

function handoffDestination(target: Unit, context: Context): HandoffDestination {
  if (target.id === context.project.workflow.apply.instruction.id) {
    return { kind: 'manifest', path: SCHEMA_MANIFEST, key: 'apply:' };
  }

  const applyArtifact = context.project.workflow.artifacts.find(
    (artifact) => artifact.id === 'apply',
  );
  if (applyArtifact && target.id === applyArtifact.instruction.id) {
    return {
      kind: 'manifest',
      path: SCHEMA_MANIFEST,
      key: 'artifacts[id=apply].instruction',
    };
  }

  const artifact = context.project.workflow.artifacts.find(
    (candidate) => candidate.instruction.id === target.id,
  );
  if (artifact) {
    return {
      kind: 'cli',
      artifact: artifact.id,
      command: `openspec instructions ${artifact.id}`,
    };
  }

  if (target.path.startsWith('entrypoints/')) {
    return { kind: 'entrypoint', path: `${SCHEMA_DIR}/${target.path}` };
  }

  throw new GraphError(
    `${target.path}: instruction root "${target.id}" has no declared handoff destination`,
  );
}

function makeEdge(
  unit: Unit,
  target: Unit,
  kind: EdgeKind,
  node: MarkdownNode,
  anchor: string,
  destination?: HandoffDestination,
): Edge {
  const position = node.position;
  if (!position?.start || !position.end) {
    throw new GraphError(`${unit.path}: link "${node.url ?? ''}" has no source position`);
  }
  const span = { start: toPoint(position.start), end: toPoint(position.end) };
  const edge: Edge = {
    from: unit.id,
    to: target.id,
    kind,
    origin: unit.path,
    span,
    raw: unit.body.slice(span.start.offset, span.end.offset),
  };
  if (anchor.length > 0) {
    edge.anchor = anchor;
  }
  if (destination) {
    edge.destination = destination;
  }
  return edge;
}

/** A definition URL that points into the source tree cannot be rebased safely. */
function isLocalReference(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.startsWith('#')) {
    return false;
  }
  return !(trimmed.startsWith('//') || EXTERNAL_SCHEME.test(trimmed));
}

/**
 * Reference-style links cannot be rebased with the same span as an inline
 * link, so local definitions are rejected outright and external references are
 * left alone. A dangling reference is still unresolved.
 */
function referenceDefinitions(unit: Unit, tree: MarkdownNode): Map<string, MarkdownNode> {
  const definitions = new Map<string, MarkdownNode>();
  walk(tree, (node) => {
    if (node.type !== 'definition') {
      return;
    }
    const identifier = (node.identifier ?? '').trim();
    const url = (node.url ?? '').trim();
    if (url.length === 0) {
      throw new GraphError(
        `${unit.path}: reference-style definition "${identifier}" has an empty destination; use an inline link`,
      );
    }
    if (isLocalReference(url)) {
      throw new GraphError(
        `${unit.path}: reference-style definition "${identifier}" links to local "${url}"; use an inline link so the build can rebase it`,
      );
    }
    definitions.set(identifier, node);
  });
  return definitions;
}

function normalizeIdentifier(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** True when the character at `index` is preceded by an odd number of backslashes. */
function isEscaped(source: string, index: number): boolean {
  let backslashes = 0;
  for (let cursor = index - 1; cursor >= 0 && source[cursor] === '\\'; cursor -= 1) {
    backslashes += 1;
  }
  return backslashes % 2 === 1;
}

/**
 * Undefined full reference links (`[text][label]`) are left as literal text by
 * Markdown; catch them so an unresolved handoff cannot disappear. The scan uses
 * the original source so backslash escapes remain literal prose.
 */
function checkDanglingReferences(
  unit: Unit,
  node: MarkdownNode,
  definitions: Map<string, MarkdownNode>,
): void {
  const position = node.position;
  if (!position?.start) {
    return;
  }
  const nodeStart = position.start.offset ?? 0;
  const nodeEnd = position.end?.offset ?? unit.body.length;
  const region = unit.body.slice(nodeStart, nodeEnd);

  for (const match of region.matchAll(REFERENCE_SYNTAX)) {
    const index = match.index ?? 0;
    if (isEscaped(region, index)) {
      continue;
    }
    if (index > 0 && region[index - 1] === '!') {
      continue; // An image reference is not a runtime read.
    }
    const text = match[1] ?? '';
    const label = (match[2] ?? '').trim() || text;
    const identifier = normalizeIdentifier(label.replace(/\\(.)/g, '$1'));
    if (definitions.has(identifier)) {
      continue;
    }
    throw new GraphError(`${unit.path}: unresolved reference-style link "${label}"`);
  }
}

function includeEdges(
  unit: Unit,
  node: MarkdownNode,
  context: Context,
  starts: number[],
): Edge[] {
  const value = node.value ?? '';
  const position = node.position;
  if (value.length === 0 || !position?.start) {
    return [];
  }

  const nodeStart = position.start.offset ?? 0;
  const nodeEnd = position.end?.offset ?? unit.body.length;
  const region = unit.body.slice(nodeStart, nodeEnd);

  const edges: Edge[] = [];
  for (const match of region.matchAll(INCLUDE_OPENING)) {
    const openingIndex = match.index ?? 0;
    if (isEscaped(region, openingIndex)) {
      continue;
    }

    const opening = region.slice(openingIndex);
    const closing = opening.indexOf('}}');
    if (closing === -1) {
      throw new GraphError(
        `${unit.path}: malformed include directive "${opening.split('\n')[0]?.trim() ?? ''}"; expected {{include:id}}`,
      );
    }

    const raw = opening.slice(0, closing + 2);
    const inner = raw.slice(2, raw.length - 2);
    const directive = /^\s*include\b([^{}]*)$/.exec(inner);
    if (!directive) {
      throw new GraphError(
        `${unit.path}: malformed include directive "${raw}"; expected {{include:id}}`,
      );
    }
    const rest = directive[1] ?? '';
    if (!rest.startsWith(':')) {
      throw new GraphError(
        `${unit.path}: malformed include directive "${raw}"; expected {{include:id}}`,
      );
    }
    const id = rest.slice(1).trim();
    if (id.length === 0) {
      throw new GraphError(`${unit.path}: empty include directive "${raw}"`);
    }
    const target = context.project.units.get(id);
    if (!target) {
      throw new GraphError(`${unit.path}: unresolved include "${id}"`);
    }
    if (!ALLOWED_DEPENDENCIES[unit.type].has(target.type)) {
      throw new GraphError(
        `${unit.path}: ${ARTICLES[unit.type]} cannot include ${ARTICLES[target.type]} "${target.id}"`,
      );
    }

    const startOffset = nodeStart + openingIndex;
    const endOffset = startOffset + raw.length;
    edges.push({
      from: unit.id,
      to: target.id,
      kind: 'include',
      origin: unit.path,
      span: {
        start: pointAtOffset(starts, startOffset),
        end: pointAtOffset(starts, endOffset),
      },
      raw,
    });
  }
  return edges;
}

function linkEdge(unit: Unit, node: MarkdownNode, context: Context): Edge | undefined {
  const url = (node.url ?? '').trim();
  if (url.length === 0) {
    throw new GraphError(
      `${unit.path}: link has an empty destination; use a source-relative path or an anchor`,
    );
  }
  if (url.startsWith('#')) {
    return undefined;
  }
  if (url.startsWith('//') || EXTERNAL_SCHEME.test(url)) {
    return undefined;
  }
  if (url.startsWith('/')) {
    throw new GraphError(
      `${unit.path}: link "${url}" is repository-absolute; link relative to the source`,
    );
  }

  const hash = url.indexOf('#');
  const reference = hash === -1 ? url : url.slice(0, hash);
  const anchor = hash === -1 ? '' : url.slice(hash + 1);
  if (reference.length === 0) {
    return undefined;
  }

  const targetPath = resolveSourcePath(unit, reference);
  const target = context.byPath.get(targetPath);
  if (!target) {
    throw new GraphError(`${unit.path}: unresolved link "${reference}"`);
  }

  const title = (node.title ?? '').trim();
  if (title.length > 0) {
    if (unit.type === 'doc') {
      throw new GraphError(
        `${unit.path}: documentation link "${url}" has the title "${title}"; human navigation carries no execution title`,
      );
    }
    if (title !== 'required' && title !== 'conditional') {
      throw new GraphError(
        `${unit.path}: link "${url}" has the title "${title}"; expected "required" or "conditional"`,
      );
    }
    if (!ALLOWED_DEPENDENCIES[unit.type].has(target.type)) {
      throw new GraphError(
        `${unit.path}: ${ARTICLES[unit.type]} cannot read ${ARTICLES[target.type]} "${target.id}"`,
      );
    }
    return makeEdge(unit, target, title, node, anchor);
  }

  if (unit.type === 'doc') {
    if (target.type !== 'doc') {
      throw new GraphError(
        `${unit.path}: documentation link "${url}" targets ${ARTICLES[target.type]} "${target.id}", which is not published documentation`,
      );
    }
    return makeEdge(unit, target, 'navigation', node, anchor);
  }

  if (target.type === 'instruction') {
    if (!context.roots.has(target.id)) {
      throw new GraphError(
        `${unit.path}: untitled link "${url}" targets the instruction "${target.id}", which is not a declared root; only workflow instruction roots are handoffs`,
      );
    }
    return makeEdge(unit, target, 'handoff', node, anchor, handoffDestination(target, context));
  }

  if (target.type === 'doc') {
    throw new GraphError(
      `${unit.path}: untitled link "${url}" reads human documentation "${target.path}"; runtime units never consume docs`,
    );
  }

  throw new GraphError(
    `${unit.path}: untitled link "${url}" targets ${ARTICLES[target.type]} "${target.id}"; runtime reads must be titled "required" or "conditional" or hand off to a declared instruction root`,
  );
}

function unitEdges(unit: Unit, tree: MarkdownNode, context: Context): Edge[] {
  const definitions = referenceDefinitions(unit, tree);
  const starts = sourceLineStarts(unit.body);
  const edges: Edge[] = [];
  walk(tree, (node) => {
    if (node.type === 'text') {
      edges.push(...includeEdges(unit, node, context, starts));
      checkDanglingReferences(unit, node, definitions);
    } else if (node.type === 'link') {
      const edge = linkEdge(unit, node, context);
      if (edge) {
        edges.push(edge);
      }
    } else if (node.type === 'linkReference') {
      const identifier = (node.identifier ?? '').trim();
      if (!definitions.has(identifier)) {
        throw new GraphError(
          `${unit.path}: unresolved reference-style link "${node.label ?? identifier}"`,
        );
      }
    }
  });
  return edges;
}

function contentAdjacency(edges: Edge[]): Map<string, string[]> {
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    if (!CONTENT_EDGE_KINDS.has(edge.kind)) {
      continue;
    }
    const next = adjacency.get(edge.from) ?? [];
    next.push(edge.to);
    adjacency.set(edge.from, next);
  }
  return adjacency;
}

function detectCycles(edges: Edge[]): void {
  const adjacency = contentAdjacency(edges);
  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];

  const visit = (id: string): void => {
    state.set(id, 'visiting');
    stack.push(id);
    for (const next of adjacency.get(id) ?? []) {
      if (state.get(next) === 'visiting') {
        const start = stack.lastIndexOf(next);
        throw new GraphError(`cycle: ${[...stack.slice(start), next].join(' -> ')}`);
      }
      if (state.get(next) === undefined) {
        visit(next);
      }
    }
    stack.pop();
    state.set(id, 'done');
  };

  for (const id of adjacency.keys()) {
    if (state.get(id) === undefined) {
      visit(id);
    }
  }
}

function detectOrphans(project: Project, edges: Edge[]): void {
  const adjacency = contentAdjacency(edges);
  const reachable = new Set<string>();
  const queue = [...project.roots];
  for (const artifact of project.workflow.artifacts) {
    queue.push(artifact.template.id);
  }

  while (queue.length > 0) {
    const id = queue.pop();
    if (id === undefined || reachable.has(id)) {
      continue;
    }
    reachable.add(id);
    queue.push(...(adjacency.get(id) ?? []));
  }

  for (const unit of project.units.values()) {
    if (!reachable.has(unit.id)) {
      throw new GraphError(
        `${unit.path}: orphan "${unit.id}" is not reachable from a declared root`,
      );
    }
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

function normalizeProse(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function isPlaceholderHtml(value: string, htmlValues: string[]): boolean {
  const match = HTML_TAG.exec(value);
  if (!match) {
    return false;
  }
  const tag = (match[1] ?? '').toLowerCase();
  if (HTML_TAGS.has(tag)) {
    return false;
  }
  const closing = new RegExp(`^</${tag}\\s*>$`, 'i');
  return !htmlValues.some((candidate) => closing.test(candidate));
}

/**
 * A paragraph carries template scaffolding when it has a placeholder, an
 * include directive or an HTML comment. Evidence is required before a bare
 * field label or scenario marker can be treated as output-only.
 */
function hasTemplateEvidence(node: MarkdownNode, rawText: string): boolean {
  if (PLACEHOLDER_EVIDENCE.test(rawText) || TEMPLATE_EVIDENCE.test(rawText)) {
    return true;
  }
  const htmlValues: string[] = [];
  walk(node, (child) => {
    if (child.type === 'html') {
      htmlValues.push((child.value ?? '').trim());
    }
  });
  return htmlValues.some(
    (value) => value.startsWith('<!--') || isPlaceholderHtml(value, htmlValues),
  );
}

/**
 * The authored part of a paragraph. Generated includes, placeholders and
 * template scaffolding (field labels, scenario markers, numbering) are
 * removed, but prose around them is compared, so a copied policy sentence
 * cannot hide behind a placeholder or a bold field label.
 */
function authoredProse(node: MarkdownNode): string {
  const raw = inlineText(node);
  const text = normalizeProse(raw.replace(TEMPLATE_SYNTAX, ' ').replace(PLACEHOLDER, ' '));
  if (text.length === 0) {
    return '';
  }
  if (PURE_NUMBERING.test(text)) {
    return '';
  }
  const marker = FIELD_LABEL.test(text) || SCENARIO_MARKER.test(text);
  if (marker && hasTemplateEvidence(node, raw)) {
    return '';
  }
  return text;
}

function detectDuplicateProse(project: Project, trees: Map<string, MarkdownNode>): void {
  const seen = new Map<string, { path: string; line: number }>();

  for (const unit of project.units.values()) {
    if (unit.type !== 'rule' && unit.type !== 'procedure') {
      continue;
    }
    const tree = trees.get(unit.id);
    if (!tree) {
      continue;
    }
    walk(tree, (node) => {
      if (node.type !== 'paragraph') {
        return;
      }
      const text = authoredProse(node);
      if (text.length === 0) {
        return;
      }
      const line = node.position?.start?.line ?? 0;
      const first = seen.get(text);
      if (first && first.path !== unit.path) {
        throw new GraphError(
          `duplicate prose: ${first.path}:${first.line} and ${unit.path}:${line}: "${text.slice(0, 120)}"`,
        );
      }
      if (!first) {
        seen.set(text, { path: unit.path, line });
      }
    });
  }
}


/** Content edges that make a unit read another for execution or composition. */
function requiredClosure(start: string, edges: Edge[]): Set<string> {
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.kind !== 'required' && edge.kind !== 'include') {
      continue;
    }
    const next = adjacency.get(edge.from) ?? [];
    if (!next.includes(edge.to)) {
      next.push(edge.to);
    }
    adjacency.set(edge.from, next);
  }
  const seen = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) {
      break;
    }
    for (const next of adjacency.get(current) ?? []) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

/**
 * An internal unit may not dodge budgets or ownership by handing off to the
 * entry point of its own operation: an internal unit may not hand off to an
 * entry point whose required tree overlaps its own required tree. External
 * template, entry point and distinct-operation handoffs stay allowed.
 */
function rejectSameOperationEntrypointHandoffs(project: Project, edges: Edge[]): void {
  const closures = new Map<string, Set<string>>();
  const closure = (id: string): Set<string> => {
    let value = closures.get(id);
    if (!value) {
      value = requiredClosure(id, edges);
      closures.set(id, value);
    }
    return value;
  };
  for (const edge of edges) {
    if (edge.kind !== 'handoff' || edge.destination?.kind !== 'entrypoint') {
      continue;
    }
    const source = project.units.get(edge.from);
    const target = project.units.get(edge.to);
    if (!source || !target || source.path.startsWith('entrypoints/')) {
      continue;
    }
    const sourceTree = closure(source.id);
    const targetTree = closure(target.id);
    const shared = [...sourceTree].filter((id) => targetTree.has(id));
    if (shared.length > 0) {
      throw new GraphError(
        `${source.path}: same-operation handoff to entry point "${target.path}" is not allowed; both reach "${shared.join(', ')}"`,
      );
    }
  }
}

/**
 * Build the dependency graph for a loaded project, rejecting unresolved or
 * unclassified references, type violations, cycles, orphans and duplicated
 * prose. Human navigation and workflow handoffs resolve but stay out of the
 * content graph.
 */
export function analyze(project: Project): Graph {
  const context = createContext(project);
  const trees = new Map<string, MarkdownNode>();
  const edges: Edge[] = [];

  for (const unit of project.units.values()) {
    const tree = parseMarkdown(unit.body);
    trees.set(unit.id, tree);
    edges.push(...unitEdges(unit, tree, context));
  }

  detectCycles(edges);
  detectOrphans(project, edges);
  rejectSameOperationEntrypointHandoffs(project, edges);
  detectDuplicateProse(project, trees);

  return { project, edges };
}
