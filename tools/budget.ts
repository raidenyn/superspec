import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Graph } from './graph.ts';
import type { Output } from './render.ts';
import type { Unit } from './source.ts';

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

export type Contributor = {
  /** Unit ID, or the root README for hand-authored prose. */
  id: string;
  /** Contribution to the metric; words, lines or hops depending on the metric. */
  weight: number;
};

/** One measured budget. A report fails when `actual > limit`. */
export type Report = {
  id: string;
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

/** README report ID, unique because unit IDs never contain a slash. */
export const README_ID = 'README.md';

/** Count nonempty whitespace-separated tokens of delivered Markdown. */
export function words(text: string): number {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

/** Count physical lines, ignoring only the newline that terminates the last line. */
export function lines(text: string): number {
  const trimmed = text.replace(/\r?\n$/, '');
  return trimmed.length === 0 ? 0 : trimmed.split(/\r?\n/).length;
}

/** The expanded body the renderer delivered, or the authored body as a fallback. */
function renderedBody(output: Output, unit: Unit): string {
  return output.bodies.get(unit.id) ?? unit.body;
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
  const result =
    own > 0 ? [{ id, weight: own }, ...contributions] : contributions;
  memo.set(id, result);
  return result.map((contributor) => ({ ...contributor }));
}

/** Read the hand-authored root README, if the project has one. */
function readme(root: string): string | undefined {
  try {
    return readFileSync(join(root, README_ID), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }
}

/** Instruction ID to bound template ID for every artifact in the workflow. */
function boundTemplates(graph: Graph): Map<string, string> {
  const templates = new Map<string, string>();
  for (const artifact of graph.project.workflow.artifacts) {
    templates.set(artifact.instruction.id, artifact.template.id);
  }
  return templates;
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
 * Measure every authored and delivered body, each instruction/template pair and
 * every step, external entry and conditional target against the published
 * budgets. Historical plans, OpenSpec change history, tooling, tests and proofs
 * are never measured; the hand-authored root README is. Reporting does not gate
 * and never mutates the graph or the rendered output.
 */
export function measure(graph: Graph, output: Output): Report[] {
  const reports: Report[] = [];
  const add = (report: Omit<Report, 'excess'>): void => {
    reports.push({ ...report, excess: Math.max(0, report.actual - report.limit) });
  };
  const contributionMemo = new Map<string, Contributor[]>();
  const { project } = graph;
  const templates = boundTemplates(graph);

  for (const unit of project.units.values()) {
    const sourceWords = words(unit.body);
    const sourceLines = lines(unit.body);
    const body = renderedBody(output, unit);
    const renderedWords = words(body);
    const renderedLines = lines(body);

    add({
      id: unit.id,
      metric: 'source-words',
      actual: sourceWords,
      limit: LIMITS.bodyWords,
      contributors: sourceWords > 0 ? [{ id: unit.id, weight: sourceWords }] : [],
    });
    add({
      id: unit.id,
      metric: 'source-lines',
      actual: sourceLines,
      limit: LIMITS.bodyLines,
      contributors: [{ id: unit.id, weight: sourceLines }],
    });
    add({
      id: unit.id,
      metric: 'rendered-words',
      actual: renderedWords,
      limit: LIMITS.bodyWords,
      contributors: renderedContributors(graph, output, unit.id, contributionMemo),
    });
    add({
      id: unit.id,
      metric: 'rendered-lines',
      actual: renderedLines,
      limit: LIMITS.bodyLines,
      contributors: [{ id: unit.id, weight: renderedLines }],
    });
  }

  const handAuthored = readme(project.root);
  if (handAuthored !== undefined) {
    const count = words(handAuthored);
    add({
      id: README_ID,
      metric: 'source-words',
      actual: count,
      limit: LIMITS.bodyWords,
      contributors: count > 0 ? [{ id: README_ID, weight: count }] : [],
    });
    const physical = lines(handAuthored);
    add({
      id: README_ID,
      metric: 'source-lines',
      actual: physical,
      limit: LIMITS.bodyLines,
      contributors: [{ id: README_ID, weight: physical }],
    });
  }

  for (const artifact of project.workflow.artifacts) {
    const instruction = project.units.get(artifact.instruction.id);
    const template = project.units.get(artifact.template.id);
    if (!instruction || !template) {
      continue;
    }
    const instructionWords = words(renderedBody(output, instruction));
    const templateWords = words(renderedBody(output, template));
    add({
      id: artifact.id,
      metric: 'pair-words',
      actual: instructionWords + templateWords,
      limit: LIMITS.pairWords,
      contributors: [
        { id: instruction.id, weight: instructionWords },
        { id: template.id, weight: templateWords },
      ],
    });
  }

  const conditionalTargets = new Set<string>();
  for (const edge of [...graph.edges, ...output.reads]) {
    if (edge.kind === 'conditional') {
      conditionalTargets.add(edge.to);
    }
  }

  const unitIds = new Set<string>();
  for (const id of project.roots) {
    if (project.units.get(id)?.type === 'instruction') {
      unitIds.add(id);
    }
  }
  for (const id of conditionalTargets) {
    unitIds.add(id);
  }

  const required = requiredAdjacency(output);
  const hopsMemo = new Map<string, string[]>();

  for (const id of [...unitIds].sort()) {
    const unit = project.units.get(id);
    if (!unit) {
      continue;
    }

    const contributors: Contributor[] = [
      { id, weight: words(renderedBody(output, unit)) },
    ];
    const templateId = templates.get(id);
    const template = templateId === undefined ? undefined : project.units.get(templateId);
    if (templateId !== undefined && template) {
      contributors.push({ id: template.id, weight: words(renderedBody(output, template)) });
    }
    for (const requiredId of requiredTree(id, required)) {
      const requiredUnit = project.units.get(requiredId);
      if (requiredUnit) {
        contributors.push({
          id: requiredId,
          weight: words(renderedBody(output, requiredUnit)),
        });
      }
    }
    add({
      id,
      metric: 'unit-words',
      actual: contributors.reduce((total, contributor) => total + contributor.weight, 0),
      limit: LIMITS.unitWords,
      contributors,
    });

    const path = [id, ...longestPath(id, required, hopsMemo)];
    add({
      id,
      metric: 'unit-hops',
      actual: path.length - 1,
      limit: LIMITS.unitHops,
      contributors: path.map((step) => ({ id: step, weight: 1 })),
    });
  }

  return reports.sort(
    (left, right) =>
      left.id.localeCompare(right.id) || left.metric.localeCompare(right.metric),
  );
}
