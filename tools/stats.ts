import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { words } from './budget.ts';
import type { Graph } from './graph.ts';
import { analyze } from './graph.ts';
import type { Output } from './render.ts';
import { render } from './render.ts';
import { load } from './source.ts';

/** Reachable context of one delivered root. */
export type ReachRoot = {
  id: string;
  words: number;
  /** Distinct unit IDs counted for this root, including its bound template. */
  units: string[];
};

/** Reachable context per root and overall. */
export type Reach = {
  roots: ReachRoot[];
  /** Every distinct unit ID counted from any root. */
  units: string[];
  total: number;
};

export class StatsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StatsError';
  }
}

/** Follow the required and conditional reads of every delivered unit. */
function adjacency(output: Output): Map<string, string[]> {
  const edges = new Map<string, string[]>();
  for (const read of output.reads) {
    if (read.kind !== 'required' && read.kind !== 'conditional') {
      continue;
    }
    const next = edges.get(read.from) ?? [];
    if (!next.includes(read.to)) {
      next.push(read.to);
    }
    edges.set(read.from, next);
  }
  for (const next of edges.values()) {
    next.sort();
  }
  return edges;
}

/** Every template bound to each instruction; artifacts may share an instruction. */
function boundTemplates(graph: Graph): Map<string, string[]> {
  const templates = new Map<string, string[]>();
  for (const artifact of graph.project.workflow.artifacts) {
    const bound = templates.get(artifact.instruction.id) ?? [];
    if (!bound.includes(artifact.template.id)) {
      bound.push(artifact.template.id);
    }
    templates.set(artifact.instruction.id, bound);
  }
  return templates;
}

/** Words of the expanded body of `id`, or zero for an unknown unit. */
function bodyWords(graph: Graph, output: Output, id: string): number {
  const unit = graph.project.units.get(id);
  if (!unit) {
    return 0;
  }
  return words(output.bodies.get(id) ?? unit.body);
}

/**
 * Sum the reachable context of the rendered project. Each required or
 * conditional read of a delivered unit is followed; includes are already
 * expanded inside the bodies. A unit counts once per root and once overall, and
 * a root's bound template is included with the root. Reporting never gates.
 */
export function totals(graph: Graph, output: Output): Reach {
  const edges = adjacency(output);
  const templates = boundTemplates(graph);
  const roots: ReachRoot[] = [];

  const counted = new Set<string>();
  for (const id of graph.project.roots) {
    const units = new Set<string>();
    const queue = [id];
    while (queue.length > 0) {
      const current = queue.shift();
      if (current === undefined || units.has(current)) {
        continue;
      }
      if (!graph.project.units.has(current)) {
        continue;
      }
      units.add(current);
      for (const template of templates.get(current) ?? []) {
        if (graph.project.units.has(template)) {
          units.add(template);
        }
      }
      queue.push(...(edges.get(current) ?? []));
    }
    const sorted = [...units].sort();
    for (const unit of sorted) {
      counted.add(unit);
    }
    roots.push({
      id,
      words: sorted.reduce((total, unit) => total + bodyWords(graph, output, unit), 0),
      units: sorted,
    });
  }

  const units = [...counted].sort();
  return {
    roots,
    units,
    total: units.reduce((total, unit) => total + bodyWords(graph, output, unit), 0),
  };
}

/** Load, analyze and render `root`, then sum its reachable context. */
export function reach(root: string): Reach {
  const graph = analyze(load(root));
  return totals(graph, render(graph));
}

function parseArguments(argv: string[]): string | undefined {
  let root: string | undefined;
  for (const argument of argv) {
    if (argument.startsWith('-')) {
      throw new StatsError(`unknown argument "${argument}"`);
    }
    if (root !== undefined) {
      throw new StatsError(`unexpected argument "${argument}"`);
    }
    root = argument;
  }
  return root;
}

/**
 * Report the reachable context of `root` (default: the working directory) to
 * standard output. This command never fails on a budget violation; only an
 * unreadable project exits nonzero.
 */
export function main(argv: string[], root = process.cwd()): Reach {
  const argument = parseArguments(argv);
  const result = reach(resolve(root, argument ?? '.'));
  for (const entry of result.roots) {
    process.stdout.write(`${entry.id}: ${entry.words} words\n`);
  }
  process.stdout.write(`total: ${result.total} words\n`);
  return result;
}

const invoked = process.argv[1];
if (invoked !== undefined && resolve(invoked) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exitCode = 1;
  }
}
