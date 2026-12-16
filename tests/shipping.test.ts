import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { parse } from 'yaml';

import { measure } from '../tools/budget.ts';
import { verifyCopy } from '../tools/fixture.ts';
import { analyze, type Edge, type Graph } from '../tools/graph.ts';
import { render, type Output } from '../tools/render.ts';
import { load, type Project } from '../tools/source.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CHANGE_NAME = 'restructure-superspec-authoring';
const SCHEMA = 'openspec/schemas/superspec';
const MANIFEST = `${SCHEMA}/schema.yaml`;

/** Resolve a proof file from the active change folder or its archived copy. */
function resolveProofFile(root: string, name: string): string {
  const changes = join(root, 'openspec', 'changes');
  const active = join(changes, CHANGE_NAME, 'proof', name);
  if (existsSync(active)) {
    return active;
  }
  const archive = join(changes, 'archive');
  if (existsSync(archive)) {
    for (const entry of readdirSync(archive, { withFileTypes: true })) {
      if (
        entry.isDirectory() &&
        (entry.name === CHANGE_NAME || entry.name.endsWith(`-${CHANGE_NAME}`))
      ) {
        const candidate = join(archive, entry.name, 'proof', name);
        if (existsSync(candidate)) {
          return candidate;
        }
      }
    }
  }
  throw new Error(`missing proof file ${name} for ${CHANGE_NAME}`);
}

/** Resolve a file under the active change folder or its archived copy. */
function resolveChangeFile(root: string, relative: string): string {
  const changes = join(root, 'openspec', 'changes');
  const active = join(changes, CHANGE_NAME, relative);
  if (existsSync(active)) {
    return active;
  }
  const archive = join(changes, 'archive');
  if (existsSync(archive)) {
    for (const entry of readdirSync(archive, { withFileTypes: true })) {
      if (
        entry.isDirectory() &&
        (entry.name === CHANGE_NAME || entry.name.endsWith(`-${CHANGE_NAME}`))
      ) {
        const candidate = join(archive, entry.name, relative);
        if (existsSync(candidate)) {
          return candidate;
        }
      }
    }
  }
  throw new Error(`missing change file ${relative} for ${CHANGE_NAME}`);
}

/** Every unit Task 11 owns, with the path and kind it is authored under. */
const SHIPPING_UNITS = [
  ['finalize-instruction', 'steps/finalize/instruction.md', 'instruction'],
  ['finalize.md', 'steps/finalize/template.md', 'template'],
  ['ship-resume', 'shipping/procedures/resume.md', 'procedure'],
  ['ship-gate', 'shipping/procedures/gate.md', 'procedure'],
  ['ship-merge', 'shipping/procedures/merge.md', 'procedure'],
  ['ship-archive', 'shipping/procedures/archive.md', 'procedure'],
  ['ship-retrospective', 'shipping/procedures/retrospective.md', 'procedure'],
  ['ship-draft', 'shipping/procedures/draft.md', 'procedure'],
  ['ship-draft-existing', 'shipping/procedures/draft-existing.md', 'procedure'],
  ['ship-monitor', 'shipping/procedures/monitor.md', 'procedure'],
  ['ship-monitor-push', 'shipping/procedures/monitor-push.md', 'procedure'],
  ['ship-monitor-fixes', 'shipping/procedures/monitor-fixes.md', 'procedure'],
  ['ship-review-request', 'shipping/procedures/review-request.md', 'procedure'],
  ['ship-terms', 'shipping/references/terms.md', 'reference'],
  ['ship-escape', 'shipping/procedures/escape.md', 'procedure'],
  ['ship-head-stopped', 'shipping/procedures/head-stopped.md', 'procedure'],
  ['head-review', 'shipping/procedures/head-review.md', 'procedure'],
  ['moved-head', 'shipping/procedures/moved-head.md', 'procedure'],
  ['ship-head-review-stop', 'shipping/procedures/head-review-stop.md', 'procedure'],
  ['ship-head-review-clear', 'shipping/procedures/head-review-clear.md', 'procedure'],
  [
    'ship-head-review-clear-other',
    'shipping/procedures/head-review-clear-other.md',
    'procedure',
  ],
] as const;

const EMITTED_PROCEDURES = [
  'resume.md',
  'gate.md',
  'merge.md',
  'archive.md',
  'retrospective.md',
  'draft.md',
  'draft-existing.md',
  'monitor.md',
  'monitor-push.md',
  'monitor-fixes.md',
  'review-request.md',
  'escape.md',
  'head-stopped.md',
  'moved-head.md',
  'head-review-stop.md',
  'head-review-clear.md',
  'head-review-clear-other.md',
] as const;

type Staged = {
  project: Project;
  graph: Graph;
  output: Output;
};

let staged: Staged | undefined;

before(() => {
  const project = load(ROOT);
  const graph = analyze(project);
  staged = { project, graph, output: render(graph) };
});

after(() => {
  staged = undefined;
});

function state(): Staged {
  assert.ok(staged, 'shipping sources did not load');
  return staged;
}

function body(id: string): string {
  const text = state().output.bodies.get(id);
  assert.ok(text !== undefined, `no rendered body for unit ${id}`);
  return text;
}

function file(path: string): string {
  const text = state().output.files.get(path);
  assert.ok(text !== undefined, `missing emitted file ${path}`);
  return text;
}

function readTo(id: string, unit: string): Edge | undefined {
  return state().output.reads.find((read) => read.from === id && read.to === unit);
}

function handoff(from: string, to: string): Edge | undefined {
  return state().graph.edges.find(
    (edge) => edge.from === from && edge.to === to && edge.kind === 'handoff',
  );
}

function prose(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function contains(text: string, phrase: string): void {
  assert.ok(prose(text).includes(prose(phrase)), `missing policy phrase: ${phrase}`);
}

function matches(text: string, pattern: RegExp): void {
  assert.match(prose(text), pattern);
}

function ordered(text: string, markers: string[]): void {
  const value = prose(text);
  let previous = -1;
  for (const marker of markers) {
    const index = value.indexOf(prose(marker));
    assert.ok(index >= 0, `missing ordered marker: ${marker}`);
    assert.ok(index > previous, `marker is out of order: ${marker}`);
    previous = index;
  }
}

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

function manifest(): Record<string, unknown> {
  return parse(file(MANIFEST)) as Record<string, unknown>;
}

test('stages every real shipping source and binds the finalize and entry contracts', () => {
  const { project, output } = state();

  for (const [id, path, type] of SHIPPING_UNITS) {
    const unit = project.units.get(id);
    assert.equal(unit?.path, path, id);
    assert.equal(unit?.type, type, id);
  }

  for (const path of EMITTED_PROCEDURES) {
    assert.ok(output.files.has(`${SCHEMA}/procedures/${path}`), `missing emitted procedures/${path}`);
  }
  assert.ok(output.files.has(`${SCHEMA}/templates/finalize.md`));
  assert.ok(output.files.has(`${SCHEMA}/references/terms.md`));
  assert.equal(file(`${SCHEMA}/templates/finalize.md`), body('finalize.md'));
  assert.equal(existsSync(new URL('./fixtures/migration', import.meta.url)), false);

  const document = manifest();
  const artifacts = document.artifacts as Array<Record<string, unknown>>;
  const finalize = artifacts.find((entry) => entry.id === 'finalize');
  assert.equal(finalize?.template, 'finalize.md');
  assert.equal(finalize?.instruction, body('finalize-instruction'));
  assert.equal(finalize?.generates, 'finalize.md');
  assert.deepEqual(finalize?.requires, ['verify']);

  assert.equal(readTo('finalize-instruction', 'ship-resume')?.kind, 'required');
  assert.equal(handoff('finalize-instruction', 'ship-resume-entry'), undefined);
  assert.equal(readTo('finalize-instruction', 'question-boundary')?.kind, 'required');
  assert.equal(readTo('finalize-instruction', 'stop-check')?.kind, 'required');
  assert.equal(readTo('ship-resume-entry', 'ship-resume')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'ship-terms')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'ship-terms')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'checked-tree')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'ship-draft')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'ship-monitor')?.kind, 'required');
  assert.ok(state().graph.edges.some((edge) => edge.from === 'head-review-entry' && edge.to === 'head-review' && edge.kind === 'include'));
  assert.equal(readTo('head-review-entry', 'round')?.kind, 'required');
  const reviewHandoff = handoff('ship-resume', 'head-review-entry');
  assert.ok(reviewHandoff, 'resume lost its handoff to the head-review operation entry');
  assert.deepEqual(reviewHandoff?.destination, {
    kind: 'entrypoint',
    path: `${SCHEMA}/entrypoints/head-review.md`,
  });
});

test('finalize instruction reads the shipping flow honestly and keeps order, stops and attribution', () => {
  const instruction = body('finalize-instruction');

  ordered(body('ship-resume'), [
    '1. **Gate**',
    '2. **Worktree**',
    '3. **Feature branch**',
    '4. **Merge back**',
    '5. **Receipt**',
    '6. **Archive**',
    '7. **Draft PR**',
    '8. **Monitor draft**',
    '9. **Head review**',
    '10. **Ready**',
    '11. **Monitor to merge**',
  ]);
  matches(instruction, /After archive \(step 6\) reread `finalize` in `openspec\/schemas\/superspec\/schema\.yaml`; the change stops resolving/);
  matches(instruction, /Every entry locates, resumes first unfinished step/);
  matches(instruction, /Follow \[ship resume\]\(openspec\/schemas\/superspec\/procedures\/resume\.md\)/);
  matches(instruction, /no `git worktree remove`\/`git branch -d`; never checkout\/pull\/merge integration branch except escape merge-locally on owner answer/);
  matches(instruction, /Stops: verify iteration limit, PR merged\/closed, policy ask\/stop; failed step names step, why, PR URL, report/);
  matches(instruction, /Borrowing: step 4 test\/merge\/test pattern from superpowers:finishing-a-development-branch \(Step 5, Option 1\)/);
  matches(instruction, /port meaningful changes; update the hash/);
  contains(instruction, '(commit `f2cbfbefebbfef77321e4c9abc9e949826bea9d7`)');
  const url = 'https://github.com/obra/superpowers/blob/main/skills/finishing-a-development-branch/SKILL.md';
  assert.ok(instruction.includes(url), 'upstream URL attribution is missing');
  contains(instruction, 'f2cbfbefebbfef77321e4c9abc9e949826bea9d7');
  assert.doesNotMatch(instruction, /\]\(\s*https?:/i, 'attribution became a Markdown link');
});

test('draft, monitor, head review and ready keep their order and a pending stop blocks ready', () => {
  const resume = body('ship-resume');
  const headReview = body('head-review');
  const stopped = body('ship-head-stopped');

  ordered(resume, [
    '7. **Draft PR**',
    '8. **Monitor draft**',
    '9. **Head review**',
    '10. **Ready**',
    '11. **Monitor to merge**',
  ]);
  ordered(resume, ['Before any step `Head review stopped`', '1. **Gate**']);
  matches(resume, /8\. \*\*Monitor draft\*\* \[monitor\].*until ready gate holds/);
  matches(resume, /9\. \*\*Head review\*\* \[head review entry\].*`Head review: ` line names PR head/);
  matches(resume, /10\. \*\*Ready\*\*: gate holds, step 9 done; `gh pr ready <n>`, confirm `isDraft` false, request review, arm auto-merge/);
  matches(resume, /11\. \*\*Monitor to merge\*\* \[monitor\]\([^)]*\); gate holds: Review\/Auto-merge/);

  matches(headReview, /in every review mode/);
  matches(headReview, /Only a `Head review: ` line naming the current PR head counts in every review mode; `Head review stopped` never counts; merged, closed or non-draft are done/);
  matches(headReview, /When ready gate holds and review not stopped\/done/);
  matches(headReview, /Done when line starting `Head review: ` names PR current head \(`gh pr view <n> --json headRefOid`\), or merged, closed or no longer draft/);
  matches(stopped, /Without `, cleared`, report it again and stop; start no review round/);
  matches(stopped, /The PR stays a draft/);
  matches(stopped, /go straight to step 9's head review guard; no other earlier step is run or rechecked/);

  assert.equal(readTo('ship-resume', 'ship-head-stopped')?.kind, 'conditional');
  assert.equal(readTo('ship-resume', 'head-review-entry'), undefined);
  assert.ok(handoff('ship-resume', 'head-review-entry'), 'head review entry is not a handoff');
});

test('ancestry and branch checks precede cleared head review recovery', () => {
  const headReview = body('head-review');
  const stopped = body('ship-head-stopped');
  const clear = body('ship-head-review-clear');

  ordered(headReview, [
    'confirm session checkout on feature branch (receipt `Branch`) else fail, no switch',
    'git merge-base --is-ancestor <stopped sha> HEAD',
    'cleared stop',
  ]);
  matches(headReview, /`Head review stopped` without `, cleared`: report and stop, no round/);
  matches(headReview, /`git merge-base --is-ancestor <stopped sha> HEAD` must succeed, else fail changing nothing, leaving line and reporting checkout lacks `<stopped sha>`/);
  matches(headReview, /take `<rounds>`, `<model>`, reason, `<stopped sha>` \(last `, head `\)/);
  matches(headReview, /Awaiting-owner entries under "Decided without you" are stop list \(naming reviewer in use\)/);
  matches(headReview, /Listings in archived `brainstorm\.md`\/PR body replaced\/added, never twice/);
  assert.equal(readTo('head-review-entry', 'ship-head-review-clear')?.kind, 'conditional');

  matches(stopped, /first confirm the session checkout is on the feature branch \(the receipt's `Branch`\); if not, that is a failed step and you must not switch/);
  matches(stopped, /leave every uncommitted change, the fixer's or the owner's, untouched/);
  matches(clear, /starts no review round/);
  matches(clear, /Check the fix once against the worktree and commits since `<stopped sha>`/);
});

test('the effective mandatory finalize path measures within budget through required links', () => {
  const reports = measure(state().graph, state().output);
  const report = reports.find(
    (candidate) => candidate.source === 'artifact' && candidate.id === 'finalize' && candidate.metric === 'unit-words',
  );
  assert.ok(report);
  assert.equal(report.excess, 0, `finalize unit is ${report.actual}/${report.limit}`);
  const contributorIds = report.contributors.map((contributor) => contributor.id);
  for (const id of ['finalize-instruction', 'finalize.md', 'ship-resume', 'ship-draft', 'ship-monitor', 'checked-tree']) {
    assert.ok(contributorIds.includes(id), `effective finalize path omits required ${id}`);
  }
  const hops = reports.find(
    (candidate) => candidate.source === 'artifact' && candidate.id === 'finalize' && candidate.metric === 'unit-hops',
  );
  assert.ok(hops);
  assert.equal(hops.excess, 0, `finalize hops are ${hops.actual}/${hops.limit}`);

  assert.equal(handoff('finalize-instruction', 'ship-resume-entry'), undefined);
  assert.equal(readTo('finalize-instruction', 'ship-resume')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'ship-draft')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'ship-monitor')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'checked-tree')?.kind, 'required');
});

test('gate and merge refuse a changed tree in one and two checkouts and own checked-tree', () => {
  const resume = body('ship-resume');
  const gate = body('ship-gate');
  const merge = body('ship-merge');

  assert.equal(readTo('ship-resume', 'checked-tree')?.kind, 'required');
  assert.equal(readTo('ship-gate', 'checked-tree')?.kind, 'required');
  assert.equal(readTo('ship-merge', 'checked-tree')?.kind, 'required');
  const owners = [...state().project.units.values()].filter((unit) =>
    unit.body.includes('GIT_INDEX_FILE'),
  );
  assert.deepEqual(
    owners.map((unit) => unit.path),
    ['verification/references/checked-tree.md'],
    'the checked-tree recipe must stay with its one Task 10 owner',
  );

  matches(resume, /1\. \*\*Gate\*\*: PASS\/PASS_WITH_WARNINGS; tasks `- \[x\]`; no `finalize\.md` here\/archived: `apply\.md` checkout stands in for missing apply worktree, `git -C <apply worktree> status --porcelain` empty except uncommitted `retrospective\.md`\/`brainstorm\.md`, \[checked tree\].*in apply worktree = `Checked tree`; fail\/two-checkout head: \[gate\]/);
  matches(gate, /checkout holding `apply\.md` stands in for a missing apply worktree/);
  matches(gate, /When the session checkout is not the apply worktree and `git -C <session checkout> merge-base --is-ancestor <worktree branch> HEAD` succeeds, `git -C <session checkout> rev-parse HEAD` must equal `git -C <apply worktree> rev-parse HEAD`; a difference in that case fails with both values and the Gate recovery below\. If that ancestor check fails the session checkout is behind or has diverged, so merge back attempts a fast-forward \(which refuses divergence\) instead of failing the Gate/);
  matches(gate, /A missing or different `Checked tree`.*means the tree being shipped is not the one verify checked: the report gives both values and says to write the receipt \(next iteration\) and run verify again, after bringing the session checkout's commits and any uncommitted notes in its `brainstorm\.md` into the apply worktree for a different head/);
  matches(gate, /A missing checked-tree file stops and reports/);
  matches(gate, /From step 5 on the flow's own uncommitted files.*may be present and are not checked; name each file the clean clause finds/);
  matches(gate, /Done when all hold, rechecked on every entry; otherwise this is a failed step/);

  matches(resume, /4\. \*\*Merge back\*\*: no `finalize\.md`: before test\/merge recheck tree; one checkout: `Checked tree` equal, commit changed `brainstorm\.md` apply worktree \(`docs\(openspec\): note finalize calls for <change-name>`\), outside tree; mismatch\/two checkouts \[merge\]/);
  matches(merge, /In one checkout the session checkout is the apply worktree: recheck its \[checked tree\].*equals `Checked tree`, else failed step reported as the Gate reports a mismatch; commit a changed `openspec\/changes\/<change-name>\/brainstorm\.md` in the apply worktree \(`docs\(openspec\): note finalize calls for <change-name>`\), outside the checked tree; there is nothing to merge/);
  matches(merge, /In two, recheck tree and heads: when `git -C <session checkout> merge-base --is-ancestor <worktree branch> HEAD` succeeds and the two `git rev-parse HEAD` values differ, the session checkout is ahead, a failed step before receipt creation reported as the Gate reports a mismatch with both heads and the Gate's recovery; when that ancestor check fails the session checkout is behind or diverged/);
  ordered(merge, [
    'recheck tree and heads',
    'session checkout is ahead',
    'Then commit a changed `openspec/changes/<change-name>/brainstorm.md` in the apply worktree',
    'run the tests in the apply worktree',
    'git merge --ff-only <worktree branch>',
    'then the tests there',
  ]);
  matches(merge, /Then commit a changed `openspec\/changes\/<change-name>\/brainstorm\.md` in the apply worktree \(`docs\(openspec\): note finalize calls for <change-name>`\), outside the checked tree; run the tests in the apply worktree, then `git merge --ff-only <worktree branch>` in the session checkout, then the tests there; a failing test or refused fast-forward is a failed step/);
  matches(merge, /Done when `finalize\.md` exists here or archived, or in one checkout its checked tree equals `Checked tree`, or in two the merge-base check succeeds and the session and apply-worktree heads equal/);
  const step4 = prose(resume).slice(prose(resume).indexOf('4. **Merge back**'), prose(resume).indexOf('5. **Receipt**'));
  ordered(step4, [
    'before test/merge recheck tree',
    'one checkout: `Checked tree` equal',
    'commit changed `brainstorm.md` apply worktree',
    'mismatch/two checkouts',
  ]);
  assert.doesNotMatch(step4, /run the tests|git merge --ff-only/);
  assert.equal(readTo('ship-resume', 'ship-merge')?.kind, 'conditional');
  ordered(prose(resume), [
    'one checkout: `Checked tree` equal',
    'commit changed `brainstorm.md` apply worktree',
    'mismatch/two checkouts [merge]',
    'Commit `finalize.md`, `retrospective.md` if any, changed session `brainstorm.md`',
  ]);
  matches(resume, /5\. \*\*Receipt\*\*:.*Commit `finalize\.md`, `retrospective\.md` if any, changed session `brainstorm\.md` \(`docs\(openspec\): finalize receipt for <change-name>`\)/);
  assert.equal(readTo('ship-resume', 'ship-gate')?.kind, 'conditional');
  assert.equal(readTo('ship-resume', 'ship-merge')?.kind, 'conditional');
});

test('resume restores feature-branch discovery, receipt freshness and archive decisions before the skill', () => {
  const resume = body('ship-resume');
  const gate = body('ship-gate');

  matches(resume, /`git worktree list --porcelain` first applying row, named before step 1, checkout: `openspec\/changes\/archive\/YYYY-MM-DD-<change-name>\/` = step 6 reached, session; `openspec\/changes\/<change-name>\/finalize\.md` PR URL ≠ `pending` = escape receipt by Outcome, session; for Outcome `merge-locally`\/`kept-as-is`\/`discarded`, either existing-receipt row: \[escape\]\([^)]*\) re-entry; `openspec\/changes\/<change-name>\/apply\.md` step 4 undone = steps 1-4 apply worktree \(step 4 tests session too\); step 4 done = steps 5-6 session; none fails step 1/);
  matches(resume, /for Outcome `merge-locally`\/`kept-as-is`\/`discarded`, either existing-receipt row: \[escape\]\([^)]*\) re-entry/);
  matches(resume, /See \[ship terms\].*\(openspec\/schemas\/superspec\/references\/terms\.md\)/);
  assert.match(body('ship-terms'), /^# Ship terms$/m);
  matches(body('ship-terms'), /`apply\.md`: copy whose HEAD contains the others; its `Session checkout`\/`Worktree`\/`Range`\. Worktree branch: apply worktree's; `git -C <apply worktree> log --format=%H` lists `Range` last commit \(`none`: `apply\.md` `Branch`\)/);
  matches(body('ship-terms'), /Integration branch: `gh repo view --json defaultBranchRef --jq \.defaultBranchRef\.name`; `<owner>\/<repo>`: `gh repo view --json nameWithOwner --jq \.nameWithOwner`/);
  matches(body('ship-terms'), /Open PR: `gh pr view <branch> --json number,state,isDraft,url,autoMergeRequest` \(`OPEN`\)/);
  matches(body('ship-terms'), /Tests: `plan\.md`\/repo command or `N\/A \(no test runner\)`/);
  matches(body('ship-terms'), /Receipt: checkout session, `Branch` feature branch after `finalize\.md`/);
  matches(body('ship-terms'), /Ended: `kept-as-is`\/`discarded`, `merge-locally` step 6 done, PR `MERGED`\/`CLOSED`: report and stop\./);
  matches(body('ship-terms'), /Ended:.*report and stop/);
  matches(resume, /Steps 3-11 session \(`cd`\/`git -C`\), stage named paths; before step 4, note calls under "Decided without you" in apply `brainstorm\.md` \(steps 1-3 too\), later session copy committed step 5/);
  matches(resume, /Done when condition holds; recheck entries/);

  // Feature branch selection and remote discovery are in the mandatory resume path, not hidden in a branch condition.
  matches(resume, /3\. \*\*Feature branch\*\*: session current branch unless integration; integration `git switch change\/<change-name>` else `switch -c`; detached \[escape\]\([^)]*\); never `apply\.md`\. Receipt `Branch`: no switch\/pull, off fails\. Before receipt remote \(`git ls-remote --exit-code --heads origin refs\/heads\/<feature branch>`\); found `git pull --ff-only origin <feature branch>`; refusal fails; no other upstream/);
  const step3 = prose(resume).slice(prose(resume).indexOf('3. **Feature branch**'), prose(resume).indexOf('4. **Merge back**'));
  ordered(step3, ['session current branch unless integration', 'git switch change/<change-name>', 'switch -c', 'git ls-remote --exit-code --heads origin refs/heads/<feature branch>', 'git pull --ff-only origin <feature branch>', 'refusal fails', 'no other upstream']);

  // Receipt assigns Branch and Base and records tests only on the current head.
  matches(resume, /5\. \*\*Receipt\*\*: `finalize\.md` per `templates\/finalize\.md`: Branch feature branch, Base integration, Outcome `pr-updated` for open PR else `pr-created`, Final state\/PR URL\/Archive `pending`, Worktree apply worktree, Orientation `PR body`, baseline status current head \(last result else tests; fail fails\), Next step template/);
  matches(resume, /\[retrospective\]\([^)]*\) recommended first, skippable for a trivial fix/);
  assert.doesNotMatch(prose(resume), /optional \[retrospective\]/);

  // Archive answers and the already-archived path come before invoking the skill.
  const step6 = prose(resume).slice(prose(resume).indexOf('6. **Archive**'), prose(resume).indexOf('7. **Draft PR**'));
  ordered(step6, ['Sync now', 'Archive now', 'openspec-archive-change', 'already archived uncommitted: skip skill']);
  matches(resume, /answer pending specs "Sync now", synced "Archive now" before `openspec-archive-change`; already archived uncommitted: skip skill; else run it/);
  matches(resume, /Done when `git status --porcelain` on those paths prints nothing and the archive folder is tracked/);
  matches(resume, /commit `git add -A openspec\/changes\/<change-name> openspec\/changes\/archive\/<date>-<change-name> openspec\/specs` \(`docs\(openspec\): archive <change-name>`\), `<date>` prefix/);
  matches(gate, /A missing or different `Checked tree`/);
});

test('escape hatch and re-entry keep every outcome and branch rule', () => {
  const escape = body('ship-escape');

  matches(escape, /In the checkout holding `apply\.md`, run `superpowers:finishing-a-development-branch`/);
  matches(escape, /The policy picks its option and answers its questions; the base branch is the integration branch/);
  matches(escape, /Every option keeps worktrees and branches: skip its cleanup and branch deletion/);
  matches(escape, /\*\*Push and create a PR\*\*: create it with `--draft`, or convert it at once with `gh pr ready <n> --undo`/);
  matches(escape, /On a detached HEAD first `git switch -c <pushed branch>`/);
  matches(escape, /That branch and its checkout stand in for the feature branch and the session checkout/);
  matches(escape, /step 5 with Outcome `pr-created`, the PR URL and that checkout as Worktree/);
  matches(escape, /archive \(step 6\), then steps 7 to 11/);
  matches(escape, /\*\*Merge locally\*\* updates the integration branch, so take it only on the owner's answer/);
  matches(escape, /Outcome `merge-locally`, Branch the integration branch, PR URL `N\/A`, Orientation `N\/A \(no PR\)`/);
  matches(escape, /archive \(step 6\) on that branch, then stop/);
  matches(escape, /\*\*Keep as-is, or discard on the owner's request\*\*: receipt only \(Outcome `kept-as-is` or `discarded`, PR URL `N\/A`, Orientation `N\/A \(no PR\)`\), then stop/);
  matches(escape, /Entered again with its receipt in place.*do not run the skill again/);
  matches(escape, /`merge-locally`: run only step 6, in the checkout holding the receipt, on the integration branch, then stop\. Never run step 3 or open a PR/);
  matches(escape, /`pr-created`: resume at the first step not done, like a normal-flow receipt \(steps 2 to 5 are done\)/);
  matches(escape, /`kept-as-is` or `discarded`: ended; report and stop/);
  matches(escape, /Step 2 finding no worktree, step 3 a detached HEAD, or an escape receipt in place with Outcome `merge-locally`, `kept-as-is` or `discarded` \(the second locate row, or the first once archived\) takes this escape hatch; an escaped `pr-created` receipt resumes like a normal-flow receipt/);
  const escapeReads = state().output.reads.filter(
    (read) => read.from === 'ship-resume' && read.to === 'ship-escape',
  );
  assert.ok(escapeReads.length >= 3, 'resume lost its escape links including the conditional existing-receipt re-entry');
  assert.ok(escapeReads.every((read) => read.kind === 'conditional'));
});

test('archive, receipt, draft and monitor keep undo order, fields, branches and re-entry', () => {
  const template = file(`${SCHEMA}/templates/finalize.md`);
  for (const field of [
    '**Change**: `<change-name>`',
    '**Outcome**: `merge-locally` | `pr-created` | `pr-updated` | `kept-as-is` | `discarded`',
    '**Branch**: `<branch-name>`',
    '**Base branch**: `<main / master / etc.>`',
    '**Final state**: `pending` | `merged` | `pr-open` | `pr-updated` | `kept-open` | `discarded`',
    '**PR URL**: `<https://github.com/.../pull/N>` | `pending` | `N/A` (non-PR outcomes)',
    '**Archive**: `pending` | `<openspec/changes/archive/YYYY-MM-DD-change-name/>, specs synced: <yes / no>` | `N/A` (`kept-as-is`, `discarded`); `merge-locally` stays `pending`',
    '**Worktree**: `<apply worktree path or N/A>`',
    '**Orientation**: `PR body` | `N/A (no PR)`',
    '**Baseline status at finish**: `passing` | `N/A (no test runner)`',
    '## Next step',
    '`merge-locally`: "Ship flow step 6 (archive) on the integration branch; the flow ends there."',
    '`pr-created`: "Continue the ship flow at step 6 (archive); on a later entry, at the first step not done."',
    '`pr-updated`: "Continue the ship flow at step 6 (archive); on a later entry, at the first step not done."',
    '`kept-as-is`: "No further action: the flow is over. The branch and worktree are kept."',
    '`discarded`: "No further action: the flow is over. The change directory may be discarded if appropriate."',
  ]) {
    contains(template, field);
  }

  const archive = body('ship-archive');
  matches(archive, /Incomplete artifacts or tasks, a sync blocker, a failed sync or an existing archive target are a failed step, never "proceed"/);
  matches(archive, /A change already archived but uncommitted skips the skill and is only validated and committed/);
  matches(archive, /`openspec validate --all --json` reports every item valid/);
  matches(archive, /commit covers `git add -A openspec\/changes\/<change-name> openspec\/changes\/archive\/<date>-<change-name> openspec\/specs` \(`docs\(openspec\): archive <change-name>`\)/);
  matches(archive, /done when `git status --porcelain` on those paths prints nothing and the archive folder is tracked/);
  assert.equal(readTo('ship-resume', 'ship-archive')?.kind, 'conditional');

  const draft = body('ship-draft');
  const existing = body('ship-draft-existing');
  assert.equal(readTo('ship-resume', 'ship-draft')?.kind, 'required');
  assert.equal(readTo('ship-draft', 'ship-draft-existing')?.kind, 'conditional');
  ordered(draft, ['gh pr ready <n> --undo', 'before push', 'Push', 'gh pr create --draft']);
  ordered(existing, ['gh pr ready <n> --undo', 'before push']);
  const step7 = prose(body('ship-resume')).slice(prose(body('ship-resume')).indexOf('7. **Draft PR**'), prose(body('ship-resume')).indexOf('8. **Monitor draft**'));
  ordered(step7, ['gh pr ready <n> --undo', 'before push']);
  matches(draft, /Ready open PR \(`isDraft` false\): `gh pr ready <n> --undo` before push; Push/);
  matches(draft, /Write the body to a temporary file outside the repo: keep existing text; replace the orientation section between two `<!-- superspec:orientation -->` lines, or append one/);
  matches(draft, /The section holds, in your own words: change, capabilities, reading order \(archived proposal, specs, design, diff, `verify\.md`\), tasks, iterations, verify, tests, retrospective, `Head review:`\/`Head review stopped` once written, `## Decided without you` from archived `brainstorm\.md`/);
  for (const field of [
    'change',
    'capabilities',
    'reading order (archived proposal, specs, design, diff, `verify.md`)',
    'tasks',
    'iterations',
    'verify',
    'tests',
    'retrospective',
    '`Head review:`/`Head review stopped` once written',
    '`## Decided without you` from archived `brainstorm.md`',
  ]) {
    contains(draft, field);
  }
  matches(draft, /Title Conventional Commits \(`proposal\.md`\)/);
  matches(draft, /Open PR\/"already exists": \[draft\].*else `gh pr create --draft --base <integration branch> --head <feature branch> --title "<title>" --body-file <file>`/);
  matches(draft, /Set PR URL, Final state \(`pr-open`\/`pr-updated`\), Archive \(path, specs synced\) in archived `finalize\.md`, commit \(`docs\(openspec\): record pull request for <change-name>`\), push/);
  matches(draft, /Done: PR open\/merged, `finalize\.md` records URL, its commit pushed\/clean: `<c>` = `git log -1 --format=%H -- <archived finalize\.md>`, `git fetch origin <feature branch>`, `git merge-base --is-ancestor <c> origin\/<feature branch>` ok, `git status --porcelain -- <archived finalize\.md>` empty; later unpushed fixes do not undo/);
  matches(existing, /handled any ready-PR `gh pr ready <n> --undo` before push and written the body file/);
  matches(existing, /update it with `gh pr edit <n> --body-file <file>`, adding `--title <Conventional Commits title from proposal\.md>` only when its current title is not Conventional Commits, keeping a valid existing title/);

  matches(body('ship-retrospective'), /Wins, Misses, Plan deviations, Skill\/workflow compliance, Surprises and Promote candidates, evidence first/);
  assert.equal(readTo('ship-resume', 'ship-retrospective')?.kind, 'conditional');

  const monitor = body('ship-monitor');
  const push = body('ship-monitor-push');
  const fixes = body('ship-monitor-fixes');
  assert.equal(readTo('ship-resume', 'ship-monitor')?.kind, 'required');
  assert.equal(readTo('ship-monitor', 'ship-monitor-push')?.kind, 'conditional');
  assert.equal(readTo('ship-monitor', 'ship-monitor-fixes')?.kind, 'conditional');

  matches(monitor, /`git push -u origin <feature branch>`, never forced; rejected: \[push\]/);
  matches(push, /rejected because the remote moved, run `git pull --no-rebase origin <feature branch>`, resolving conflicts as under Monitoring, run the tests, and push again/);
  // Discovery is mandatory before the conditional fix branch.
  ordered(monitor, [
    'gh pr view <n> --json comments,reviews',
    'admin',
    'reviewThreads',
    'ignore others/flow',
    'monitoring fixes',
  ]);
  matches(monitor, /comments\/reviews \(`gh pr view <n> --json comments,reviews`; `gh api --paginate repos\/<owner>\/<repo>\/pulls\/<n>\/comments`\), write access \(`gh api repos\/<owner>\/<repo>\/collaborators\/<login>\/permission --jq \.permission`: `admin`\/`write`\/`maintain`, unreadable no\), threads \(`gh api graphql` `repository\.pullRequest\.reviewThreads` `isResolved`\/comment ids paginated; REST no\); ignore others\/flow; addressed: resolved or replied with fixing commit\/why unchanged/);
  matches(monitor, /Failed required check\/conflict\/unaddressed: \[monitoring fixes\]\([^)]*\); non-required failure reported, not fixed; commit\/tests\/push/);
  assert.equal(readTo('ship-monitor', 'ship-review-request')?.kind, 'conditional');
  matches(body('ship-review-request'), /When `gh pr view <n> --json reviewRequests,reviews` shows no request and no review, run `gh pr edit <n> --add-reviewer <owner>` with the repository owner/);
  matches(fixes, /Fix failed required checks; a failed check that is not required goes in the report, not fixed \(no fix commit\)\. Resolve conflicts by merging the base in \(`git fetch origin <base>`, `git merge origin\/<base>`\) and resolving them in the merge commit/);
  matches(fixes, /Commit fixes, run the tests, push; a new call goes under "Decided without you" in the archived `brainstorm\.md` \(commit, push\) and in the PR body/);

  matches(monitor, /Ready gate\*\*: no conflict \(`gh pr view <n> --json mergeable` ≠ `CONFLICTING`; `UNKNOWN` re-read\), no unaddressed write-access comment; wait until every required base-branch check reported for PR head from rulesets \(`gh api repos\/<owner>\/<repo>\/rules\/branches\/<base>`, `required_status_checks`\) and classic \(`gh api repos\/<owner>\/<repo>\/branches\/<base> --jq '\.protection\.required_status_checks\.contexts'`\); none required: no check gates, read none; else `gh pr checks <n> --required`: 0 green, 8 pending, 1 failing; non-required check not waited/);
  matches(monitor, /wait until every required base-branch check reported for PR head/);
  matches(monitor, /none required: no check gates, read none/);
  matches(monitor, /gh pr checks <n> --required/);
  assert.doesNotMatch(prose(monitor), /two minutes|`no checks reported` green|no failing\/unfinished check/, 'the old all-check Ready gate wording must be gone');
  matches(monitor, /Review\*\*: no request\/review `gh pr view <n> --json reviewRequests,reviews`: \[request\]/);
  matches(monitor, /Auto-merge\*\*: `gh repo view --json squashMergeAllowed,mergeCommitAllowed,rebaseMergeAllowed`: squash, else merge, else rebase; `gh pr merge <n> --auto --<method> --match-head-commit <sha>` for gate head \(immediate counts\); only merge command post-gate, never `--admin`\/`--delete-branch`; arm when `autoMergeRequest` null, head untried \(fresh none\); cannot arm: ready, report, retry new head/);
});

test('head review links shared check and round, keeps inputs and listings, and stops commit and push', () => {
  const headReview = body('head-review');
  const stop = body('ship-head-review-stop');
  const clear = body('ship-head-review-clear');
  const other = body('ship-head-review-clear-other');
  const records = body('records');
  const outcomes = body('outcomes');

  assert.ok(state().graph.edges.some((edge) => edge.from === 'head-review' && edge.to === 'round' && edge.kind === 'required'));
  assert.ok(state().graph.edges.some((edge) => edge.from === 'head-review' && edge.to === 'child-role' && edge.kind === 'required'));
  assert.equal(readTo('head-review-entry', 'round')?.kind, 'required');
  assert.equal(readTo('head-review-entry', 'child-role')?.kind, 'required');
  assert.equal(readTo('head-review-entry', 'check')?.kind, 'conditional');
  assert.equal(readTo('head-review-entry', 'ship-monitor')?.kind, 'conditional');
  assert.equal(readTo('head-review-entry', 'outcomes')?.kind, 'conditional');
  assert.equal(readTo('head-review-entry', 'ship-head-review-stop')?.kind, 'conditional');
  assert.equal(readTo('head-review-entry', 'ship-head-review-clear')?.kind, 'conditional');
  assert.equal(readTo('ship-head-review-stop', 'records')?.kind, 'conditional');
  assert.equal(readTo('ship-head-review-clear', 'check')?.kind, 'conditional');
  assert.equal(readTo('ship-head-review-clear', 'ship-head-review-clear-other')?.kind, 'conditional');

  matches(headReview, /each round after `git fetch origin <base>`, review `git diff origin\/<base>\.\.\.HEAD` with archived change folder/);
  matches(headReview, /ask whether head implements archived specs, design, tasks correctly and completely, without defects, ready to merge/);
  matches(headReview, /`<step>` `head`/);
  matches(headReview, /files and `reviewer-implementation` \[child-role\]/);
  matches(headReview, /Writable fix files: those findings name, test dirs named from repo test locations, non-ignored files one test run creates, named after one test run before first record/);
  ordered(headReview, [
    'Run every fresh eligible round by the [round procedure]',
    'Rounds end after a round with no critical or high finding, or at cap',
    'follow the [check procedure]',
    'Listing destinations',
    'On stop follow [head stop]',
    'nothing further committed or pushed',
  ]);
  matches(headReview, /a round with no critical or high finding ends review `clean` with no check round, even when low findings were fixed/);
  matches(headReview, /At cap, every unfixed last-round critical\/high finding is open \(rejected included\); if any, the check procedure runs one fix/);
  assert.doesNotMatch(prose(headReview), /follow its fix procedure once after cap/, 'post-cap fix has one invocation owner');
  matches(headReview, /At a cap ending a round with a critical or high finding, follow the \[check procedure\]\(openspec\/schemas\/superspec\/procedures\/check\.md\)/);
  const mandatory = measure(state().graph, state().output).find(
    (report) => report.source === 'unit' && report.id === 'head-review-entry' && report.metric === 'unit-words',
  );
  assert.ok(mandatory);
  const contributors = mandatory.contributors.map((contributor) => contributor.id);
  assert.ok(contributors.includes('head-review-entry'), 'clean-path decision stays in mandatory content');
  assert.ok(contributors.includes('round'));
  assert.ok(!contributors.includes('check'), 'the check procedure is reserved for the cap branch');
  matches(headReview, /its fix procedure owns stray-write record and allowed files/);
  matches(headReview, /Commit each round's fixes and listings, a fallback listing included, even when there are no fixes\. At the cap, commit your fixes of the last round before the fixer's record is taken; commit post-cap fixes yours\/reviewer's once checked with listings before check round so diff shows; after check commit listings/);
  matches(headReview, /When review ends without stop, with its fixes and listings committed, run tests, push once via \[monitor rules\].*\(Push rule\), monitor until ready gate holds/);
  matches(headReview, /write `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` in orientation replacing older via `gh pr edit <n> --body-file <file>`/);
  matches(headReview, /rounds completed excluding check; model last completed round including check, `<session model> \(fallback from <cell>\)` if fallback \(fix-only fallback without check unchanged\); outcome \[outcomes rule\]\([^)]*\); sha PR head/);
  matches(headReview, /Done when line starting `Head review: ` names PR current head \(`gh pr view <n> --json headRefOid`\), or merged, closed or no longer draft/);

  matches(stop, /write no `Head review:` line, commit and push nothing further, undo nothing and keep the PR a draft/);
  matches(stop, /Write `Head review stopped: <rounds> rounds, reviewer <model>, <reason>, head <stopped sha>` into the orientation section, replacing any `Head review:` line/);
  matches(stop, /`<reason>` is `stray write <files>`, `fix failed \(<reason>\)` or `open after check <findings>`/);
  matches(stop, /`<model>` is the last completed round's reviewer, the check round included, as for the `Head review:` line/);
  matches(stop, /`<stopped sha>` is the HEAD of the record taken before the fixer started for a stray write or `fix failed`.*or HEAD at the check round for `open after check`/);
  matches(stop, /write the stop list of the \[records reference\].*under "Decided without you" in the PR body, marked as awaiting the owner, in place of the former list of open findings and fixer files; the archived `brainstorm\.md` gets the same list/);
  matches(stop, /Listing destinations are under "Decided without you" in archived `brainstorm\.md` and the PR body/);
  matches(stop, /At the head the entries marked awaiting the owner in the PR body are the current stop's list, and a head stop has a stop list when those entries name the reviewer in use/);
  matches(stop, /The owner clears it by appending `, cleared`/);
  matches(stop, /Report it to the owner in the task thread and end the turn/);

  matches(clear, /Check the fix once against the worktree and commits since `<stopped sha>`/);
  matches(clear, /List the finding, fix, stray files and owner's call under "Decided without you" in archived `brainstorm\.md`/);
  matches(clear, /Commit the fix's remaining changes \(the fixer's listed files, files those findings name, kept stray files less any dropped\) and archived `brainstorm\.md`; this commit leaves the awaiting marks in place/);
  matches(clear, /If archived `brainstorm\.md` since `<stopped sha>` already marks `check round: clean` in those marks, a clean check ran before an interruption: run no check round, derive `<reviewed>` from the commit that wrote that mark \(never current HEAD\), run tests, push and monitor below following moved-head if PR head moved from `<reviewed>`, `<model>` the reviewer of a committed `Reviewer for head:` listing of that check round, else the stop list's/);
  matches(clear, /Otherwise run the \[check round\].*on that HEAD, on the reviewer the stop list records as in use, with head-review inputs, question, stop list and the owner's call: what the owner kept of the reviewer's fix and which findings stayed open/);
  matches(clear, /With no critical or high finding, commit its listings with archived `brainstorm\.md` marking `check round: clean` in place of the awaiting marks \(the commit is `<reviewed>`\), run tests, push once by the Push rule and monitor until the ready gate holds; if PR head moved from `<reviewed>`, follow \[moved head\]\([^)]*\); then replace the line with `Head review: <rounds> rounds, reviewer <model>, fixed after cap, head <sha>`, `<model>` the check round's reviewer, or `owner cleared` in place of `fixed after cap` when neither the worktree nor those commits hold the fix \(the finding is listed as left open by the owner\)/);
  assert.equal(readTo('ship-head-review-clear', 'moved-head')?.kind, 'conditional');
  matches(clear, /List the same in the PR body \(outcome replacing awaiting marks\) and archived `brainstorm\.md`/);
  matches(clear, /With a critical or high finding in the check round, commit and push nothing further, and in one `gh pr edit <n> --body-file <file>` replace the cleared line with `Head review stopped: <rounds> rounds, reviewer <model>, open after check <findings>, head <HEAD>`/);
  matches(clear, /If the check round fails for good, leave the line as is; on resume commit nothing already committed and run the check round again/);
  matches(clear, /Resolving a head stop replaces the awaiting marks with the outcome or owner's call in both PR body and archived `brainstorm\.md`\. Draft PR creation keeps the line when rewriting orientation/);

  matches(other, /## Open after check/);
  matches(other, /Run no check round/);
  matches(other, /List the findings, the owner's changes since `<stopped sha>`, the owner's call and any uncommitted non-ignored file outside the files below \(left uncommitted\) under "Decided without you" in the archived `brainstorm\.md`, with `owner cleared` in place of the awaiting marks/);
  matches(other, /Commit the uncommitted changes to the files named by the check round's critical and high findings and by the stop list's `open` entries, and the files the owner names in their call, with the archived `brainstorm\.md`, and no other file/);
  matches(other, /Run the tests, push once by the Push rule and monitor until the ready gate holds; if PR head moved, follow \[moved head\]\([^)]*\); replace the line with `Head review: <rounds> rounds, reviewer <model>, owner cleared, head <sha>` and list the same in the PR body, the outcome replacing the awaiting marks/);
  assert.equal(readTo('ship-head-review-clear-other', 'moved-head')?.kind, 'conditional');
  matches(other, /## Stray write or fix failed without a stop list/);
  matches(other, /Clear it as before the check round, with no check round: check the fix once, list and commit as in the first cleared case, run the tests, push once by the Push rule, monitor until the ready gate holds; if PR head moved, follow \[moved head\]\([^)]*\); replace the line with `Head review: <rounds> rounds, reviewer <model>, fixed after cap, head <sha>`, or `owner cleared` when neither the worktree nor those commits hold the fix/);
  assert.equal(state().graph.edges.filter((edge) => edge.from === 'ship-head-review-clear-other' && edge.to === 'moved-head' && edge.kind === 'conditional').length, 2);
  matches(other, /List `Cleared stop without a stop list: no check round` under "Decided without you" in the archived `brainstorm\.md` \(committed with the fix\) and in the PR body, the outcome replacing the awaiting marks/);

  contains(records, 'Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>');
  contains(records, 'Head review stopped: <rounds> rounds, reviewer <model>, <reason>, head <stopped sha>');
  matches(records, /`<rounds>` excludes the check round.*`<stopped sha>` is read from the last `, head ` of the line/);
  assert.ok(outcomes.includes('`fixed after cap`'));
  assert.ok(outcomes.includes('`owner cleared`'));
});

test('post-review HEAD movement uses the conditional moved-head rule and records the D10 decision', async () => {
  const headReview = body('head-review');
  const moved = body('moved-head');
  const stop = body('ship-head-review-stop');

  assert.ok(
    state().graph.edges.some(
      (edge) => edge.from === 'head-review' && edge.to === 'moved-head' && edge.kind === 'conditional',
    ),
  );
  assert.equal(readTo('head-review-entry', 'moved-head')?.kind, 'conditional');
  ordered(headReview, [
    'When review ends without stop',
    'run tests',
    'push once',
    'monitor until ready gate holds',
    'follow [moved head]',
    'write `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>`',
  ]);
  ordered(headReview, [
    "At the cap, commit your fixes of the last round before the fixer's record is taken",
    "commit post-cap fixes yours/reviewer's once checked with listings before check round so diff shows",
    'after check commit listings',
  ]);
  matches(headReview, /if PR head moved, follow \[moved head\]\([^)]*\)/);
  assert.ok(!/automatic clean merge|conflict-resolution|monitoring code fix/i.test(prose(headReview)), 'moved-head owns the criteria');
  matches(headReview, /sha PR head/);
  matches(stop, /write no `Head review:` line, commit and push nothing further, undo nothing and keep the PR a draft/);

  matches(headReview, /with its fixes and listings committed/);
  matches(moved, /The reviewed head is local HEAD when the review ends: after its own fix and listing commits and before tests and push/);
  matches(moved, /For a cleared stop whose clean check mark is committed, `<reviewed>` is the commit that commits the check listings together with archived `brainstorm\.md` carrying `check round: clean` \(local HEAD after that commit, before tests and push\)/);
  matches(moved, /on resume when that mark is already present, derive `<reviewed>` from the commit that wrote it \(`git log --reverse --format=%H -S'check round: clean' <stopped sha>\.\.HEAD -- <archived brainstorm> \| head -1`; works for an inline mark even after later edits\), never current HEAD/);
  matches(moved, /For the other cleared paths `<reviewed>` is local HEAD after their own fix\/listing and archived-brainstorm commits and before tests and push/);
  matches(moved, /After tests, push and monitor until the ready gate holds, compare the current PR head \(`gh pr view <n> --json headRefOid`\) with `<reviewed>`/);
  matches(moved, /If the current PR head equals `<reviewed>`, record the normal `Head review:` line/);
  matches(moved, /\*\*Automatic clean merge:\*\* the only commits are one or more clean merges — a base merge or a push-retry pull-merge bringing remote commits — with no conflict resolution and no manual edits or other changes/);
  matches(moved, /Eligible evidence: `git rev-list --first-parent --no-merges <reviewed>\.\.<PR head>` is empty, each first-parent merge commit has empty `git show --format= --remerge-diff <merge>`, and no manual edit was made/);
  matches(moved, /No new head review runs: record the normal `Head review:` line naming the current PR head and keep the review\'s outcome/);
  matches(moved, /\*\*Conflict resolution or monitoring change:\*\* any conflict-resolution commit \(manual conflicts resolved during a pull or merge\), any monitoring code fix, comment or check fix, or any other non-merge change requires a new head review of the current head/);
  matches(moved, /Before its first round fetch the feature branch, bring the checkout to the PR head and confirm `git rev-parse HEAD` equals `gh pr view <n> --json headRefOid`; stop rather than review a stale local diff/);
  matches(moved, /Run the normal head-review rounds, check, stop and recording rules again on the current head with fresh rounds; prior rounds do not carry over/);
  matches(moved, /Record that new review\'s outcome, reviewer model and current head only once it is eligible/);
  matches(moved, /\*\*Unexpected change:\*\* any head change not accounted for as an automatic clean merge above requires a new head review the same way/);
  matches(moved, /Never record a `Head review:` line naming a head that has not been reviewed, except the automatic clean merge above; do not attribute conflict-resolution, monitoring-fix or unexpected commits to the earlier review/);
  const entry = body('head-review-entry');
  contains(entry, '`finalize`, `task-run` care and the `head-review` hook use it.');
  const entryBudget = measure(state().graph, state().output).find(
    (report) => report.source === 'unit' && report.id === 'head-review-entry' && report.metric === 'rendered-words',
  );
  assert.ok(entryBudget);
  assert.ok(entryBudget.actual <= 500, `head-review-entry rendered words ${entryBudget.actual}/500`);

  const reports = measure(state().graph, state().output);
  const mandatory = reports.find(
    (report) => report.source === 'unit' && report.id === 'head-review-entry' && report.metric === 'unit-words',
  );
  assert.ok(mandatory);
  assert.ok(!mandatory.contributors.some((contributor) => contributor.id === 'moved-head'), 'moved-head must stay conditional');

  const decisions = await readFile(resolveProofFile(ROOT, 'decisions.md'), 'utf8');
  assert.ok(decisions.includes('D10'), 'D10 post-review HEAD movement row is missing');
  assert.match(decisions, /Task 11 evidence/);
  assert.match(decisions, /post-review HEAD movement/i);
  assert.match(decisions, /owner approved 2026-12-16/i);
  assert.match(decisions, /automatic clean merge/i);
  assert.match(decisions, /conflict resolution/i);
  assert.match(decisions, /implemented/i);
  assert.match(decisions, /rendered inside `openspec\/schemas\/superspec\/entrypoints\/head-review\.md`/);
  assert.ok(!decisions.includes('rendered at `openspec/schemas/superspec/procedures/head-review.md`'));
});

test('the D10 delta spec keeps the moved-head behavioral scenarios', async () => {
  const spec = await readFile(
    resolveChangeFile(ROOT, 'specs/artifact-and-head-review/spec.md'),
    'utf8',
  );
  for (const scenario of [
    'Automatic clean merge moves the head',
    'Own fix or listing after the last round is the reviewed head',
    'Cleared stop commits its own fix before tests',
    'Resumed clean cleared stop uses saved reviewed head',
    'Conflict resolution moves the head',
    'Monitoring fix moves the head',
    'Unexpected head change needs review',
    'Unchanged head after monitor',
  ]) {
    contains(spec, `#### Scenario: ${scenario}`);
  }
  matches(spec, /reviewed head is local HEAD after those commits and before tests and push/);
  matches(spec, /git rev-list --first-parent --no-merges <reviewed>\.\.<PR head>.*is empty/);
  matches(spec, /git show --format= --remerge-diff <merge>.*empty/);
  matches(spec, /git log --reverse --format=%H -S'check round: clean' <stopped sha>\.\.HEAD -- <archived brainstorm> \| head -1/);
  assert.ok(!spec.includes('or a saved SHA'), 'spec must not mention an unimplemented saved SHA');
  matches(spec, /never current HEAD/);
  matches(spec, /git rev-parse HEAD.*equals.*gh pr view <n> --json headRefOid/);
  matches(spec, /fresh rounds.*prior rounds not carried over/);
});

test('moved-head clean merge evidence accepts clean merges and rejects fix or conflict commits', async () => {
  const repo = await mkdtemp(join(tmpdir(), 'superspec-moved-head-'));
  const git = (args: string[]): string =>
    execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  try {
    git(['init', '-q', '-b', 'main']);
    git(['config', 'user.email', 'test@example.invalid']);
    git(['config', 'user.name', 'Test']);
    await writeFile(join(repo, 'file.txt'), 'base\n');
    git(['add', '.']);
    git(['commit', '-q', '-m', 'base']);
    git(['checkout', '-q', '-b', 'feature']);
    await writeFile(join(repo, 'feature.txt'), 'feature\n');
    git(['add', '.']);
    git(['commit', '-q', '-m', 'feature']);
    const reviewed = git(['rev-parse', 'HEAD']);
    git(['checkout', '-q', 'main']);
    await writeFile(join(repo, 'remote.txt'), 'remote\n');
    git(['add', '.']);
    git(['commit', '-q', '-m', 'remote']);
    git(['checkout', '-q', 'feature']);
    git(['merge', '-q', '--no-ff', 'main', '-m', 'clean base merge']);
    const merged = git(['rev-parse', 'HEAD']);
    assert.equal(git(['rev-list', '--first-parent', '--no-merges', `${reviewed}..${merged}`]), '');
    assert.equal(git(['show', '--format=', '--remerge-diff', merged]), '');
    await writeFile(join(repo, 'fix.txt'), 'fix\n');
    git(['add', '.']);
    git(['commit', '-q', '-m', 'monitoring fix']);
    const fixed = git(['rev-parse', 'HEAD']);
    assert.notEqual(git(['rev-list', '--first-parent', '--no-merges', `${reviewed}..${fixed}`]), '');
    git(['checkout', '-q', '-b', 'conflict', reviewed]);
    git(['checkout', '-q', 'main']);
    await writeFile(join(repo, 'file.txt'), 'base-remote\n');
    git(['add', '.']);
    git(['commit', '-q', '-m', 'remote change']);
    const remoteBase = git(['rev-parse', 'HEAD']);
    git(['checkout', '-q', 'conflict']);
    await writeFile(join(repo, 'file.txt'), 'base-conflict\n');
    git(['add', '.']);
    git(['commit', '-q', '-m', 'local change']);
    let conflicted = false;
    try {
      git(['merge', '--no-ff', '-m', 'conflicted merge', remoteBase]);
    } catch {
      conflicted = true;
    }
    assert.equal(conflicted, true, 'expected a merge conflict');
    await writeFile(join(repo, 'file.txt'), 'base-conflict-resolved\n');
    git(['add', 'file.txt']);
    git(['commit', '-q', '-m', 'conflict resolution']);
    const conflictHead = git(['rev-parse', 'HEAD']);
    assert.notEqual(git(['show', '--format=', '--remerge-diff', conflictHead]), '');

    // A clean push-retry-style pull-merge bringing remote commits is exempt too.
    git(['checkout', '-q', '-b', 'pull-target', reviewed]);
    git(['checkout', '-q', '-b', 'pull-remote', reviewed]);
    await writeFile(join(repo, 'pull-remote.txt'), 'remote feature\n');
    git(['add', '.']);
    git(['commit', '-q', '-m', 'remote feature commit']);
    const remoteFeature = git(['rev-parse', 'HEAD']);
    git(['checkout', '-q', 'pull-target']);
    git(['merge', '-q', '--no-ff', '-m', 'clean pull-merge', remoteFeature]);
    const pullMerged = git(['rev-parse', 'HEAD']);
    assert.equal(git(['rev-list', '--first-parent', '--no-merges', `${reviewed}..${pullMerged}`]), '');
    assert.equal(git(['show', '--format=', '--remerge-diff', pullMerged]), '');

    // A clean merge carrying a manual edit is not an automatic clean merge.
    git(['checkout', '-q', '-b', 'manual-target', reviewed]);
    git(['checkout', '-q', '-b', 'manual-other', reviewed]);
    await writeFile(join(repo, 'manual-other.txt'), 'other\n');
    git(['add', '.']);
    git(['commit', '-q', '-m', 'other side']);
    const manualOther = git(['rev-parse', 'HEAD']);
    git(['checkout', '-q', 'manual-target']);
    git(['merge', '-q', '--no-ff', '--no-commit', manualOther]);
    await writeFile(join(repo, 'manual-edit.txt'), 'manual edit in merge\n');
    git(['add', 'manual-edit.txt']);
    git(['commit', '-q', '-m', 'merge with manual edit']);
    const manualMerge = git(['rev-parse', 'HEAD']);
    assert.notEqual(git(['show', '--format=', '--remerge-diff', manualMerge]), '');

    // Inline clean mark lookup returns the commit that first wrote the mark,
    // even after a monitoring commit and a later edit to the marked line.
    git(['checkout', '-q', '-b', 'cleared', reviewed]);
    const brainstormPath = 'openspec/changes/archive/2026-12-16-demo/brainstorm.md';
    await mkdir(dirname(join(repo, brainstormPath)), { recursive: true });
    await writeFile(join(repo, brainstormPath), '- F1: open, check round: clean\n');
    git(['add', brainstormPath]);
    git(['commit', '-q', '-m', 'check clean with inline mark']);
    const markedCommit = git(['rev-parse', 'HEAD']);
    await writeFile(join(repo, 'monitor.txt'), 'monitoring commit\n');
    git(['add', '.']);
    git(['commit', '-q', '-m', 'monitoring fix']);
    await writeFile(
      join(repo, brainstormPath),
      '- F1: fixed by reviewer, check round: clean, awaiting owner call\n',
    );
    git(['add', brainstormPath]);
    git(['commit', '-q', '-m', 'later edit to marked line']);
    const lookup = (command: string): string =>
      execFileSync('bash', ['-c', command], { cwd: repo, encoding: 'utf8' }).trim();
    assert.equal(
      lookup(
        `git log --reverse --format=%H -S'check round: clean' ${reviewed}..HEAD -- ${brainstormPath} | head -1`,
      ),
      markedCommit,
    );
    assert.equal(
      lookup(`git log -1 --format=%H -G '^check round: clean' -- ${brainstormPath}`),
      '',
      'the old anchored lookup must fail on inline marks',
    );
    assert.notEqual(git(['rev-list', '--first-parent', '--no-merges', `${reviewed}..HEAD`]), '');
  } finally {
    await rm(repo, { recursive: true, force: true });
  }
});

test('the full copied schema resolves every link and passes copy-only validation', async () => {
  const output = state().output;
  const diagnostics = await verifyCopy(output);
  assert.deepEqual(diagnostics, [], `copy validation failed:\n${diagnostics.join('\n')}`);

  const root = await mkdtemp(join(tmpdir(), 'superspec-shipping-copy-'));
  try {
    for (const [path, text] of output.files) {
      if (!path.startsWith(`${SCHEMA}/`)) {
        continue;
      }
      const target = join(root, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, text, 'utf8');
    }

    for (const [path, text] of output.files) {
      if (!path.startsWith(`${SCHEMA}/`) || !path.endsWith('.md')) {
        continue;
      }
      if (path.startsWith(`${SCHEMA}/templates/`)) {
        continue;
      }
      for (const target of localTargets(text, path)) {
        assert.ok(target.startsWith(`${SCHEMA}/`), `${path} links outside the copied schema: ${target}`);
        await readFile(join(root, target), 'utf8');
      }
    }

    const document = manifest();
    const artifacts = document.artifacts as Array<Record<string, unknown>>;
    const finalize = String(artifacts.find((entry) => entry.id === 'finalize')?.instruction ?? '');
    for (const target of localTargets(finalize, 'schema.yaml')) {
      assert.ok(target.startsWith(`${SCHEMA}/`), `finalize instruction links outside copy: ${target}`);
      await readFile(join(root, target), 'utf8');
    }
    for (const [entry, expected] of [
      [`${SCHEMA}/entrypoints/head-review.md`, `${SCHEMA}/procedures/round.md`],
      [`${SCHEMA}/entrypoints/head-review.md`, `${SCHEMA}/procedures/check.md`],
      [`${SCHEMA}/entrypoints/ship-resume.md`, `${SCHEMA}/procedures/resume.md`],
      [`${SCHEMA}/procedures/resume.md`, `${SCHEMA}/procedures/monitor.md`],
      [`${SCHEMA}/procedures/resume.md`, `${SCHEMA}/references/terms.md`],
      [`${SCHEMA}/procedures/monitor.md`, `${SCHEMA}/procedures/review-request.md`],
      [`${SCHEMA}/procedures/head-review-clear.md`, `${SCHEMA}/procedures/head-review-clear-other.md`],
      [`${SCHEMA}/procedures/draft.md`, `${SCHEMA}/procedures/draft-existing.md`],
      [`${SCHEMA}/procedures/monitor.md`, `${SCHEMA}/procedures/monitor-fixes.md`],
      [`${SCHEMA}/procedures/gate.md`, `${SCHEMA}/references/checked-tree.md`],
    ] as const) {
      const text = await readFile(join(root, entry), 'utf8');
      assert.ok(localTargets(text, entry).includes(expected), `${entry} does not delegate to ${expected}`);
    }
    contains(finalize, `${SCHEMA}/procedures/resume.md`);
  } finally {
    await rm(root, { recursive: true, force: true });
  }

  for (const [id] of SHIPPING_UNITS) {
    assert.doesNotMatch(body(id), /\]\(\s*https?:/i, `${id} gained an external link`);
  }
});

test('the checked-tree reference has a standalone bash fence and parsed trailing prose', () => {
  const text = body('checked-tree');
  assert.ok(text.includes('\n```bash\n'), 'opening bash fence must be on its own line');
  assert.ok(!text.includes('included. ```bash'), 'prose and opening fence must not share a line');
  type Node = {
    type: string;
    value?: string;
    lang?: string | null;
    children?: Node[];
  };
  const inline = (node: Node): string =>
    node.value ?? (node.children ?? []).map(inline).join('');
  const tree = fromMarkdown(text) as unknown as { children: Node[] };
  const blocks = tree.children.filter((node) => node.type === 'code');
  assert.equal(blocks.length, 1, 'checked-tree must parse as one fenced code block');
  assert.equal(blocks[0]?.lang, 'bash');
  assert.ok(String(blocks[0]?.value).includes('GIT_INDEX_FILE="$idx" git write-tree'));
  const combined = tree.children
    .filter((node) => node.type === 'paragraph')
    .map(inline)
    .join(' ');
  assert.ok(combined.includes('Replace <change-name> with change name'), 'substitution instruction is outside the code block');
  assert.ok(combined.includes('tasks.md stays in'), 'trailing prose is parsed after the fence');
  assert.ok(blocks[0]?.value?.includes('  "$c/apply.md"'), 'excluded files remain inside the code block');
});

test('every shipping source, required path and conditional target fits its budget honestly', () => {
  const reports = measure(state().graph, state().output);
  const sourceIds = SHIPPING_UNITS.map(([id]) => id);

  for (const id of sourceIds) {
    for (const metric of ['source-words', 'source-lines', 'rendered-words', 'rendered-lines'] as const) {
      const report = reports.find(
        (candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
  }

  const finalizePair = reports.find(
    (candidate) => candidate.source === 'artifact' && candidate.id === 'finalize' && candidate.metric === 'pair-words',
  );
  assert.ok(finalizePair);
  assert.equal(finalizePair.excess, 0, `finalize pair is ${finalizePair.actual}/${finalizePair.limit}`);

  for (const id of ['finalize', 'ship-resume-entry', 'head-review-entry'] as const) {
    for (const metric of ['unit-words', 'unit-hops'] as const) {
      const report = reports.find(
        (candidate) => candidate.id === id && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
  }

  // Mandatory normal-path reads are required, not hidden behind conditional or handoff edges.
  assert.equal(readTo('finalize-instruction', 'question-boundary')?.kind, 'required');
  assert.equal(readTo('finalize-instruction', 'stop-check')?.kind, 'required');
  assert.equal(readTo('finalize-instruction', 'ship-resume')?.kind, 'required');
  assert.equal(readTo('ship-resume-entry', 'ship-resume')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'ship-terms')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'ship-terms')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'checked-tree')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'ship-draft')?.kind, 'required');
  assert.equal(readTo('ship-resume', 'ship-monitor')?.kind, 'required');
  assert.ok(state().graph.edges.some((edge) => edge.from === 'head-review-entry' && edge.to === 'head-review' && edge.kind === 'include'));
  assert.equal(readTo('head-review-entry', 'round')?.kind, 'required');
  assert.equal(handoff('finalize-instruction', 'ship-resume-entry'), undefined);

  const conditionalTargets = new Set(
    state().graph.edges
      .filter((edge) => edge.kind === 'conditional')
      .map((edge) => edge.to),
  );
  for (const id of [
    'ship-gate',
    'ship-merge',
    'ship-archive',
    'ship-retrospective',
    'ship-draft-existing',
    'ship-monitor-push',
    'ship-monitor-fixes',
    'ship-review-request',
    'ship-escape',
    'ship-head-stopped',
    'ship-head-review-stop',
    'ship-head-review-clear',
    'ship-head-review-clear-other',
    'moved-head',
  ]) {
    assert.ok(conditionalTargets.has(id), `${id} should be a conditional target`);
    for (const metric of ['unit-words', 'unit-hops'] as const) {
      const report = reports.find(
        (candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for conditional target ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
  }

  for (const edge of state().graph.edges) {
    if (edge.kind !== 'conditional') {
      continue;
    }
    const report = reports.find(
      (candidate) => candidate.source === 'unit' && candidate.id === edge.to && candidate.metric === 'unit-words',
    );
    if (report) {
      assert.equal(report.excess, 0, `${edge.to} conditional target is ${report.actual}/${report.limit}`);
    }
  }
});

test('resolves shipping proof files in active and archived change folders', async () => {
  const root = await mkdtemp(join(tmpdir(), 'superspec-shipping-proof-'));
  try {
    const active = join(root, 'openspec/changes', CHANGE_NAME, 'proof');
    await mkdir(active, { recursive: true });
    const activeFile = join(active, 'decisions.md');
    await writeFile(activeFile, 'active\n');
    assert.equal(resolveProofFile(root, 'decisions.md'), activeFile);

    const archived = join(root, 'openspec/changes/archive/2026-12-20-' + CHANGE_NAME, 'proof');
    await mkdir(archived, { recursive: true });
    const archivedFile = join(archived, 'decisions.md');
    await writeFile(archivedFile, 'archived\n');
    await rm(join(root, 'openspec/changes', CHANGE_NAME), { recursive: true, force: true });
    assert.equal(resolveProofFile(root, 'decisions.md'), archivedFile);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
