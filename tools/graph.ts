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

const INCLUDE_PATTERN = /\{\{include:([^{}]+)\}\}/g;
const PLACEHOLDER_PATTERN = /\{\{[^{}]*\}\}/;
const EXTERNAL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

type RawPoint = { line?: number; column?: number; offset?: number };

/** The parts of mdast nodes this module reads, without importing `@types/mdast`. */
type MarkdownNode = {
  type: string;
  value?: string | null;
  url?: string | null;
  title?: string | null;
  alt?: string | null;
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

/** The point `index` characters into a text node that starts at `start`. */
function pointWithin(start: RawPoint, text: string, index: number): Point {
  let line = start.line ?? 1;
  let column = start.column ?? 1;
  let offset = start.offset ?? 0;
  for (let cursor = 0; cursor < index; cursor += 1) {
    if (text[cursor] === '\n') {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
    offset += 1;
  }
  return { line, column, offset };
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

function includeEdges(unit: Unit, node: MarkdownNode, context: Context): Edge[] {
  const value = node.value ?? '';
  const start = node.position?.start;
  if (value.length === 0 || !start) {
    return [];
  }

  const edges: Edge[] = [];
  for (const match of value.matchAll(INCLUDE_PATTERN)) {
    const raw = match[0] ?? '';
    const id = (match[1] ?? '').trim();
    if (id.length === 0) {
      throw new GraphError(`${unit.path}: empty include directive`);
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
    const index = match.index ?? 0;
    edges.push({
      from: unit.id,
      to: target.id,
      kind: 'include',
      origin: unit.path,
      span: {
        start: pointWithin(start, value, index),
        end: pointWithin(start, value, index + raw.length),
      },
      raw,
    });
  }
  return edges;
}

function linkEdge(unit: Unit, node: MarkdownNode, context: Context): Edge | undefined {
  const url = (node.url ?? '').trim();
  if (url.length === 0 || url.startsWith('#')) {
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
  const edges: Edge[] = [];
  walk(tree, (node) => {
    if (node.type === 'text') {
      edges.push(...includeEdges(unit, node, context));
    } else if (node.type === 'link') {
      const edge = linkEdge(unit, node, context);
      if (edge) {
        edges.push(edge);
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
      const raw = inlineText(node);
      // Generated copies and template syntax are not authored prose.
      if (PLACEHOLDER_PATTERN.test(raw)) {
        return;
      }
      const text = normalizeProse(raw);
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
  detectDuplicateProse(project, trees);

  return { project, edges };
}
