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

/** Harness, host and orchestration names no authored source may carry (design D9). */
const BANNED_TERMS = [
  'Claude Code',
  'OpenCode',
  'Cursor',
  'conductor',
  'task-run',
  'run mark',
  'task thread',
  'agent-harness',
  'phase report',
  'reviewModel',
  'rfc-breakdown',
  'milestone-breakdown',
  'superspec-reminder',
  'repo-superspec-finalize',
  'care-github',
];

function order(text: string, ...patterns: RegExp[]): void {
  let last = -1;
  for (const pattern of patterns) {
    const found = text.search(pattern);
    assert.ok(found >= 0, `missing ${String(pattern)}`);
    assert.ok(found > last, `${String(pattern)} is out of order`);
    last = found;
  }
}

test('sources name no harness or host', async () => {
  const offenders: string[] = [];
  for (const entry of await readdir(join(ROOT, 'src'), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) {
      continue;
    }
    const path = join(entry.parentPath, entry.name);
    const text = await readFile(path, 'utf8');
    for (const term of BANNED_TERMS) {
      if (text.includes(term)) {
        offenders.push(`${relative(ROOT, path)}: ${term}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test('A13 the reviewer comes from the owner or the session', () => {
  const text = prose(body('reviewer'));
  assert.equal(body('reviewer').split('\n').filter((line) => /^\d\. /.test(line)).length, 2);
  assert.match(text, /owner's instruction/);
  assert.match(text, /session's own model/);
});

test('the cap is an owner instruction', () => {
  const text = prose(body('reviewer'));
  assert.match(text, /Review cap: <n> for <scope>/);
  assert.match(text, /else 5/);
});

test('a stop list names the cap in use', () => {
  assert.match(prose(body('records')), /cap in use/);
  assert.match(prose(body('records')), /replacement/);
});

test('a replacement stop list keeps the cap', () => {
  assert.match(prose(body('clear')), /cap in use/);
});

test('fork lists the reviewer order without the mark', () => {
  const text = prose(body('fork'));
  assert.match(text, /owner's instruction/);
  assert.match(text, /session's model/);
  assert.doesNotMatch(text, /run mark|reviewModel/);
});

test('owner values keep their parsing', () => {
  const text = prose(body('selection'));
  assert.match(text, /all three parts/);
  assert.match(text, /first `\/`/);
  assert.match(text, /last `#`/);
  assert.doesNotMatch(text, /Claude Code|OpenCode|Cursor/);
});

test('a cleared review keeps its cap', () => {
  order(prose(body('clear-result')), /stop list/, /Review cap:/, /\b5\b/);
});

test('the reviewer is a separate child agent', () => {
  for (const id of ['round', 'fix', 'fallback']) {
    const text = prose(body(id));
    assert.match(text, /separate child agent/, id);
    assert.doesNotMatch(text, /subagent tool/, id);
  }
});

test('entry points name the caller', () => {
  for (const id of ['reviewer-selection', 'breakdown-review', 'ship-resume-entry']) {
    assert.match(prose(body(id)), /the caller/, id);
  }
  assert.doesNotMatch(prose(body('head-review-entry')), /\bcaller/);
});

// ---- Task 3: brainstorm feasibility, owner boundary, outcome, entry check ----

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function kindTo(from: string, to: string): string | undefined {
  return readTo(from, to)?.kind;
}

test('A1 obvious permitted reuse proceeds silently', () => {
  const text = prose(body('owner-boundary'));
  assert.match(text, /[Pp]roceed without a prompt/);
  assert.match(text, /record the policy basis/);
});

test('A1 no alternatives quota', () => {
  assert.doesNotMatch(prose(body('brainstorm-instruction')), /2-3 alternatives/);
  assert.match(prose(body('brainstorm-feasibility')), /only when a material trade-off exists/);
});

test('A2 disproved assumption is settled in brainstorm', () => {
  const text = prose(body('brainstorm-feasibility'));
  assert.match(text, /before proceeding/);
  assert.match(text, /approach, scope, dependencies, acceptance criteria or essential ordering/);
});

test('A3 research outcome names its return point', () => {
  assert.match(
    prose(body('brainstorm-outcome')),
    /hypothesis, the decisive experiment, the exit criterion and the return point/,
  );
});

test('A4 an owner answer reopens investigation', () => {
  assert.match(prose(body('brainstorm-feasibility')), /owner answer introduces another material assumption/);
});

test('A14 agent-written text is not approval', () => {
  assert.match(prose(body('brainstorm-outcome')), /written by the implementing agent cannot establish owner approval/);
});

test('owner boundary lists six situations', () => {
  const text = body('owner-boundary');
  const rows = text.split('\n').filter((line) => /^\|(?!\s*-)(?!\s*Situation)/.test(line));
  assert.equal(rows.length, 6);
  assert.match(prose(text), /one decision question/);
  assert.match(prose(text), /unique source/);
});

test('brainstorm links its three rules conditionally', () => {
  for (const id of ['brainstorm-feasibility', 'owner-boundary', 'brainstorm-outcome']) {
    assert.equal(kindTo('brainstorm-instruction', id), 'conditional', id);
  }
  assert.doesNotMatch(prose(body('brainstorm-instruction')), /design\.md\b.*pre-fill|will:/);
});

test('the brainstorm template has the eight sections in order', () => {
  const headings = body('brainstorm.md')
    .split('\n')
    .filter((line) => line.startsWith('## '))
    .map((line) => line.slice(3).trim());
  assert.deepEqual(headings, [
    'Design Summary',
    'Outcome',
    'Approach and alternatives',
    'Key Decisions',
    'Work decisions',
    'Review mode',
    'Decided without you',
    'Open Questions',
  ]);
  assert.doesNotMatch(body('brainstorm.md'), /2-3 alternatives|Alternative A/);
});

const AFTER_BRAINSTORM = [
  'proposal-instruction',
  'design-instruction',
  'specs-instruction',
  'tasks-instruction',
  'plan-instruction',
  'apply-instruction',
  'apply-command',
  'verify-instruction',
  'finalize-instruction',
  'apply-completed',
  'ship-resume-entry',
  'head-review-entry',
];

test('entry check is reached from every instruction after brainstorm', () => {
  for (const id of AFTER_BRAINSTORM) {
    assert.equal(kindTo(id, 'entry-check'), 'required', id);
  }
});

test('entry check yields to both kinds of stop', () => {
  const text = prose(body('entry-check'));
  const outcome = text.search(/Outcome/);
  assert.ok(outcome >= 0);
  for (const stop of [/Stopped:/, /Head review stopped/]) {
    const at = text.search(stop);
    assert.ok(at >= 0 && at < outcome, `${stop} comes before Outcome`);
  }
});

test('entry check carries only the triggers', () => {
  const text = prose(body('entry-check'));
  assert.ok(words(text) <= 60, `${words(text)} words`);
  assert.equal(kindTo('entry-check', 'entry-recovery'), 'conditional');
  assert.match(text, /apply/);
  assert.match(text, /resum/);
});

test('entry check sends pending work to the guard', () => {
  const text = prose(body('entry-check'));
  assert.match(text, /Revision: pending/);
  assert.match(text, /Catch-up review: pending/);
});

test('the fuller check requires a basis that still holds', () => {
  const text = prose(body('entry-recovery'));
  assert.match(text, /still holds/);
  assert.match(text, /re-read/);
  assert.equal(kindTo('entry-recovery', 'brainstorm-outcome'), 'conditional');
  assert.equal(kindTo('entry-recovery', 'review-guard'), 'conditional');
  assert.equal(kindTo('entry-recovery', 'ship-head-stopped'), 'conditional');
});

test('outcome comes before pending work', () => {
  const text = prose(body('entry-recovery'));
  order(text, /Outcome/, /Revision: pending/);
  assert.match(text, /nothing is rewritten/);
});

test('a non-ready outcome is rechecked first', () => {
  const text = prose(body('entry-recovery'));
  assert.match(text, /now present/);
  assert.match(text, /return to brainstorm/);
});

test('an owner entry with quoted words is the approval record', () => {
  const text = prose(body('brainstorm-outcome'));
  assert.match(text, /Key Decisions/);
  assert.match(text, /quoted/);
  assert.match(text, /without an owner message/);
});

test('writing-plans moved to the detailed procedure', () => {
  assert.match(prose(body('plan-detailed')), /superpowers:writing-plans/);
  assert.doesNotMatch(prose(body('plan-instruction')), /superpowers:writing-plans/);
  assert.equal(kindTo('plan-instruction', 'plan-detailed'), 'conditional');
});

test('the apply executor step moved to the executor-choice procedure', () => {
  assert.equal(kindTo('apply-command', 'apply-executor-choice'), 'conditional');
  assert.doesNotMatch(prose(body('apply-command')), /use 2a when/);
});

// ---- Task 4: project guidance ----

test('A5 constraints cover files that do not exist yet', () => {
  assert.match(prose(body('project-guidance')), /files that do not exist yet/);
});

test('A6 expanded scope is reassessed before the edit', () => {
  const text = prose(body('project-guidance'));
  assert.match(text, /scope expands/);
  assert.match(text, /before any affected edit/);
});

test('project guidance is a six-row table', () => {
  const rows = body('project-guidance')
    .split('\n')
    .filter((line) => /^\|(?!\s*-)(?!\s*Boundary)/.test(line));
  assert.equal(rows.length, 6);
});

test('A6 implementation stops for a grown scope', () => {
  assert.ok(readTo('apply-command', 'project-guidance'));
  const text = prose(body('apply-command'));
  assert.match(text, /scope/);
  assert.match(text, /return to brainstorm/);
});

test('project guidance is linked conditionally from the feasibility, design, tasks, plan and apply units', () => {
  for (const id of ['brainstorm-feasibility', 'design-instruction', 'tasks-instruction', 'plan-instruction', 'apply-command']) {
    assert.equal(kindTo(id, 'project-guidance'), 'conditional', id);
  }
});

test('planning review asks about feasibility and constraints', () => {
  const text = prose(body('planning-inputs'));
  assert.match(text, /feasible on the evidence recorded/);
  assert.match(text, /respect the constraints recorded/);
});

test('a design-determining task is rejected', () => {
  const text = prose(body('planning-inputs'));
  assert.match(text, /determine the design/);
  assert.match(text, /critical/);
});

test('tasks state a verifiable outcome', () => {
  assert.match(prose(body('tasks-instruction')), /independently verifiable outcome/);
});

// ---- Task 5: decision records, review mode, revision ----

function listItems(text: string): string[] {
  return text.split('\n').filter((line) => /^(\d+\.|-) /.test(line));
}

test('three work decisions carry a reason', () => {
  const text = body('work-decisions');
  for (const line of [
    'Design: inline | detailed — <reason>',
    'Planning: tasks-only | detailed — <reason>',
    'Execution: direct | delegated — <reason>',
  ]) {
    assert.ok(text.includes(line), line);
  }
});

test('an unset decision is pending', () => {
  assert.match(prose(body('work-decisions')), /missing or malformed line is pending/);
});

test('tasks-only planning needs the opt-in row', () => {
  const text = prose(body('work-decisions'));
  assert.match(text, /Planning depth of a change/);
  assert.match(text, /Tasks-only planning allowed/);
  assert.match(text, /Without the row/);
});

test('each decision has its caller', () => {
  for (const id of ['brainstorm-instruction', 'tasks-instruction', 'plan-instruction']) {
    assert.equal(kindTo(id, 'work-decisions'), 'conditional', id);
  }
  assert.match(prose(body('work-decisions')), /Design is decided at the end of brainstorm/);
  order(prose(body('tasks-instruction')), /closing line/, /Design/, /Planning/);
  assert.match(prose(body('plan-instruction')), /Execution/);
});

test('A7 an unsettled interface stays direct', () => {
  assert.match(prose(body('work-decisions')), /in every other case `direct`/);
  assert.match(prose(body('delegation-test')), /stable contract/);
});

test('A8 delegation needs all five conditions', () => {
  const text = body('delegation-test');
  assert.equal(listItems(text).filter((line) => line.startsWith('- ')).length, 5);
  assert.match(prose(text), /designated integrator/);
  assert.match(prose(text), /final combined check/);
  assert.match(prose(text), /concrete gain/);
});

test('availability alone does not delegate', () => {
  assert.match(prose(body('delegation-test')), /alone/);
});

test('the plan step reaches the delegation test', () => {
  assert.equal(kindTo('work-decisions', 'delegation-test'), 'conditional');
});

test('review mode has three criteria', () => {
  const text = prose(body('mode-criteria'));
  assert.match(text, /Downstream cost/);
  assert.match(text, /Reversible/);
  assert.match(text, /No staged review required/);
  assert.doesNotMatch(text, /8 or fewer/);
  assert.doesNotMatch(text, /2 or fewer capabilities/);
});

test('batch entry is valid with three holds', () => {
  const text = prose(body('mode'));
  assert.match(text, /all three criterion lines read `holds`/);
  assert.match(text, /Revision: pending/);
});

test('owner source is the change input', () => {
  const text = prose(body('mode-criteria'));
  assert.match(text, /owner \(input\)/);
  assert.doesNotMatch(text, /task file/);
});

test('re-check runs once more before apply', () => {
  assert.match(prose(body('review-guard')), /no task is ticked/);
  assert.match(prose(body('recheck')), /holds \(apply\)/);
});

test('a revision before the first receipt keeps the ticks', () => {
  const text = prose(body('revision'));
  assert.match(text, /keeps the existing ticks/);
  assert.match(text, /unticked/);
  assert.match(text, /no receipt/);
});

test('the tasks step can start a revision', () => {
  assert.equal(kindTo('tasks-instruction', 'revision'), 'conditional');
  assert.equal(kindTo('revision', 'catch-up'), 'conditional');
  assert.equal(kindTo('review-guard', 'revision'), 'conditional');
  assert.equal(kindTo('entry-recovery', 'revision'), 'conditional');
});

test('guard finishes a revision first', () => {
  const text = prose(body('review-guard'));
  assert.ok(text.search(/Revision: pending/) < text.search(/Finish an interrupted switch/));
});

test('revision establishes the FAIL before the pending line', () => {
  const text = prose(body('revision'));
  const fail = text.search(/revision pending: <artifacts> \(<reason>\)/);
  const line = text.search(/Revision: pending <artifacts> \(<reason>\)/);
  assert.ok(fail >= 0 && line >= 0 && fail < line);
});

test('revision enters no step', () => {
  assert.match(prose(body('revision')), /no step entry, review guard or planning review/);
});

test('a listed revision is not reopened', () => {
  const text = prose(body('revision'));
  assert.match(text, /Revision: <artifacts> after <review> \(<reason>\)/);
  assert.match(text, /, receipt iteration <n>/);
  assert.match(text, /same reason and the receipt's current iteration/);
});

test('an escalation is a revision only after a review', () => {
  assert.match(prose(body('revision')), /whose review has a result/);
});

test('an unreviewed artifact is rewritten only under a review still owed', () => {
  const text = prose(body('entry-recovery'));
  assert.match(text, /no review result/);
  for (const part of [/Outcome/, /Key Decisions/, /Work decisions/, /Batched review not yet recorded/, /no `Revision: pending` line/]) {
    assert.match(text, part);
  }
});

test('no review is dispatched during a revision', () => {
  assert.match(prose(body('planning-review')), /Revision: pending/);
});

test('ship gate needs no pending planning work', () => {
  const step = body('ship-resume').split('\n').find((line) => line.startsWith('1. **Gate**'));
  assert.ok(step);
  assert.match(step, /no pending/);
});

test('after finalize nothing is revised in place', () => {
  const text = prose(body('entry-recovery'));
  assert.match(text, /finalize\.md/);
  assert.match(text, /returns? the pull request to draft/);
  assert.match(text, /follow-up/);
});

// ---- Task 6: inline design and tasks-only plan ----

test('A12 a tasks-only plan still exists for the guard', () => {
  const text = prose(body('plan-tasks-only'));
  assert.match(text, /Planning: tasks-only/);
  assert.match(text, /tasks\.md/);
  assert.doesNotMatch(text, /writing-plans/);
});

test('the plan step reviews in both depths', () => {
  assert.equal(kindTo('plan-instruction', 'plan-detailed'), 'conditional');
  assert.equal(kindTo('plan-instruction', 'plan-tasks-only'), 'conditional');
  assert.equal(kindTo('plan-instruction', 'planning-review'), 'required');
});

test('design branches on the Design line', () => {
  const text = prose(body('design-instruction'));
  assert.match(text, /inline/);
  assert.match(text, /detailed/);
  assert.match(text, /brainstorm\.md/);
});

test('a detailed plan explains dependencies and intermediate states', () => {
  const text = prose(body('plan-detailed'));
  assert.match(text, /dependenc/);
  assert.match(text, /intermediate state/);
});

test('the plan template opens with the depth', () => {
  const text = body('plan.md');
  const first = text.split('\n').find((line) => line.trim() !== '');
  assert.match(first ?? '', /^Planning: tasks-only \| detailed/);
  assert.doesNotMatch(text, /subagent-driven-development|executing-plans/);
});

test('workflow keeps graph and version', async () => {
  const text = await readFile(join(ROOT, 'src/workflow.yaml'), 'utf8');
  assert.match(text, /^version: 6$/m);
  const plan = text.slice(text.indexOf('- id: plan'));
  assert.doesNotMatch(plan.split('\n').slice(0, 6).join('\n'), /Micro-task/);
});

// ---- Task 7: direct execution and the executor choice ----

test('the command follows the executor choice', () => {
  assert.equal(kindTo('apply-command', 'apply-executor-choice'), 'conditional');
  assert.equal(kindTo('apply-executor-choice', 'delegation-test'), 'conditional');
  assert.doesNotMatch(prose(body('apply-command')), /executing-plans|subagent-driven-development|2a|2b/);
});

test('the command picks from the recorded decisions', () => {
  for (const id of ['apply-executor-direct', 'apply-executor-2a', 'apply-executor-2b']) {
    assert.equal(kindTo('apply-executor-choice', id), 'conditional', id);
  }
  assert.doesNotMatch(prose(body('apply-executor-choice')), /always use 2a|subagent support is available/);
});

test('recovered tasks-only plan needs the opt-in', () => {
  assert.match(prose(body('apply-executor-choice')), /opt-in/);
  assert.equal(kindTo('apply-executor-choice', 'revision'), 'conditional');
});

test('recorded depth is reconciled with its artifact', () => {
  const text = prose(body('apply-executor-choice'));
  assert.match(text, /reconcile/);
  assert.match(text, /unfinished revision/);
});

test('execution is recomputed before dispatch', () => {
  assert.match(prose(body('apply-executor-choice')), /until the first receipt/);
});

test('direct executor is test-first and reviewed', () => {
  const text = prose(body('apply-executor-direct'));
  assert.match(text, /superpowers:test-driven-development/);
  assert.equal(kindTo('apply-executor-direct', 'apply-review'), 'required');
  assert.equal(kindTo('apply-executor-direct', 'apply-executor-instructions'), 'required');
});

test('unavailable skill falls back and is listed', () => {
  assert.match(prose(body('apply-executor-choice')), /Decided without you/);
});

test('a failed apply review stops every executor', () => {
  const text = prose(body('apply-review-failures'));
  assert.match(text, /direct/);
  assert.doesNotMatch(text, /both executors/);
});

test('receipt records the direct executor', () => {
  assert.match(body('apply.md'), /`direct` \| `executing-plans` \| `subagent-driven-development`/);
});

// ---- Task 8: verification evidence ----

test('A9 a box is ticked only with evidence', () => {
  const text = prose(body('apply-executor-instructions'));
  assert.match(text, /\(evidence: <check or test> at <short commit>\)/);
  assert.match(text, /leaves? the box open/);
});

test('A9 check 2 requires the reference', () => {
  assert.match(prose(body('verify-checks')), /carries its evidence reference/);
});

test('A16 verify runs the project required checks', () => {
  const text = prose(body('verify-checks'));
  assert.match(text, /6\. \*\*Project checks\*\*/);
  assert.match(text, /failed, is absent or was produced for another tree/);
});

test('verify has six checks', () => {
  const text = prose(body('verify-instruction'));
  assert.match(text, /all six checks/);
  assert.doesNotMatch(text, /\bfive\b/);
});

test('A16 the manual fallback runs six checks', () => {
  const text = prose(body('verify-fallback'));
  assert.match(text, /six/);
  assert.match(text, /Project checks/);
  assert.doesNotMatch(text, /five/);
});

test('checks 1 to 5 are fresh, check 6 may cite', () => {
  const text = prose(body('verify-instruction'));
  assert.match(text, /[Cc]hecks 1 to 5/);
  assert.match(text, /after that record/);
  assert.match(text, /[Cc]heck 6/);
  assert.match(text, /before the record/);
});

test('the evidence rule has its callers', () => {
  for (const id of ['verify-checks', 'apply-command', 'apply-executor-direct']) {
    assert.equal(kindTo(id, 'verification-evidence'), 'conditional', id);
  }
});

test('an unverified required check is not a warning', () => {
  const sentence = prose(body('verify-instruction'))
    .split(/(?<=\.)\s/)
    .find((part) => /PASS_WITH_WARNINGS/.test(part));
  assert.ok(sentence);
  assert.match(sentence, /not required/);
});

test('missing prerequisite waits', () => {
  const text = prose(body('convergence-exceptions'));
  assert.match(text, /Missing prerequisite:/);
  assert.match(text, /no new receipt/);
  assert.equal(kindTo('convergence', 'convergence-exceptions'), 'conditional');
});

test('an artifact-level fix follows the revision procedure', () => {
  assert.equal(kindTo('convergence-exceptions', 'revision'), 'conditional');
  assert.doesNotMatch(prose(body('convergence')), /fix the artifact/);
});

test('apply-completed keeps one receipt per failed verify', () => {
  const text = prose(body('apply-completed'));
  assert.match(text, /exactly once/);
  assert.match(text, /Missing prerequisite:/);
  assert.match(text, /revision pending:/);
});

test('verify leaves a revision FAIL alone', () => {
  const text = prose(body('verify-instruction'));
  assert.match(text, /revision pending:/);
  assert.match(text, /overwrites? nothing/);
});

test('the verify template agrees with the decision rules', () => {
  const text = prose(body('verify.md'));
  assert.match(text, /FAIL[^.]*required|required[^.]*FAIL/);
  assert.match(text, /Missing prerequisite:/);
  assert.match(text, /## 6\. Project Checks/);
  assert.doesNotMatch(text, /PASS_WITH_WARNINGS[^.]*unverified required/);
});

test('a revision outranks a missing prerequisite', () => {
  const text = prose(body('apply-completed'));
  assert.match(text, /both/);
  assert.match(text, /revision state applies/);
});

test('check 6 may cite a result for the same tree', () => {
  assert.match(prose(body('verify-checks')), /current, trustworthy result for (?:that|the) same tree/);
});

test('A10 a non-required failure is listed, not raised', () => {
  const text = prose(body('ship-monitor'));
  assert.match(text, /listed/);
  assert.doesNotMatch(text, /reported, not fixed/);
  assert.match(prose(body('verification-evidence')), /not sent to the owner as warnings/);
});

test('A11 the ready gate is keyed by the head commit', () => {
  const text = prose(body('ship-project-checks'));
  assert.match(text, /head commit/);
  assert.match(text, /result for another commit does not count/);
  assert.match(text, /read again/);
});

test('gate listings are not committed', () => {
  const text = prose(body('ship-project-checks'));
  assert.match(text, /pull request body/);
  assert.match(text, /no commit/);
});

test('auto-merge needs every required check enforced', () => {
  assert.match(prose(body('ship-project-checks')), /Auto-merge not armed: <check> is not enforced by the base branch/);
});

test('auto-merge is withdrawn before a head change', () => {
  const text = prose(body('ship-project-checks'));
  assert.match(text, /--disable-auto/);
  assert.match(text, /gh pr ready <n> --undo/);
});

test('auto-merge is not armed unconditionally', () => {
  const step = body('ship-resume').split('\n').find((line) => line.startsWith('10. **Ready**'));
  assert.ok(step);
  assert.match(step, /enforces every/);
  assert.match(step, /Auto-merge not armed:/);
});

test('every head change withdraws auto-merge first', () => {
  for (const id of ['ship-monitor', 'ship-monitor-fixes', 'moved-head']) {
    const text = prose(body(id));
    const withdraw = text.search(/withdraw/);
    const push = text.search(/push/);
    assert.ok(readTo(id, 'ship-project-checks') || (withdraw >= 0 && withdraw < push), id);
  }
});

test('A11 a changed head needs the checks again', () => {
  const text = prose(body('ship-project-checks'));
  assert.match(text, /new head/);
  assert.match(text, /earlier pass does not count/);
});

// ---- Task 9: docs ----

test('every acceptance id has a test', async () => {
  const source = await readFile(join(ROOT, 'tests/adaptive.test.ts'), 'utf8');
  const titles = [...source.matchAll(/^test\('([^']+)'/gm)].map((match) => match[1]);
  for (const id of Object.keys(ACCEPTANCE)) {
    assert.ok(
      titles.some((title) => title?.startsWith(`${id} `)),
      `no test title starts with "${id} "`,
    );
  }
});

test('layout locates the adaptive units', () => {
  const text = body('layout');
  for (const name of [
    'entry-check.md',
    'entry-recovery.md',
    'outcome.md',
    'feasibility.md',
    'owner-boundary.md',
    'project-guidance.md',
    'evidence.md',
    'work-decisions.md',
    'revision.md',
    'project-checks.md',
    'delegation-test.md',
    'executor-choice.md',
    'convergence-exceptions.md',
  ]) {
    assert.ok(text.includes(name), name);
  }
});

test('workflow describes the outcome and the decisions', () => {
  const text = prose(body('workflow'));
  assert.match(text, /ready/);
  assert.match(text, /six checks/);
  assert.match(text, /tasks-only/);
  assert.doesNotMatch(text, /five checks/);
});

test('installation names the opt-in row and branch protection', () => {
  const text = body('installation');
  assert.match(text, /\| Planning depth of a change \| Tasks-only planning allowed \|/);
  assert.match(prose(text), /branch protection/);
});

// ---- Final review fixes ----

test('a revision FAIL without its pending line restarts the revision', () => {
  const text = prose(body('convergence-exceptions'));
  assert.match(text, /no `Revision: pending` line/);
  assert.match(text, /restart the \[revision procedure\]/);
});

test('a tick without its evidence reference keeps check 2 open and blocks the gate', () => {
  assert.match(prose(body('verify-checks')), /without its evidence reference counts as unticked/);
  assert.match(prose(body('verify-instruction')), /check 2 not passing/);
  assert.match(prose(body('ship-resume')), /tasks `- \[x\]` with evidence/);
});

test('an owner follow-up after finalize drops the pending line it answers', () => {
  assert.match(prose(body('entry-recovery')), /drops? the pending line/);
});

// ---- Minors worked after the final review ----

test('the guard states every caller, including entry recovery', () => {
  assert.match(prose(body('review-guard')), /when entry recovery calls it/);
});

test('review records name only criteria that exist', () => {
  const records = prose(body('records'));
  const criteria = prose(body('mode-criteria'));
  const named = /switched \(([^)]+)\)/.exec(records.replace(/<criterion>/g, ''));
  assert.ok(named, 'an example criterion');
  assert.ok(criteria.includes(named[1] ?? ''), `${named[1]} is a criterion`);
});

test('a recorded tasks-only is rechecked against the opt-in at every entry check', () => {
  assert.match(prose(body('work-decisions')), /recorded `tasks-only`\*{0,2} is checked against the opt-in row at every entry check/);
});

test('the plan step decides a pending Planning line before writing', () => {
  const text = prose(body('plan-instruction'));
  assert.match(text, /Decide a pending `Planning:` line first/);
  assert.ok(text.search(/Decide a pending/) < text.search(/Write the plan by/));
});

test('entry recovery stays reachable from the entry check and the guard stays callable from it', () => {
  assert.equal(kindTo('entry-check', 'entry-recovery'), 'conditional');
  assert.equal(kindTo('entry-recovery', 'review-guard'), 'conditional');
  assert.equal(kindTo('entry-recovery', 'revision'), 'conditional');
  assert.equal(kindTo('entry-recovery', 'brainstorm-outcome'), 'conditional');
  assert.match(prose(body('entry-check')), /apply and when resuming a change, also follow the \[fuller check\]/i);
});
