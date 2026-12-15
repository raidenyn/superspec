import type { Dirent } from 'node:fs';
import { readdirSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parse } from 'yaml';

/** The authored kinds. A template's ID is also its emitted file name. */
export const KINDS = [
  'instruction',
  'template',
  'rule',
  'procedure',
  'reference',
  'doc',
] as const;

export type Kind = (typeof KINDS)[number];

/** Published documentation only comes from these reserved source trees. */
export const DOC_TREES = ['tutorials', 'guides', 'concepts', 'reference', 'contributing'] as const;

const DOC_SOURCE = new RegExp(`^docs/(?:${DOC_TREES.join('|')})/.+`);

export type Unit = {
  id: string;
  type: Kind;
  /** Path relative to the source root (the directory holding `workflow.yaml`). */
  path: string;
  /** Markdown body with the YAML frontmatter removed. */
  body: string;
};

/** A bound instruction: its unit ID and the body a renderer emits. */
export type InstructionSlot = {
  id: string;
  body: string;
};

/** A bound template: its unit ID and the name a renderer emits. */
export type TemplateSlot = {
  id: string;
  name: string;
};

export type Artifact = {
  id: string;
  generates: string;
  description: string;
  requires: string[];
  instruction: InstructionSlot;
  template: TemplateSlot;
};

export type ApplyBlock = {
  requires: string[];
  tracks: string;
  instruction: InstructionSlot;
};

export type Workflow = {
  name: string;
  version: number;
  description: string;
  artifacts: Artifact[];
  apply: ApplyBlock;
};

export type Project = {
  /** Absolute path to the project root containing `src/workflow.yaml`. */
  root: string;
  workflow: Workflow;
  /** Every authored unit, keyed by its stable ID. */
  units: Map<string, Unit>;
  /** Unit IDs delivered on their own: manifest instructions, entry points and docs. */
  roots: string[];
  /** Exact hand-authored root README captured at load time, if present. */
  readme: string | undefined;
};

export class SourceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SourceError';
  }
}

const WORKFLOW = 'src/workflow.yaml';
/** Hand-authored repository overview, measured by the budget report. */
const README = 'README.md';
const FRONTMATTER_FIELDS = new Set(['id', 'type']);
/** A template ID is its emitted name: one Markdown file name, no path. */
const TEMPLATE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/;

type Fields = Record<string, unknown>;

function isRecord(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireRecord(value: unknown, label: string): Fields {
  if (!isRecord(value)) {
    throw new SourceError(`${label}: expected a mapping`);
  }
  return value;
}

function requireString(record: Fields, key: string, label: string): string {
  const value = record[key];
  if (value === undefined) {
    throw new SourceError(`${label}: missing field "${key}"`);
  }
  if (typeof value !== 'string' || value.length === 0) {
    throw new SourceError(`${label}: field "${key}" must be a non-empty string`);
  }
  return value;
}

function requireNumber(record: Fields, key: string, label: string): number {
  const value = record[key];
  if (value === undefined) {
    throw new SourceError(`${label}: missing field "${key}"`);
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new SourceError(`${label}: field "${key}" must be a number`);
  }
  return value;
}

function requireStringArray(record: Fields, key: string, label: string): string[] {
  const value = record[key];
  if (value === undefined) {
    throw new SourceError(`${label}: missing field "${key}"`);
  }
  if (!Array.isArray(value) || !value.every((entry) => typeof entry === 'string')) {
    throw new SourceError(`${label}: field "${key}" must be an array of strings`);
  }
  return [...value] as string[];
}

function readText(path: string, label: string): string {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    throw new SourceError(`${label}: cannot read: ${(error as Error).message}`);
  }
}

/** Every Markdown source path relative to `src/`, sorted for determinism. */
function sourceFiles(root: string): string[] {
  const sourceRoot = join(root, 'src');
  let entries: Dirent[];
  try {
    entries = readdirSync(sourceRoot, { recursive: true, withFileTypes: true });
  } catch (error) {
    throw new SourceError(`src: cannot read source root: ${(error as Error).message}`);
  }
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => relative(sourceRoot, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .sort();
}

function readFrontmatter(path: string, text: string): { data: Fields; body: string } {
  const lines = text.split('\n');
  if (lines[0]?.trimEnd() !== '---') {
    throw new SourceError(`${path}: missing frontmatter`);
  }
  let closing = -1;
  for (let index = 1; index < lines.length; index += 1) {
    if (lines[index]?.trimEnd() === '---') {
      closing = index;
      break;
    }
  }
  if (closing === -1) {
    throw new SourceError(`${path}: unterminated frontmatter`);
  }

  let data: unknown;
  try {
    data = parse(lines.slice(1, closing).join('\n'), { uniqueKeys: true });
  } catch (error) {
    throw new SourceError(`${path}: invalid frontmatter: ${(error as Error).message}`);
  }
  if (data === null) {
    data = {};
  }
  if (!isRecord(data)) {
    throw new SourceError(`${path}: frontmatter must be a mapping`);
  }

  const body = lines.slice(closing + 1).join('\n').replace(/^\r?\n/, '');
  return { data, body };
}

function toUnit(path: string, data: Fields, body: string): Unit {
  if (!('id' in data)) {
    throw new SourceError(`${path}: missing id`);
  }
  if (!('type' in data)) {
    throw new SourceError(`${path}: missing type`);
  }
  for (const key of Object.keys(data)) {
    if (!FRONTMATTER_FIELDS.has(key)) {
      throw new SourceError(`${path}: unsupported frontmatter field "${key}"`);
    }
  }

  const id = data.id;
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new SourceError(`${path}: id must be a non-empty string`);
  }

  const type = data.type;
  if (typeof type !== 'string' || !(KINDS as readonly string[]).includes(type)) {
    throw new SourceError(`${path}: unknown type "${String(type)}"`);
  }
  const kind = type as Kind;

  if (path.startsWith('entrypoints/') && kind !== 'instruction') {
    throw new SourceError(`${path}: entry points must be instructions`);
  }
  if (path.startsWith('docs/') && kind !== 'doc') {
    throw new SourceError(`${path}: documentation sources must be docs`);
  }
  if (kind === 'doc' && !DOC_SOURCE.test(path)) {
    throw new SourceError(
      `${path}: documentation sources must live under docs/{${DOC_TREES.join(',')}}/`,
    );
  }
  if (kind === 'template' && !TEMPLATE_NAME.test(id)) {
    throw new SourceError(
      `${path}: template id "${id}" must be a single Markdown file name`,
    );
  }

  return { id, type: kind, path, body };
}

function readUnits(root: string): Map<string, Unit> {
  const units = new Map<string, Unit>();
  for (const path of sourceFiles(root)) {
    const text = readText(join(root, 'src', path), path);
    const { data, body } = readFrontmatter(path, text);
    const unit = toUnit(path, data, body);
    const owner = units.get(unit.id);
    if (owner) {
      throw new SourceError(`${path}: duplicate id "${unit.id}" (already defined by ${owner.path})`);
    }
    units.set(unit.id, unit);
  }
  return units;
}

/** Capture the hand-authored root README so reports never read the disk twice. */
function readRootReadme(root: string): string | undefined {
  try {
    return readFileSync(join(root, README), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }
    throw new SourceError(`${README}: cannot read: ${(error as Error).message}`);
  }
}

function readWorkflow(root: string): Fields {
  const text = readText(join(root, WORKFLOW), WORKFLOW);
  let data: unknown;
  try {
    data = parse(text, { uniqueKeys: true });
  } catch (error) {
    throw new SourceError(`${WORKFLOW}: ${(error as Error).message}`);
  }
  if (!isRecord(data)) {
    throw new SourceError(`${WORKFLOW}: workflow must be a mapping`);
  }
  return data;
}

/** Resolve a manifest slot inside `src/`, rejecting absolute and escaping paths. */
function resolveSourcePath(root: string, slot: string, label: string): string {
  if (isAbsolute(slot)) {
    throw new SourceError(`${WORKFLOW}: ${label} path "${slot}" escapes the source root`);
  }
  const sourceRoot = resolve(root, 'src');
  const target = resolve(sourceRoot, slot);
  const path = relative(sourceRoot, target);
  if (path === '' || path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path)) {
    throw new SourceError(`${WORKFLOW}: ${label} path "${slot}" escapes the source root`);
  }
  return path.split(sep).join('/');
}

function bindInstruction(
  byPath: Map<string, Unit>,
  root: string,
  slot: string,
  label: string,
): InstructionSlot {
  const path = resolveSourcePath(root, slot, label);
  const unit = byPath.get(path);
  if (!unit) {
    throw new SourceError(`${WORKFLOW}: ${label} source "${slot}" not found`);
  }
  if (unit.type !== 'instruction') {
    throw new SourceError(
      `${WORKFLOW}: ${label} "${slot}" is a ${unit.type}, expected an instruction`,
    );
  }
  return { id: unit.id, body: unit.body };
}

function bindTemplate(
  byPath: Map<string, Unit>,
  root: string,
  slot: string,
  label: string,
): TemplateSlot {
  const path = resolveSourcePath(root, slot, label);
  const unit = byPath.get(path);
  if (!unit) {
    throw new SourceError(`${WORKFLOW}: ${label} source "${slot}" not found`);
  }
  if (unit.type !== 'template') {
    throw new SourceError(
      `${WORKFLOW}: ${label} "${slot}" is a ${unit.type}, expected a template`,
    );
  }
  return { id: unit.id, name: unit.id };
}

function bindWorkflow(root: string, data: Fields, units: Map<string, Unit>): Workflow {
  const byPath = new Map<string, Unit>();
  for (const unit of units.values()) {
    byPath.set(unit.path, unit);
  }

  const name = requireString(data, 'name', WORKFLOW);
  const version = requireNumber(data, 'version', WORKFLOW);
  const description = requireString(data, 'description', WORKFLOW);

  const rawArtifacts = data.artifacts;
  if (rawArtifacts === undefined) {
    throw new SourceError(`${WORKFLOW}: missing field "artifacts"`);
  }
  if (!Array.isArray(rawArtifacts)) {
    throw new SourceError(`${WORKFLOW}: field "artifacts" must be an array`);
  }

  const artifactIds = new Set<string>();
  const artifacts = rawArtifacts.map((rawArtifact, index) => {
    const label = `${WORKFLOW}: artifacts[${index}]`;
    const artifact = requireRecord(rawArtifact, label);
    const id = requireString(artifact, 'id', label);
    if (artifactIds.has(id)) {
      throw new SourceError(`${WORKFLOW}: duplicate artifact id "${id}"`);
    }
    artifactIds.add(id);

    const generates = requireString(artifact, 'generates', label);
    const requires = requireStringArray(artifact, 'requires', label);
    const artifactDescription = requireString(artifact, 'description', label);
    const instructionPath = requireString(artifact, 'instruction', label);
    const templatePath = requireString(artifact, 'template', label);

    return {
      id,
      generates,
      description: artifactDescription,
      requires,
      instruction: bindInstruction(byPath, root, instructionPath, `${label} instruction`),
      template: bindTemplate(byPath, root, templatePath, `${label} template`),
    };
  });

  if (data.apply === undefined) {
    throw new SourceError(`${WORKFLOW}: missing field "apply"`);
  }
  const apply = requireRecord(data.apply, `${WORKFLOW}: apply`);
  const applyLabel = `${WORKFLOW}: apply`;
  const applyBlock: ApplyBlock = {
    requires: requireStringArray(apply, 'requires', applyLabel),
    tracks: requireString(apply, 'tracks', applyLabel),
    instruction: bindInstruction(
      byPath,
      root,
      requireString(apply, 'instruction', applyLabel),
      `${applyLabel} instruction`,
    ),
  };

  const applyArtifact = artifacts.find((artifact) => artifact.id === 'apply');
  if (applyArtifact && applyArtifact.instruction.id === applyBlock.instruction.id) {
    throw new SourceError(
      `${WORKFLOW}: artifact "apply" and the apply block bind the same instruction "${applyBlock.instruction.id}"`,
    );
  }

  return { name, version, description, artifacts, apply: applyBlock };
}

function rootIds(workflow: Workflow, units: Map<string, Unit>): string[] {
  const roots: string[] = [];
  const seen = new Set<string>();
  const add = (id: string): void => {
    if (!seen.has(id)) {
      seen.add(id);
      roots.push(id);
    }
  };

  for (const artifact of workflow.artifacts) {
    add(artifact.instruction.id);
  }
  add(workflow.apply.instruction.id);
  for (const unit of units.values()) {
    if (unit.path.startsWith('entrypoints/')) {
      add(unit.id);
    }
  }
  for (const unit of units.values()) {
    if (unit.type === 'doc') {
      add(unit.id);
    }
  }
  return roots;
}

/**
 * Read every authored source under `<root>/src`, reject malformed or unsafe
 * sources, and bind the workflow manifest to its instruction and template
 * units. `instruction` slots carry the source body; template slots carry the
 * template's emitted name.
 */
export function load(root: string): Project {
  const projectRoot = resolve(root);
  const units = readUnits(projectRoot);
  const workflow = bindWorkflow(projectRoot, readWorkflow(projectRoot), units);
  return {
    root: projectRoot,
    workflow,
    units,
    roots: rootIds(workflow, units),
    readme: readRootReadme(projectRoot),
  };
}
