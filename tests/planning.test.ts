import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, posix, relative } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { parse } from 'yaml';

import { measure } from '../tools/budget.ts';
import { analyze, type Edge, type Graph } from '../tools/graph.ts';
import { render, type Output } from '../tools/render.ts';
import { load, type Project } from '../tools/source.ts';

const SRC = fileURLToPath(new URL('../src', import.meta.url));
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
 * Stage the full real authoring sources. All steps and procedures are migrated,
 * so no test-only stand-ins remain.
 */
async function createStaged(): Promise<Staged> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-planning-'));
  await copyTree(SRC, join(root, 'src'));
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

test('stages the full real planning, apply, verify, review and shipping sources', () => {
  const { project } = state();

  for (const id of ['brainstorm', 'proposal', 'design', 'specs', 'tasks', 'plan']) {
    const instruction = artifact(id).instruction.id;
    const unit = project.units.get(instruction);
    assert.equal(unit?.path, `steps/${id}/instruction.md`);
    const template = project.units.get(artifact(id).template.id);
    assert.equal(template?.path, `steps/${id}/template.md`);
  }

  assert.match(body('plan-detailed'), /superpowers:writing-plans/);
  assert.doesNotMatch(body('plan-instruction'), /superpowers:writing-plans/);
  assert.match(body('plan-instruction'), /planning review/);
  assert.match(body('plan-instruction'), /review guard/);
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
  assert.match(template, /Later steps add Re-check, Batched review and Catch-up review lines\. Copy each under "Decided without you"\./);
  assert.match(instruction, /go on to the proposal artifact, not to superpowers:writing-plans/);
});

test('specs instruction keeps MODIFIED full-content and normative-language obligations', () => {
  const instruction = body('specs-instruction');
  assert.match(instruction, /MODIFIED Requirements` \(the full updated requirement, not just the diff\)/);
  assert.match(instruction, /uses SHALL or MUST \(avoid should\/may\)/);
  assert.match(instruction, /#### Scenario:/);
});

test('delegates the mode default, re-check and batched review to the review owners', () => {
  const mode = body('mode');
  assert.match(mode, /Any other value, a missing or incomplete entry, or an entry with a `Re-check: switched` or `Catch-up review:` line is invalid: the mode is `per-artifact`/);

  const planning = body('planning-review');
  assert.match(planning, /An accepted `per-artifact` entry runs this review now/);
  assert.doesNotMatch(planning, /missing or\s+invalid entry is `per-artifact`/i);
  assert.equal(readTo('planning-review', 'mode')?.kind, 'required');
  assert.match(planning, /Re-check/);
  assert.match(planning, /`Source: criteria`/);
  assert.match(planning, /Catch-up review: pending/);
  assert.match(planning, /switch(?:es)?/);
  assert.match(planning, /Batched review/);
  assert.match(planning, /per-artifact/);

  for (const id of POST_BRAINSTORM) {
    const instruction = body(artifact(id).instruction.id);
    assert.match(instruction, /invoke the \[planning review\]/, id);
    assert.match(instruction, /wait for its result/, id);
    assert.equal(readTo(artifact(id).instruction.id, 'planning-review')?.kind, 'required', id);
    assert.doesNotMatch(instruction, /missing or\s+invalid entry is `per-artifact`/i, id);
    assert.doesNotMatch(instruction, /In `batch` mode/, id);
    assert.doesNotMatch(instruction, /catch-up review covers/, id);
  }
});

test('plan delegates guard eligibility instead of promising a batched review', () => {
  const plan = body('plan-instruction');
  const guardLine = plan
    .split('\n')
    .find((line) => line.startsWith('Review guard:'));
  assert.ok(guardLine, 'plan lost its review guard call');
  assert.match(guardLine, /runs only after the stop check/);
  assert.match(guardLine, /owns which interrupted, catch-up or batched review is due/);
  assert.doesNotMatch(guardLine, /runs the Batched review/);
  assert.doesNotMatch(guardLine, /finishes an interrupted switch/);

  const guard = body('review-guard');
  assert.match(guard, /Run only after the stop check/);
  assert.match(guard, /interrupted switch/);
  assert.match(guard, /pending catch-up review/);
  assert.match(guard, /Batched review/);
  assert.match(guard, /runs no review when none is due/);

  assert.match(plan, /invoke the \[planning review\][^)]*\) for step `plan`/);
  assert.match(plan, /before the hand-off below/);
  assert.ok(plan.indexOf('After writing') > plan.indexOf('detailed plan procedure'));
  assert.equal(readTo('plan-instruction', 'planning-review')?.kind, 'required');
});

test('the question boundary keeps policy limits, skill pauses and listing calls', () => {
  const rule = body('question-boundary').replace(/\s+/g, ' ');
  assert.match(rule, /owner questions belong in brainstorm/);
  assert.match(rule, /Otherwise decide only what `openspec\/decision-policy\.md` allows; ask\/stop where it says/);
  assert.ok(rule.includes('This also answers the questions and pauses of every skill'));
  assert.match(rule, /List policy calls under "Decided without you" in `brainstorm\.md`; finalize copies them into the PR/);
  assert.match(rule, /Move on without offering\/asking/);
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
        instruction.indexOf('Stop check') < instruction.indexOf('After writing, invoke the [planning review]'),
        `${id} reviews before the stop check`,
      );
    }

    const question = readTo(instructionId, 'question-boundary');
    const stop = readTo(instructionId, 'stop-check');
    assert.equal(question?.kind, 'required', id);
    assert.equal(stop?.kind, 'required', id);
    assert.equal(question?.origin, 'shared/procedures/step-entry.md', id);
    assert.equal(stop?.origin, 'shared/procedures/step-entry.md', id);
    assert.equal(readTo(instructionId, 'planning-review')?.kind, 'required', id);
  }

  assert.ok(!state().output.files.has(`${SCHEMA}/procedures/step-entry.md`));
  assert.ok(state().output.files.has(`${SCHEMA}/rules/question-boundary.md`));
  assert.ok(state().output.files.has(`${SCHEMA}/procedures/recovery.md`));
});

test('plan runs the review guard after the stop check and before writing-plans', () => {
  const plan = body('plan-instruction');
  const stop = plan.indexOf('Stop check');
  const guard = plan.indexOf('Review guard');
  const writing = plan.indexOf('detailed plan procedure');

  assert.ok(stop >= 0, 'no stop check');
  assert.ok(guard > stop, 'the guard does not follow the stop check');
  assert.ok(writing > guard, 'writing-plans is invoked before the guard');

  assert.equal(readTo('plan-instruction', 'review-guard')?.kind, 'required');
  const reads = readsFrom('plan-instruction').map((read) => read.to);
  assert.ok(reads.indexOf('stop-check') < reads.indexOf('review-guard'));
});

test('the stop owner blocks the guard and the plan delegates the interrupted catch-up', () => {
  const plan = body('plan-instruction');
  assert.match(plan, /owns which interrupted, catch-up or batched review is due/);
  assert.match(plan, /If that file cannot be loaded, stop and report it/);
  assert.match(plan, /Stop check: before anything else in this step/);
  assert.match(plan, /It runs before any review guard/);

  const stopCheck = body('stop-check');
  assert.match(stopCheck, /Stopped:/);
  assert.match(stopCheck, /without `, cleared` stops the step/);
  assert.match(stopCheck, /review guard included/);

  const guard = body('review-guard');
  assert.match(guard, /Run only after the stop check/);
  assert.match(guard, /interrupted switch/);
  assert.match(guard, /pending catch-up review/);

  const stepEntry = state().project.units.get('step-entry');
  assert.match(stepEntry?.body ?? '', /review\/procedures\/recovery\.md/);
  assert.equal(readTo('plan-instruction', 'stop-check')?.kind, 'required');
  const reads = readsFrom('plan-instruction').map((read) => read.to);
  assert.ok(reads.indexOf('stop-check') < reads.indexOf('review-guard'));
});

test('every planning step stops and reports a missing required file', () => {
  for (const id of PLANNING) {
    assert.match(body(artifact(id).instruction.id), /stop and report/i, id);
  }
  const stepEntry = state().project.units.get('step-entry');
  assert.match(stepEntry?.body ?? '', /If any of these files cannot be loaded, stop and report the missing file/);
});

test('templates keep the planning output slots', () => {
  const brainstorm = emittedTemplate('brainstorm.md');
  for (const section of [
    '## Design Summary',
    '## Outcome',
    '## Approach and alternatives',
    '## Key Decisions',
    '## Work decisions',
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

test('the copied tasks closing line is a plain-text repository-root fallback readable active and archived', () => {
  const tasks = emittedTemplate('tasks.md');
  const closing = tasks
    .split('\n')
    .filter((line) => line.startsWith('After the last task:'));
  assert.equal(closing.length, 1, 'tasks template lost its closing line');
  const line = closing[0] ?? '';

  assert.ok(!/^\s*-\s*\[/.test(line), 'the closing line became a checkbox');
  assert.doesNotMatch(line, /\]\([^)]*\)/, 'the closing line must stay plain text, not a Markdown link');
  assert.ok(line.includes(MANIFEST), 'the closing line lost the exact repository-root manifest path');
  assert.ok(line.includes('artifacts[id=apply].instruction'), 'the closing line lost the receipt key');
  assert.ok(line.includes('apply:'), 'the closing line lost the apply command key');
  assert.match(line, /when the apply-completed lifecycle action for `openspec\/schemas\/superspec\/entrypoints\/apply-completed\.md` is configured, follow it/);
  assert.match(line, /otherwise follow the `apply:` block of `openspec\/schemas\/superspec\/schema\.yaml`, write the receipt as its `artifacts\[id=apply\]\.instruction` says, then verify/);

  const fallbackPath = /`(openspec\/schemas\/superspec\/schema\.yaml)`/.exec(line)?.[1];
  assert.equal(fallbackPath, MANIFEST, 'the fallback must name the repository-root manifest');
  const lifecycleTarget = /`(openspec\/schemas\/superspec\/entrypoints\/apply-completed\.md)`/.exec(line)?.[1];
  assert.equal(
    lifecycleTarget,
    'openspec/schemas/superspec/entrypoints/apply-completed.md',
    'the fallback must name the repository-root apply-completed target',
  );
  for (const copied of [
    'openspec/changes/sample/tasks.md',
    'openspec/changes/archive/2026-12-16-sample/tasks.md',
  ]) {
    assert.ok(
      state().output.files.has(fallbackPath ?? ''),
      `manifest must stay readable from ${copied}`,
    );
    assert.ok(
      state().output.files.has(lifecycleTarget ?? ''),
      `lifecycle target must stay readable from ${copied}`,
    );
  }

  const document = manifest();
  const apply = document.apply as Record<string, unknown>;
  assert.equal(typeof apply.instruction, 'string');
  assert.ok((apply.instruction as string).length > 0);
  const artifacts = document.artifacts as Array<Record<string, unknown>>;
  const receiptArtifact = artifacts.find((entry) => entry.id === 'apply');
  assert.equal(typeof receiptArtifact?.instruction, 'string');
  assert.ok((receiptArtifact?.instruction as string).length > 0);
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
