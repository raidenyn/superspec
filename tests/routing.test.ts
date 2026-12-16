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
const REVIEWER = `${SCHEMA}/rules/reviewer.md`;
const DIRECT_REFERENCES = ['selection', 'claude-code', 'opencode', 'failure'].map(
  (name) => `${SCHEMA}/references/${name}.md`,
);
const REFERENCES = DIRECT_REFERENCES;

type Staged = {
  root: string;
  project: Project;
  graph: Graph;
  output: Output;
};

let staged: Staged | undefined;

async function copyTree(source: string, destination: string): Promise<void> {
  for (const entry of await readdir(source, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const from = join(entry.parentPath, entry.name);
    const to = join(destination, relative(source, from));
    await mkdir(dirname(to), { recursive: true });
    await cp(from, to);
  }
}

async function createStaged(): Promise<Staged> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-routing-'));
  await copyTree(SRC, join(root, 'src'));
  const project = load(root);
  const graph = analyze(project);
  return { root, project, graph, output: render(graph) };
}

before(async () => {
  staged = await createStaged();
});

after(async () => {
  if (staged) await rm(staged.root, { recursive: true, force: true });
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

function readTo(id: string, unit: string): Edge | undefined {
  return state().output.reads.find((read) => read.from === id && read.to === unit);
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

function localTargets(text: string, source: string): string[] {
  const targets: string[] = [];
  for (const match of text.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const url = match[1] ?? '';
    if (url.startsWith('#') || url.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(url)) continue;
    const path = url.split('#')[0] ?? '';
    if (path.length > 0) targets.push(posix.normalize(posix.join(posix.dirname(source), path)));
  }
  return targets;
}

const OBSOLETE_CLI = /\bCLI\b|claude -p|opencode run|--standalone|OPENCODE_CONFIG_CONTENT|PIPESTATUS|--permission-mode|SIGKILL|INTEGRATION\.md|containment|narrowed|reviewer-restriction-trial|writable-fix-trial|host-mapping-trial|reviewer-failure-trial/;

test('stages the real reviewer rule and host references in the full source tree', () => {
  const { project, output } = state();

  const units = [
    ['reviewer', 'review/rules/reviewer.md', 'rule'],
    ['selection', 'review/references/selection.md', 'reference'],
    ['claude-code', 'review/references/claude-code.md', 'reference'],
    ['opencode', 'review/references/opencode.md', 'reference'],
    ['failure', 'review/references/failure.md', 'reference'],
    ['child-role', 'review/references/child-role.md', 'reference'],
  ] as const;

  for (const [id, path, type] of units) {
    const unit = project.units.get(id);
    assert.equal(unit?.path, path, id);
    assert.equal(unit?.type, type, id);
  }
  assert.equal(project.units.get('mapping-trial'), undefined, 'obsolete mapping trial remains');

  assert.ok(output.files.has(REVIEWER), `missing emitted ${REVIEWER}`);
  for (const path of REFERENCES) assert.ok(output.files.has(path), `missing emitted ${path}`);
  assert.ok(output.files.has(`${SCHEMA}/references/child-role.md`), 'missing emitted child-role reference');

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
  assert.ok(owner >= 0 && runMark > owner && session > runMark, 'reviewer order is wrong');
  matches(rule, /separate child agent on the session's own model/);
});

test('routing files and model advice never choose the reviewer', () => {
  const rule = body('reviewer');
  for (const source of ['`AGENTS.md`', '`CLAUDE.md`', "a host's reviewer agent", "Superpowers' Model Selection"]) {
    contains(rule, source);
  }
  matches(rule, /are not the owner's instruction and never change the reviewer/);
});

test('keeps an owner instruction with the required scope, withdrawal and resume listings', () => {
  const rule = body('reviewer');
  contains(rule, 'Reviewer: <used> for <scope> (owner instruction: "<words>")');
  for (const scope of ['all reviews', 'planning reviews', 'apply reviews', 'head review', 'an artifact id', 'this review']) {
    contains(rule, scope);
  }
  matches(rule, /holds for every later review of the change until the owner changes it, unless the owner limited it/);
  matches(rule, /A changed instruction adds a new line/);
  contains(rule, 'Reviewer: default for <scope> (owner instruction: "<words>")');
  matches(rule, /go back to the default/);
  matches(rule, /leaves no instruction for that scope/);
  contains(rule, 'Reviewer instruction not used: "<words>"');
  assert.equal(prose(rule).split('Reviewer instruction not used').length - 1, 1);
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
  matches(rule, /An existing mark with a missing or invalid field, or a cell without three non-empty parts, takes its default — the next reviewer in this order, or 5 — and is listed under "Decided without you"/);
});

test('the session host in-session subagent tool takes model and effort forms per host and is trusted', () => {
  const rule = body('reviewer');
  const selection = body('selection');

  matches(rule, /cell applies on every session host; never treat it as not applying/);
  matches(rule, /session host's in-session subagent tool starts the child/);
  matches(rule, /selection mechanics.*Claude Code.*OpenCode.*failed round mechanics.*references give the model, effort, missing-variant rerun and failure forms/);
  matches(rule, /the reviewer is trusted: use the tool as it is even where it cannot pin a model id or restrict writes/i);
  matches(rule, /the round has failed with reason `cannot start`; the cell has not failed to apply/);

  assert.equal(readTo('reviewer', 'selection')?.kind, 'conditional');
  assert.equal(readTo('reviewer', 'claude-code')?.kind, 'conditional');
  assert.equal(readTo('reviewer', 'opencode')?.kind, 'conditional');
  assert.equal(readTo('reviewer', 'failure')?.kind, 'conditional');

  matches(selection, /A value is a cell only when it has all three parts/);
  matches(selection, /model id, alias or family name with an optional effort/);
  matches(selection, /two-part value splits at its first `\/` into instance and model id, routed as a cell at the session's effort/);
  matches(selection, /On Claude Code only the family aliases `opus`, `sonnet`, `haiku` and `fable` with an optional effort work/);
  matches(selection, /a Claude model id \(starting with `claude-`\) runs under its family's alias and another model cannot be started/);
  matches(selection, /a family or alias is passed as that alias \("Opus" is `opus`\)/);
  matches(selection, /On OpenCode a model id goes as `<provider>\/<model>#<variant>`/);
  matches(selection, /the cell's instance being the provider when the model id has no `\/`/);
  matches(selection, /An effort given is passed as is; without one the child runs at the session's effort where the host exposes it, else without an effort flag/);
  assert.equal(prose(selection).split('cannot start').length - 1, 0, 'the reviewer rule states cannot start');
});

test('reruns an OpenCode variant miss once without the effort and lists it', () => {
  const selection = body('selection');
  const opencode = body('opencode');

  matches(selection, /A call it rejects for a missing variant is rerun at once on the same model without `#<effort>`/);
  matches(selection, /that rerun is not the round's retry/);
  contains(selection, 'Reviewer for <step>: <model> has no variant <effort>; ran without it');
  matches(selection, /later rounds and that review's retry start without `#<effort>`/);

  matches(opencode, /takes a model id as `<provider>\/<model>#<variant>`/);
  matches(opencode, /When the model id has no `\/`, the cell's instance is the provider/);
  contains(opencode, 'opencode/big-pickle#low');
  contains(opencode, 'ollama-cloud/<model>#low');
  contains(opencode, 'selection.md#opencode-variants');
  matches(opencode, /cannot start/);
  assert.ok(!prose(opencode).includes('has no variant'), 'selection owns the variant listing');
  assert.ok(!prose(opencode).includes('Rerun the call at once'), 'selection owns the variant rerun');
  assert.equal(readTo('opencode', 'selection')?.kind, 'conditional');
});

test('records the Claude Code and OpenCode in-session tool forms and trust', () => {
  const claude = body('claude-code');
  const opencode = body('opencode');

  matches(claude, /takes only the family aliases `opus`, `sonnet`, `haiku` and `fable` with an optional effort/);
  matches(claude, /A Claude model id \(one starting with `claude-`\) runs under its family's alias; another model cannot be started/);
  matches(claude, /The reviewer is trusted: use the in-session subagent tool as it is/);
  matches(claude, /Tell the reviewer not to edit files, commit or change the repository/);
  matches(claude, /Run it in the foreground where the tool can and wait for its final message/);
  matches(claude, /The fix after the cap uses the same tool, allowed to edit/);
  matches(claude, /A failed tool call, a last non-empty output line that is not the verdict, or a model the tool cannot start is a failed round/);
  assert.equal(readTo('claude-code', 'failure')?.kind, 'required');

  matches(opencode, /The reviewer is trusted: use the in-session subagent tool as it is/);
  matches(opencode, /Tell the reviewer not to edit files, commit or change the repository/);
  matches(opencode, /Run it in the foreground where the tool can and wait for its final message/);
  matches(opencode, /The fix after the cap uses the same tool, allowed to edit/);
  assert.equal(readTo('opencode', 'failure')?.kind, 'required');

});

test('defines failed rounds by the tool call, verdict line, host limit and reasons', () => {
  const failure = body('failure');
  const fallback = body('fallback');
  assert.ok(!prose(failure).includes('A round has failed when'), 'fallback owns the failed-round definition');
  matches(failure, /failed-round definition belongs to `procedures\/fallback\.md`/);
  for (const reason of ['error: <line>', 'timeout', 'no verdict', 'cannot start']) {
    contains(failure, reason);
  }
  matches(failure, /first line of the tool error or of the output starting with `Error`, colour codes removed, else the first non-empty line/);
  assert.doesNotMatch(prose(failure), /exit status|exit code|PIPESTATUS|stdout and stderr split/);
  matches(fallback, /A round has failed when the session host's in-session subagent tool call fails/);
  matches(fallback, /last non-empty output line, ignoring Markdown emphasis, backticks and colour codes, is not the verdict/);
  matches(fallback, /tool cannot start a child on the chosen reviewer's model and effort/);
  matches(fallback, /a call that returns with a malformed or missing verdict is a failed round/);
  assert.equal(readTo('fallback-retry', 'failure')?.kind, 'required');
});

test('keeps obsolete CLI, restriction and containment references out of runtime review Markdown', () => {
  const all = [body('reviewer'), body('selection'), body('claude-code'), body('opencode'), body('failure'), body('child-role')];
  for (const text of all) {
    assert.doesNotMatch(text, OBSOLETE_CLI, 'runtime review Markdown kept an obsolete CLI or restriction reference');
    assert.doesNotMatch(text, /\]\(\s*https?:/i, 'runtime Markdown gained an external link');
  }
  const reviewer = body('reviewer');
  const selection = body('selection');
  const claude = body('claude-code');
  const opencode = body('opencode');
  const failure = body('failure');
  for (const text of all) {
    assert.doesNotMatch(text, /Verdict: <n> critical, <n> high, <n> low/);
    assert.doesNotMatch(text, /Retry a failed round once/);
  }
  assert.doesNotMatch(reviewer, /Fix after the cap|check round/);
  assert.doesNotMatch(selection, /Fix after the cap|check round/);
  assert.doesNotMatch(claude, /Verdict: <n> critical/);
  assert.doesNotMatch(opencode, /Verdict: <n> critical/);
  assert.doesNotMatch(failure, /Retry a failed round once/);
});

test('the emitted schema keeps no obsolete CLI recipe, restriction or containment guidance', () => {
  const { output } = state();
  for (const [path, text] of output.files) {
    if (!path.startsWith(`${SCHEMA}/`)) continue;
    assert.doesNotMatch(text, OBSOLETE_CLI, `${path} kept obsolete CLI or restriction guidance`);
    assert.doesNotMatch(text, /--permission-mode|OPENCODE_CONFIG_CONTENT|--standalone|PIPESTATUS|SIGKILL/);
  }
});

test('stages the reviewer rule and host references within every budget', () => {
  const { graph, output } = state();
  const reports = measure(graph, output);

  for (const id of ['reviewer', 'selection', 'claude-code', 'opencode', 'failure', 'child-role']) {
    for (const metric of ['source-words', 'source-lines', 'rendered-words', 'rendered-lines'] as const) {
      const report = reports.find((candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === metric);
      assert.ok(report, `no ${metric} report for ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
    const hops = reports.find((candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === 'unit-hops');
    if (hops) assert.equal(hops.excess, 0, `${id} exceeds the required-hop limit`);
  }
  for (const target of ['selection', 'claude-code', 'opencode', 'failure']) {
    assert.equal(readTo('reviewer', target)?.kind, 'conditional', target);
  }
  for (const host of ['claude-code', 'opencode']) {
    assert.equal(readTo(host, 'failure')?.kind, 'required', host);
  }
});

test('a copied review fixture keeps every host reference reachable', async () => {
  const output = state().output;
  const root = await mkdtemp(join(tmpdir(), 'superspec-review-copy-'));
  try {
    for (const [path, text] of output.files) {
      if (!path.startsWith(`${SCHEMA}/`)) continue;
      const target = join(root, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, text, 'utf8');
    }
    const entrypoint = `${SCHEMA}/entrypoints/reviewer-selection.md`;
    const entryText = await readFile(join(root, entrypoint), 'utf8');
    assert.ok(localTargets(entryText, entrypoint).includes(REVIEWER));
    const reviewerText = await readFile(join(root, REVIEWER), 'utf8');
    const targets = localTargets(reviewerText, REVIEWER);
    for (const path of DIRECT_REFERENCES) {
      assert.ok(targets.includes(path), `the copied reviewer rule does not link ${path}`);
    }
    for (const path of REFERENCES) {
      const text = await readFile(join(root, path), 'utf8');
      for (const target of localTargets(text, path)) {
        assert.ok(target.startsWith(`${SCHEMA}/`), `${path} links outside the copied schema: ${target}`);
        await readFile(join(root, target), 'utf8');
      }
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
