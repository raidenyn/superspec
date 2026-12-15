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
const REVIEWER = `${SCHEMA}/rules/reviewer.md`;
const DIRECT_REFERENCES = ['selection', 'claude-code', 'opencode', 'failure'].map(
  (name) => `${SCHEMA}/references/${name}.md`,
);
const REFERENCES = [...DIRECT_REFERENCES, `${SCHEMA}/references/mapping-trial.md`];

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
 * them, so a real file wins a path collision. The stand-ins cover only the
 * apply, verify and ship neighbours that Tasks 10–11 still own; the reviewer
 * rule, host references and review entry point come from `src/` alone.
 */
async function createStaged(): Promise<Staged> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-routing-'));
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

function readTo(id: string, unit: string): Edge | undefined {
  return state().output.reads.find((read) => read.from === id && read.to === unit);
}

/** Collapse whitespace so a policy sentence can be asserted across line wraps. */
function prose(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Assert a policy phrase, ignoring how the source wraps its lines. */
function contains(text: string, phrase: string): void {
  assert.ok(
    prose(text).includes(prose(phrase)),
    `missing policy phrase: ${phrase}`,
  );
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

test('stages the real reviewer rule and host references over test-only neighbours', () => {
  const { project, output } = state();

  const units = [
    ['reviewer', 'review/rules/reviewer.md', 'rule'],
    ['selection', 'review/references/selection.md', 'reference'],
    ['claude-code', 'review/references/claude-code.md', 'reference'],
    ['opencode', 'review/references/opencode.md', 'reference'],
    ['failure', 'review/references/failure.md', 'reference'],
    ['mapping-trial', 'review/references/mapping-trial.md', 'reference'],
  ] as const;

  for (const [id, path, type] of units) {
    const unit = project.units.get(id);
    assert.equal(unit?.path, path, id);
    assert.equal(unit?.type, type, id);
  }

  assert.ok(output.files.has(REVIEWER), `missing emitted ${REVIEWER}`);
  for (const path of REFERENCES) {
    assert.ok(output.files.has(path), `missing emitted ${path}`);
  }

  // The real Task 9 entry point is the staging root: it makes the reviewer
  // rule reachable without relying on a test-only caller.
  assert.equal(project.units.get('reviewer-selection')?.path, 'entrypoints/reviewer-selection.md');
  assert.equal(readTo('reviewer-selection', 'reviewer')?.kind, 'required');
  assert.ok(output.files.has(`${SCHEMA}/entrypoints/reviewer-selection.md`));
});

test('chooses the reviewer by owner instruction, then run mark, then session model', () => {
  const rule = body('reviewer');

  matches(rule, /first of these that applies/i);
  const owner = prose(rule).indexOf("owner's instruction");
  const runMark = prose(rule).indexOf("run mark's cell");
  const session = prose(rule).indexOf("session's own model");
  assert.ok(owner >= 0, 'no owner instruction step');
  assert.ok(runMark > owner, 'the run mark is not after the owner instruction');
  assert.ok(session > runMark, 'the session model is not after the run mark');
  matches(rule, /separate child agent on the session's own model/);
});

test('routing files and model advice never choose the reviewer', () => {
  const rule = body('reviewer');

  for (const source of [
    '`AGENTS.md`',
    '`CLAUDE.md`',
    "a host's reviewer agent",
    "Superpowers' Model Selection",
  ]) {
    contains(rule, source);
  }
  matches(rule, /are not the owner's instruction and never change the reviewer/);
});

test('keeps an owner instruction with the required scope, withdrawal and resume listings', () => {
  const rule = body('reviewer');

  contains(rule, 'Reviewer: <used> for <scope> (owner instruction: "<words>")');
  for (const scope of [
    'all reviews',
    'planning reviews',
    'apply reviews',
    'head review',
    'an artifact id',
    'this review',
  ]) {
    contains(rule, scope);
  }
  matches(rule, /holds for every later review of the change until the owner changes it, unless the owner limited it/);
  matches(rule, /A changed instruction adds a new line/);
  contains(rule, 'Reviewer: default for <scope> (owner instruction: "<words>")');
  matches(rule, /go back to the default/);
  matches(rule, /leaves no instruction for that scope/);
  contains(rule, 'Reviewer instruction not used: "<words>"');
  matches(rule, /is not used: list it once as `Reviewer instruction not used: "<words>"`/);
  assert.equal(
    prose(rule).split('Reviewer instruction not used').length - 1,
    1,
    'the not-used listing must be stated once',
  );
  matches(rule, /naming no model or family/);
  matches(rule, /newest such line whose scope covers the current review/);
  matches(rule, /a `this review` line covers no later review/);
});

test('reads the run mark from the session checkout and defaults the cap with a listing', () => {
  const rule = body('reviewer');

  contains(rule, '<git dir>/agent-harness/conductor-run.json');
  matches(rule, /When `<git dir>\/agent-harness\/conductor-run\.json` exists, read it and never write it/);
  contains(rule, 'git -C <Session checkout> rev-parse --git-dir');
  matches(rule, /records a `Session checkout`/);
  matches(rule, /else `git rev-parse --git-dir`/);
  matches(rule, /`reviewModel` cell/);
  matches(rule, /split it at the first `\/` and the last `#` into instance, model id and effort/);
  matches(rule, /With no mark, the next item applies; nothing is listed/);
  matches(rule, /cap is the run mark's `reviewRounds`, else 5/);
  matches(rule, /owner's instruction does not change it/);
  matches(rule, /apply phase's task reviews keep the executor's fix loop and cap/);
  matches(
    rule,
    /An existing mark with a missing or invalid field, or a cell without three non-empty parts, takes its default — the next reviewer in this order, or 5 — and is listed under "Decided without you"/,
  );
  assert.doesNotMatch(
    prose(rule),
    /A missing or invalid field, or a cell without three non-empty parts/,
    'an absent run mark must not be treated as a missing field',
  );
});

test('applies a cell on every host and maps every unsupported cell to cannot start', () => {
  const rule = body('reviewer');
  const selection = body('selection');

  matches(rule, /cell applies on every session host; never treat it as not applying/);
  matches(rule, /the round has failed with the reason `cannot start`; the cell has not failed to apply/);
  matches(rule, /The recipes leave no file in the worktree/);
  assert.equal(readTo('reviewer', 'selection')?.kind, 'conditional');
  assert.equal(readTo('reviewer', 'claude-code')?.kind, 'conditional');
  assert.equal(readTo('reviewer', 'opencode')?.kind, 'conditional');
  assert.equal(readTo('selection', 'mapping-trial')?.kind, 'required');

  matches(selection, /first that applies/i);
  matches(selection, /from either session host/);
  contains(selection, 'claudeAgent');
  contains(selection, 'Claude Code');
  contains(selection, '`opencode`');
  contains(selection, 'OpenCode');
  matches(selection, /model id with `\/`/);
  matches(selection, /model id without `\/`/);
  contains(selection, 'opencode/<model id>#<effort>');
  matches(selection, /provider `opencode models` lists/);
  matches(selection, /Claude model id/);
  matches(selection, /`claude-…`/);
  for (const alias of ['`opus`', '`sonnet`', '`haiku`', '`fable`']) {
    contains(selection, alias);
  }
  matches(selection, /the instance dropped/);
  matches(selection, /one OpenCode provider listing the model id/);
  matches(selection, /none or several: no host/);
  assert.equal(
    prose(selection).split('cannot start').length - 1,
    0,
    'the reviewer rule must be the one authoritative statement of cannot start',
  );
});

test('parses an owner value or cell, its family alias and its effort', () => {
  const selection = body('selection');

  matches(selection, /cell only when it has all three parts/);
  matches(selection, /model id, alias or family name with an optional effort/);
  matches(selection, /two-part value splits at its first `\/`/);
  matches(selection, /routed as a cell at the session's effort/);
  matches(selection, /Claude model id without `\/` goes to Claude Code/);
  matches(selection, /OpenCode's provider lookup below when `opencode` is installed, else to the session host/);
  matches(selection, /as the alias it accepts/);
  matches(selection, /"Opus" is `--model opus`/);
  matches(selection, /resolved to the newest model id of that family the host lists/);
  matches(selection, /An effort given is passed as is/);
  matches(selection, /without one the child runs at the session's effort where the host exposes it, else without an effort flag/);
});

test('reruns an OpenCode variant miss once without the effort and lists it', () => {
  const selection = body('selection');
  const opencode = body('opencode');

  contains(selection, '`Variant unavailable for <model>: <effort>`');
  matches(selection, /A run that exits non-zero with `Variant unavailable for <model>: <effort>` is rerun at once/);
  assert.doesNotMatch(
    prose(selection),
    /exits 1/,
    'a non-zero exit with the variant error is the policy; exit status 1 is only trial evidence',
  );
  matches(selection, /on the same model without `#<effort>`/);
  matches(selection, /that rerun is not the round's retry/);
  contains(
    selection,
    'Reviewer for <step>: <model> has no variant <effort>; ran without it',
  );
  matches(selection, /later rounds and that review's retry start without `#<effort>`/);
  matches(selection, /effect as effort cannot confirm/);

  matches(opencode, /The CLI accepts `#<variant>`, but its effect as effort: cannot confirm/);
  matches(opencode, /exits 1 with `Variant unavailable`/);
  matches(opencode, /the same model without `#` runs/);
});

test('records the instance-to-host mapping trial and its cannot-confirm rows', () => {
  const selection = body('selection');
  const trial = body('mapping-trial');

  matches(selection, /instance names the host whose CLI recipe starts the child, from either session host; first that applies/);
  contains(selection, '`claudeAgent`: Claude Code');
  contains(selection, '`opencode` with a model id with `/`: OpenCode');
  contains(selection, '`opencode` with a model id without `/`: OpenCode');
  contains(selection, '`-m opencode/<model id>#<effort>`');

  matches(trial, /trialled on 2026-12-05 on Linux with Claude Code 2\.1\.332 and OpenCode v2\.4\.3/);
  contains(trial, 'apply-reviews-under-review-rule');
  contains(
    trial,
    'openspec/changes/archive/2026-12-05-apply-reviews-under-review-rule/host-mapping-trial.md',
  );

  // Each trial case and its observed starting point.
  contains(trial, 'claudeAgent/<model id>#low');
  contains(trial, 'opencode run -m claudeAgent/<model id>#low');
  contains(trial, '`Model unavailable`');
  contains(trial, 'opencode/ollama-cloud/<model>#low');
  contains(trial, 'opencode/big-pickle#low');
  contains(trial, 'exited 1 with `Variant unavailable for opencode/big-pickle: low`');
  contains(
    trial,
    '`ollama-cloud/<model>#low` (C), `foo/claude-opus-5-5#low` (I) and the provider-lookup `foo/<model>#low` (G′) are the same command lines as A and D, so they were not run a second time',
  );
  assert.doesNotMatch(
    prose(trial),
    /`foo\/claude-opus-5-5#low` ran as/,
    'case I was not run a second time; it reuses case D',
  );
  contains(trial, 'ollama-cloud/<model>#low');
  contains(trial, 'foo/claude-opus-5-5#low');
  contains(trial, '`--model opus` ran');
  contains(trial, 'the other aliases cannot confirm');
  contains(trial, 'foo/<model>#low');
  contains(trial, 'passed to OpenCode as is, it exits 1 with `Model unavailable`');
  contains(trial, 'None or several providers: cannot confirm (not run)');
  matches(selection, /`opencode models` does not list variants/);
});

test('records the Claude Code restriction, both recipes, containment and needs', () => {
  const claude = body('claude-code');

  matches(claude, /None, trusted/);
  matches(claude, /`--permission-mode plan`/);
  matches(claude, /`Explore` and `Plan` agent types forbid edits but are best effort/);
  matches(claude, /Bash is still available/);
  matches(claude, /`--agents` with read-only `tools`/);
  matches(claude, /exists only at startup, so a running session cannot use it/);

  contains(claude, 'claude -p "<review prompt>" --model <full model id> --effort <effort> --permission-mode plan');
  contains(
    claude,
    'claude -p "<fix prompt>" --model <full model id> --effort <effort> --permission-mode acceptEdits --allowedTools "Bash(<needed commands>)"',
  );
  matches(claude, /No `git` command that changes the repository is allowed/);

  matches(claude, /nothing the fixer started was left running/);
  matches(claude, /After a hard kill \(SIGKILL\) of `claude -p`, its shell commands keep running and can write/);
  matches(claude, /no setting tried stops this/);
  matches(claude, /stray-write check cannot see writes that land after it has run/);

  contains(claude, '`claudeAgent/claude-sonnet-5-5#low` becomes `--model claude-sonnet-5-5 --effort low`');
  matches(claude, /in-session Agent tool takes only the aliases `sonnet`, `opus`, `haiku` and `fable`/);
  matches(claude, /it cannot pin an exact model id: use the nested CLI/);

  matches(claude, /running session allows `Bash\(claude:\*\)`/);
  matches(claude, /bash to run `opencode` when a cell goes to OpenCode/);

  matches(claude, /A failed round shows by the reviewer command's exit status/);
  contains(claude, 'failed round mechanics');
  assert.equal(readTo('claude-code', 'failure')?.kind, 'required');
  for (const observation of [
    /an invalid model exited 1/,
    /no line starting `Error`/,
    /a valid model exited 0/,
    /provider error from a model that exists/,
  ]) {
    assert.doesNotMatch(
      prose(claude),
      observation,
      'the failure observation has one owner in failure.md',
    );
  }
});

test('records the OpenCode restriction, narrowed fixer, standalone containment and limits', () => {
  const opencode = body('opencode');

  matches(opencode, /nested standalone child with `edit` and `bash` denied is a hard block; it keeps its read tool/);
  matches(opencode, /built-in `explore`, `general` and `plan` agents do not restrict writes: none, trusted for them/);

  contains(opencode, 'OPENCODE_CONFIG_CONTENT=');
  contains(opencode, '"edit":"deny","bash":"deny"');
  contains(opencode, 'opencode run --standalone --agent probe-reviewer -m <provider/model>#<variant>');
  contains(opencode, 'opencode run --standalone --agent probe-fixer -m <provider/model>#<variant>');
  contains(opencode, '"*":"deny","read":"allow","glob":"allow","grep":"allow","edit":"allow"');
  contains(opencode, '"bash":{"*":"deny","<needed command> *":"allow"}');
  contains(opencode, 'For a planning fix, with no command, deny `bash` instead of the map');
  matches(opencode, /`"\*":"deny"` comes first in `permission` and in `bash`: the last matching rule wins/);
  matches(opencode, /it denies the subagent tool/);
  matches(opencode, /leaves the machine's other allowed tools open/);

  matches(opencode, /allowed command can still write by redirection/);
  matches(opencode, /plugin-provided tools may stay listed despite the map/);
  matches(opencode, /stray-write check guards only what these write to the worktree's non-ignored files before the command returns/);
  matches(opencode, /If a trial shows `--standalone` ignores command patterns, deny `bash` entirely, document it and have the author run the tests/);

  matches(opencode, /`--standalone` is required: without it the shared service ignores the config/);
  matches(opencode, /session on the shared service outlives the CLI/);
  matches(opencode, /A follow-up sent after the session goes idle/);
  matches(opencode, /or a CLI killed hard, lets it write to the worktree after the CLI is gone/);
  matches(opencode, /standalone session's private server ends with the CLI/);
  matches(opencode, /On a normal return the CLI waits for its background jobs either way/);

  matches(opencode, /provider\/model` part is pinned/);
  matches(opencode, /its effect as effort: cannot confirm/);
  matches(opencode, /in-session subagent tool also takes `provider\/model#variant` but cannot restrict/);
  matches(opencode, /running session allows bash to run `opencode`, and `claude` when a cell goes to Claude Code/);
  matches(opencode, /No `git` command that changes the repository is allowed/);
  contains(opencode, 'writable-fix-trial.md');
  assert.equal(readTo('opencode', 'failure')?.kind, 'required');
});

test('records how a failed round shows, how to capture it, its timeout and fallback', () => {
  const failure = body('failure');

  matches(failure, /Trialled on 2026-12-03 on Linux with Claude Code 2\.1\.332 and OpenCode v2\.4\.3/);
  matches(failure, /Claude Code \| invalid \| 1 \| the error \(no line starts `Error`\) \| diagnostics and warnings/);
  matches(failure, /Claude Code \| valid \| 0 \| the answer \| warnings only/);
  matches(failure, /OpenCode \| invalid \| 1 \| empty \| `Error: Model unavailable: …`, with colour codes/);
  matches(failure, /OpenCode \| valid \| 0 \| the answer \| a colour-reset code and a header line/);
  matches(failure, /last non-empty line of the combined output was the verdict/);
  matches(failure, /provider error from a model that exists \(quota, auth\): cannot confirm, on both hosts/);

  matches(failure, /Check the exit status of the reviewer command itself/);
  matches(failure, /`set -o pipefail` or read `\$\{PIPESTATUS\[0\]\}`/);
  matches(failure, /never judge by the exit status of a filter/);
  matches(failure, /Read the `Verdict:` line from the full output, stderr included; extracted findings never make a failed round clean/);
  matches(failure, /writable fix is judged by its exit status alone/);

  matches(failure, /Keep the combined output, for the verdict, and stdout on its own, for the error line/);
  matches(failure, /a single `2>&1` capture loses the second/);
  matches(failure, /feed the snippet through `bash <<'EOF'`/);
  contains(failure, 'd=$(mktemp -d)');
  contains(failure, '2>>"$d/all" | tee "$d/out" >>"$d/all"');
  contains(failure, 'code=${PIPESTATUS[0]}');
  contains(failure, "printf 'dir=%s code=%s\\n' \"$d\" \"$code\"");
  contains(failure, 'exit "$code"');
  matches(failure, /read `all` and `out` from the printed directory/);
  matches(failure, /Read `PIPESTATUS` in the same shell call as the pipe, right after it/);
  matches(failure, /with Claude Code's `run_in_background`, the whole snippet is one Bash command/);

  matches(failure, /Run each reviewer command, the writable fix included, with the host's longest timeout set explicitly/);
  matches(failure, /in the background where the host allows, and wait for it to exit/);
  matches(failure, /killed by the calling tool's timeout is not a model failure/);
  matches(failure, /`run_in_background: true` and `timeout: 7200000`/);
  matches(failure, /OpenCode: cannot confirm/);
  matches(failure, /fallback child is started by the session host's own recipe, whatever the cell's instance/);

  matches(failure, /Review round procedure owns what a failed round does: the retry, the fallback and the stop/);
});

test('keeps the trial provenance in plain text without runtime external links', () => {
  const reviewer = body('reviewer');
  const claude = body('claude-code');
  const opencode = body('opencode');
  const failure = body('failure');
  const selection = body('selection');
  const trial = body('mapping-trial');
  const all = [reviewer, selection, claude, opencode, failure, trial].join('\n');

  for (const evidence of [
    'reviewer-restriction-trial.md',
    'writable-fix-trial.md',
    'host-mapping-trial.md',
    'reviewer-failure-trial.md',
  ]) {
    contains(all, evidence);
  }
  contains(
    all,
    'openspec/changes/archive/2026-12-02-review-artifacts-and-head/reviewer-restriction-trial.md',
  );
  contains(
    all,
    'openspec/changes/archive/2026-12-04-contain-opencode-writable-fix/writable-fix-trial.md',
  );
  contains(
    all,
    'openspec/changes/archive/2026-12-05-apply-reviews-under-review-rule/host-mapping-trial.md',
  );
  contains(
    all,
    'openspec/changes/archive/2026-12-03-review-model-unavailable/reviewer-failure-trial.md',
  );

  for (const text of [reviewer, selection, claude, opencode, failure, trial]) {
    assert.doesNotMatch(text, /\]\(\s*https?:/i, 'runtime Markdown gained an external link');
  }
});

test('leaves the round loop, verdict grammar and fix policy to their own owners', () => {
  const texts = [body('reviewer'), body('selection'), body('claude-code'), body('opencode'), body('failure'), body('mapping-trial')];

  for (const text of texts) {
    assert.doesNotMatch(
      text,
      /Verdict: <n> critical, <n> high, <n> low/,
      'the verdict grammar belongs to the round procedure',
    );
    assert.doesNotMatch(
      text,
      /Retry a failed round once/,
      'the retry policy belongs to the round procedure',
    );
  }
  assert.doesNotMatch(body('reviewer'), /Fix after the cap|check round/);
});

test('stages the reviewer rule and host references within every budget', () => {
  const { graph, output } = state();
  const reports = measure(graph, output);

  for (const id of ['reviewer', 'selection', 'claude-code', 'opencode', 'failure', 'mapping-trial']) {
    for (const metric of ['source-words', 'source-lines', 'rendered-words', 'rendered-lines'] as const) {
      const report = reports.find(
        (candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
  }

  for (const id of ['reviewer', 'selection', 'claude-code', 'opencode', 'failure', 'mapping-trial']) {
    const hops = reports.find(
      (candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === 'unit-hops',
    );
    if (hops) {
      assert.equal(hops.excess, 0, `${id} exceeds the required-hop limit`);
    }
  }

  // References are a conditional read of the rule, so a step that requires the
  // rule does not gain a third required edge; each recipe still requires the
  // shared failure mechanics.
  for (const target of ['selection', 'claude-code', 'opencode', 'failure']) {
    assert.equal(readTo('reviewer', target)?.kind, 'conditional', target);
  }
  for (const host of ['claude-code', 'opencode']) {
    assert.equal(readTo(host, 'failure')?.kind, 'required', host);
  }
});

test('a copied review fixture keeps every host recipe reachable', async () => {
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

    const entrypoint = `${SCHEMA}/entrypoints/reviewer-selection.md`;
    const entryText = await readFile(join(root, entrypoint), 'utf8');
    assert.ok(
      localTargets(entryText, entrypoint).includes(REVIEWER),
      'the copied entry point does not reach the copied reviewer rule',
    );

    const reviewerText = await readFile(join(root, REVIEWER), 'utf8');
    const targets = localTargets(reviewerText, REVIEWER);
    for (const path of DIRECT_REFERENCES) {
      assert.ok(targets.includes(path), `the copied reviewer rule does not link ${path}`);
    }
    for (const path of REFERENCES) {
      await readFile(join(root, path), 'utf8');
    }
    const selectionPath = `${SCHEMA}/references/selection.md`;
    assert.ok(
      localTargets(await readFile(join(root, selectionPath), 'utf8'), selectionPath).includes(
        `${SCHEMA}/references/mapping-trial.md`,
      ),
      'the copied selection reference does not reach the host mapping trial',
    );

    for (const reference of REFERENCES) {
      const text = await readFile(join(root, reference), 'utf8');
      for (const target of localTargets(text, reference)) {
        assert.ok(
          target.startsWith(`${SCHEMA}/`),
          `${reference} links outside the copied schema: ${target}`,
        );
        await readFile(join(root, target), 'utf8');
      }
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
