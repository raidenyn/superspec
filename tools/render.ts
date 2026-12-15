import { posix } from 'node:path';

import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';
import { stringify } from 'yaml';

import type { Edge, Graph } from './graph.ts';
import { ALLOWED_DEPENDENCIES, SCHEMA_DIR, SCHEMA_MANIFEST } from './graph.ts';
import type { Kind, Project, Unit } from './source.ts';
import { DOC_TREES } from './source.ts';

/** Where an emitted unit is delivered. */
export type OutputDestination =
  /** An instruction body embedded in the generated manifest. */
  | { kind: 'manifest'; path: string; key: string }
  /** A standalone Markdown file under the repository root. */
  | { kind: 'file'; path: string };

/**
 * The in-memory delivery of a project. `files` holds the exact text of every
 * owned output keyed by repository-relative path; `bodies` holds the
 * include-expanded body of every unit keyed by unit ID. Instruction bodies use
 * repository-root links; template bodies use the links a template has once
 * copied into an arbitrary change directory. `reads` holds the content reads of
 * expanded bodies, attributed to the delivered unit that contains them and
 * keeping the source `origin` of the fragment that authored the reference.
 * `destinations` holds where each emitted unit is delivered.
 */
export type Output = {
  files: Map<string, string>;
  bodies: Map<string, string>;
  reads: Edge[];
  destinations: Map<string, OutputDestination>;
};

export class RenderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RenderError';
  }
}

/** Generated schema and reserved documentation trees are the only owned trees. */
const DOC_PREFIX = 'docs/';
const DOC_SOURCE = new RegExp(`^docs/(?:${DOC_TREES.join('|')})/.+`);
const ENTRYPOINT_PREFIX = 'entrypoints/';

const TYPE_DIRS: Partial<Record<Kind, string>> = {
  rule: 'rules',
  procedure: 'procedures',
  reference: 'references',
};

/** A template is copied into an arbitrary change directory before it is used. */
const COPIED_TEMPLATE_DIR = 'openspec/changes/change';

function copiedTemplateMode(unit: Unit): Mode {
  return { kind: 'file', path: `${COPIED_TEMPLATE_DIR}/${unit.id}` };
}

type Mode = { kind: 'cli' } | { kind: 'file'; path: string };

type Context = {
  project: Project;
  /** Edges authored by each unit, ordered by their position in the body. */
  edges: Map<string, Edge[]>;
};

function byPosition(left: Edge, right: Edge): number {
  return left.span.start.offset - right.span.start.offset;
}

function createContext(project: Project, graph: Graph): Context {
  const edges = new Map<string, Edge[]>();
  for (const edge of graph.edges) {
    const list = edges.get(edge.from) ?? [];
    list.push(edge);
    edges.set(edge.from, list);
  }
  for (const [id, list] of edges) {
    list.sort(byPosition);
    assertDisjoint(project.units.get(id), list);
  }
  return { project, edges };
}

/**
 * Includes and links are substituted by source span, so they must not nest.
 * The graph accepts an include directive inside a link label; refuse it here
 * rather than leaking directive text or a duplicate destination.
 */
function assertDisjoint(unit: Unit | undefined, edges: Edge[]): void {
  let previous: Edge | undefined;
  for (const edge of edges) {
    if (previous && edge.span.start.offset < previous.span.end.offset) {
      throw new RenderError(
        `${unit?.path ?? edge.origin}: reference ${JSON.stringify(edge.raw)} overlaps ${JSON.stringify(previous.raw)}; includes and links must not nest`,
      );
    }
    previous = edge;
  }
}

/** Trim trailing blank lines and end a non-empty body with exactly one newline. */
function normalize(text: string): string {
  const trimmed = text.replace(/\n+$/, '');
  return trimmed.length === 0 ? '' : `${trimmed}\n`;
}

/** Where a unit lives when it is delivered as its own Markdown file. */
function emittedPath(unit: Unit): string {
  const directory = TYPE_DIRS[unit.type];
  if (directory !== undefined) {
    return `${SCHEMA_DIR}/${directory}/${posix.basename(unit.path)}`;
  }
  if (unit.type === 'template') {
    return `${SCHEMA_DIR}/templates/${unit.id}`;
  }
  if (unit.type === 'doc') {
    if (!DOC_SOURCE.test(unit.path)) {
      throw new RenderError(
        `${unit.path}: documentation sources must live under docs/{${DOC_TREES.join(',')}}/`,
      );
    }
    return `${DOC_PREFIX}${unit.path.slice(DOC_PREFIX.length)}`;
  }
  if (unit.type === 'instruction' && unit.path.startsWith(ENTRYPOINT_PREFIX)) {
    return `${SCHEMA_DIR}/${unit.path}`;
  }
  throw new RenderError(
    `${unit.path}: the ${unit.type} "${unit.id}" has no standalone delivery path`,
  );
}

/** The manifest slot of a workflow-bound instruction. */
function manifestDestination(project: Project, id: string): OutputDestination | undefined {
  if (id === project.workflow.apply.instruction.id) {
    return { kind: 'manifest', path: SCHEMA_MANIFEST, key: 'apply:' };
  }
  const artifact = project.workflow.artifacts.find((candidate) => candidate.instruction.id === id);
  if (artifact) {
    return {
      kind: 'manifest',
      path: SCHEMA_MANIFEST,
      key: `artifacts[id=${artifact.id}].instruction`,
    };
  }
  return undefined;
}

/** The parts of a parsed Markdown node this module reads. */
type LabelNode = {
  type: string;
  children?: LabelNode[];
  position?: {
    start?: { offset?: number };
    end?: { offset?: number };
  };
};

function findLink(node: LabelNode): LabelNode | undefined {
  if (node.type === 'link') {
    return node;
  }
  for (const child of node.children ?? []) {
    const found = findLink(child);
    if (found) {
      return found;
    }
  }
  return undefined;
}

/**
 * The link text of an authored inline link, taken from the parsed node's child
 * spans so nested brackets, escapes and inline code stay intact. A regular
 * expression would stop at the first `]`.
 */
function linkLabel(raw: string): string {
  const tree = fromMarkdown(raw, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  }) as unknown as LabelNode;
  const link = findLink(tree);
  if (!link) {
    throw new RenderError(`cannot read the link text of ${JSON.stringify(raw)}; use an inline link`);
  }
  const children = link.children ?? [];
  if (children.length === 0) {
    return '';
  }
  const start = children[0]?.position?.start?.offset;
  const end = children[children.length - 1]?.position?.end?.offset;
  if (start === undefined || end === undefined) {
    throw new RenderError(
      `cannot read the link text of ${JSON.stringify(raw)}; the link has no source position`,
    );
  }
  return raw.slice(start, end);
}

/** Render a target path for the delivery mode of the file it is written into. */
function destinationUrl(mode: Mode, target: string, anchor?: string): string {
  let url: string;
  if (mode.kind === 'cli') {
    url = target;
  } else {
    url = posix.relative(posix.dirname(mode.path), target);
    if (url.length === 0) {
      url = posix.basename(target);
    }
  }
  return anchor === undefined || anchor.length === 0 ? url : `${url}#${anchor}`;
}

function renderLink(project: Project, edge: Edge, mode: Mode, container: Unit): string {
  const label = linkLabel(edge.raw);

  if (edge.kind === 'handoff') {
    const destination = edge.destination;
    if (!destination) {
      throw new RenderError(`${edge.origin}: handoff "${edge.raw}" has no destination`);
    }
    if (destination.kind === 'cli') {
      return `${label} (\`${destination.command}\`)`;
    }
    // A template is copied into an arbitrary change directory
    // (openspec/changes/<change>/<artifact>.md), so its handoffs are relative
    // to that copy rather than to the installed template file.
    const handoffMode = container.type === 'template' ? copiedTemplateMode(container) : mode;
    const url = destinationUrl(handoffMode, destination.path, edge.anchor);
    if (destination.kind === 'manifest') {
      return `[${label}](${url} "${destination.key}")`;
    }
    return `[${label}](${url})`;
  }

  const target = project.units.get(edge.to);
  if (!target) {
    throw new RenderError(`${edge.origin}: link "${edge.raw}" targets the unknown unit "${edge.to}"`);
  }
  const url = destinationUrl(mode, emittedPath(target), edge.anchor);
  return `[${label}](${url})`;
}

/**
 * Expand one unit's body for the delivery mode of the file that will contain
 * it. Includes are replaced recursively; every content read is checked against
 * the type of the delivered unit and recorded with its authored origin.
 */
function expandUnit(
  context: Context,
  id: string,
  mode: Mode,
  container: Unit,
  stack: readonly string[],
  reads: Edge[],
): string {
  const unit = context.project.units.get(id);
  if (!unit) {
    throw new RenderError(`unknown unit "${id}"`);
  }
  if (stack.includes(id)) {
    throw new RenderError(`cycle after expansion: ${[...stack, id].join(' -> ')}`);
  }

  let out = '';
  let cursor = 0;
  for (const edge of context.edges.get(id) ?? []) {
    out += unit.body.slice(cursor, edge.span.start.offset);

    if (edge.kind === 'include') {
      const included = expandUnit(context, edge.to, mode, container, [...stack, id], reads);
      out += included.replace(/\n+$/, '');
    } else {
      if (edge.kind === 'required' || edge.kind === 'conditional') {
        const target = context.project.units.get(edge.to);
        if (!target) {
          throw new RenderError(`${edge.origin}: read of the unknown unit "${edge.to}"`);
        }
        if (!ALLOWED_DEPENDENCIES[container.type].has(target.type)) {
          throw new RenderError(
            `${container.path}: after expansion the ${container.type} reads a ${target.type} "${target.id}" (${edge.origin}: ${edge.raw})`,
          );
        }
        reads.push({ ...edge, from: container.id });
      }
      out += renderLink(context.project, edge, mode, container);
    }

    cursor = edge.span.end.offset;
  }
  out += unit.body.slice(cursor);
  return out;
}

/** Reject a cycle introduced by content edges of expanded bodies. */
function detectExpandedCycles(reads: Edge[]): void {
  const adjacency = new Map<string, string[]>();
  for (const read of reads) {
    const next = adjacency.get(read.from) ?? [];
    next.push(read.to);
    adjacency.set(read.from, next);
  }

  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];
  const visit = (id: string): void => {
    state.set(id, 'visiting');
    stack.push(id);
    for (const next of adjacency.get(id) ?? []) {
      if (state.get(next) === 'visiting') {
        const start = stack.lastIndexOf(next);
        throw new RenderError(`cycle after expansion: ${[...stack.slice(start), next].join(' -> ')}`);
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

/** Reject two emitted units that would be written to the same file. */
function detectPathCollisions(project: Project, destinations: Map<string, OutputDestination>): void {
  const owners = new Map<string, Unit>();
  for (const [id, destination] of destinations) {
    if (destination.kind !== 'file') {
      continue;
    }
    const unit = project.units.get(id);
    if (!unit) {
      throw new RenderError(`unknown emitted unit "${id}"`);
    }
    const owner = owners.get(destination.path);
    if (owner) {
      throw new RenderError(
        `${destination.path} is emitted by both ${owner.path} and ${unit.path}`,
      );
    }
    owners.set(destination.path, unit);
  }
}

function assertOwnedPath(path: string): void {
  const owned =
    path.startsWith(`${SCHEMA_DIR}/`) ||
    DOC_TREES.some((tree) => path.startsWith(`docs/${tree}/`));
  if (!owned) {
    throw new RenderError(
      `${path}: the build only writes the generated schema and reserved documentation trees`,
    );
  }
  if (posix.isAbsolute(path) || path.split('/').includes('..')) {
    throw new RenderError(`${path}: the build only writes inside the repository`);
  }
}

function serializeManifest(project: Project, bodies: Map<string, string>): string {
  const body = (id: string): string => {
    const text = bodies.get(id);
    if (text === undefined) {
      throw new RenderError(`${id}: the manifest instruction was not rendered`);
    }
    return text;
  };

  const document = {
    name: project.workflow.name,
    version: project.workflow.version,
    description: project.workflow.description,
    artifacts: project.workflow.artifacts.map((artifact) => ({
      id: artifact.id,
      generates: artifact.generates,
      description: artifact.description,
      requires: [...artifact.requires],
      template: artifact.template.name,
      instruction: body(artifact.instruction.id),
    })),
    apply: {
      requires: [...project.workflow.apply.requires],
      tracks: project.workflow.apply.tracks,
      instruction: body(project.workflow.apply.instruction.id),
    },
  };

  return stringify(document, { lineWidth: 0, blockQuote: 'literal' });
}

/**
 * Compose the delivered schema and documentation in memory. Instructions are
 * embedded in the manifest, templates keep their artifact filenames, runtime
 * Markdown keeps its type directory and docs stay under `docs/`. Only units a
 * delivered file can reach are emitted; inclusion-only fragments are copied
 * into their callers and no file of their own.
 */
export function render(graph: Graph): Output {
  const { project } = graph;
  const context = createContext(project, graph);

  // Expanded body of every unit. Instructions use repository-root links for
  // the manifest; templates use the links they have once copied into a change
  // directory. Both feed the budget measurements.
  const bodies = new Map<string, string>();
  for (const unit of project.units.values()) {
    const reads: Edge[] = [];
    const bodyMode: Mode = unit.type === 'template' ? copiedTemplateMode(unit) : { kind: 'cli' };
    bodies.set(unit.id, normalize(expandUnit(context, unit.id, bodyMode, unit, [], reads)));
  }

  const destinations = new Map<string, OutputDestination>();
  const seed = (id: string, destination: OutputDestination): void => {
    destinations.set(id, destination);
  };

  for (const artifact of project.workflow.artifacts) {
    const instruction = manifestDestination(project, artifact.instruction.id);
    if (!instruction) {
      throw new RenderError(`${artifact.instruction.id}: no manifest destination`);
    }
    seed(artifact.instruction.id, instruction);
    seed(artifact.template.id, { kind: 'file', path: emittedPath(unitOf(project, artifact.template.id)) });
  }
  const command = manifestDestination(project, project.workflow.apply.instruction.id);
  if (!command) {
    throw new RenderError(`${project.workflow.apply.instruction.id}: no manifest destination`);
  }
  seed(project.workflow.apply.instruction.id, command);

  for (const unit of project.units.values()) {
    if (unit.type === 'doc' || unit.path.startsWith(ENTRYPOINT_PREFIX)) {
      seed(unit.id, { kind: 'file', path: emittedPath(unit) });
    }
  }

  const rendered = new Map<string, string>();
  const reads: Edge[] = [];
  const queue = [...destinations.keys()];
  while (queue.length > 0) {
    const id = queue.shift();
    if (id === undefined) {
      break;
    }
    const destination = destinations.get(id);
    const unit = project.units.get(id);
    if (!destination || !unit) {
      throw new RenderError(`unknown emitted unit "${id}"`);
    }
    const mode: Mode =
      destination.kind === 'manifest' ? { kind: 'cli' } : { kind: 'file', path: destination.path };
    const expanded: Edge[] = [];
    rendered.set(id, normalize(expandUnit(context, id, mode, unit, [], expanded)));
    reads.push(...expanded);

    for (const read of expanded) {
      if (destinations.has(read.to)) {
        continue;
      }
      const target = project.units.get(read.to);
      if (!target) {
        throw new RenderError(`${read.origin}: read of the unknown unit "${read.to}"`);
      }
      destinations.set(target.id, { kind: 'file', path: emittedPath(target) });
      queue.push(target.id);
    }
  }

  detectExpandedCycles(reads);
  detectPathCollisions(project, destinations);

  const files = new Map<string, string>();
  files.set(SCHEMA_MANIFEST, serializeManifest(project, bodies));
  for (const [id, destination] of destinations) {
    if (destination.kind !== 'file') {
      continue;
    }
    const text = rendered.get(id);
    if (text === undefined) {
      throw new RenderError(`${id}: the emitted file was not rendered`);
    }
    files.set(destination.path, text);
  }

  for (const path of files.keys()) {
    assertOwnedPath(path);
  }
  const sorted = new Map([...files].sort(([left], [right]) => left.localeCompare(right)));
  return { files: sorted, bodies, reads, destinations };
}

function unitOf(project: Project, id: string): Unit {
  const unit = project.units.get(id);
  if (!unit) {
    throw new RenderError(`unknown unit "${id}"`);
  }
  return unit;
}
