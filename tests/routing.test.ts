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
const DIRECT_REFERENCES = ['selection', 'failure'].map(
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

test('stages the real reviewer rule and its references in the full source tree', () => {
  const { project, output } = state();

  const units = [
    ['reviewer', 'review/rules/reviewer.md', 'rule'],
    ['selection', 'review/references/selection.md', 'reference'],
    ['failure', 'review/references/failure.md', 'reference'],
    ['child-role', 'review/references/child-role.md', 'reference'],
  ] as const;

  for (const [id, path, type] of units) {
    const unit = project.units.get(id);
    assert.equal(unit?.path, path, id);
    assert.equal(unit?.type, type, id);
  }
  assert.equal(project.units.get('mapping-trial'), undefined, 'obsolete mapping trial remains');
  assert.equal(project.units.get('claude-code'), undefined, 'a host reference remains');
  assert.equal(project.units.get('opencode'), undefined, 'a host reference remains');

  assert.ok(output.files.has(REVIEWER), `missing emitted ${REVIEWER}`);
  for (const path of REFERENCES) assert.ok(output.files.has(path), `missing emitted ${path}`);
  assert.ok(output.files.has(`${SCHEMA}/references/child-role.md`), 'missing emitted child-role reference');

  assert.equal(project.units.get('reviewer-selection')?.path, 'entrypoints/reviewer-selection.md');
  assert.equal(readTo('reviewer-selection', 'reviewer')?.kind, 'required');
  assert.ok(output.files.has(`${SCHEMA}/entrypoints/reviewer-selection.md`));
});

test('chooses the reviewer by owner instruction, then the session model', () => {
  const rule = body('reviewer');

  matches(rule, /first of these that applies/i);
  const owner = prose(rule).indexOf("owner's instruction");
  const session = prose(rule).indexOf("session's own model");
  assert.ok(owner >= 0 && session > owner, 'reviewer order is wrong');
  matches(rule, /separate child agent on the session's own model/);
  assert.doesNotMatch(prose(rule), /run mark|reviewModel|conductor/);
});

test('routing files and model advice never choose the reviewer', () => {
  const rule = body('reviewer');
  for (const source of ["a repository's agent instructions", 'a reviewer agent definition', "Superpowers' Model Selection"]) {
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

test('takes the cap from the owner or defaults it', () => {
  const rule = body('reviewer');
  matches(rule, /The cap is the owner's instruction, else 5/);
  contains(rule, 'Review cap: <n> for <scope> (owner instruction: "<words>")');
  contains(rule, 'Review cap: default for <scope> (owner instruction: "<words>")');
  matches(rule, /A stop list names the cap in use next to the reviewer in use/);
  matches(rule, /apply phase's task reviews keep the executor's fix loop and cap/);
  assert.doesNotMatch(prose(rule), /session checkout|git dir|\.json/);
});

test('the reviewer is a separate child agent that is trusted, with host-neutral forms', () => {
  const rule = body('reviewer');
  const selection = body('selection');

  matches(rule, /The reviewer is a separate child agent, started by whatever means the environment offers/);
  matches(rule, /selection mechanics.*failed round mechanics.*give the model, effort, missing-variant rerun and failure forms/);
  matches(rule, /The reviewer is trusted: use the means as it is even where it cannot pin a model id or restrict writes/);
  matches(rule, /When the environment cannot start a child on the chosen model and effort, the round has failed with reason `cannot start`/);

  assert.equal(readTo('reviewer', 'selection')?.kind, 'conditional');
  assert.equal(readTo('reviewer', 'failure')?.kind, 'conditional');

  matches(selection, /A value is a cell only when it has all three parts: instance, model id and effort, split at the first `\/` and the last `#`/);
  matches(selection, /model id, alias or family name with an optional effort/);
  matches(selection, /two-part value splits at its first `\/` into instance and model id, routed as a cell at the session's effort/);
  matches(selection, /passed as the owner gave them/);
  matches(selection, /without one the child runs at the session's effort where the environment exposes it, else without an effort flag/);
  matches(selection, /A model the environment cannot start fails the round with reason `cannot start`/);
  assert.doesNotMatch(prose(selection), /Claude|OpenCode|Cursor|opus|sonnet/);
});

test('reruns a variant miss once without the effort and lists it', () => {
  const selection = body('selection');

  matches(selection, /a call it rejects for a missing variant is rerun at once on the same model without `#<effort>`/);
  matches(selection, /that rerun is not the round's retry/);
  contains(selection, 'Reviewer for <step>: <model> has no variant <effort>; ran without it');
  matches(selection, /later rounds and that review's retry start without `#<effort>`/);
});

test('defines failed rounds by the call, verdict line, time limit and reasons', () => {
  const failure = body('failure');
  const fallback = body('fallback');
  assert.ok(!prose(failure).includes('A round has failed when'), 'fallback owns the failed-round definition');
  matches(failure, /failed-round definition belongs to `procedures\/fallback\.md`/);
  for (const reason of ['error: <line>', 'timeout', 'no verdict', 'cannot start']) {
    contains(failure, reason);
  }
  matches(failure, /first line of the error or of the output starting with `Error`, colour codes removed, else the first non-empty line/);
  assert.doesNotMatch(prose(failure), /exit status|exit code|PIPESTATUS|stdout and stderr split/);
  matches(fallback, /A round has failed when the call that starts the separate child agent fails/);
  matches(fallback, /last non-empty output line, ignoring Markdown emphasis, backticks and colour codes, is not the verdict/);
  matches(fallback, /environment cannot start a child on the chosen reviewer's model and effort/);
  matches(fallback, /a call that returns with a malformed or missing verdict is a failed round/);
  assert.equal(readTo('fallback-retry', 'failure')?.kind, 'required');
});

test('keeps obsolete CLI, restriction and containment references out of runtime review Markdown', () => {
  const all = [body('reviewer'), body('selection'), body('failure'), body('child-role')];
  for (const text of all) {
    assert.doesNotMatch(text, OBSOLETE_CLI, 'runtime review Markdown kept an obsolete CLI or restriction reference');
    assert.doesNotMatch(text, /\]\(\s*https?:/i, 'runtime Markdown gained an external link');
  }
  const reviewer = body('reviewer');
  const selection = body('selection');
  const failure = body('failure');
  for (const text of all) {
    assert.doesNotMatch(text, /Verdict: <n> critical, <n> high, <n> low/);
    assert.doesNotMatch(text, /Retry a failed round once/);
  }
  assert.doesNotMatch(reviewer, /Fix after the cap|check round/);
  assert.doesNotMatch(selection, /Fix after the cap|check round/);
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

test('stages the reviewer rule and its references within every budget', () => {
  const { graph, output } = state();
  const reports = measure(graph, output);

  for (const id of ['reviewer', 'selection', 'failure', 'child-role']) {
    for (const metric of ['source-words', 'source-lines', 'rendered-words', 'rendered-lines'] as const) {
      const report = reports.find((candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === metric);
      assert.ok(report, `no ${metric} report for ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
    const hops = reports.find((candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === 'unit-hops');
    if (hops) assert.equal(hops.excess, 0, `${id} exceeds the required-hop limit`);
  }
  for (const target of ['selection', 'failure']) {
    assert.equal(readTo('reviewer', target)?.kind, 'conditional', target);
  }
});

test('a copied review fixture keeps every reviewer reference reachable', async () => {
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
