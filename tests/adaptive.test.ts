import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { analyze, type Edge, type Graph } from '../tools/graph.ts';
import { render, type Output } from '../tools/render.ts';
import { load, type Project } from '../tools/source.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SCHEMA = join(ROOT, 'openspec/schemas/superspec');

/**
 * RFC acceptance test id → ids of the units whose delivered text owns its rules,
 * as the delta specs of `adaptive-superspec` name them. A unit that does not exist
 * yet is checked by the tests of the task that creates it.
 */
export const ACCEPTANCE: Record<string, string[]> = {
  A1: ['owner-boundary'],
  A2: ['brainstorm-feasibility'],
  A3: ['brainstorm-outcome'],
  A4: ['brainstorm-feasibility'],
  A5: ['project-guidance'],
  A6: ['project-guidance'],
  A7: ['work-decisions'],
  A8: ['delegation-test'],
  A9: ['apply-executor-instructions', 'verify-checks'],
  A10: ['ship-monitor', 'verification-evidence'],
  A11: ['ship-project-checks'],
  A12: ['plan-tasks-only'],
  A13: ['reviewer'],
  A14: ['brainstorm-outcome'],
  A15: ['(built folder)'],
  A16: ['verify-checks', 'verify-fallback'],
};

type Built = { project: Project; graph: Graph; output: Output };

let built: Built | undefined;

before(() => {
  const project = load(ROOT);
  const graph = analyze(project);
  built = { project, graph, output: render(graph) };
});

function state(): Built {
  assert.ok(built, 'rendering did not run');
  return built;
}

/** The delivered body of a unit, links rebased and includes expanded, as the build renders it. */
export function body(id: string): string {
  const text = state().output.bodies.get(id);
  assert.ok(text !== undefined, `no rendered body for unit ${id}`);
  return text;
}

/** The delivered link from one unit to another, attributed through includes. */
export function readTo(from: string, to: string): Edge | undefined {
  return state().output.reads.find((read) => read.from === from && read.to === to);
}

/** Collapse whitespace so a sentence can be asserted across line wraps. */
export function prose(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

test('A15 installed schema holds only Markdown and the manifest', async () => {
  const files: string[] = [];
  for (const entry of await readdir(SCHEMA, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) {
      files.push(relative(SCHEMA, join(entry.parentPath, entry.name)));
    }
  }
  assert.ok(files.length > 0, 'the schema folder is empty');
  const foreign = files.filter((file) => !file.endsWith('.md') && file !== 'schema.yaml');
  assert.deepEqual(foreign, []);
});

test('A15 no delivered unit runs a file of the schema folder', async () => {
  const pattern = /(?:run|execute|node|bash|sh)\s+`?openspec\/schemas\/superspec\//;
  const offenders: string[] = [];
  for (const [id, text] of state().output.bodies) {
    if (pattern.test(text)) {
      offenders.push(id);
    }
  }
  for (const entry of await readdir(SCHEMA, { recursive: true, withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.md') && pattern.test(await readFile(join(entry.parentPath, entry.name), 'utf8'))) {
      offenders.push(entry.name);
    }
  }
  assert.deepEqual(offenders, []);
});
