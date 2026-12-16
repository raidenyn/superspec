import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, posix, relative } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';

import { measure } from '../tools/budget.ts';
import { verifyCopy } from '../tools/fixture.ts';
import { analyze, type Edge, type Graph } from '../tools/graph.ts';
import { render, type Output } from '../tools/render.ts';
import { load, type Project } from '../tools/source.ts';

const SRC = fileURLToPath(new URL('../src', import.meta.url));
const SCHEMA = 'openspec/schemas/superspec';
const MANIFEST = `${SCHEMA}/schema.yaml`;

/**
 * Git hooks export GIT_DIR/GIT_INDEX_FILE/GIT_WORK_TREE for the caller's
 * repository. Child repositories created by tests must never inherit them.
 */
function cleanGitEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key.startsWith('GIT_')) {
      delete env[key];
    }
  }
  return env;
}

/** Every unit Task 10 owns, with the path and kind it is authored under. */
const APPLY_VERIFY_UNITS = [
  ['apply-instruction', 'steps/apply/instruction.md', 'instruction'],
  ['apply-command', 'steps/apply/command.md', 'instruction'],
  ['apply.md', 'steps/apply/template.md', 'template'],
  ['verify-instruction', 'steps/verify/instruction.md', 'instruction'],
  ['verify.md', 'steps/verify/template.md', 'template'],
  ['apply-review', 'review/procedures/apply.md', 'procedure'],
  ['apply-preflight', 'steps/apply/preflight.md', 'procedure'],
  ['apply-workspace', 'steps/apply/workspace.md', 'procedure'],
  ['apply-executor-instructions', 'steps/apply/executor-instructions.md', 'reference'],
  ['apply-executor-2a', 'steps/apply/executor-2a.md', 'procedure'],
  ['apply-executor-2b', 'steps/apply/executor-2b.md', 'procedure'],
  ['apply-receipt-step', 'steps/apply/receipt.md', 'procedure'],
  ['apply-change-commit', 'steps/apply/change-commit.md', 'procedure'],
  ['apply-branch-edge-cases', 'steps/apply/branch-edge-cases.md', 'procedure'],
  ['apply-review-prompt', 'steps/apply/review-prompt.md', 'procedure'],
  ['apply-review-failures', 'steps/apply/review-failures.md', 'procedure'],
  ['apply-review-branch', 'steps/apply/review-branch.md', 'procedure'],
  ['apply-review-branch-end', 'steps/apply/review-branch-end.md', 'procedure'],
  ['convergence', 'verification/procedures/convergence.md', 'procedure'],
  ['verify-checks', 'verification/procedures/checks.md', 'procedure'],
  ['verify-fallback', 'verification/procedures/verify-fallback.md', 'procedure'],
  ['verify-ready-finalize', 'verification/procedures/ready-finalize.md', 'procedure'],
  ['verify-missing-apply', 'verification/procedures/missing-apply.md', 'procedure'],
  ['checked-tree', 'verification/references/checked-tree.md', 'reference'],
] as const;

const REQUIRED_ONLY_UNITS = [
  'apply-preflight',
  'apply-workspace',
  'apply-receipt-step',
  'apply-executor-instructions',
  'apply-review-branch-end',
  'verify-checks',
  'convergence',
  'checked-tree',
] as const;

const EMITTED_PROCEDURES = [
  'apply.md',
  'preflight.md',
  'workspace.md',
  'executor-2a.md',
  'executor-2b.md',
  'receipt.md',
  'change-commit.md',
  'branch-edge-cases.md',
  'review-prompt.md',
  'review-failures.md',
  'review-branch.md',
  'review-branch-end.md',
  'convergence.md',
  'checks.md',
  'verify-fallback.md',
  'ready-finalize.md',
  'missing-apply.md',
] as const;

type Staged = {
  root: string;
  project: Project;
  graph: Graph;
  output: Output;
};

let staged: Staged | undefined;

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
  const root = await mkdtemp(join(tmpdir(), 'superspec-verification-'));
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

function edgesFrom(id: string, kind: Edge['kind']): Edge[] {
  return state().graph.edges.filter((edge) => edge.from === id && edge.kind === kind);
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
  const textValue = prose(text);
  let previous = -1;
  for (const marker of markers) {
    const index = textValue.indexOf(prose(marker));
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

test('stages every real apply, verification and shipping source', () => {
  const { project, output } = state();

  for (const [id, path, type] of APPLY_VERIFY_UNITS) {
    const unit = project.units.get(id);
    assert.equal(unit?.path, path, id);
    assert.equal(unit?.type, type, id);
  }

  assert.equal(project.units.get('apply-command')?.path, 'steps/apply/command.md');
  assert.equal(project.units.get('apply-instruction')?.path, 'steps/apply/instruction.md');
  assert.equal(project.units.get('verify-instruction')?.path, 'steps/verify/instruction.md');
  assert.equal(project.units.get('apply-review')?.path, 'review/procedures/apply.md');
  assert.equal(project.units.get('checked-tree')?.path, 'verification/references/checked-tree.md');

  for (const path of EMITTED_PROCEDURES) {
    assert.ok(output.files.has(`${SCHEMA}/procedures/${path}`), `missing emitted procedures/${path}`);
  }
  assert.ok(output.files.has(`${SCHEMA}/references/executor-instructions.md`));
  assert.ok(output.files.has(`${SCHEMA}/references/checked-tree.md`));
  assert.ok(output.files.has(`${SCHEMA}/templates/apply.md`));
  assert.ok(output.files.has(`${SCHEMA}/templates/verify.md`));

  const document = manifest();
  const artifacts = document.artifacts as Array<Record<string, unknown>>;
  const applyArtifact = artifacts.find((entry) => entry.id === 'apply');
  const verifyArtifact = artifacts.find((entry) => entry.id === 'verify');
  const applyBlock = document.apply as Record<string, unknown>;
  assert.equal(applyArtifact?.template, 'apply.md');
  assert.equal(verifyArtifact?.template, 'verify.md');
  assert.equal(applyBlock.instruction, body('apply-command'));
  assert.equal(applyArtifact?.instruction, body('apply-instruction'));
  assert.equal(verifyArtifact?.instruction, body('verify-instruction'));
  assert.notEqual(applyBlock.instruction, applyArtifact?.instruction);
});

test('the receipt artifact is minimal while the top-level apply command owns implementation', () => {
  const receipt = body('apply-instruction');
  const command = body('apply-command');

  matches(receipt, /openspec-apply-change.*not.*openspec-continue-change/);
  matches(receipt, /switch to `openspec-apply-change`/);
  matches(receipt, /minimal receipt/);
  matches(receipt, /templates\/apply\.md/);
  matches(receipt, /production is documented in the top-level apply command/);
  matches(receipt, /Verification outcome is recorded in `verify\.md`/);
  matches(receipt, /Overall Decision/);
  assert.equal(handoff('apply-instruction', 'apply-command')?.kind, 'handoff');

  const guardReceipt = readTo('apply-instruction', 'review-guard');
  assert.equal(guardReceipt?.kind, 'required');
  const receiptReads = state().output.reads
    .filter((read) => read.from === 'apply-instruction')
    .map((read) => read.to);
  assert.ok(receiptReads.indexOf('stop-check') < receiptReads.indexOf('review-guard'));

  matches(command, /You run this phase through openspec-apply-change/);
  matches(command, /pauses for an unclear task, added scope or a blocker go to the decision policy/);
  matches(command, /Do not end with its advice to review before archiving/);
  assert.equal(readTo('apply-command', 'question-boundary')?.kind, 'required');
  assert.equal(readTo('apply-command', 'stop-check')?.kind, 'required');
  assert.equal(readTo('apply-command', 'review-guard')?.kind, 'required');
  assert.equal(readTo('apply-command', 'apply-preflight')?.kind, 'required');
  const commandReads = state().output.reads
    .filter((read) => read.from === 'apply-command')
    .map((read) => read.to);
  assert.ok(commandReads.indexOf('stop-check') < commandReads.indexOf('review-guard'));
  ordered(command, ['Stop check:', 'Review guard:', 'pre-flight and workspace procedure']);

  const verifyHandoff = handoff('apply-command', 'verify-instruction');
  assert.ok(verifyHandoff, 'the command lost its verify handoff');
  assert.deepEqual(verifyHandoff?.destination, {
    kind: 'cli',
    artifact: 'verify',
    command: 'openspec instructions verify',
  });
});

test('apply pre-flight preserves first-match session recording, change-dir commit and branch checks', () => {
  const preflight = body('apply-preflight');
  const workspace = body('apply-workspace');
  const changeCommit = body('apply-change-commit');
  const branchEdge = body('apply-branch-edge-cases');

  matches(preflight, /session checkout is where the session started and committed the planning files/);
  matches(preflight, /Before creating a worktree, note the session checkout's path and branch/);
  const cases = [
    '`apply.md` already holds both fields: keep them for the new receipt',
    'None is recorded and the current checkout is under `.worktrees/` on branch `<change-name>`: record the first entry of `git worktree list --porcelain` and its branch, not the current checkout',
    'Otherwise: record the current checkout and its branch',
  ];
  for (const entry of cases) {
    contains(preflight, entry);
  }
  const text = prose(preflight);
  assert.ok(text.indexOf(cases[0] ?? '') < text.indexOf(cases[1] ?? ''));
  assert.ok(text.indexOf(cases[1] ?? '') < text.indexOf(cases[2] ?? ''));
  assert.match(text, /taking the first case that applies/);

  contains(preflight, 'git status --porcelain openspec/changes/<name>/');
  assert.equal(readTo('apply-preflight', 'apply-change-commit')?.kind, 'conditional');
  contains(changeCommit, 'stage and commit all of it, and ONLY this change\'s directory (do NOT use `git add -A`)');
  contains(changeCommit, 'git add openspec/changes/<name>/');
  contains(changeCommit, 'git commit -m "docs(openspec): scaffold <name> change');
  contains(changeCommit, 'Captures pre-implementation artifacts (brainstorm/proposal/ specs/tasks/plan)');

  matches(preflight, /\*\*Branch checks\*\* on the session checkout/);
  contains(preflight, 'feature branch (not the integration branch, typically `main` or `master`) is recommended');
  assert.equal(readTo('apply-preflight', 'apply-branch-edge-cases')?.kind, 'conditional');
  contains(branchEdge, 'On the integration branch');
  contains(branchEdge, 'finalize will create `change/<change-name>`');
  contains(branchEdge, 'Detached HEAD');
  contains(branchEdge, 'finalize will use its escape hatch');
  contains(branchEdge, 'Proceed with apply on the detached HEAD');

  assert.equal(readTo('apply-preflight', 'apply-workspace')?.kind, 'required');
  matches(workspace, /superpowers:using-git-worktrees/);
  contains(workspace, 'Consent is given');
  contains(workspace, 'Create it at `.worktrees/<change-name>/` on branch `<change-name>` with `git worktree add`');
  contains(workspace, 'not a native tool, so path and branch match');
  contains(workspace, 'A session in its own worktree stays there and creates no second');
  contains(workspace, 'A failing test baseline goes to the decision policy');
});

test('both executors share task instructions and resolve apply reviews before dispatch', () => {
  const command = body('apply-command');
  const instructions = body('apply-executor-instructions');
  const executor2a = body('apply-executor-2a');
  const executor2b = body('apply-executor-2b');

  matches(command, /on Claude Code, Cursor, or OpenCode, you should \*\*always use 2a\*\*/);
  matches(command, /2b exists only as a fallback for platforms without subagent support/);
  matches(command, /When using 2a, follow the \[2a procedure\]/);
  matches(command, /only when subagent support is unavailable and using 2b, follow the \[2b procedure\]/);
  assert.equal(readTo('apply-command', 'apply-executor-2a')?.kind, 'conditional');
  assert.equal(readTo('apply-command', 'apply-executor-2b')?.kind, 'conditional');
  contains(command, 'Override for 2a and 2b: when the executor finishes, do not run **superpowers:finishing-a-development-branch**; write the receipt (step 3)');

  for (const bullet of [
    'Read plan.md in this change directory for micro-tasks',
    'Update tasks.md checkboxes as coarse tasks complete',
    'Work within the worktree created by the workspace procedure',
    'Every plan task follows **superpowers:test-driven-development**: say so in each task handed to an implementer, because implementers follow it only when the task says to',
  ]) {
    contains(instructions, bullet);
  }

  contains(executor2a, 'superpowers:subagent-driven-development');
  contains(executor2a, 'fresh subagents per task');
  contains(executor2a, 'Tell the executor so');
  contains(executor2a, 'If a required file cannot be loaded, stop and report it');
  contains(executor2b, 'superpowers:executing-plans');
  contains(executor2b, 'only when subagent support is unavailable; on Claude Code subagents are available');
  contains(executor2b, 'It loads **superpowers:test-driven-development** for every task');
  contains(executor2b, 'ends with a whole-branch review');
  contains(executor2b, 'If a required file cannot be loaded, stop and report it');
  assert.equal(readTo('apply-executor-2a', 'apply-executor-instructions')?.kind, 'required');
  assert.equal(readTo('apply-executor-2b', 'apply-executor-instructions')?.kind, 'required');
  assert.equal(readTo('apply-executor-2a', 'apply-review')?.kind, 'required');
  assert.equal(readTo('apply-executor-2b', 'apply-review')?.kind, 'required');

  matches(command, /If any skill is unavailable, fall back to manual implementation using the standard task-by-task loop from `tasks\.md`/);
  matches(command, /whole-branch review follows the \[apply reviews procedure\]/);
  assert.equal(readTo('apply-command', 'apply-review')?.kind, 'conditional');
  assert.equal(readTo('apply-command', 'apply-receipt-step')?.kind, 'required');

  const receiptStep = body('apply-receipt-step');
  matches(receiptStep, /Write `apply\.md` per `templates\/apply\.md`/);
  matches(receiptStep, /If a previous `apply\.md` exists, increment its `Iteration:` by one; else set `1`/);
  matches(receiptStep, /Overwrite with current worktree path/);
  contains(receiptStep, 'worktree path, branch, `Session checkout`, `Session branch` (step 0), commit range, tasks completed X of Y, remaining tasks and executor identity');
  matches(receiptStep, /receipt satisfies the DAG so `verify` becomes reachable/);
});

test('apply reviews cover both executors and manual fallback without a writable fix', () => {
  const apply = body('apply-review');
  const prompt = body('apply-review-prompt');
  const failures = body('apply-review-failures');
  const branch = `${body('apply-review-branch')}\n${body('apply-review-branch-end')}`;

  matches(apply, /under `superpowers:subagent-driven-development` \(2a\) each task review, each scoped re-review of the task fix loop, the whole-branch review and every whole-branch re-review/);
  matches(apply, /under `superpowers:executing-plans` \(2b\) the whole-branch review and its re-reviews/);
  matches(apply, /2b has no task reviews/);
  matches(apply, /When apply falls back to manual implementation without an executor, the whole-branch review and its loop run as under 2b/);
  matches(prompt, /If the Superpowers templates and scripts are missing too, the prompt is the head review's question applied to the branch, with `git diff <merge base>\.\.\.HEAD` \(or the fix range\) inline/);

  assert.equal(readTo('apply-review', 'reviewer')?.kind, 'required');
  assert.equal(readTo('apply-review', 'child-role')?.kind, 'required');
  matches(apply, /Every apply review uses the \`reviewer-implementation\` child role from the \[child role marker\]/);
  matches(apply, /Choose the reviewer and cap by the \[reviewer rule\]/);
  matches(apply, /Read the run mark from the session checkout noted in apply pre-flight: `git -C <Session checkout> rev-parse --git-dir`/);
  matches(apply, /never the apply worktree's git dir/);
  matches(apply, /Start the reviewer as a separate child with the session host's in-session subagent tool, with the apply worktree as working directory/);
  matches(apply, /The reviewer is trusted; name the apply worktree's absolute path in its prompt/);
  matches(apply, /A chosen model the tool cannot start makes the round fail with `cannot start`, and the retry and fallback follow/);
  assert.doesNotMatch(prose(apply), /CLI|read-only recipe|Reviewer for apply:|host without a CLI recipe/);
  matches(apply, /The executor's Model Selection, a host routing file or a host's reviewer agent does not choose the reviewer; implementers keep the executor's Model Selection/);
  matches(apply, /Under 2b this child replaces `executing-plans`' self-review: write no `Final review: self-review \(no subagent tool\)` line/);
  assert.equal(readTo('apply-review', 'claude-code'), undefined);
  assert.equal(readTo('apply-review', 'opencode'), undefined);
  assert.equal(readTo('apply-review', 'outcomes')?.kind, 'conditional');
  assert.equal(readTo('apply-review', 'records')?.kind, 'conditional');
  assert.equal(readTo('apply-review', 'check'), undefined, 'apply has no check round read');
  assert.doesNotMatch(prose(apply), /follow the \[check procedure\]/);

  matches(apply, /Task reviews and their scoped re-reviews keep the executor's fix loop, its cap and its breaker/);
  matches(apply, /the cap, the finding-rejection rule and outcome values of the Review rule do not apply to them/);
  matches(apply, /Only the whole-branch loop counts against the Review rule's cap/);
  matches(apply, /Not used in apply: the Review rule's post-cap fix, check round, owner stop and \[outcomes rule\]/);
  matches(apply, /Fixes are made by implementers, a fix subagent or the session under 2b/);
  matches(apply, /apply writes no `Reviewer fix` and no outcome line/);
  matches(apply, /Code fixed for a verify FAIL is not re-reviewed here: verify runs again and the head review covers it/);
  matches(apply, /Listing: under "Decided without you" in this change's `brainstorm\.md` in the apply worktree; finalize copies it into the pull request/);
  matches(apply, /An owner's reviewer instruction first given at finalize is listed with the head review's listings/);

  assert.equal(readTo('apply-review', 'apply-review-prompt')?.kind, 'conditional');
  assert.equal(readTo('apply-review', 'apply-review-failures')?.kind, 'conditional');
  assert.equal(readTo('apply-review', 'apply-review-branch')?.kind, 'conditional');
  matches(apply, /When a round starts, build the prompt by the \[review prompt procedure\]/);
  matches(apply, /When a round fails, follow the \[failed apply reviews procedure\]/);
  matches(apply, /The whole-branch review and its re-reviews follow the \[whole-branch loop procedure\]/);

  matches(prompt, /without the template's model line and Model Selection advice/);
  matches(prompt, /Always give the review package path; the reviewer reads the diff from it/);
  assert.doesNotMatch(prose(prompt), /OpenCode read-only child/);
  matches(prompt, /Critical, Important and Minor are critical, high and low/);
  matches(prompt, /a task reviewer's spec-compliance ❌ counts as at least one high/);
  matches(prompt, /in a re-review a NOT ADDRESSED finding keeps its original class and new breakage counts by its own severity/);
  matches(prompt, /the controller grades "⚠️ Cannot verify" items as the executor does, a confirmed gap counting as high/);
  matches(prompt, /When its count differs from the `Verdict:` line, its count decides the loop; the line still decides whether the round ran/);
  assert.equal(readTo('apply-review-prompt', 'round')?.kind, 'required');
  assert.equal(readTo('apply-review-prompt', 'child-role')?.kind, 'required');
  matches(prompt, /Start the prompt with the exact marker for the \`reviewer-implementation\` child role from the \[child role marker\]/);
  assert.ok(!prose(prompt).includes('Verdict: <n> critical, <n> high, <n> low'), 'the verdict grammar has one owner');

  matches(failures, /a failed round and its retry count neither toward the Review rule's cap nor toward the executor's fix-loop cap or breaker/);
  matches(failures, /rest of that review \(that task's reviews, or the whole-branch review and its re-reviews\) runs on the session's own model/);
  contains(failures, '`task <N>`');
  contains(failures, '`task <N>-<M>`');
  matches(failures, /for tasks the executor reviews as one unit \(`references\/batching\.md`; its first and last task numbers\)/);
  contains(failures, '`whole-branch review`');
  matches(failures, /The next task's review starts from the chosen reviewer again/);
  matches(failures, /When the session's own model fails a round and that round's retry, the apply phase stops and asks, also under 2b on a host whose in-session subagent tool cannot start any child/);
  matches(failures, /This stop is added to the things that stop a running plan in both executors \(the "only these" lists of `subagent-driven-development\/SKILL\.md` and `executing-plans\/SKILL\.md`\); the executor does not rule it away/);
  assert.equal(readTo('apply-review-failures', 'fallback-retry')?.kind, 'required');
  assert.doesNotMatch(prose(failures), /host without a CLI recipe/);
  assert.ok(!prose(failures).includes('When a round has failed, retry it once'), 'the retry policy has one owner');

  matches(branch, /overrides `final-review\.md`'s "exactly one scoped re-review" and "There is no second fix wave"/);
  matches(branch, /`executing-plans`' "Do not dispatch a re-review" and "There is no second fix pass"/);
  matches(branch, /The whole-branch review is round 1 and each re-review a round/);
  matches(branch, /under 2a the executor's own scoped re-review is round 2/);
  matches(branch, /When a round has a critical or high finding, one fix subagent \(2a\) or the session \(2b\) fixes that round's critical and high findings under test-driven development/);
  matches(branch, /under 2a round 1's fixer gets every finding of the whole-branch review, as the executor's fix wave does/);
  matches(branch, /range from the head the last round saw to `HEAD`/);
  matches(branch, /with `subagent-driven-development\/re-review-prompt\.md` and its `scripts\/review-package`/);
  matches(branch, /`\[BRIEF_FILE\]` is `plan\.md`, `\[REPORT_FILE\]` a fix summary the fixer writes into the plan's SDD workspace/);
  matches(branch, /`\[FINDINGS\]` every finding the fixer was given/);
  matches(branch, /Any other change to the branch after the whole-branch review, except a commit touching only this change's folder under `openspec\/changes\/`/);
  matches(branch, /a change that fixes no finding is reviewed with `requesting-code-review\/code-reviewer\.md` over its range/);
  matches(branch, /Low findings follow the executor's own handling/);
  matches(branch, /Fix of a low finding after the last round is re-reviewed like any change/);
  matches(branch, /counts as a round; one that would need a round beyond the cap is not made/);
  matches(branch, /Before the cap the controller \(the 2a controller or the 2b session\) leaves no fix unreviewed/);
  matches(branch, /It does not re-grade downward, park, decline or rule away a critical or high finding/);
  matches(branch, /The loop ends after a round with no critical or high finding, or at the cap, but never before one re-review of round 1's fix when round 1 has a critical or high finding/);
  matches(branch, /with a cap of 1 it then has 2 rounds, and 2 is its effective cap/);
  matches(branch, /When round 1 has only low findings the loop ends at round 1/);
  matches(branch, /Write each round to the executor's ledger \(`progress\.md` in the plan's SDD workspace\) as `Final: round <R>\/<cap>, head <sha7>, <n> critical, <n> high, <n> low`/);
  matches(branch, /a resumed session continues the loop from the last such line/);
  matches(branch, /After the cap change no code: list each finding still critical or high as `Apply, whole-branch review: open <class>: <finding>` and go on to the receipt and verify/);
  matches(branch, /Do not write the receipt while a commit after the whole-branch review is unreviewed, except after the cap and except commits of the verify loop after the first receipt/);
  matches(branch, /The executor's step that deletes the plan's workspace waits until the loop ends/);
  assert.equal(readTo('apply-review-branch', 'apply-review-branch-end')?.kind, 'required');
});

test('templates keep every machine field, output slot and decision glyph', () => {
  const applyTemplate = file(`${SCHEMA}/templates/apply.md`);
  for (const field of [
    '**Change**: `<change-name>`',
    '**Iteration**: `1`',
    '**Executor**: `subagent-driven-development` | `executing-plans`',
    '**Worktree**:',
    '**Branch**:',
    '**Session checkout**:',
    '**Session branch**:',
    '**Range**: `<from-sha>..<to-sha>` (or `none` if nothing committed yet)',
    '**Count**: `<n>`',
    '**Completed**: `X of Y`',
    '**Remaining**:',
    '## Next step',
    'git log --follow --format=%cI -- <file>',
  ]) {
    contains(applyTemplate, field);
  }

  const verifyTemplate = file(`${SCHEMA}/templates/verify.md`);
  for (const section of [
    '**Change**: `<change-name>`',
    '**Checked head**:',
    '**Checked tree**:',
    '**Iteration**: `<integer; copy from apply.md>`',
    '**Verifier**:',
    '## 1. Structural Validation (`openspec validate --all --json`)',
    '## 2. Task Completion (`tasks.md`)',
    '## 3. Delta Spec Sync State',
    '## 4. Design / Specs Coherence Spot Check',
    '## 5. Implementation Signal',
    '- [ ] No unstaged files in the worktree (this change\'s `apply.md`, `verify.md`, `tasks.md` and `brainstorm.md` are exempt)',
    '- [ ] Checked tree computed again after the checks equals the recorded one',
    '## Overall Decision',
    '- [ ] ✅ PASS — no CRITICAL issue, failed `openspec validate`, uncommitted code, changed checked tree, warning or unverified check; ready for the finalize artifact',
    '- [ ] ⚠️ PASS_WITH_WARNINGS — none of the FAIL causes, but warnings or checks reported as not verified: `<list>`; ready for the finalize artifact',
    '- [ ] ❌ FAIL — CRITICAL issue, failed `openspec validate`, uncommitted code or a checked tree that changed during the checks: `<which>`',
    'git log --follow --format=%cI -- <file>',
  ]) {
    contains(verifyTemplate, section);
  }
  assert.ok(verifyTemplate.includes('references/checked-tree.md'));
  assert.ok(!verifyTemplate.includes('rules/checked-tree.md'));
});

test('all three receipt templates name the git log time source', () => {
  const finalizeTemplate = file(`${SCHEMA}/templates/finalize.md`);
  for (const [name, template] of [
    ['apply.md', file(`${SCHEMA}/templates/apply.md`)],
    ['verify.md', file(`${SCHEMA}/templates/verify.md`)],
    ['finalize.md', finalizeTemplate],
  ] as const) {
    contains(template, '`git log --follow --format=%cI -- <file>`');
    assert.match(prose(template), /Its times are those of the commits that changed it/, name);
  }
  matches(finalizeTemplate, /Receipt.*escape hatch/);
  matches(finalizeTemplate, /updated once, at its archived path/);
  matches(finalizeTemplate, /draft PR creation/);
});

test('verify records head and tree before the skill, runs five fresh checks and fails on drift', () => {
  const verify = body('verify-instruction');
  const checks = body('verify-checks');
  const fallback = body('verify-fallback');
  const readyFinalize = body('verify-ready-finalize');
  const missingApply = body('verify-missing-apply');

  assert.equal(readTo('verify-instruction', 'question-boundary')?.kind, 'required');
  assert.equal(readTo('verify-instruction', 'stop-check')?.kind, 'required');
  assert.equal(readTo('verify-instruction', 'checked-tree')?.kind, 'required');
  assert.equal(readTo('verify-instruction', 'convergence')?.kind, 'required');
  assert.equal(readTo('verify-instruction', 'verify-checks')?.kind, 'required');
  assert.equal(readTo('verify-instruction', 'verify-ready-finalize')?.kind, 'conditional');
  assert.equal(readTo('verify-instruction', 'verify-missing-apply')?.kind, 'conditional');
  assert.equal(readTo('verify-checks', 'verify-fallback')?.kind, 'conditional');

  matches(verify, /in the apply worktree \(`apply\.md`'s `Worktree`, or the checkout holding `apply\.md` when it no longer exists\)/);
  matches(verify, /record `git rev-parse HEAD` as `Checked head` and the checked tree of the \[checked-tree reference\]/);
  contains(verify, 'as `Checked tree`');
  matches(verify, /If a required file is missing, stop and report/);
  matches(verify, /Commit nothing first: uncommitted code is check 5 FAIL, never committed here/);
  matches(verify, /After this record, use the Skill tool to invoke \*\*openspec-verify-change\*\* and run all five checks fresh, each from a command or file read after the record, with no earlier result or skill report counting, by the \[checks procedure\]/);
  matches(verify, /Compute the checked tree again; if it differs, the Overall Decision is FAIL/);
  ordered(verify, [
    'record `git rev-parse HEAD` as `Checked head`',
    'After this record, use the Skill tool to invoke **openspec-verify-change**',
    'run all five checks fresh',
    'Compute the checked tree again',
  ]);
  matches(verify, /Do not archive here; on "Ready for archive", follow the \[finalize handoff procedure\]/);
  matches(verify, /FAIL only for CRITICAL issues, failed `openspec validate`, uncommitted code or changed checked tree/);
  assert.doesNotMatch(prose(verify), /failed check/, 'the FAIL causes stay the original four');
  matches(verify, /PASS_WITH_WARNINGS for warnings or unverified checks recorded in `verify\.md`; else PASS/);
  matches(verify, /`apply\.md` MUST exist first; when missing, follow the \[missing apply procedure\]/);
  matches(verify, /After every apply iteration verify runs/);
  matches(verify, /the \[convergence procedure\]/);
  contains(verify, 'routes the outcome');
  matches(verify, /The loop is in the top-level \[apply command\]/);
  matches(verify, /`openspec instructions apply` omits it once every task is ticked/);
  matches(verify, /Copy `Iteration:` from `apply\.md`; `verify\.md` is overwritten each run/);
  contains(verify, 'run all five checks fresh');
  contains(readyFinalize, 'go on to the `finalize` artifact');
  contains(readyFinalize, 'do not archive here');
  contains(missingApply, '`apply.md` MUST exist before verify runs; the DAG enforces this');
  contains(missingApply, 'run `openspec-apply-change` first');

  matches(checks, /Run all five checks, recording them with the template/);
  matches(checks, /1\. \*\*Structural validation\*\*: run `openspec validate --all --json` at the apply worktree top level; all items `"valid": true`; record summary and failing id\/issues; else FAIL/);
  matches(checks, /2\. \*\*Task completion\*\*: every `tasks\.md` box is `- \[x\]`; record why any `- \[ \]` remains; unchecked blocks finalize/);
  matches(checks, /3\. \*\*Delta spec sync state\*\*: compare each `openspec\/changes\/<name>\/specs\/` capability with `openspec\/specs\/<capability>\/spec\.md`; record ✓ synced, ✗ needs sync \(list capabilities\), N\/A/);
  matches(checks, /4\. \*\*Design\/specs coherence\*\*: spot-check `design\.md` decisions against `specs\/` requirements; record drift as a non-blocking warning/);
  matches(checks, /5\. \*\*Implementation signal\*\*: all code committed \(no unstaged files\); `apply\.md`, `verify\.md`, `tasks\.md`, `brainstorm\.md` exempt; cite the commit range/);
  matches(checks, /Complete the final checked-tree comparison and Overall Decision before committing `verify\.md`, `apply\.md`, `tasks\.md` and changed `brainstorm\.md`; verify commits no code/);
  const checksText = prose(checks);
  const comparisonAt = checksText.indexOf('final checked-tree comparison');
  const decisionAt = checksText.indexOf('Overall Decision');
  const commitAt = checksText.indexOf('committing `verify.md`');
  assert.ok(
    comparisonAt >= 0 && decisionAt > comparisonAt && commitAt > decisionAt,
    'the final tree comparison and completed decision must precede receipt commits',
  );
  matches(checks, /If `openspec-verify-change` is unavailable, follow the \[missing-skill fallback\]/);
  matches(fallback, /When `openspec-verify-change` is unavailable, run the five checks manually after the record and record the results in `verify\.md`/);
});

test('the checked tree has one recipe and its bash recipe excludes only the change files', async () => {
  const checked = body('checked-tree');
  const document = JSON.stringify(manifest());
  assert.ok(!document.includes('GIT_INDEX_FILE'), 'schema.yaml must not carry the recipe');
  const owners = [...state().project.units.values()].filter((unit) =>
    unit.body.includes('GIT_INDEX_FILE'),
  );
  assert.deepEqual(
    owners.map((unit) => unit.path),
    ['verification/references/checked-tree.md'],
  );

  contains(checked, 'git rev-parse --show-toplevel');
  contains(checked, 'GIT_INDEX_FILE="$idx" git read-tree HEAD');
  contains(checked, 'GIT_INDEX_FILE="$idx" git add -A');
  contains(checked, 'git rm -r -q --cached --ignore-unmatch --');
  for (const file of ['apply.md', 'verify.md', 'finalize.md', 'retrospective.md', 'brainstorm.md']) {
    contains(checked, `"$c/${file}"`);
  }
  matches(checked, /GIT_INDEX_FILE="\$idx" git write-tree/);
  matches(checked, /rm -f "\$idx" "\$idx\.lock"/);
  matches(checked, /A non-zero exit gives no checked tree/);
  matches(checked, /checkout's own index and working tree do not change/);
  matches(checked, /gitignored files are not included/);
  matches(checked, /`tasks\.md` stays in/);
  assert.ok(!checked.includes('apply.md` `verify.md`'), 'excluded list changed');

  const recipe = /```bash\n([\s\S]*?)```/.exec(checked)?.[1];
  assert.ok(recipe, 'checked-tree reference has no bash recipe');
  const script = recipe.replaceAll('<change-name>', 'sample');

  const repo = await mkdtemp(join(tmpdir(), 'superspec-checked-tree-'));
  const env = cleanGitEnv();
  try {
    const git = (args: string[]): string =>
      execFileSync('git', args, { cwd: repo, encoding: 'utf8', env }).trim();
    git(['init', '-q']);
    git(['config', 'user.email', 'test@example.invalid']);
    git(['config', 'user.name', 'Test']);
    await mkdir(join(repo, 'openspec/changes/sample/specs/demo'), { recursive: true });
    await mkdir(join(repo, 'src'), { recursive: true });
    await writeFile(join(repo, 'src/code.ts'), 'export const value = 1;\n');
    await writeFile(join(repo, 'openspec/changes/sample/apply.md'), '# Apply\n');
    await writeFile(join(repo, 'openspec/changes/sample/verify.md'), '# Verify\n');
    await writeFile(join(repo, 'openspec/changes/sample/brainstorm.md'), '# Brainstorm\n');
    await writeFile(join(repo, 'openspec/changes/sample/finalize.md'), '# Finalize\n');
    await writeFile(join(repo, 'openspec/changes/sample/retrospective.md'), '# Retro\n');
    await writeFile(join(repo, 'openspec/changes/sample/tasks.md'), '- [ ] 1.1 work\n');
    git(['add', '.']);
    git(['commit', '-qm', 'initial']);

    await writeFile(join(repo, 'openspec/changes/sample/apply.md'), '# Apply edited\n');
    await writeFile(join(repo, 'openspec/changes/sample/verify.md'), '# Verify edited\n');
    await writeFile(join(repo, 'openspec/changes/sample/brainstorm.md'), '# Brainstorm edited\n');
    await writeFile(join(repo, 'openspec/changes/sample/tasks.md'), '- [x] 1.1 work\n');
    const statusBefore = git(['status', '--porcelain']);
    const first = execFileSync('bash', ['-c', script], { cwd: repo, encoding: 'utf8', env }).trim();
    assert.match(first, /^[0-9a-f]{40}$/);
    assert.equal(git(['status', '--porcelain']), statusBefore);
    assert.deepEqual(
      (await readdir(join(repo, '.git'))).filter((name) => name.includes('superspec-checked-tree')),
      [],
      'temporary index left behind',
    );

    git(['add', 'openspec/changes/sample/apply.md', 'openspec/changes/sample/verify.md', 'openspec/changes/sample/brainstorm.md', 'openspec/changes/sample/tasks.md']);
    git(['commit', '-qm', 'commit receipts and ticks']);
    const second = execFileSync('bash', ['-c', script], { cwd: repo, encoding: 'utf8', env }).trim();
    assert.equal(second, first, 'excluded files and ticks changed the checked tree');

    await writeFile(join(repo, 'src/code.ts'), 'export const value = 2;\n');
    git(['add', 'src/code.ts']);
    git(['commit', '-qm', 'change code']);
    const third = execFileSync('bash', ['-c', script], { cwd: repo, encoding: 'utf8', env }).trim();
    assert.notEqual(third, first);
  } finally {
    await rm(repo, { recursive: true, force: true });
  }

  const empty = await mkdtemp(join(tmpdir(), 'superspec-checked-tree-empty-'));
  try {
    let failed:
      | { status?: number; stdout?: string; stderr?: string }
      | undefined;
    try {
      execFileSync('bash', ['-c', script], {
        cwd: empty,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        env,
      });
    } catch (error) {
      failed = error as { status?: number; stdout?: string; stderr?: string };
    }
    assert.ok(failed, 'the recipe succeeded without a repository');
    assert.notEqual(failed?.status, 0);
    assert.doesNotMatch(String(failed?.stdout ?? ''), /[0-9a-f]{40}/, 'a failed recipe printed a hash');
  } finally {
    await rm(empty, { recursive: true, force: true });
  }
});

test('checked-tree recipe ignores inherited GIT_DIR and GIT_INDEX_FILE from a hook', async () => {
  const checked = body('checked-tree');
  const recipe = /```bash\n([\s\S]*?)```/.exec(checked)?.[1];
  assert.ok(recipe, 'checked-tree reference has no bash recipe');
  const script = recipe.replaceAll('<change-name>', 'sample');

  const decoy = await mkdtemp(join(tmpdir(), 'superspec-git-decoy-'));
  const repo = await mkdtemp(join(tmpdir(), 'superspec-git-hook-'));
  const saved = {
    GIT_DIR: process.env.GIT_DIR,
    GIT_INDEX_FILE: process.env.GIT_INDEX_FILE,
    GIT_WORK_TREE: process.env.GIT_WORK_TREE,
  };
  try {
    const decoyGit = (args: string[]): string =>
      execFileSync('git', args, {
        cwd: decoy,
        encoding: 'utf8',
        env: cleanGitEnv(),
      }).trim();
    decoyGit(['init', '-q']);
    decoyGit(['config', 'user.email', 'decoy@example.invalid']);
    decoyGit(['config', 'user.name', 'Decoy']);
    await writeFile(join(decoy, 'tracked.txt'), 'keep\n');
    decoyGit(['add', 'tracked.txt']);
    decoyGit(['commit', '-qm', 'decoy initial']);
    const decoyHead = decoyGit(['rev-parse', 'HEAD']);

    process.env.GIT_DIR = join(decoy, '.git');
    process.env.GIT_INDEX_FILE = join(decoy, '.git/index');
    process.env.GIT_WORK_TREE = decoy;

    const git = (args: string[]): string =>
      execFileSync('git', args, {
        cwd: repo,
        encoding: 'utf8',
        env: cleanGitEnv(),
      }).trim();
    git(['init', '-q']);
    git(['config', 'user.email', 'test@example.invalid']);
    git(['config', 'user.name', 'Test']);
    await mkdir(join(repo, 'openspec/changes/sample/specs/demo'), { recursive: true });
    await mkdir(join(repo, 'src'), { recursive: true });
    await writeFile(join(repo, 'src/code.ts'), 'export const value = 1;\n');
    await writeFile(join(repo, 'openspec/changes/sample/apply.md'), '# Apply\n');
    await writeFile(join(repo, 'openspec/changes/sample/verify.md'), '# Verify\n');
    await writeFile(join(repo, 'openspec/changes/sample/brainstorm.md'), '# Brainstorm\n');
    await writeFile(join(repo, 'openspec/changes/sample/finalize.md'), '# Finalize\n');
    await writeFile(join(repo, 'openspec/changes/sample/retrospective.md'), '# Retro\n');
    await writeFile(join(repo, 'openspec/changes/sample/tasks.md'), '- [ ] 1.1 work\n');
    git(['add', '.']);
    git(['commit', '-qm', 'initial']);
    assert.equal(git(['status', '--porcelain']), '');

    const first = execFileSync('bash', ['-c', script], {
      cwd: repo,
      encoding: 'utf8',
      env: cleanGitEnv(),
    }).trim();
    assert.match(first, /^[0-9a-f]{40}$/);
    assert.equal(git(['status', '--porcelain']), '');

    assert.equal(decoyGit(['rev-parse', 'HEAD']), decoyHead);
    assert.equal(decoyGit(['status', '--porcelain']), '');
    assert.equal(await readFile(join(decoy, 'tracked.txt'), 'utf8'), 'keep\n');
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    await rm(decoy, { recursive: true, force: true });
    await rm(repo, { recursive: true, force: true });
  }
});

test('one convergence owner routes verify outcomes and stops after iteration five', () => {
  const convergence = body('convergence');
  const verify = body('verify-instruction');
  const command = body('apply-command');

  matches(convergence, /PASS or PASS_WITH_WARNINGS → `finalize`/);
  matches(convergence, /FAIL code-fixable → fix the code in the apply worktree \(directly, or as new tasks placed in `tasks\.md`\), commit, write the next receipt, verify again; do not re-run the whole plan/);
  contains(convergence, 'fix the code in the apply worktree');
  contains(convergence, 'new tasks placed in `tasks.md`');
  matches(convergence, /FAIL artifact-level \(e\.g\. spec drift\) → fix the artifact \(specs, design, tasks or plan\), then remaining code in the apply worktree, write the next receipt and verify again/);
  matches(convergence, /FAIL checked tree changed → find and commit or revert what changed it in the apply worktree, write the next receipt, verify again/);
  matches(convergence, /Iteration > 5 → stop the loop and report to the user instead of continuing automatically/);
  assert.equal(readTo('verify-instruction', 'convergence')?.kind, 'required');
  assert.equal(readTo('apply-command', 'convergence')?.kind, 'required');
  assert.ok(!prose(verify).includes('Iteration > 5'), 'verify delegates the loop to convergence');
  assert.ok(!prose(command).includes('Iteration > 5'), 'apply delegates the loop to convergence');
});

test('post-tick verify handoff has command role, targets the top-level apply key and passes copy validation', async () => {
  const verifyHandoff = handoff('verify-instruction', 'apply-command');
  assert.ok(verifyHandoff, 'verify instruction lost its handoff to the apply command');
  assert.deepEqual(verifyHandoff?.destination, {
    kind: 'manifest',
    path: MANIFEST,
    key: 'apply:',
  });
  assert.match(verifyHandoff?.raw ?? '', /\[[^\]]*command[^\]]*\]/i);
  assert.ok(!/receipt/i.test(verifyHandoff?.raw ?? ''), 'the command handoff is labelled as a receipt');

  const document = manifest();
  const artifacts = document.artifacts as Array<Record<string, unknown>>;
  const verify = artifacts.find((entry) => entry.id === 'verify');
  const instruction = String(verify?.instruction ?? '');
  assert.match(
    instruction,
    /\[[^\]]*command[^\]]*\]\(openspec\/schemas\/superspec\/schema\.yaml "apply:"\)/i,
  );

  const diagnostics = await verifyCopy(state().output);
  assert.deepEqual(diagnostics, [], `copy validation failed:\n${diagnostics.join('\n')}`);
});

test('a verify handoff that points at the receipt instead of the command fails copy validation', async () => {
  const document = manifest();
  const artifacts = document.artifacts as Array<Record<string, unknown>>;
  const verify = artifacts.find((entry) => entry.id === 'verify');
  assert.ok(verify);
  verify.instruction = String(verify.instruction).replace(
    /"apply:"/,
    '"artifacts[id=apply].instruction"',
  );
  const output = state().output;
  const copy: Output = {
    files: new Map(output.files),
    bodies: new Map(output.bodies),
    reads: [...output.reads],
    destinations: new Map(output.destinations),
  };
  copy.files.set(MANIFEST, stringify(document, { lineWidth: 0, blockQuote: 'literal' }));
  const diagnostics = await verifyCopy(copy);
  assert.ok(
    diagnostics.some(
      (diagnostic) =>
        diagnostic.includes(`${MANIFEST} artifacts[id=verify].instruction`) &&
        /command handoff .* targets "artifacts\[id=apply\]\.instruction"/.test(diagnostic),
    ),
    `missing command-role handoff diagnostic:\n${diagnostics.join('\n')}`,
  );
});

test('the later owner mode switch writes pending before the listing and keeps eligibility', () => {
  const mode = body('mode');
  const guard = body('review-guard');

  matches(mode, /An owner who asks for `per-artifact` review after brainstorm gets it only while the mode is `batch`/);
  matches(mode, /set `Mode: per-artifact` \(keep `Source`\)/);
  matches(mode, /When `proposal\.md` already exists, write `Catch-up review: pending` in the Review mode entry before updating "Decided without you"/);
  const text = prose(mode);
  const pending = text.indexOf('write `Catch-up review: pending`');
  const proposal = text.indexOf('When `proposal.md` already exists');
  const listing = text.indexOf('updating "Decided without you"', proposal);
  assert.ok(pending > proposal && listing > pending, 'pending is not written before the listing when proposal exists');
  const catchUp = text.indexOf('run one catch-up review at once');
  assert.ok(catchUp > listing, 'immediate catch-up happens after the listing update when proposal exists');
  matches(mode, /If `proposal\.md` exists, then run one catch-up review at once by the catch-up procedure over the planning artifacts written so far; later artifacts are reviewed at their steps/);
  matches(mode, /otherwise write no pending line/);
  matches(mode, /so an interruption keeps it for the guard/);
  matches(mode, /write no pending line/);
  matches(mode, /Update that listing either way, copying the pending line only with `proposal\.md`/);
  matches(mode, /a request while already `per-artifact` changes nothing/);
  matches(mode, /making that change and the pending line atomic where one edit allows/i);
  matches(mode, /List the mode and any override under "Decided without you"/);
  matches(guard, /Finish an interrupted switch/);
  matches(guard, /write `Catch-up review: pending`/);
  matches(guard, /Keep a recorded catch-up outcome/);
  assert.equal(readTo('review-guard', 'mode')?.kind, 'required');
});

test('a copied apply and verification schema resolves every runtime link', async () => {
  const output = state().output;
  const root = await mkdtemp(join(tmpdir(), 'superspec-verify-copy-'));
  try {
    for (const [path, text] of output.files) {
      if (!path.startsWith(`${SCHEMA}/`)) {
        continue;
      }
      const target = join(root, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, text, 'utf8');
    }
    const sources = [
      `${SCHEMA}/procedures/apply.md`,
      `${SCHEMA}/procedures/preflight.md`,
      `${SCHEMA}/procedures/workspace.md`,
      `${SCHEMA}/procedures/change-commit.md`,
      `${SCHEMA}/procedures/branch-edge-cases.md`,
      `${SCHEMA}/procedures/executor-2a.md`,
      `${SCHEMA}/procedures/executor-2b.md`,
      `${SCHEMA}/procedures/review-prompt.md`,
      `${SCHEMA}/procedures/review-failures.md`,
      `${SCHEMA}/procedures/review-branch.md`,
      `${SCHEMA}/procedures/review-branch-end.md`,
      `${SCHEMA}/procedures/convergence.md`,
      `${SCHEMA}/procedures/checks.md`,
      `${SCHEMA}/procedures/verify-fallback.md`,
      `${SCHEMA}/procedures/ready-finalize.md`,
      `${SCHEMA}/procedures/missing-apply.md`,
      `${SCHEMA}/references/checked-tree.md`,
      `${SCHEMA}/references/child-role.md`,
    ];
    for (const source of sources) {
      const text = await readFile(join(root, source), 'utf8');
      const targets = localTargets(text, source);
      for (const target of targets) {
        assert.ok(target.startsWith(`${SCHEMA}/`), `${source} links outside the copied schema: ${target}`);
        await readFile(join(root, target), 'utf8');
      }
    }
    const verify = manifest().artifacts as Array<Record<string, unknown>>;
    const verifyInstruction = String(verify.find((entry) => entry.id === 'verify')?.instruction ?? '');
    for (const source of [
      `${SCHEMA}/references/checked-tree.md`,
      `${SCHEMA}/procedures/convergence.md`,
      `${SCHEMA}/procedures/checks.md`,
      `${SCHEMA}/procedures/ready-finalize.md`,
      `${SCHEMA}/procedures/missing-apply.md`,
    ]) {
      assert.ok(
        verifyInstruction.includes(source),
        `verify instruction does not link the copied ${source}`,
      );
      await readFile(join(root, source), 'utf8');
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('every apply and verification source, template and conditional target stays within budget', () => {
  const reports = measure(state().graph, state().output);
  const sourceIds = APPLY_VERIFY_UNITS.map(([id]) => id);

  for (const id of sourceIds) {
    for (const metric of ['source-words', 'source-lines', 'rendered-words', 'rendered-lines'] as const) {
      const report = reports.find(
        (candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
  }

  for (const artifactId of ['apply', 'verify'] as const) {
    for (const metric of ['pair-words', 'unit-words', 'unit-hops'] as const) {
      const report = reports.find(
        (candidate) => candidate.id === artifactId && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for ${artifactId}`);
      assert.equal(report.excess, 0, `${artifactId} ${metric} is ${report.actual}/${report.limit}`);
    }
  }

  const conditionalTargets = new Set(
    state().graph.edges.filter((edge) => edge.kind === 'conditional').map((edge) => edge.to),
  );
  const roots = new Set([...conditionalTargets, 'apply-command']);
  for (const id of roots) {
    for (const metric of ['unit-words', 'unit-hops'] as const) {
      const report = reports.find(
        (candidate) =>
          candidate.source === 'unit' && candidate.id === id && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for conditional target or command root ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
  }

  for (const id of REQUIRED_ONLY_UNITS) {
    assert.ok(!conditionalTargets.has(id), `${id} should not be a conditional target`);
    for (const metric of ['unit-words', 'unit-hops'] as const) {
      const report = reports.find(
        (candidate) =>
          candidate.source === 'unit' && candidate.id === id && candidate.metric === metric,
      );
      assert.equal(
        report,
        undefined,
        `${id} is required-only and must not have an independent ${metric} binding`,
      );
    }
  }

  const applyPair = reports.find(
    (candidate) => candidate.source === 'artifact' && candidate.id === 'apply' && candidate.metric === 'pair-words',
  );
  assert.ok(applyPair && applyPair.actual <= 800);
  const verifyPair = reports.find(
    (candidate) => candidate.source === 'artifact' && candidate.id === 'verify' && candidate.metric === 'pair-words',
  );
  assert.ok(verifyPair && verifyPair.actual <= 800);
});

test('no runtime apply or verification link is external', () => {
  const all = APPLY_VERIFY_UNITS.map(([id]) => body(id));
  for (const text of all) {
    assert.doesNotMatch(text, /\]\(\s*https?:/i, 'runtime Markdown gained an external link');
  }
});
