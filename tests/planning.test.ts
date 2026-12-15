import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { parse } from 'yaml';

import { measure } from '../tools/budget.ts';
import { analyze, type Edge, type Graph } from '../tools/graph.ts';
import { render, type Output } from '../tools/render.ts';
import { load, type Project } from '../tools/source.ts';

const SRC = fileURLToPath(new URL('../src', import.meta.url));
const STANDINS = fileURLToPath(new URL('./fixtures/migration/src', import.meta.url));
const SCHEMA = 'openspec/schemas/superspec';
const MANIFEST = `${SCHEMA}/schema.yaml`;
const TEMPLATES = `${SCHEMA}/templates`;

const PLANNING = ['brainstorm', 'proposal', 'design', 'specs', 'tasks', 'plan'] as const;
const POST_BRAINSTORM = ['proposal', 'design', 'specs', 'tasks', 'plan'] as const;

type Staged = {
  root: string;
  project: Project;
  graph: Graph;
  output: Output;
};

let staged: Staged | undefined;

/** Copy every file under `source` into `destination`, making parent directories. */
async function copyTree(source: string, destination: string): Promise<void> {
  for (const entry of await readdir(source, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) {
      continue;
    }
    const from = join(entry.parentPath, entry.name);
    const to = join(destination, relative(source, from));
    await mkdir(dirname(to), { recursive: true });
    await cp(from, to);
  }
}

/**
 * Stage the real authoring sources over the test-only stand-ins for the review
 * and ship neighbours that Tasks 8–11 still own. Planning files are never
 * overridden: the fixture contains only `review/` and `steps/{apply,verify,
 * finalize}`.
 */
async function createStaged(): Promise<Staged> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-planning-'));
  await copyTree(SRC, join(root, 'src'));
  await copyTree(STANDINS, join(root, 'src'));
  const project = load(root);
  const graph = analyze(project);
  return { root, project, graph, output: render(graph) };
}

before(async () => {
  staged = await createStaged();
});

after(async () => {
  if (staged) {
    await rm(staged.root, { recursive: true, force: true });
  }
});

function state(): Staged {
  assert.ok(staged, 'staging did not run');
  return staged;
}

function artifact(id: string) {
  const found = state().project.workflow.artifacts.find((candidate) => candidate.id === id);
  assert.ok(found, `workflow has no artifact ${id}`);
  return found;
}

/** The expanded body of a unit, delivered as the CLI would read it. */
function body(id: string): string {
  const text = state().output.bodies.get(id);
  assert.ok(text !== undefined, `no rendered body for unit ${id}`);
  return text;
}

/** An emitted file, failing with its path when absent. */
function file(path: string): string {
  const text = state().output.files.get(path);
  assert.ok(text !== undefined, `missing emitted file ${path}`);
  return text;
}

function readsFrom(id: string): Edge[] {
  return state().output.reads.filter((read) => read.from === id);
}

function readTo(id: string, unit: string): Edge | undefined {
  return readsFrom(id).find((read) => read.to === unit);
}

function emittedTemplate(name: string): string {
  return file(`${TEMPLATES}/${name}`);
}

function manifest(): Record<string, unknown> {
  return parse(file(MANIFEST)) as Record<string, unknown>;
}

test('stages the real planning sources over test-only neighbour stand-ins', () => {
  const { project } = state();

  for (const id of ['brainstorm', 'proposal', 'design', 'specs', 'tasks', 'plan']) {
    const instruction = artifact(id).instruction.id;
    const unit = project.units.get(instruction);
    assert.equal(unit?.path, `steps/${id}/instruction.md`);
    const template = project.units.get(artifact(id).template.id);
    assert.equal(template?.path, `steps/${id}/template.md`);
  }

  assert.match(body('plan-instruction'), /superpowers:writing-plans/);
  assert.match(body('plan-instruction'), /Review mode entry/);
  assert.equal(project.units.get('mode')?.path, 'review/rules/mode.md');
  assert.equal(project.units.get('stop-check')?.path, 'review/procedures/recovery.md');
});

test('keeps the planning DAG, artifact ids, generated files and template names', () => {
  const { workflow } = state().project;
  const expected = [
    ['brainstorm', 'brainstorm.md', [], 'brainstorm.md'],
    ['proposal', 'proposal.md', ['brainstorm'], 'proposal.md'],
    ['design', 'design.md', ['brainstorm'], 'design.md'],
    ['specs', 'specs/**/*.md', ['proposal'], 'spec.md'],
    ['tasks', 'tasks.md', ['specs', 'design'], 'tasks.md'],
    ['plan', 'plan.md', ['tasks'], 'plan.md'],
    ['apply', 'apply.md', ['plan'], 'apply.md'],
    ['verify', 'verify.md', ['apply'], 'verify.md'],
    ['finalize', 'finalize.md', ['verify'], 'finalize.md'],
  ] as const;

  assert.deepEqual(
    workflow.artifacts.map((entry) => [entry.id, entry.generates, entry.requires, entry.template.name]),
    expected,
  );
  assert.deepEqual(
    workflow.artifacts.map((entry) => entry.id),
    ['brainstorm', 'proposal', 'design', 'specs', 'tasks', 'plan', 'apply', 'verify', 'finalize'],
  );
  assert.equal(artifact('specs').template.id, 'spec.md');
  for (const id of PLANNING) {
    assert.equal(artifact(id).template.id, artifact(id).template.name);
  }
});

test('keeps the apply block and the later ship artifacts distinct', () => {
  const { workflow } = state().project;
  assert.deepEqual([...workflow.apply.requires], ['plan']);
  assert.equal(workflow.apply.tracks, 'tasks.md');
  assert.equal(workflow.apply.instruction.id, 'apply-command');
  assert.notEqual(artifact('apply').instruction.id, workflow.apply.instruction.id);
  assert.equal(artifact('apply').instruction.id, 'apply-instruction');
  assert.deepEqual([...artifact('verify').requires], ['apply']);
  assert.deepEqual([...artifact('finalize').requires], ['verify']);
});

test('brainstorm decides the review mode without asking the owner', () => {
  const instruction = body('brainstorm-instruction');
  assert.match(instruction, /decide the review mode yourself, without asking the owner/i);
  assert.match(instruction, /Review mode entry/);
  assert.match(instruction, /rules\/mode\.md/);
  assert.match(instruction, /If that file cannot be loaded, stop and report it/);
  assert.equal(readTo('brainstorm-instruction', 'mode')?.kind, 'required');

  const template = emittedTemplate('brainstorm.md');
  assert.match(template, /^## Review mode$/m);
  assert.match(template, /^Mode: batch \| per-artifact$/m);
  assert.match(template, /^Source: criteria \| owner \(task file\) \| owner \(brainstorm\)$/m);
  assert.match(template, /^## Decided without you$/m);
  assert.match(template, /Later steps add Re-check, Batched review and Catch-up review lines\./);
  assert.match(instruction, /go on to the proposal artifact, not to superpowers:writing-plans/);
});

test('a missing or invalid mode entry defaults every post-brainstorm step to per-artifact', () => {
  for (const id of POST_BRAINSTORM) {
    const instruction = body(artifact(id).instruction.id);
    assert.match(instruction, /missing or invalid entry is `per-artifact`/i, id);
    assert.match(instruction, /rules\/mode\.md/, id);
    assert.equal(readTo(artifact(id).instruction.id, 'mode')?.kind, 'required', id);
  }
});

test('batch mode defers reviews to plan and re-checks at tasks', () => {
  for (const id of ['proposal', 'design', 'specs'] as const) {
    const instruction = body(artifact(id).instruction.id);
    assert.match(instruction, /In `batch` mode, do not review it here: `plan` reviews it\./, id);
    assert.equal(readTo(artifact(id).instruction.id, 'planning-review')?.kind, 'conditional', id);
  }

  const tasks = body('tasks-instruction');
  assert.match(tasks, /`Source: criteria`/);
  assert.match(tasks, /Re-check/);
  assert.match(tasks, /if it switches, its catch-up review covers `tasks\.md`/);
  assert.match(tasks, /owner source/);
  assert.equal(readTo('tasks-instruction', 'planning-review')?.kind, 'required');

  const plan = body('plan-instruction');
  assert.match(plan, /Batched review/);
  assert.match(plan, /Finish the review before the hand-off/);
  assert.match(plan, /record it in the Review mode entry/);
  assert.equal(readTo('plan-instruction', 'planning-review')?.kind, 'required');
});

test('step entry puts the question boundary and stop check before the review call', () => {
  for (const id of POST_BRAINSTORM) {
    const instructionId = artifact(id).instruction.id;
    const instruction = body(instructionId);
    assert.match(instruction, /Question boundary: follow the \[question boundary\]/, id);
    assert.match(instruction, /Stop check: before anything else in this step/, id);
    assert.match(instruction, /It runs before any review guard/, id);
    if (id !== 'plan') {
      assert.ok(
        instruction.indexOf('Stop check') < instruction.indexOf('Review:'),
        `${id} reviews before the stop check`,
      );
    }

    const question = readTo(instructionId, 'question-boundary');
    const stop = readTo(instructionId, 'stop-check');
    assert.equal(question?.kind, 'required', id);
    assert.equal(stop?.kind, 'required', id);
    assert.equal(question?.origin, 'shared/procedures/step-entry.md', id);
    assert.equal(stop?.origin, 'shared/procedures/step-entry.md', id);
  }

  assert.ok(!state().output.files.has(`${SCHEMA}/procedures/step-entry.md`));
  assert.ok(state().output.files.has(`${SCHEMA}/rules/question-boundary.md`));
  assert.ok(state().output.files.has(`${SCHEMA}/procedures/recovery.md`));
});

test('plan runs the review guard after the stop check and before writing-plans', () => {
  const plan = body('plan-instruction');
  const stop = plan.indexOf('Stop check');
  const guard = plan.indexOf('Review guard');
  const writing = plan.indexOf('superpowers:writing-plans');

  assert.ok(stop >= 0, 'no stop check');
  assert.ok(guard > stop, 'the guard does not follow the stop check');
  assert.ok(writing > guard, 'writing-plans is invoked before the guard');

  assert.equal(readTo('plan-instruction', 'review-guard')?.kind, 'required');
  const reads = readsFrom('plan-instruction').map((read) => read.to);
  assert.ok(reads.indexOf('stop-check') < reads.indexOf('review-guard'));
});

test('plan completes an interrupted catch-up review and defers a pending stop before the guard', () => {
  const plan = body('plan-instruction');
  assert.match(plan, /finishes an interrupted switch or catch-up review/);
  assert.match(plan, /runs the Batched review/);
  assert.match(plan, /no review is left pending/);
  assert.match(plan, /If that file cannot be loaded, stop and report it/);
  assert.match(plan, /Stop check: before anything else in this step/);
  assert.match(plan, /It runs before any review guard/);

  const stepEntry = state().project.units.get('step-entry');
  assert.match(stepEntry?.body ?? '', /review\/procedures\/recovery\.md/);
  assert.equal(readTo('plan-instruction', 'stop-check')?.kind, 'required');
  assert.match(state().project.units.get('stop-check')?.body ?? '', /Stopped:/);
});

test('every planning step stops and reports a missing required file', () => {
  for (const id of PLANNING) {
    assert.match(body(artifact(id).instruction.id), /stop and report/i, id);
  }
  const stepEntry = state().project.units.get('step-entry');
  assert.match(stepEntry?.body ?? '', /If either file cannot be loaded, stop and report the missing file/);
});

test('templates keep the planning output slots', () => {
  const brainstorm = emittedTemplate('brainstorm.md');
  for (const section of [
    '## Design Summary',
    '## Alternatives Considered',
    '## Agreed Approach',
    '## Key Decisions',
    '## Review mode',
    '## Decided without you',
    '## Open Questions',
  ]) {
    assert.ok(brainstorm.includes(section), `brainstorm template lost ${section}`);
  }

  const proposal = emittedTemplate('proposal.md');
  for (const section of ['## Why', '## What Changes', '## Capabilities', '### New Capabilities', '### Modified Capabilities', '## Impact']) {
    assert.ok(proposal.includes(section), `proposal template lost ${section}`);
  }

  const design = emittedTemplate('design.md');
  for (const section of ['## Context', '## Goals / Non-Goals', '## Decisions', '## Risks / Trade-offs']) {
    assert.ok(design.includes(section), `design template lost ${section}`);
  }

  const spec = emittedTemplate('spec.md');
  for (const section of ['## ADDED Requirements', '## MODIFIED Requirements', '## REMOVED Requirements', '## RENAMED Requirements']) {
    assert.ok(spec.includes(section), `spec template lost ${section}`);
  }
  assert.match(spec, /^### Requirement:/m);
  assert.match(spec, /^#### Scenario:/m);
  assert.match(spec, /SHALL/);

  const tasks = emittedTemplate('tasks.md');
  assert.match(tasks, /^- \[ \] 1\.1 /m);

  const plan = emittedTemplate('plan.md');
  assert.match(plan, /^\*\*Goal:\*\*/m);
  assert.match(plan, /^## Task 1:/m);
  assert.match(plan, /^- \[ \] \*\*Step 1:\*\*/m);
});

test('the tasks closing line hands off to the command and the receipt', () => {
  const tasks = emittedTemplate('tasks.md');
  const closing = tasks
    .split('\n')
    .filter((line) => line.startsWith('After the last task:'));
  assert.equal(closing.length, 1, 'tasks template lost its closing line');
  const line = closing[0] ?? '';

  assert.ok(!/^\s*-\s*\[/.test(line), 'the closing line became a checkbox');
  assert.match(line, /verify/);
  assert.match(line, /\[[^\]]*command[^\]]*\]\(\.\.\/schema\.yaml "apply:"\)/i);
  assert.match(line, /\[[^\]]*receipt[^\]]*\]\(\.\.\/schema\.yaml "artifacts\[id=apply\]\.instruction"\)/i);

  const document = manifest();
  const apply = document.apply as Record<string, unknown>;
  assert.equal(typeof apply.instruction, 'string');
  assert.ok((apply.instruction as string).length > 0);
  const artifacts = document.artifacts as Array<Record<string, unknown>>;
  const receipt = artifacts.find((entry) => entry.id === 'apply');
  assert.equal(typeof receipt?.instruction, 'string');
  assert.ok((receipt?.instruction as string).length > 0);
});

test('stages the six planning roles within the source, pair and unit budgets', () => {
  const reports = measure(state().graph, state().output);

  for (const id of PLANNING) {
    const entry = artifact(id);
    for (const metric of ['pair-words'] as const) {
      const report = reports.find(
        (candidate) => candidate.source === 'artifact' && candidate.id === id && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
    for (const metric of ['unit-words', 'unit-hops'] as const) {
      const report = reports.find(
        (candidate) => candidate.id === id && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }

    for (const unitId of [entry.instruction.id, entry.template.id]) {
      for (const metric of ['source-words', 'source-lines', 'rendered-words', 'rendered-lines'] as const) {
        const report = reports.find(
          (candidate) => candidate.source === 'unit' && candidate.id === unitId && candidate.metric === metric,
        );
        assert.ok(report, `no ${metric} report for ${unitId}`);
        assert.equal(report.excess, 0, `${unitId} ${metric} is ${report.actual}/${report.limit}`);
      }
    }
  }

  for (const unitId of ['question-boundary', 'step-entry']) {
    for (const metric of ['source-words', 'source-lines'] as const) {
      const report = reports.find(
        (candidate) => candidate.source === 'unit' && candidate.id === unitId && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for ${unitId}`);
      assert.equal(report.excess, 0, `${unitId} ${metric} is ${report.actual}/${report.limit}`);
    }
  }

  const pair = reports.find((report) => report.metric === 'pair-words' && report.id === 'plan');
  assert.equal(pair?.limit, 800);
  const hops = reports.find((report) => report.metric === 'unit-hops' && report.id === 'plan');
  assert.equal(hops?.limit, 2);
});
