import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, posix, relative } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { measure } from '../tools/budget.ts';
import { analyze, type Edge, type Graph } from '../tools/graph.ts';
import { render, type Output } from '../tools/render.ts';
import { load, type Project } from '../tools/source.ts';

const SRC = fileURLToPath(new URL('../src', import.meta.url));
const SCHEMA = 'openspec/schemas/superspec';

/** Every unit Task 9 owns, with the path and kind it is authored under. */
const REVIEW_UNITS = [
  ['mode', 'review/rules/mode.md', 'rule'],
  ['mode-criteria', 'review/references/mode-criteria.md', 'reference'],
  ['outcomes', 'review/rules/outcomes.md', 'rule'],
  ['planning-review', 'review/procedures/planning.md', 'procedure'],
  ['planning-inputs', 'review/references/planning-inputs.md', 'reference'],
  ['review-guard', 'review/procedures/guard.md', 'procedure'],
  ['round', 'review/procedures/round.md', 'procedure'],
  ['fallback', 'review/procedures/fallback.md', 'procedure'],
  ['fallback-retry', 'review/procedures/fallback-retry.md', 'procedure'],
  ['fix', 'review/procedures/fix.md', 'procedure'],
  ['check', 'review/procedures/check.md', 'procedure'],
  ['check-resume', 'review/procedures/check-resume.md', 'procedure'],
  ['stop-check', 'review/procedures/recovery.md', 'procedure'],
  ['clear', 'review/procedures/clear.md', 'procedure'],
  ['clear-result', 'review/procedures/clear-result.md', 'procedure'],
  ['batch', 'review/procedures/batch.md', 'procedure'],
  ['catch-up', 'review/procedures/catch-up.md', 'procedure'],
  ['recheck', 'review/procedures/recheck.md', 'procedure'],
  ['records', 'review/references/records.md', 'reference'],
  ['child-role', 'review/references/child-role.md', 'reference'],
] as const;

/** The four operation-named entry points from Task 1. */
const ENTRYPOINTS = [
  ['reviewer-selection', 'entrypoints/reviewer-selection.md'],
  ['breakdown-review', 'entrypoints/breakdown-review.md'],
  ['head-review-entry', 'entrypoints/head-review.md'],
  ['ship-resume-entry', 'entrypoints/ship-resume.md'],
  ['apply-completed', 'entrypoints/apply-completed.md'],
] as const;

const PLANNING_STEPS = ['proposal', 'design', 'specs', 'tasks', 'plan'] as const;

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
  const root = await mkdtemp(join(tmpdir(), 'superspec-review-'));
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

function readTo(id: string, unit: string): Edge | undefined {
  return state().output.reads.find((read) => read.from === id && read.to === unit);
}

/** Collapse whitespace so a policy sentence can be asserted across line wraps. */
function prose(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Assert a policy phrase, ignoring how the source wraps its lines. */
function contains(text: string, phrase: string): void {
  assert.ok(prose(text).includes(prose(phrase)), `missing policy phrase: ${phrase}`);
}

/** Assert a policy pattern, ignoring how the source wraps its lines. */
function matches(text: string, pattern: RegExp): void {
  assert.match(prose(text), pattern);
}

/** Every local link target of a Markdown file, resolved from that file. */
function localTargets(text: string, source: string): string[] {
  const targets: string[] = [];
  for (const match of text.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const url = match[1] ?? '';
    if (url.startsWith('#') || url.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(url)) {
      continue;
    }
    const path = url.split('#')[0] ?? '';
    if (path.length > 0) {
      targets.push(posix.normalize(posix.join(posix.dirname(source), path)));
    }
  }
  return targets;
}

test('stages every real review source and the five stable entry points', () => {
  const { project, output } = state();

  for (const [id, path, type] of REVIEW_UNITS) {
    const unit = project.units.get(id);
    assert.equal(unit?.path, path, id);
    assert.equal(unit?.type, type, id);
  }
  for (const [id, path] of ENTRYPOINTS) {
    const unit = project.units.get(id);
    assert.equal(unit?.path, path, id);
    assert.equal(unit?.type, 'instruction', id);
    assert.ok(output.files.has(`${SCHEMA}/${path}`), `missing emitted ${path}`);
  }

  for (const path of [
    'rules/mode.md',
    'references/mode-criteria.md',
    'rules/outcomes.md',
    'procedures/planning.md',
    'procedures/guard.md',
    'procedures/round.md',
    'procedures/fallback.md',
    'procedures/fallback-retry.md',
    'procedures/fix.md',
    'procedures/check.md',
    'procedures/clear.md',
    'procedures/clear-result.md',
    'procedures/batch.md',
    'procedures/catch-up.md',
    'procedures/recheck.md',
    'procedures/recovery.md',
    'references/planning-inputs.md',
    'references/records.md',
    'references/child-role.md',
    'entrypoints/reviewer-selection.md',
    'entrypoints/breakdown-review.md',
    'entrypoints/head-review.md',
    'entrypoints/ship-resume.md',
    'entrypoints/apply-completed.md',
  ]) {
    assert.ok(output.files.has(`${SCHEMA}/${path}`), `missing emitted ${path}`);
  }

  assert.equal(readTo('reviewer-selection', 'reviewer')?.kind, 'required');
  assert.equal(readTo('breakdown-review', 'round')?.kind, 'required');
  assert.equal(readTo('round', 'reviewer')?.kind, 'required');
  assert.ok(state().graph.edges.some((edge) => edge.from === 'head-review-entry' && edge.to === 'head-review' && edge.kind === 'include'));
  assert.equal(readTo('head-review-entry', 'round')?.kind, 'required');
  assert.equal(readTo('ship-resume-entry', 'ship-resume')?.kind, 'required');
  assert.equal(readTo('apply-completed', 'apply-receipt-step')?.kind, 'required');
  assert.equal(readTo('apply-completed', 'convergence')?.kind, 'required');
  for (const target of ['verify-instruction', 'finalize-instruction']) {
    assert.ok(
      state().graph.edges.some(
        (edge) =>
          edge.from === 'apply-completed' &&
          edge.to === target &&
          edge.kind === 'handoff' &&
          edge.destination?.kind === 'cli',
      ),
      `apply-completed is missing its CLI handoff to ${target}`,
    );
  }

  for (const artifact of PLANNING_STEPS) {
    assert.equal(readTo(`${artifact}-instruction`, 'planning-review')?.kind, 'required', artifact);
  }
  assert.equal(readTo('planning-review', 'planning-inputs')?.kind, 'required');
  assert.equal(readTo('planning-review', 'mode')?.kind, 'required');
  assert.equal(readTo('review-guard', 'mode')?.kind, 'required');
  assert.equal(readTo('plan-instruction', 'review-guard')?.kind, 'required');
  assert.equal(readTo('plan-instruction', 'stop-check')?.kind, 'required');
});

test('apply-completed entry carries shared obligations, whole-branch review gap and idempotent re-entry', () => {
  const entry = body('apply-completed');

  assert.ok(
    state().graph.edges.some(
      (edge) =>
        edge.from === 'apply-completed' && edge.to === 'step-entry' && edge.kind === 'include',
    ),
    'apply-completed must begin with the shared step entry',
  );
  contains(entry, 'Question boundary: follow the [question boundary]');
  contains(entry, 'Stop check: before anything else in this step');
  assert.equal(readTo('apply-completed', 'apply-review')?.kind, 'conditional');
  assert.equal(readTo('apply-completed', 'apply-review-branch')?.kind, 'conditional');
  assert.equal(readTo('apply-completed', 'apply-receipt-step')?.kind, 'required');
  assert.equal(readTo('apply-completed', 'convergence')?.kind, 'required');
  matches(entry, /Before writing the first receipt.*complete any outstanding whole-branch review|No `apply\.md` receipt: before writing the first receipt, complete any outstanding whole-branch review/);
  matches(entry, /Do not write the receipt while a commit after the whole-branch review is unreviewed, except after the cap and except commits of the verify loop after the first receipt/);
  matches(entry, /resume the ledger loop if it was interrupted/);
  matches(entry, /No `apply\.md` receipt: before writing the first receipt.*write `apply\.md` by the \[receipt procedure\]\([^)]*\) per `templates\/apply\.md` with `Iteration: 1`/);
  matches(entry, /Receipt exists, but `verify\.md` is missing or its `Iteration` differs from `apply\.md`: produce `verify\.md`/);
  matches(entry, /Same-iteration `verify\.md` Overall Decision is `PASS` or `PASS_WITH_WARNINGS`: rewrite nothing; go to finalize \(`openspec instructions finalize`\), which follows \[ship resume\]/);
  matches(entry, /Same-iteration `verify\.md` Overall Decision is `FAIL`: follow convergence .* this verify-loop path continues without a new whole-branch review/);
  matches(entry, /iteration > 5 stops and reports/);
  assert.ok(
    state().graph.edges.some(
      (edge) =>
        edge.from === 'apply-completed' &&
        edge.to === 'verify-instruction' &&
        edge.kind === 'handoff' &&
        edge.destination?.kind === 'cli',
    ),
  );
  assert.ok(
    state().graph.edges.some(
      (edge) =>
        edge.from === 'apply-completed' &&
        edge.to === 'finalize-instruction' &&
        edge.kind === 'handoff' &&
        edge.destination?.kind === 'cli',
    ),
  );
});

test('apply-completed FAIL re-entry keeps verify-loop convergence ownership without whole-branch re-review', () => {
  const entry = body('apply-completed');
  const proseEntry = prose(entry);
  const passAt = proseEntry.indexOf('Same-iteration `verify.md` Overall Decision is `PASS`');
  const failAt = proseEntry.indexOf('Same-iteration `verify.md` Overall Decision is `FAIL`');
  assert.ok(passAt >= 0 && failAt > passAt, 'FAIL must follow the passing-verify state');

  matches(
    entry,
    /No `apply\.md` receipt: before writing the first receipt, complete any outstanding whole-branch review/,
  );
  matches(
    entry,
    /Do not write the receipt while a commit after the whole-branch review is unreviewed, except after the cap and except commits of the verify loop after the first receipt/,
  );
  matches(
    entry,
    /FAIL`: follow convergence — fix code or artifacts or add tasks, commit, write the next receipt iteration and verify again; this verify-loop path continues without a new whole-branch review; iteration > 5 stops and reports/,
  );
  assert.equal(readTo('apply-completed', 'apply-review')?.kind, 'conditional');
  assert.equal(readTo('apply-completed', 'apply-review-branch')?.kind, 'conditional');
});

test('a round asks for the verdict and hands every finding to the fix owner', () => {
  const round = body('round');
  const fix = body('fix');

  contains(round, 'Verdict: <n> critical, <n> high, <n> low');
  matches(round, /plain-text line/);
  contains(round, 'Critical, Important and Minor');
  matches(round, /Before deciding that a round ran, apply the \[failed round definition\]/);
  matches(round, /After every ordinary round with a finding, accepted or rejected, follow the \[fix procedure\]/);
  matches(round, /tell it not to edit files, commit or change the repository/);
  matches(round, /Use the session host's in-session subagent tool as it is; run the reviewer in the foreground where the host's tool can and wait for the child's final message/);
  matches(round, /When a round has failed, or its call was killed by the host's time limit, follow the \[retry and fallback\]/);
  matches(round, /This finding handoff does not apply to the check round/);
  matches(round, /fix the findings you accept and record why you reject any critical or high one/);
  matches(round, /the next round judges the fixes and the rejections/);
  assert.doesNotMatch(prose(round), /the caller runs the check procedure/);
  matches(round, /The caller owns the end-of-rounds decision and whether the check procedure runs/);
  assert.equal(readTo('round', 'fix')?.kind, 'conditional');
  assert.equal(readTo('round', 'fallback')?.kind, 'required');
  assert.equal(readTo('round', 'fallback-retry')?.kind, 'conditional');
  assert.equal(readTo('round', 'check'), undefined);

  matches(fix, /Fix the findings you accept and note why you reject any critical or high one/);
});

test('every child prompt carries its role marker from one shared owner', () => {
  const role = body('child-role');
  const round = body('round');
  const fix = body('fix');
  const check = body('check');
  const resume = body('check-resume');
  const apply = body('apply-review');
  const prompt = body('apply-review-prompt');
  const head = body('head-review-entry');

  contains(role, '<!-- superspec:child-role=reviewer-docs -->');
  contains(role, '<!-- superspec:child-role=reviewer-implementation -->');
  contains(role, '<!-- superspec:child-role=writer -->');
  matches(role, /first non-whitespace line/);
  matches(role, /Only that line counts; quoted material later is ignored/);
  matches(role, /Implementers and other child prompts stay unmarked/);
  matches(role, /planning, batched, catch-up and breakdown reviews/);
  matches(role, /apply task and whole-branch reviews, and head reviews/);
  matches(role, /writable post-cap fixer/);
  matches(role, /A check round inherits the role of the review it checks/);
  contains(role, "A failed child keeps its marker on retry and fallback: the review's role for a round, `writer` for the writable post-cap fixer");

  for (const [id, text] of state().output.bodies) {
    if (id === 'child-role') continue;
    assert.doesNotMatch(text, /<!--\s*superspec:child-role=/, `${id} duplicates a role marker`);
  }
  for (const id of ['round', 'fix', 'check', 'check-resume', 'planning-review', 'batch', 'catch-up', 'breakdown-review', 'head-review']) {
    assert.doesNotMatch(body(id), /first non-whitespace line/, `${id} duplicates placement policy`);
  }

  assert.equal(readTo('round', 'child-role')?.kind, 'required');
  matches(round, /review's child role from the \[child role marker\]/);
  matches(round, /Start its prompt with that role's marker/);
  assert.equal(readTo('fallback-retry', 'child-role')?.kind, 'required');
  matches(body('fallback-retry'), /retry and any fallback child prompt keep the failed child's marker by the \[child role marker\]\([^)]*\): the review's role for a round, \`writer\` for the writable post-cap fixer/);

  for (const [id, text] of [
    ['planning-review', body('planning-review')],
    ['batch', body('batch')],
    ['catch-up', body('catch-up')],
    ['breakdown-review', body('breakdown-review')],
  ] as const) {
    contains(text, '`reviewer-docs` child role');
    assert.ok(readTo(id, 'child-role'), `${id} does not link the child role marker`);
  }
  assert.equal(readTo('planning-review', 'child-role')?.kind, 'conditional');
  assert.equal(readTo('batch', 'child-role')?.kind, 'required');
  assert.equal(readTo('catch-up', 'child-role')?.kind, 'required');
  assert.equal(readTo('breakdown-review', 'child-role')?.kind, 'required');

  assert.equal(readTo('check', 'child-role')?.kind, 'required');
  assert.equal(readTo('check-resume', 'child-role')?.kind, 'required');
  matches(check, /It inherits the review's child role by the \[child role marker\]/);
  matches(resume, /The check round inherits the review's child role by the \[child role marker\]/);

  assert.equal(readTo('fix', 'child-role')?.kind, 'required');
  matches(fix, /Start its prompt with the \`writer\` marker from the \[child role marker\]/);
  matches(fix, /keeping its \`writer\` marker on retry and fallback/);

  assert.equal(readTo('apply-review', 'child-role')?.kind, 'required');
  assert.equal(readTo('apply-review-prompt', 'child-role')?.kind, 'required');
  matches(apply, /Every apply review uses the \`reviewer-implementation\` child role from the \[child role marker\]/);
  matches(prompt, /Start the prompt with the exact marker for the \`reviewer-implementation\` child role from the \[child role marker\]/);

  assert.equal(readTo('head-review-entry', 'child-role')?.kind, 'required');
  assert.ok(state().graph.edges.some((edge) => edge.from === 'head-review' && edge.to === 'child-role' && edge.kind === 'required'));
  matches(head, /`reviewer-implementation` \[child-role\]/);
});

test('a failed round is defined before success and then retried and replaced', () => {
  const fallback = body('fallback');
  const retry = body('fallback-retry');

  matches(fallback, /session host's in-session subagent tool call fails/);
  matches(fallback, /last non-empty output line, ignoring Markdown emphasis, backticks and colour codes, is not the verdict/);
  matches(fallback, /tool cannot start a child on the chosen reviewer's model and effort/);
  matches(fallback, /call that returns with a malformed or missing verdict is a failed round/);
  matches(fallback, /failed round gives no findings/);
  assert.doesNotMatch(prose(fallback), /command exits non-zero|stdout and stderr together/);
  matches(retry, /When a round has failed, retry it once on the same reviewer/);
  matches(retry, /is rerun once the same way; that rerun is the round's retry/);
  assert.doesNotMatch(prose(retry), /retry twice|second retry/);
  matches(retry, /A call killed by the host's time limit is rerun once the same way/);
  matches(retry, /that rerun is the round's retry/);
  matches(retry, /killed too, the round has failed/);
  matches(retry, /A failed round gives no findings/);
  matches(retry, /does not count as a round/);
  matches(retry, /rounds already completed still counting/);
  matches(retry, /rest of this review/);
  matches(retry, /separate child on the session's own model/);
  matches(retry, /started with the session host's in-session subagent tool whatever the chosen reviewer's model/);
  contains(retry, 'Reviewer for <step>: <cell> failed (<reason>); used <session model>');
  for (const step of [
    'artifact id',
    '`batched review`',
    '`catch-up review`',
    '`task <N>`',
    '`task <N>-<M>`',
    '`whole-branch review`',
    '`head`',
  ]) {
    contains(retry, step);
  }
  matches(retry, /`<cell>` is the run mark's cell or, for an owner's instruction, the reviewer as used/);
  contains(retry, '`<reason>` is the retry failure reason in the [failed round mechanics]');
  assert.equal(readTo('fallback-retry', 'failure')?.kind, 'required');
  assert.doesNotMatch(prose(retry), /error: <line>|timeout|no verdict|cannot start|exit <code>|stdout|stderr/);
  assert.doesNotMatch(prose(fallback), /first line of the tool error/);
  matches(retry, /next review starts from the chosen reviewer/);
  matches(retry, /stop and ask in the task thread; outside a conductor run, ask in the session/);
});

test('the cap converges and the four outcomes keep their check requirement', () => {
  const outcomes = body('outcomes');
  const check = body('check');

  contains(outcomes, '`clean`');
  contains(outcomes, '`capped`');
  contains(outcomes, '`fixed after cap`');
  contains(outcomes, '`owner cleared`');
  matches(outcomes, /`capped` when the cap was reached, you fixed every critical or high finding of the last round \(none open, no reviewer fix\) and the check round found no critical or high finding/);
  matches(outcomes, /`fixed after cap` when the reviewer made the fix after the cap \(kept by the owner when its stop was cleared\) and the check round found no critical or high finding/);
  matches(outcomes, /`owner cleared` when the owner cleared a stray-write or `fix failed` stop without keeping the reviewer's fix and the check round then found no critical or high finding, or cleared an `open after check` stop/);
  matches(outcomes, /Apply reviews write no outcome line/);
  assert.doesNotMatch(prose(outcomes), /apply ledger/);

  contains(check, 'End of the rounds');
  matches(check, /round with no critical or high finding ends the review with the outcome `clean`/);
  matches(check, /no check round runs, even when you fixed low findings of that round/);
  matches(check, /At the cap, every critical or high finding of the last round that you did not fix by the fix procedure is open, rejected ones included/);
  matches(check, /this is the single post-cap fix invocation, no caller repeats it/);
  matches(check, /one more read-only round, the check round/);
  matches(check, /does not count in `<rounds>`/);
  matches(check, /Fix nothing after it/);
  matches(check, /It is not an ordinary finding round: the round procedure's finding handoff does not apply/);
  matches(check, /The caller supplies its inputs and question, and the stop record/);
  matches(check, /Its inputs are the caller's inputs plus each critical or high finding of the last round/);
  contains(check, 'open after check <findings>');
  matches(check, /short names joined by `; `, with no comma/);

  const resume = body('check-resume');
  matches(resume, /After a cleared stop, run the check round on the reviewer the stop list records as in use/);
  matches(resume, /a recorded cell that cannot start is a failed round/);
  matches(resume, /A check round that fails for good outside a cleared stop stops and asks like any failed round/);
});

test('every review caller owns a complete end-of-rounds decision without an unconditional check read', () => {
  const check = body('check');
  const planning = body('planning-review');
  const batch = body('batch');
  const catchUp = body('catch-up');
  const breakdown = body('breakdown-review');
  const head = body('head-review-entry');

  matches(check, /round with no critical or high finding ends the review with the outcome `clean`/);
  matches(check, /no check round runs, even when you fixed low findings of that round/);
  for (const text of [planning, batch, catchUp, breakdown]) {
    matches(text, /A round with no critical or high finding ends the review `clean` with no check round, even when low findings were fixed; at the cap, follow the \[check procedure\]/);
  }
  matches(head, /a round with no critical or high finding ends review `clean` with no check round, even when low findings were fixed/);
  matches(head, /At a cap ending a round with a critical or high finding, follow the \[check procedure\]/);

  for (const id of ['planning-review', 'batch', 'catch-up', 'breakdown-review', 'head-review-entry'] as const) {
    assert.equal(readTo(id, 'check')?.kind, 'conditional', `${id} check link must be cap-only conditional`);
  }
  const reports = measure(state().graph, state().output);
  for (const id of ['plan', 'batch', 'catch-up', 'breakdown-review'] as const) {
    const report = reports.find(
      (candidate) =>
        (candidate.source === 'unit' || candidate.source === 'artifact') &&
        candidate.id === id &&
        candidate.metric === 'unit-words',
    );
    assert.ok(report, `no unit-words report for ${id}`);
    assert.equal(report.excess, 0, `${id} unit words is ${report.actual}/${report.limit}`);
    const owner = id === 'plan' ? 'planning-review' : id;
    assert.ok(report.contributors.some((contributor) => contributor.id === owner), `${id} mandatory budget omits ${owner}`);
    assert.ok(!report.contributors.some((contributor) => contributor.id === 'check'), `${id} mandatory budget includes cap-only check`);
  }
});

test('the writable fix records HEAD and compares it for stray writes', () => {
  const fix = body('fix');
  const inputs = body('planning-inputs');

  contains(fix, 'git rev-parse HEAD');
  contains(fix, 'git status --porcelain -z --untracked-files=all');
  contains(fix, 'git hash-object');
  contains(fix, '`deleted` for a deleted one');
  matches(fix, /in the session or under `\$\(git rev-parse --git-dir\)`, never in the worktree/);
  matches(fix, /A moved HEAD, or a file whose entry or hash changed and that the prompt did not allow, is a stray write/);
  matches(fix, /each record being compared with the one taken before the first attempt/);
  matches(fix, /gitignored files are not checked/);
  matches(fix, /undo nothing/);
  matches(fix, /The fix has failed when its call fails or cannot start/);
  matches(fix, /same retry, fallback and listing as a round/);
  matches(fix, /write its listing only after its last comparison/);
  matches(fix, /name in its prompt the files it may change/);
  matches(fix, /start the reviewer of the last completed round once more, allowed to edit, with the session host's in-session subagent tool \(trusted\)/);
  assert.doesNotMatch(prose(fix), /command exits non-zero|writable recipe/);

  contains(inputs, 'for `specs`, any file under `specs/`');
  contains(inputs, '`brainstorm.md` and any other artifact of the change a finding names');
  contains(inputs, 'For a Batched or catch-up review: only the planning files under review');
});

test('a cleared stop runs its checks once and every cleared branch has an owner', () => {
  const recovery = body('stop-check');
  const clear = body('clear');
  const result = body('clear-result');

  contains(recovery, 'Stopped:');
  matches(recovery, /without `, cleared` stops the step: report it/);
  matches(recovery, /the review guard included/);
  matches(recovery, /An uncleared `Stopped:` entry wins over a cleared one/);
  matches(recovery, /With `, cleared`, follow the \[clear procedure\].* before either check/);
  matches(recovery, /it owns the interruption exception, the one check of the fix, the check round, the replacement of the entry and the result line/);
  assert.equal(readTo('stop-check', 'clear')?.kind, 'conditional');
  assert.doesNotMatch(prose(recovery), /Cleared stop without a stop list/, 'clear owns the legacy branch');

  matches(clear, /Only a listed stray-write or `fix failed` entry gets the interruption exception/);
  matches(clear, /`open after check` and a legacy stop without a stop list take the paths below/);

  // The interruption exception comes before either check in the owner.
  const interrupted = prose(clear).indexOf('First check the interruption exception');
  const fixCheck = prose(clear).indexOf('After the one check of the fix');
  assert.ok(interrupted >= 0 && fixCheck > interrupted, 'the interruption exception must come first');
  matches(clear, /Run neither check again: replace the entry with its record as the clean path below does/);

  matches(clear, /After the one check of the fix against its `<artifact>`, run that review's \[check round\]/);
  matches(clear, /put `check round: clean` in place of the stop list's "awaiting the owner" marks/);
  matches(clear, /With a critical or high finding, in one edit call replace the entry with its record/);
  const cleanText = prose(clear);
  const cleanStart = cleanText.indexOf('With no critical or high finding');
  assert.ok(cleanStart >= 0);
  const cleanResult = cleanText.indexOf('write the result line', cleanStart);
  const cleanReplace = cleanText.indexOf('then replace the entry', cleanStart);
  assert.ok(cleanResult >= 0 && cleanReplace > cleanResult, 'the clean result line is written before the entry is replaced');
  matches(clear, /add the new stop's list .* followed by `Stopped: open after check <findings> in <artifact>`/);
  matches(clear, /check round fails for good.* leave the entry as it is/);
  matches(clear, /`open after check`: run no check round. Write the result line by the cleared result line when there is one, `owner cleared`; then in one edit replace the entry with the findings/);
  matches(clear, /check the fix it names once against its `<artifact>`, with no check round/);
  const legacyStart = cleanText.indexOf('with no stop list:');
  assert.ok(legacyStart >= 0);
  const legacyResult = cleanText.indexOf('Write the result line as before', legacyStart);
  const legacyReplace = cleanText.indexOf('then replace the entry', legacyStart);
  assert.ok(legacyResult >= 0 && legacyReplace > legacyResult, 'the legacy result line is written before the entry is replaced');
  contains(clear, 'Cleared stop without a stop list: no check round');
  matches(clear, /then replace the entry with the finding, the fix \(none if the owner reverted it\), the stray files and the owner's call/);
  assert.equal(readTo('clear', 'check')?.kind, 'conditional');
  assert.equal(readTo('clear', 'planning-inputs')?.kind, 'required');
  assert.equal(readTo('clear', 'clear-result')?.kind, 'conditional');
  assert.doesNotMatch(prose(clear), /Catch-up review: <rounds>/, 'the result grammar has one owner');

  contains(result, '`Catch-up review: <rounds> rounds, <outcome>`');
  contains(result, '`Batched review: <rounds> rounds, <outcome>`');
  contains(result, '`reviewRounds`, else 5');
  matches(result, /`fixed after cap`, or `owner cleared` when no fix was kept/);
  matches(result, /always `owner cleared` for an `open after check` entry/);
  assert.equal(readTo('clear-result', 'records')?.kind, 'conditional');
});

test('planning inputs and the review records have one owner and one listing location', () => {
  const planning = body('planning-review');
  const inputs = body('planning-inputs');
  const records = body('records');

  contains(inputs, "the change's input (the task file when there is one), `brainstorm.md` and every artifact they depend on");
  matches(inputs, /can the change be implemented correctly from these files alone in a fresh session/);
  matches(inputs, /listing goes under "Decided without you" in the change's `brainstorm.md`/);
  contains(inputs, 'Stopped: <reason> in <artifact>');
  matches(inputs, /with the stop list as one block directly before it/);
  matches(inputs, /`batched review of <files>` or `catch-up review of <files>`/);
  matches(inputs, /takes `<artifact>` from the last ` in ` of the line/);
  assert.equal(readTo('planning-review', 'planning-inputs')?.kind, 'required');
  assert.equal(readTo('planning-review', 'mode')?.kind, 'required');
  assert.equal(readTo('review-guard', 'mode')?.kind, 'required');
  assert.doesNotMatch(prose(planning), /the change's input \(the task file/, 'inputs have one owner');

  contains(records, 'Re-check: holds');
  contains(records, 'Re-check: switched (<criterion>)');
  contains(records, '`Batched review: <rounds> rounds, <outcome>`');
  contains(records, '`Catch-up review: pending`');
  contains(records, '`Catch-up review: <rounds> rounds, <outcome>`');
  matches(records, /`<outcome>` is an outcome value of the Review rule, `owner cleared` included, and `<rounds>` does not count the check round/);
  matches(records, /A review that stops for the owner writes no result line; the clear procedure writes it/);
  matches(records, /replace its copy instead of adding one/);
  matches(records, /listing location its caller names/);
  contains(records, '`fixed by you: <files>`');
  contains(records, '`fixed by the reviewer: <files>`');
  matches(records, /marked as awaiting the owner/);
  matches(records, /names the reviewer in use/);
  assert.doesNotMatch(prose(records), /only after a clean check round/, 'the clear algorithm has one owner');
});

test('a passing re-check keeps batch while only the switch branch runs a catch-up', () => {
  const recheck = body('recheck');
  const batch = body('batch');
  const planning = body('planning-review');

  matches(recheck, /At `tasks`, in `batch` mode with `Source: criteria`/);
  matches(recheck, /All hold: write `Re-check: holds`/);
  matches(recheck, /write `Re-check: holds` in the Review mode entry and copy it under "Decided without you" by the \[records reference\]/);
  matches(recheck, /The mode stays `batch` and the review stays deferred to `plan`: leave the mode, `Source` and criterion lines unchanged and run no catch-up review/);
  matches(recheck, /Do not review `tasks.md` here: `plan` reviews it/);
  matches(recheck, /one edit call that replaces the whole `## Review mode` section/);
  matches(recheck, /`Mode: per-artifact` \(keeping `Source: criteria`\)/);
  contains(recheck, 'Re-check: switched (<criterion>)');
  matches(recheck, /If one call is not possible, write `Catch-up review: pending` first and `Mode` after it/);
  matches(recheck, /Then run one catch-up review by the \[catch-up procedure\]/);
  matches(recheck, /Only this branch runs a catch-up review/);
  assert.equal(readTo('recheck', 'catch-up')?.kind, 'conditional');
  assert.equal(readTo('recheck', 'records')?.kind, 'conditional');

  matches(batch, /`batch` mode, `plan` runs the Review rule once/);
  matches(batch, /also asks whether these artifacts agree with each other/);
  matches(batch, /does not re-check the criteria/);
  matches(batch, /ends before the hand-off to apply and before `task-run`'s phase report/);
  assert.equal(readTo('batch', 'round')?.kind, 'required');
  assert.equal(readTo('batch', 'planning-inputs')?.kind, 'required');
  assert.equal(readTo('batch', 'check')?.kind, 'conditional');
  assert.equal(readTo('batch', 'stop-check')?.kind, 'conditional');
  assert.equal(readTo('batch', 'outcomes')?.kind, 'conditional');

  matches(planning, /an accepted `batch` entry defers it to the `plan` step/);
  assert.equal(readTo('planning-review', 'catch-up')?.kind, 'conditional');
  assert.equal(readTo('mode', 'catch-up'), undefined, 'mode rule must not read a procedure under the type matrix');
});

test('the guard resolves mode, catch-up and batched work through their owners', () => {
  const guard = body('review-guard');

  matches(guard, /Run only after the stop check/);
  matches(guard, /An uncleared `Stopped:` entry stops the step before the guard/);
  matches(guard, /Before deciding it, follow the \[review mode rule\].*; it alone owns validity, unsupported values and the default/);
  matches(guard, /Finish an interrupted switch/);
  matches(guard, /pending catch-up review/);
  matches(guard, /run it by the \[catch-up procedure\]/);
  matches(guard, /Batched review/);
  matches(guard, /runs no review when none is due/);
  matches(guard, /Do not hand off or implement before the guard has finished/);
  matches(guard, /interrupted per-artifact review of `plan.md` is not resumed/);

  const order = [
    'Finish an interrupted switch',
    'Run the Re-check',
    'Run a pending catch-up review',
    'Run the Batched review',
  ].map((marker) => prose(guard).indexOf(marker));
  for (let index = 1; index < order.length; index += 1) {
    assert.ok((order[index] ?? -1) > (order[index - 1] ?? -1), 'guard steps are out of order');
  }
  assert.equal(readTo('review-guard', 'mode')?.kind, 'required');
  assert.equal(readTo('review-guard', 'catch-up')?.kind, 'conditional');
  assert.equal(readTo('review-guard', 'batch')?.kind, 'conditional');
  assert.equal(readTo('review-guard', 'recheck')?.kind, 'conditional');
});

test('mode criteria, validity and the later switch have one decision owner', () => {
  const mode = body('mode');
  const criteria = body('mode-criteria');
  const planning = body('planning-review');

  matches(criteria, /`batch` only when every criterion below holds/);
  matches(criteria, /A criterion that fails, or that you cannot settle, makes it `per-artifact`/);
  for (const criterion of ['Scope', 'No breaking spec change', 'No migration', 'Small work', 'No sensitive area']) {
    contains(criteria, criterion);
  }
  matches(criteria, /2 or fewer capabilities touched/);
  matches(criteria, /8 or fewer `- \[ \]` checkboxes/);
  matches(criteria, /rows that start "In a conductor run:".*do not count/s);
  matches(criteria, /Without a readable policy, only the named areas apply/);
  matches(criteria, /that mode wins over the criteria in either direction/);
  matches(criteria, /`Source: owner \(task file\)` or `Source: owner \(brainstorm\)`/);
  matches(criteria, /The Re-check does not change it/);
  matches(criteria, /Never set an override yourself/);
  assert.equal(readTo('mode', 'mode-criteria')?.kind, 'conditional');

  matches(mode, /The entry is valid when `Mode` is `batch` or `per-artifact`, `Source` is `criteria`, `owner \(task file\)` or `owner \(brainstorm\)`/);
  matches(mode, /Any other value, a missing or incomplete entry, or an entry with a `Re-check: switched` or `Catch-up review:` line is invalid: the mode is `per-artifact`/);
  matches(mode, /An owner who asks for `per-artifact` review after brainstorm gets it only while the mode is `batch`/);
  matches(mode, /set `Mode: per-artifact` \(keep `Source`\)/);
  matches(mode, /When `proposal\.md` already exists, write `Catch-up review: pending` in the Review mode entry before updating "Decided without you"/);
  const modeText = prose(mode);
  const proposalExists = modeText.indexOf('When `proposal.md` already exists');
  const pendingAt = modeText.indexOf('write `Catch-up review: pending`');
  const listingAt = modeText.indexOf('updating "Decided without you"', proposalExists);
  assert.ok(pendingAt > proposalExists && listingAt > pendingAt, 'pending precedes the listing when proposal.md exists');
  const catchUpAt = modeText.indexOf('run one catch-up review at once');
  assert.ok(catchUpAt > listingAt, 'the immediate catch-up follows the listing update');
  matches(mode, /If `proposal\.md` exists, then run one catch-up review at once by the catch-up procedure over the planning artifacts written so far; later artifacts are reviewed at their steps/);
  matches(mode, /otherwise write no pending line/);
  matches(mode, /Update that listing either way, copying the pending line only with `proposal\.md`/);
  matches(mode, /write no pending line/);
  matches(mode, /a request while already `per-artifact` changes nothing/);
  matches(mode, /Planning and the Review guard dispatch a pending line/);
  matches(mode, /List the mode and any override under "Decided without you"/);

  // The mutation has one owner; planning only dispatches the resulting line.
  matches(planning, /When the Review mode entry reads `Catch-up review: pending`, whether from a switch or the owner's later request, run one catch-up review by the \[catch-up procedure\]/);
  assert.doesNotMatch(prose(planning), /set `Mode: per-artifact`/);
  assert.doesNotMatch(prose(planning), /add `Catch-up review: pending`/);
  matches(planning, /Before deciding it, follow the \[review mode rule\].*; it alone owns validity, unsupported values and the default/);
  matches(planning, /An accepted `per-artifact` entry runs this review now/);
  assert.equal(readTo('planning-review', 'mode')?.kind, 'required');
  assert.equal(readTo('planning-review', 'catch-up')?.kind, 'conditional');
  assert.equal(readTo('mode', 'catch-up'), undefined, 'mode rule must not read a procedure under the type matrix');
});

test('the entry points state their contracts and breakdown stops stay caller-owned', () => {
  const selection = body('reviewer-selection');
  const breakdown = body('breakdown-review');
  const head = body('head-review-entry');
  const ship = body('ship-resume-entry');

  matches(selection, /Choose the reviewer and cap for one review/);
  matches(selection, /the task thread, or the conductor's phase sentence/);
  matches(selection, /the review's `<step>` and the scope the instruction covers/);
  matches(selection, /where the listing goes/);
  matches(selection, /owns the order .* the cap and the listings/s);
  assert.doesNotMatch(prose(selection), /The reviewer is the first of these that applies/);

  matches(breakdown, /independent review of a task list or milestone plan/);
  matches(breakdown, /critical, high or low/);
  matches(breakdown, /the inputs reviewed and every artifact they depend on/);
  matches(breakdown, /the files the writable fix may change/);
  matches(breakdown, /the stop record and what follows the owner's `, cleared`/);
  matches(breakdown, /where the listings go/);
  matches(breakdown, /milestone plan's checks in `00-plan.md` and the thread's last message/);
  matches(breakdown, /write the stop list and `Stopped:` line in the caller's stop record at the caller's listing location/);
  matches(breakdown, /The caller owns that record, how the entry is resolved and how the review continues, and where any result line goes/);
  matches(breakdown, /do not use a change `brainstorm.md` stop check/);
  matches(breakdown, /Shared review behavior only: after the caller clears an entry that names a fix, check that fix once before its continuation, and an `open after check` entry starts no check round/);
  assert.doesNotMatch(prose(breakdown), /check the fix once and run the check round by that procedure/, 'breakdown resolution is caller-owned');
  matches(breakdown, /not a change-folder planning review/);
  matches(breakdown, /no change `brainstorm.md` unless the caller names one/);
  assert.equal(readTo('breakdown-review', 'stop-check'), undefined, 'breakdown must not use the change stop check');
  assert.ok(!localTargets(breakdown, 'src/entrypoints/breakdown-review.md').some((target) => target.endsWith('procedures/recovery.md')));

  matches(head, /Review a pull request's head before it is marked ready/);
  matches(head, /Only a `Head review: ` line naming the current PR head counts/);
  matches(head, /`Head review stopped` never counts as the review/);
  matches(head, /Run every fresh eligible round by the \[round procedure\]/);
  matches(head, /Rounds end after a round with no critical or high finding, or at cap/);
  matches(head, /a round with no critical or high finding ends review `clean` with no check round/);
  matches(head, /At a cap ending a round with a critical or high finding, follow the \[check procedure\]/);
  assert.equal(readTo('head-review-entry', 'round')?.kind, 'required');
  assert.equal(readTo('head-review-entry', 'check')?.kind, 'conditional');

  matches(ship, /Locate the change and resume the ship flow at its first unfinished step/);
  matches(ship, /monitoring, push, ready-gate, review and auto-merge rules/);
  matches(ship, /Follow the \[resume procedure\]/);
});

test('review result lines go in the Review mode entry and copy under Decided without you', () => {
  const records = body('records');
  const batch = body('batch');
  const catchUp = body('catch-up');
  const recheck = body('recheck');
  const guard = body('review-guard');
  const template = file(`${SCHEMA}/templates/brainstorm.md`);

  matches(records, /planning review writes the review lines in the `## Review mode` entry of `brainstorm\.md` and copies them under "Decided without you"/);
  matches(records, /When a line changes, replace its copy instead of adding one/);
  matches(batch, /record `Batched review: <rounds> rounds, <outcome>` in the Review mode entry and copy it under "Decided without you"/);
  matches(catchUp, /write `Catch-up review: <rounds> rounds, <outcome>` in the Review mode entry, replacing `Catch-up review: pending` there, and replace its copy under "Decided without you"/);
  matches(recheck, /write `Re-check: holds` in the Review mode entry and copy it under "Decided without you"/);
  matches(recheck, /add the copies of the `Re-check:` and `Catch-up review:` lines/);
  matches(guard, /no `Batched review:` line is in the entry/);
  matches(guard, /add every missing part to the entry and its copies under "Decided without you"/);
  matches(template, /Later steps add Re-check, Batched review and Catch-up review lines\. Copy each under "Decided without you"\./);
  matches(body('mode'), /write `Catch-up review: pending` in the Review mode entry before updating "Decided without you"/);
  matches(body('clear-result'), /replace `Catch-up review: pending` in the Review mode entry with `Catch-up review: <rounds> rounds, <outcome>`/);
});

test('every stop overrides the decision policy and review procedures use operation names', () => {
  const fix = body('fix');
  const check = body('check');
  const apply = body('apply-review');

  matches(fix, /On a stray write, whatever the decision policy says, retry nothing, undo nothing and do not go on/);
  matches(check, /With a critical or high finding, whatever the decision policy says, give the caller's stop record `open after check <findings>`/);
  assert.doesNotMatch(prose(check), /did not fix in step 4|fixes of step 4|step [0-9]/);
  matches(check, /did not fix by the fix procedure is open/);
  matches(check, /after the fixes of that round and any fix after the cap/);
  assert.doesNotMatch(prose(apply), /Review rule's steps|steps? [0-9]/);
  matches(apply, /Not used in apply: the Review rule's post-cap fix, check round, owner stop and \[outcomes rule\]/);
});

test('the head review entry renders one heading and the apply step names its verify command once', () => {
  const head = body('head-review-entry');
  assert.equal((head.match(/^# Head review$/gm) ?? []).length, 1, 'head review entry has a duplicate heading');
  const command = body('apply-command');
  assert.equal((prose(command).match(/`openspec instructions verify`/g) ?? []).length, 1, 'verify command is repeated');
  matches(command, /produce `verify\.md` by the verify instruction \(`openspec instructions verify`\), running \*\*openspec-verify-change\*\*/);
});

test('a copied review fixture keeps every entry point and procedure reachable', async () => {
  const output = state().output;
  const root = await mkdtemp(join(tmpdir(), 'superspec-review-copy-'));
  try {
    for (const [path, text] of output.files) {
      if (!path.startsWith(`${SCHEMA}/`)) {
        continue;
      }
      const target = join(root, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, text, 'utf8');
    }

    for (const [, path] of ENTRYPOINTS) {
      const source = `${SCHEMA}/${path}`;
      const text = await readFile(join(root, source), 'utf8');
      const targets = localTargets(text, source);
      assert.ok(targets.length > 0, `${path} has no runtime read`);
      for (const target of targets) {
        assert.ok(target.startsWith(`${SCHEMA}/`), `${path} links outside the copied schema: ${target}`);
        await readFile(join(root, target), 'utf8');
      }
    }

    const planning = `${SCHEMA}/procedures/planning.md`;
    for (const target of localTargets(await readFile(join(root, planning), 'utf8'), planning)) {
      assert.ok(target.startsWith(`${SCHEMA}/`), `planning links outside the copied schema: ${target}`);
      await readFile(join(root, target), 'utf8');
    }

    const catchUp = `${SCHEMA}/procedures/catch-up.md`;
    for (const target of localTargets(await readFile(join(root, catchUp), 'utf8'), catchUp)) {
      await readFile(join(root, target), 'utf8');
    }

    const reviewer = `${SCHEMA}/rules/reviewer.md`;
    assert.ok(
      localTargets(await readFile(join(root, `${SCHEMA}/entrypoints/reviewer-selection.md`), 'utf8'), `${SCHEMA}/entrypoints/reviewer-selection.md`).includes(reviewer),
      'the copied entry point does not reach the copied reviewer rule',
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('every review source, entry point and conditional target stays within budget', () => {
  const reports = measure(state().graph, state().output);
  const ids = [...REVIEW_UNITS.map(([id]) => id), ...ENTRYPOINTS.map(([id]) => id), 'reviewer'];

  for (const id of ids) {
    for (const metric of ['source-words', 'source-lines', 'rendered-words', 'rendered-lines'] as const) {
      const report = reports.find(
        (candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
  }

  const targets = new Set<string>([
    ...REVIEW_UNITS.map(([id]) => id),
    ...ENTRYPOINTS.map(([id]) => id),
    ...PLANNING_STEPS.map((id) => id),
  ]);
  const seen = new Set<string>();
  for (const report of reports) {
    if (report.metric !== 'unit-words' && report.metric !== 'unit-hops') {
      continue;
    }
    if (!targets.has(report.id)) {
      continue;
    }
    const key = `${report.source}:${report.id}:${report.metric}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    assert.equal(report.excess, 0, `${report.id} ${report.metric} is ${report.actual}/${report.limit}`);
  }

  const plan = reports.find(
    (report) => report.source === 'artifact' && report.id === 'plan' && report.metric === 'unit-words',
  );
  assert.ok(plan);
  const contributors = plan.contributors.map((contributor) => contributor.id);
  assert.ok(contributors.includes('planning-review'));
  assert.ok(contributors.includes('planning-inputs'));
  assert.ok(contributors.includes('review-guard'));
  assert.ok(!contributors.includes('round'), 'the round must reset as a conditional target');
  assert.ok(!contributors.includes('reviewer'), 'the reviewer must stay behind the round');
});

test('keeps one owner for the verdict, the retry, the stray-write record and the branches', () => {
  const all = [
    ...REVIEW_UNITS.map(([id]) => body(id)),
    ...ENTRYPOINTS.map(([id]) => body(id)),
    body('reviewer'),
  ];

  const verdict = all.filter((text) => text.includes('Verdict: <n> critical, <n> high, <n> low'));
  assert.equal(verdict.length, 1, 'the verdict grammar must have one owner');
  assert.equal(verdict[0], body('round'));

  const retry = all.filter((text) => prose(text).includes('When a round has failed, retry it once on the same reviewer'));
  assert.deepEqual(retry, [body('fallback-retry')]);

  const record = all.filter((text) => text.includes('git status --porcelain -z --untracked-files=all'));
  assert.deepEqual(record, [body('fix')]);

  assert.doesNotMatch(prose(body('round')), /retry it once|the round's retry/);
  assert.doesNotMatch(prose(body('round')), /When a round has failed, retry it once/);
  assert.doesNotMatch(prose(body('stop-check')), /Cleared stop without a stop list|open after check .*replace/);
  assert.doesNotMatch(prose(body('records')), /only after a clean check round/);
  assert.doesNotMatch(prose(body('planning-review')), /the change's input \(the task file/);
  assert.doesNotMatch(prose(body('clear')), /Catch-up review: <rounds>/);
  assert.doesNotMatch(prose(body('breakdown-review')), /review\/procedures\/recovery\.md/);

  for (const text of all) {
    assert.doesNotMatch(text, /\]\(\s*https?:/i, 'runtime Markdown gained an external link');
  }
});
