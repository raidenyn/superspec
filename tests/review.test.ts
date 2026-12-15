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
const STANDINS = fileURLToPath(new URL('./fixtures/migration/src', import.meta.url));
const SCHEMA = 'openspec/schemas/superspec';

/** Every unit Task 9 owns, with the path and kind it is authored under. */
const REVIEW_UNITS = [
  ['mode', 'review/rules/mode.md', 'rule'],
  ['outcomes', 'review/rules/outcomes.md', 'rule'],
  ['planning-review', 'review/procedures/planning.md', 'procedure'],
  ['review-guard', 'review/procedures/guard.md', 'procedure'],
  ['round', 'review/procedures/round.md', 'procedure'],
  ['fix', 'review/procedures/fix.md', 'procedure'],
  ['check', 'review/procedures/check.md', 'procedure'],
  ['check-resume', 'review/procedures/check-resume.md', 'procedure'],
  ['stop-check', 'review/procedures/recovery.md', 'procedure'],
  ['clear', 'review/procedures/clear.md', 'procedure'],
  ['batch', 'review/procedures/batch.md', 'procedure'],
  ['recheck', 'review/procedures/recheck.md', 'procedure'],
  ['records', 'review/references/records.md', 'reference'],
] as const;

/** The four operation-named entry points from Task 1. */
const ENTRYPOINTS = [
  ['reviewer-selection', 'entrypoints/reviewer-selection.md'],
  ['breakdown-review', 'entrypoints/breakdown-review.md'],
  ['head-review-entry', 'entrypoints/head-review.md'],
  ['ship-resume-entry', 'entrypoints/ship-resume.md'],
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
 * Stage the test-only stand-ins first, then the real authoring sources over
 * them, so a real file always wins a path collision. The stand-ins cover only
 * the apply, verify and ship neighbours that Tasks 10 and 11 still own; every
 * review source comes from `src/`.
 */
async function createStaged(): Promise<Staged> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-review-'));
  await copyTree(STANDINS, join(root, 'src'));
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

test('stages every real review source and the four stable entry points', () => {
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
    'rules/outcomes.md',
    'procedures/planning.md',
    'procedures/guard.md',
    'procedures/round.md',
    'procedures/fix.md',
    'procedures/check.md',
    'procedures/recovery.md',
    'procedures/clear.md',
    'procedures/batch.md',
    'procedures/recheck.md',
    'references/records.md',
    'entrypoints/reviewer-selection.md',
    'entrypoints/breakdown-review.md',
    'entrypoints/head-review.md',
    'entrypoints/ship-resume.md',
  ]) {
    assert.ok(output.files.has(`${SCHEMA}/${path}`), `missing emitted ${path}`);
  }

  // The selection operation reaches the Task 8 owner, and a full review
  // reaches the round that requires it. The head and ship operations hand off
  // to the Task 11 shipping procedures staged here as test-only stand-ins.
  assert.equal(readTo('reviewer-selection', 'reviewer')?.kind, 'required');
  assert.equal(readTo('breakdown-review', 'round')?.kind, 'required');
  assert.equal(readTo('round', 'reviewer')?.kind, 'required');
  assert.equal(readTo('head-review-entry', 'head-review')?.kind, 'required');
  assert.equal(readTo('ship-resume-entry', 'ship-resume')?.kind, 'required');

  for (const artifact of PLANNING_STEPS) {
    assert.equal(readTo(`${artifact}-instruction`, 'planning-review')?.kind, 'required', artifact);
  }
  assert.equal(readTo('planning-review', 'round')?.kind, 'conditional');
  assert.equal(readTo('plan-instruction', 'review-guard')?.kind, 'required');
  assert.equal(readTo('plan-instruction', 'stop-check')?.kind, 'required');
});

test('a round ends on the verdict line and a failed round is retried then replaced', () => {
  const round = body('round');

  contains(round, 'Verdict: <n> critical, <n> high, <n> low');
  matches(round, /plain-text line/);
  matches(round, /last non-empty line of its output, stdout and stderr together/);
  matches(round, /ignoring Markdown emphasis, backticks and colour codes/);
  matches(round, /command exits non-zero/);
  matches(round, /cannot start a child on the chosen reviewer's instance, model and effort/);
  matches(round, /A command killed by the calling tool's own timeout is rerun once the same way/);
  matches(round, /that rerun is the round's retry/);
  matches(round, /killed too, the round has failed/);
  matches(round, /A failed round gives no findings/);
  matches(round, /does not count as a round/);
  matches(round, /Retry a failed round once on the same reviewer/);
  contains(round, 'rounds already completed still counting');
  matches(round, /rest of this review/);
  matches(round, /separate child on the session's own model/);
  contains(round, 'Reviewer for <step>: <cell> failed (<reason>); used <session model>');
  matches(round, /next review starts from the chosen reviewer/);
  matches(round, /fails a round and that round's retry, stop and ask/);
  for (const reason of ['exit <code>: <line>', 'timeout', 'no verdict', 'cannot start']) {
    contains(round, reason);
  }
});

test('the cap converges and the four outcomes keep their check requirement', () => {
  const outcomes = body('outcomes');
  const check = body('check');

  contains(outcomes, 'clean');
  contains(outcomes, 'capped');
  contains(outcomes, 'fixed after cap');
  contains(outcomes, 'owner cleared');
  matches(outcomes, /`clean` when it ended on a round with no critical or high finding/);
  matches(
    outcomes,
    /`capped` when the cap was reached, you fixed every critical or high finding of the last round \(none open, no reviewer fix\) and the check round found no critical or high finding/,
  );
  matches(
    outcomes,
    /`fixed after cap` when the reviewer made the fix after the cap \(kept by the owner when its stop was cleared\) and the check round found no critical or high finding/,
  );
  matches(
    outcomes,
    /`owner cleared` when the owner cleared a stray-write or `fix failed` stop without keeping the reviewer's fix and the check round then found no critical or high finding, or cleared an `open after check` stop/,
  );

  contains(check, 'End of the rounds');
  matches(check, /round with no critical or high finding ends the review with the outcome `clean`/);
  matches(check, /no check round runs, even when you fixed low findings of that round/);
  matches(check, /At the cap, every critical or high finding of the last round that you did not fix in step 4 is open, rejected ones included/);
  matches(check, /one more read-only round, the check round/);
  matches(check, /does not count in `<rounds>`/);
  matches(check, /Fix nothing after it/);
  contains(check, 'open after check <findings>');
  matches(check, /short names joined by `; `, with no comma/);

  const resume = body('check-resume');
  matches(resume, /After a cleared stop, run the check round on the reviewer the stop list records as in use/);
  matches(resume, /a recorded cell that cannot start is a failed round/);
  matches(resume, /A check round that fails for good outside a cleared stop stops and asks like any failed round/);
});

test('the writable fix records HEAD and compares it for stray writes', () => {
  const fix = body('fix');
  const planning = body('planning-review');

  contains(fix, 'git rev-parse HEAD');
  contains(fix, 'git status --porcelain -z --untracked-files=all');
  contains(fix, 'git hash-object');
  contains(fix, '`deleted` for a deleted one');
  matches(fix, /in the session or under `\$\(git rev-parse --git-dir\)`, never in the worktree/);
  matches(
    fix,
    /A moved HEAD, or a file whose entry or hash changed and that the prompt did not allow, is a stray write/,
  );
  matches(fix, /each record being compared with the one taken before the first attempt/);
  matches(fix, /gitignored files are not checked/);
  matches(fix, /undo nothing/);
  matches(fix, /The fix has failed when its command exits non-zero or cannot start/);
  matches(fix, /same retry, fallback and listing as a round/);
  matches(fix, /write its listing only after its last comparison/);
  matches(fix, /name in its prompt the files it may change/);

  contains(planning, 'for `specs`, any file under `specs/`');
  contains(planning, '`brainstorm.md` and any other artifact of the change a finding names');
  contains(planning, 'For a Batched or catch-up review, only the planning files under review');
});

test('a cleared listed stop runs one check while open after check runs none', () => {
  const recovery = body('stop-check');
  const clear = body('clear');

  contains(recovery, 'Stopped:');
  matches(recovery, /without `, cleared` stops the step: report it/);
  matches(recovery, /the review guard included/);
  matches(recovery, /An uncleared `Stopped:` entry wins over a cleared one/);
  matches(recovery, /With `, cleared`/);
  matches(recovery, /check the fix it names once/);
  matches(recovery, /an `open after check` entry runs no check round/);
  matches(recovery, /Cleared stop without a stop list: no check round/);
  assert.equal(readTo('stop-check', 'clear')?.kind, 'conditional');
  assert.equal(readTo('clear', 'check')?.kind, 'conditional');

  matches(clear, /after the one check of the fix, run that review's \[check round\]/);
  matches(clear, /from the stop list, on the reviewer the stop list records as in use/);
  matches(clear, /put `check round: clean` in place of the stop list's "awaiting the owner" marks/);
  matches(clear, /already carries `check round: clean`/);
  matches(clear, /do not run it again; replace the entry and go on/);
  matches(clear, /add the new stop's list .* followed by `Stopped: open after check <findings> in <artifact>`/);
  matches(clear, /check round fails for good.* leave the entry as it is/);
  contains(clear, 'Catch-up review: <rounds> rounds, <outcome>');
  contains(clear, 'Batched review: <rounds> rounds, <outcome>');
  contains(clear, '`reviewRounds`, else 5, or the current cap if a changed run mark hides it');
  matches(clear, /`fixed after cap`, or `owner cleared` when no fix was kept/);
});

test('planning inputs and the review records keep their listing grammar', () => {
  const planning = body('planning-review');
  const records = body('records');

  contains(planning, 'the change\'s input (the task file when there is one), `brainstorm.md` and every artifact they depend on');
  matches(planning, /can the change be implemented correctly from these files alone in a fresh session/);
  matches(planning, /listing goes under "Decided without you" in the change's `brainstorm.md`/);
  contains(planning, 'Stopped: <reason> in <artifact>');
  matches(planning, /with the stop list as one block directly before it/);
  matches(planning, /`batched review of <files>` or `catch-up review of <files>`/);
  matches(planning, /takes `<artifact>` from the last ` in ` of the line/);

  contains(records, 'Re-check: holds');
  contains(records, 'Re-check: switched (<criterion>)');
  contains(records, '`Batched review: <rounds> rounds, <outcome>`');
  contains(records, '`Catch-up review: pending`');
  contains(records, '`Catch-up review: <rounds> rounds, <outcome>`');
  matches(records, /`<outcome>` is an outcome value of the Review rule, `owner cleared` included, and `<rounds>` does not count the check round/);
  matches(records, /writes no result line/);
  matches(records, /only after a clean check round/);
  matches(records, /for an `open after check` entry, with `owner cleared` and no check round/);
  matches(records, /replace its copy there instead of adding one/);
  contains(records, '`fixed by you: <files>`');
  contains(records, '`fixed by the reviewer: <files>`');
  matches(records, /marked as awaiting the owner/);
  matches(records, /names the reviewer in use/);
});

test('batched, catch-up and re-check records share one switch', () => {
  const batch = body('batch');
  const recheck = body('recheck');
  const planning = body('planning-review');

  matches(batch, /`batch` mode, `plan` runs the Review rule once/);
  matches(batch, /also asks whether these artifacts agree with each other/);
  matches(batch, /does not re-check the criteria/);
  matches(batch, /ends before the hand-off to apply and before `task-run`'s phase report/);
  assert.equal(readTo('batch', 'round')?.kind, 'required');

  matches(recheck, /At `tasks`, in `batch` mode with `Source: criteria`/);
  matches(recheck, /All hold: write `Re-check: holds`/);
  matches(recheck, /Do not review `tasks.md` here: `plan` reviews it/);
  matches(recheck, /one edit call that replaces the whole `## Review mode` section/);
  matches(recheck, /`Mode: per-artifact` \(keeping `Source: criteria`\)/);
  contains(recheck, 'Re-check: switched (<criterion>)');
  matches(recheck, /naming the first of them in criterion order/);
  matches(recheck, /If one call is not possible, write `Catch-up review: pending` first and `Mode` after it/);
  matches(recheck, /add no second entry/);
  matches(recheck, /those of `proposal.md`, `design.md`, the specs, `tasks.md` and `plan.md` that exist/);
  matches(recheck, /A `plan.md` not written yet is reviewed at the `plan` step/);
  assert.equal(readTo('recheck', 'round')?.kind, 'required');

  matches(planning, /`batch` mode defers the review to the `plan` step/);
  matches(planning, /At `tasks` in `batch` mode with `Source: criteria`, the Re-check runs/);
});

test('the guard resumes interrupted reviews in order after the stop check', () => {
  const guard = body('review-guard');

  matches(guard, /Run only after the stop check/);
  matches(guard, /at `plan` before writing the plan, and at the start of the apply phase before implementing/);
  matches(guard, /An uncleared `Stopped:` entry stops the step before the guard/);
  matches(guard, /a missing or invalid entry is `per-artifact`/);
  matches(guard, /Finish an interrupted switch/);
  matches(guard, /interrupted switch/);
  matches(guard, /`Source: criteria` and when `tasks.md` exists/);
  matches(guard, /pending catch-up review/);
  matches(guard, /run the catch-up review over those of `proposal.md`, `design.md`, the specs, `tasks.md` and `plan.md` that exist/);
  matches(guard, /Batched review/);
  matches(guard, /The guard runs no review when none is due/);
  matches(guard, /Do not hand off or implement before the guard has finished/);
  matches(guard, /interrupted per-artifact review of `plan.md` is not resumed/);

  const order = ['Finish an interrupted switch', 'Re-check', 'Catch-up review', 'Batched review'].map(
    (marker) => prose(guard).indexOf(marker),
  );
  for (let index = 1; index < order.length; index += 1) {
    assert.ok((order[index] ?? -1) > (order[index - 1] ?? -1), 'guard steps are out of order');
  }
  assert.equal(readTo('review-guard', 'recheck')?.kind, 'conditional');
  assert.equal(readTo('review-guard', 'batch')?.kind, 'conditional');
});

test('mode criteria, owner override, validity and the default have one owner', () => {
  const mode = body('mode');
  const planning = body('planning-review');

  matches(mode, /`batch` only when every criterion below holds/);
  matches(mode, /A criterion that fails, or that you cannot settle, makes it `per-artifact`/);
  for (const criterion of ['Scope', 'No breaking spec change', 'No migration', 'Small work', 'No sensitive area']) {
    contains(mode, criterion);
  }
  matches(mode, /2 or fewer capabilities touched/);
  matches(mode, /8 or fewer `- \[ \]` checkboxes/);
  matches(mode, /rows that start "In a conductor run:".*do not count/s);
  matches(mode, /Without a readable policy, only the named areas apply/);
  matches(mode, /that mode wins over the criteria in either direction/);
  matches(mode, /`Source: owner \(task file\)` or `Source: owner \(brainstorm\)`/);
  matches(mode, /The Re-check does not change it/);
  matches(mode, /Never set an override yourself/);
  matches(mode, /set `Mode: per-artifact` \(keep `Source`\)/);
  matches(mode, /add `Catch-up review: pending`/);
  matches(mode, /The entry is valid when `Mode` and `Source` each carry one of their values/);
  matches(mode, /A change whose `brainstorm.md` has no valid entry is `per-artifact`/);
  matches(mode, /an entry with a `Re-check: switched` or `Catch-up review:` line, whatever `Mode:` says/);
  matches(mode, /List the mode, and the override when there is one, under "Decided without you"/);
  matches(mode, /Decide it yourself: do not ask the owner which mode to use/);

  assert.equal(readTo('planning-review', 'mode')?.kind, 'conditional');
  matches(planning, /`per-artifact` runs this artifact's review now/);
  matches(planning, /\[review mode rule\].*owns its validity and the default/s);
});

test('the entry points state the external caller contract without repeating policy', () => {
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
  matches(breakdown, /rounds/);
  matches(breakdown, /critical, high or low/);
  matches(breakdown, /the inputs reviewed and every artifact they depend on/);
  matches(breakdown, /can this work be implemented correctly from these files alone in a fresh session/);
  matches(breakdown, /the files the writable fix may change/);
  matches(breakdown, /the stop record and what follows the owner's `, cleared`/);
  matches(breakdown, /where the listings go/);
  matches(breakdown, /milestone plan's checks in `00-plan.md` and the thread's last message/);
  matches(breakdown, /not a change-folder planning review/);

  matches(head, /Review a pull request's head before it is marked ready/);
  matches(head, /Follow the \[head review procedure\]/);
  matches(head, /`Head review stopped` never counts as the review/);

  matches(ship, /Locate the change and resume the ship flow at its first unfinished step/);
  matches(ship, /monitoring, push, ready-gate, review and auto-merge rules/);
  matches(ship, /Follow the \[resume procedure\]/);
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

  // Each entry point and conditional target starts at hop zero with its own
  // required tree, so the expensive branches reset both limits.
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

  // The review branches are conditional reads, so a planning step's required
  // tree stops at the planning procedure and the guard; the reviewer and the
  // round are not charged to it.
  const plan = reports.find(
    (report) => report.source === 'artifact' && report.id === 'plan' && report.metric === 'unit-words',
  );
  assert.ok(plan);
  const contributors = plan.contributors.map((contributor) => contributor.id);
  assert.ok(contributors.includes('planning-review'));
  assert.ok(contributors.includes('review-guard'));
  assert.ok(!contributors.includes('round'), 'the round must reset as a conditional target');
  assert.ok(!contributors.includes('reviewer'), 'the reviewer must stay behind the round');
});

test('keeps one owner for the verdict, the retry and the stray-write record', () => {
  const all = [
    ...REVIEW_UNITS.map(([id]) => body(id)),
    ...ENTRYPOINTS.map(([id]) => body(id)),
    body('reviewer'),
  ];

  const verdict = all.filter((text) => text.includes('Verdict: <n> critical, <n> high, <n> low'));
  assert.equal(verdict.length, 1, 'the verdict grammar must have one owner');
  assert.equal(verdict[0], body('round'));

  const retry = all.filter((text) => prose(text).includes('Retry a failed round once on the same reviewer'));
  assert.deepEqual(retry, [body('round')]);

  const record = all.filter((text) => text.includes('git status --porcelain -z --untracked-files=all'));
  assert.deepEqual(record, [body('fix')]);

  for (const text of all) {
    assert.doesNotMatch(text, /\]\(\s*https?:/i, 'runtime Markdown gained an external link');
  }
});
