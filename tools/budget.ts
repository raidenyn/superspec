import type { Graph } from './graph.ts';
import type { Output } from './render.ts';
import type { Project, Unit } from './source.ts';

/** The budget a report measures. Each metric uses the same pass rule: actual <= limit. */
export type Metric =
  /** Whitespace tokens of an authored body, without frontmatter. */
  | 'source-words'
  /** Physical lines of an authored body, without a phantom trailing line. */
  | 'source-lines'
  /** Whitespace tokens of an expanded, delivered body. */
  | 'rendered-words'
  /** Physical lines of an expanded, delivered body. */
  | 'rendered-lines'
  /** Instruction plus its bound template. */
  | 'pair-words'
  /** One step, external entry or conditional target with its required tree. */
  | 'unit-words'
  /** Longest chain of successive required edges in a unit. */
  | 'unit-hops';

/**
 * What a report measures. An artifact binding is one workflow step, so two
 * artifacts that share an instruction are measured independently. The readme
 * source keeps the hand-authored root README distinct from a legal template
 * whose ID is also `README.md`.
 */
export type ReportSource = 'unit' | 'artifact' | 'readme';

export type Contributor = {
  /** Unit ID, or the root README for hand-authored prose. */
  id: string;
  /** Contribution to the metric; words, lines or hops depending on the metric. */
  weight: number;
};

/** One measured budget. A report fails when `actual > limit`. */
export type Report = {
  id: string;
  source: ReportSource;
  metric: Metric;
  actual: number;
  limit: number;
  /** Amount by which `actual` exceeds `limit`; zero while the budget passes. */
  excess: number;
  contributors: Contributor[];
};

/** The published limits. Lines pass below 500, so the largest passing count is 499. */
export const LIMITS = {
  bodyWords: 500,
  bodyLines: 499,
  pairWords: 800,
  unitWords: 1500,
  unitHops: 2,
} as const;

/** Report identity of the hand-authored root README. */
export const README_REPORT_ID = 'README.md';

/** Count nonempty whitespace-separated tokens of delivered Markdown. */
export function words(text: string): number {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

/**
 * Count physical lines, ignoring only the newline that terminates the last
 * line. An empty string has no lines; a lone newline is one empty line.
 */
export function lines(text: string): number {
  if (text.length === 0) {
    return 0;
  }
  return text.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

/** The expanded body the renderer delivered, or the authored body as a fallback. */
function renderedBody(output: Output, unit: Unit): string {
  return output.bodies.get(unit.id) ?? unit.body;
}

/** Words of the expanded body of `id`, or zero for an unknown unit. */
function renderedWords(project: Project, output: Output, id: string): number {
  const unit = project.units.get(id);
  if (!unit) {
    return 0;
  }
  return words(renderedBody(output, unit));
}

/**
 * Attribute the words of an expanded body to the units that authored them.
 * Every inline include occurrence is counted again, and the residual words are
 * attributed to the container so the weights add up to the measured total.
 */
function renderedContributors(
  graph: Graph,
  output: Output,
  id: string,
  memo: Map<string, Contributor[]>,
): Contributor[] {
  const cached = memo.get(id);
  if (cached) {
    return cached.map((contributor) => ({ ...contributor }));
  }
  const unit = graph.project.units.get(id);
  if (!unit) {
    return [];
  }

  const includes = graph.edges
    .filter((edge) => edge.from === id && edge.kind === 'include')
    .sort((left, right) => left.span.start.offset - right.span.start.offset);

  const contributions: Contributor[] = [];
  let included = 0;
  for (const edge of includes) {
    for (const contributor of renderedContributors(graph, output, edge.to, memo)) {
      contributions.push({ ...contributor });
      included += contributor.weight;
    }
  }

  const own = words(renderedBody(output, unit)) - included;
  const result = own > 0 ? [{ id, weight: own }, ...contributions] : contributions;
  memo.set(id, result);
  return result.map((contributor) => ({ ...contributor }));
}

/** One measured workflow step: an artifact binding, entry point or conditional target. */
type UnitBinding = {
  source: Exclude<ReportSource, 'readme'>;
  id: string;
  instructionId: string;
  templateId: string | undefined;
};

/**
 * Every unit budget to measure. A shared instruction is measured once per
 * artifact binding with that artifact's template; it is never collapsed to one
 * arbitrary binding. The apply command, external entry points and conditional
 * targets have no template of their own.
 */
function unitBindings(graph: Graph): UnitBinding[] {
  const { project } = graph;
  const bindings = new Map<string, UnitBinding>();
  const add = (binding: UnitBinding): void => {
    const key = `${binding.source}:${binding.id}`;
    if (!bindings.has(key)) {
      bindings.set(key, binding);
    }
  };

  const artifactInstructions = new Set<string>();
  for (const artifact of project.workflow.artifacts) {
    artifactInstructions.add(artifact.instruction.id);
    add({
      source: 'artifact',
      id: artifact.id,
      instructionId: artifact.instruction.id,
      templateId: artifact.template.id,
    });
  }

  const apply = project.workflow.apply.instruction.id;
  add({ source: 'unit', id: apply, instructionId: apply, templateId: undefined });
  for (const root of project.roots) {
    const unit = project.units.get(root);
    if (unit?.type !== 'instruction' || artifactInstructions.has(root)) {
      continue;
    }
    add({ source: 'unit', id: root, instructionId: root, templateId: undefined });
  }

  const conditionalTargets = new Set<string>();
  for (const edge of graph.edges) {
    if (edge.kind === 'conditional') {
      conditionalTargets.add(edge.to);
    }
  }
  for (const id of conditionalTargets) {
    add({ source: 'unit', id, instructionId: id, templateId: undefined });
  }

  return [...bindings.values()].sort(
    (left, right) =>
      left.id.localeCompare(right.id) || left.source.localeCompare(right.source),
  );
}

/**
 * Required edges after include expansion. Effective reads are attributed to the
 * delivered container, so an included fragment's required link becomes a hop of
 * its caller. Shared targets appear once per caller.
 */
function requiredAdjacency(output: Output): Map<string, string[]> {
  const adjacency = new Map<string, string[]>();
  for (const read of output.reads) {
    if (read.kind !== 'required') {
      continue;
    }
    const next = adjacency.get(read.from) ?? [];
    if (!next.includes(read.to)) {
      next.push(read.to);
    }
    adjacency.set(read.from, next);
  }
  for (const next of adjacency.values()) {
    next.sort();
  }
  return adjacency;
}

/** Distinct required descendants of `root`, excluding the root body itself. */
function requiredTree(root: string, adjacency: Map<string, string[]>): string[] {
  const seen = new Set<string>();
  const queue = [root];
  while (queue.length > 0) {
    const id = queue.shift();
    if (id === undefined) {
      break;
    }
    for (const next of adjacency.get(id) ?? []) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return [...seen].sort();
}

/** The longest chain of successive required edges from `root`. */
function longestPath(
  root: string,
  adjacency: Map<string, string[]>,
  memo: Map<string, string[]>,
): string[] {
  const cached = memo.get(root);
  if (cached) {
    return cached;
  }
  let best: string[] = [];
  for (const next of adjacency.get(root) ?? []) {
    const candidate = [next, ...longestPath(next, adjacency, memo)];
    if (candidate.length > best.length) {
      best = candidate;
    }
  }
  memo.set(root, best);
  return best;
}

/**
 * Measure every authored and delivered body, each artifact instruction/template
 * pair and every step, external entry and conditional target against the
 * published budgets. Historical plans, OpenSpec change history, tooling, tests
 * and proofs are never measured; the hand-authored root README captured by the
 * source loader is. Reporting does not gate and never mutates the graph, the
 * rendered output or the project.
 */
export function measure(graph: Graph, output: Output): Report[] {
  const reports: Report[] = [];
  const add = (report: Omit<Report, 'excess'>): void => {
    reports.push({ ...report, excess: Math.max(0, report.actual - report.limit) });
  };
  const contributionMemo = new Map<string, Contributor[]>();
  const { project } = graph;

  for (const unit of project.units.values()) {
    const sourceWords = words(unit.body);
    const sourceLines = lines(unit.body);
    const body = renderedBody(output, unit);
    const outputWords = words(body);
    const outputLines = lines(body);

    add({
      id: unit.id,
      source: 'unit',
      metric: 'source-words',
      actual: sourceWords,
      limit: LIMITS.bodyWords,
      contributors: sourceWords > 0 ? [{ id: unit.id, weight: sourceWords }] : [],
    });
    add({
      id: unit.id,
      source: 'unit',
      metric: 'source-lines',
      actual: sourceLines,
      limit: LIMITS.bodyLines,
      contributors: [{ id: unit.id, weight: sourceLines }],
    });
    add({
      id: unit.id,
      source: 'unit',
      metric: 'rendered-words',
      actual: outputWords,
      limit: LIMITS.bodyWords,
      contributors: renderedContributors(graph, output, unit.id, contributionMemo),
    });
    add({
      id: unit.id,
      source: 'unit',
      metric: 'rendered-lines',
      actual: outputLines,
      limit: LIMITS.bodyLines,
      contributors: [{ id: unit.id, weight: outputLines }],
    });
  }

  const handAuthored = project.readme;
  if (handAuthored !== undefined) {
    const count = words(handAuthored);
    add({
      id: README_REPORT_ID,
      source: 'readme',
      metric: 'source-words',
      actual: count,
      limit: LIMITS.bodyWords,
      contributors: count > 0 ? [{ id: README_REPORT_ID, weight: count }] : [],
    });
    const physical = lines(handAuthored);
    add({
      id: README_REPORT_ID,
      source: 'readme',
      metric: 'source-lines',
      actual: physical,
      limit: LIMITS.bodyLines,
      contributors: [{ id: README_REPORT_ID, weight: physical }],
    });
  }

  for (const artifact of project.workflow.artifacts) {
    const instructionWords = renderedWords(project, output, artifact.instruction.id);
    const templateWords = renderedWords(project, output, artifact.template.id);
    add({
      id: artifact.id,
      source: 'artifact',
      metric: 'pair-words',
      actual: instructionWords + templateWords,
      limit: LIMITS.pairWords,
      contributors: [
        { id: artifact.instruction.id, weight: instructionWords },
        { id: artifact.template.id, weight: templateWords },
      ],
    });
  }

  const required = requiredAdjacency(output);
  const hopsMemo = new Map<string, string[]>();

  for (const binding of unitBindings(graph)) {
    const instruction = project.units.get(binding.instructionId);
    if (!instruction) {
      continue;
    }

    const contributors: Contributor[] = [
      { id: instruction.id, weight: words(renderedBody(output, instruction)) },
    ];
    if (binding.templateId !== undefined) {
      const template = project.units.get(binding.templateId);
      if (template) {
        contributors.push({ id: template.id, weight: words(renderedBody(output, template)) });
      }
    }
    for (const requiredId of requiredTree(instruction.id, required)) {
      contributors.push({
        id: requiredId,
        weight: renderedWords(project, output, requiredId),
      });
    }
    add({
      id: binding.id,
      source: binding.source,
      metric: 'unit-words',
      actual: contributors.reduce((total, contributor) => total + contributor.weight, 0),
      limit: LIMITS.unitWords,
      contributors,
    });

    const path = [instruction.id, ...longestPath(instruction.id, required, hopsMemo)];
    add({
      id: binding.id,
      source: binding.source,
      metric: 'unit-hops',
      actual: path.length - 1,
      limit: LIMITS.unitHops,
      contributors: [
        { id: instruction.id, weight: 0 },
        ...path.slice(1).map((step) => ({ id: step, weight: 1 })),
      ],
    });
  }

  return reports.sort(
    (left, right) =>
      left.id.localeCompare(right.id) ||
      left.source.localeCompare(right.source) ||
      left.metric.localeCompare(right.metric),
  );
}
