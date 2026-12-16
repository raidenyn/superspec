import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, posix, relative } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';

import { lines, measure, words } from '../tools/budget.ts';
import { verifyCopy } from '../tools/fixture.ts';
import { analyze, type Graph } from '../tools/graph.ts';
import { render, type Output } from '../tools/render.ts';
import { load, type Project } from '../tools/source.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CHANGE_NAME = 'restructure-superspec-authoring';
const SCHEMA = 'openspec/schemas/superspec';

/** Change folders that can hold proof files: active and archived. */
function changeDirectories(root: string): string[] {
  const changes = join(root, 'openspec', 'changes');
  if (!existsSync(changes)) {
    return [];
  }
  const directories: string[] = [];
  const entries = readdirSync(changes, { withFileTypes: true });
  const active = entries.find((entry) => entry.isDirectory() && entry.name === CHANGE_NAME);
  if (active) {
    directories.push(join(changes, active.name));
  }
  const archive = entries.find((entry) => entry.isDirectory() && entry.name === 'archive');
  if (archive) {
    const archived = readdirSync(join(changes, archive.name), { withFileTypes: true });
    for (const entry of archived) {
      if (
        entry.isDirectory() &&
        (entry.name === CHANGE_NAME || entry.name.endsWith(`-${CHANGE_NAME}`))
      ) {
        directories.push(join(changes, archive.name, entry.name));
      }
    }
  }
  return directories;
}

/** The named proof file in the active or archived change folder, if present. */
function findProofFile(root: string, name: string): string | undefined {
  for (const directory of changeDirectories(root)) {
    const path = join(directory, 'proof', name);
    if (existsSync(path)) {
      return path;
    }
  }
  return undefined;
}

/** Active staged README draft, else the published root README; never an archived copy. */
function resolveReadme(root: string): string {
  const active = join(root, 'openspec', 'changes', CHANGE_NAME, 'proof', 'README.md');
  if (existsSync(active)) {
    return active;
  }
  const published = join(root, 'README.md');
  assert.ok(existsSync(published), `no active draft or published README found under ${root}`);
  return published;
}

/** The migration record in the active or archived change proof. */
function resolveMigration(root: string): string {
  const migration = findProofFile(root, 'docs-migration.md');
  assert.ok(migration !== undefined, `no docs-migration.md found in the change proof under ${root}`);
  return migration;
}

const README_DRAFT = resolveReadme(ROOT);

/** Required authored documentation pages and the paths they publish to. */
const DOCS = [
  ['first-change', 'docs/tutorials/first-change.md', 'tutorials/first-change.md'],
  ['installation', 'docs/guides/installation.md', 'guides/installation.md'],
  ['workflow', 'docs/concepts/workflow.md', 'concepts/workflow.md'],
  ['flow', 'docs/concepts/flow.md', 'concepts/flow.md'],
  ['layout', 'docs/reference/layout.md', 'reference/layout.md'],
  ['fork', 'docs/reference/fork.md', 'reference/fork.md'],
  ['authoring', 'docs/contributing/authoring.md', 'contributing/authoring.md'],
] as const;

const REQUIRED_README_LINKS = [
  'docs/guides/installation.md',
  'docs/concepts/workflow.md',
  'docs/tutorials/first-change.md',
  'docs/reference/layout.md',
  'docs/reference/fork.md',
  'docs/contributing/authoring.md',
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
  assert.ok(staged, 'documentation sources did not load');
  return staged;
}

function rendered(path: string): string {
  const text = state().output.files.get(path);
  assert.ok(text !== undefined, `missing emitted file ${path}`);
  return text;
}

function prose(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

type MarkdownNode = {
  type: string;
  url?: string | null;
  value?: string | null;
  alt?: string | null;
  children?: MarkdownNode[];
};

function markdown(text: string): MarkdownNode {
  return fromMarkdown(text, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  }) as unknown as MarkdownNode;
}

function walk(node: MarkdownNode, visit: (node: MarkdownNode) => void): void {
  visit(node);
  for (const child of node.children ?? []) {
    walk(child, visit);
  }
}

function inlineText(node: MarkdownNode): string {
  if (node.type === 'text' || node.type === 'inlineCode') {
    return node.value ?? '';
  }
  if (node.type === 'break') {
    return ' ';
  }
  if (node.type === 'image') {
    return node.alt ?? '';
  }
  if (node.type === 'html') {
    return '';
  }
  return (node.children ?? []).map(inlineText).join('');
}

/** The GitHub-style fragment of a heading. */
function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

/** Headings offered by a rendered Markdown file, including duplicate suffixes. */
function anchors(text: string): Set<string> {
  const result = new Set<string>();
  const seen = new Map<string, number>();
  walk(markdown(text), (node) => {
    if (node.type !== 'heading') {
      return;
    }
    const base = slug(inlineText(node));
    if (base.length === 0) {
      return;
    }
    const count = seen.get(base) ?? 0;
    result.add(count === 0 ? base : `${base}-${count}`);
    seen.set(base, count + 1);
  });
  return result;
}

function links(text: string): string[] {
  const urls: string[] = [];
  walk(markdown(text), (node) => {
    if (node.type === 'link' && typeof node.url === 'string') {
      urls.push(node.url.trim());
    }
  });
  return urls;
}

function images(text: string): string[] {
  const urls: string[] = [];
  walk(markdown(text), (node) => {
    if (node.type === 'image' && typeof node.url === 'string') {
      urls.push(node.url.trim());
    }
  });
  return urls;
}

function isExternal(url: string): boolean {
  return url.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(url);
}

/** Copy the real authoring sources into a disposable directory. */
async function copySources(root: string): Promise<void> {
  await cp(join(ROOT, 'src'), join(root, 'src'), { recursive: true });
}

function markdownEntry(text: string, name: string): string {
  const pattern = new RegExp(`(?:^|\\n)- \\*\\*${name}\\*\\*:([^\\n]*)`, 'i');
  return pattern.exec(text)?.[1]?.trim() ?? '';
}

/** Resolve and anchor-check one local link against a published docs file map. */
function assertDocTarget(
  source: string,
  url: string,
  target: string,
  anchor: string,
  anchorCache: Map<string, Set<string>>,
  files: Map<string, string>,
): void {
  assert.ok(
    target.startsWith('docs/'),
    `${source}: link "${url}" leaves published documentation (${target})`,
  );
  const text = files.get(target);
  assert.ok(text !== undefined, `${source}: link "${url}" targets unpublished file ${target}`);
  if (anchor.length > 0) {
    let offered = anchorCache.get(target);
    if (offered === undefined) {
      offered = anchors(text);
      anchorCache.set(target, offered);
    }
    assert.ok(offered.has(anchor), `${source}: anchor "#${anchor}" is missing in ${target}`);
  }
}

function assertLocalDocLink(
  source: string,
  url: string,
  target: string,
  anchor: string,
  anchorCache: Map<string, Set<string>>,
): void {
  assertDocTarget(source, url, target, anchor, anchorCache, state().output.files);
}

test('finds staged, archived and published README and migration paths', async () => {
  const root = await mkdtemp(join(tmpdir(), 'superspec-docs-paths-'));
  try {
    const active = join(root, 'openspec/changes', CHANGE_NAME, 'proof');
    await mkdir(active, { recursive: true });
    const activeReadme = join(active, 'README.md');
    const activeMigration = join(active, 'docs-migration.md');
    await writeFile(activeReadme, 'active\n');
    await writeFile(activeMigration, 'migration\n');
    const published = join(root, 'README.md');
    await writeFile(published, 'published\n');
    assert.equal(resolveReadme(root), activeReadme);
    assert.equal(resolveMigration(root), activeMigration);

    const archived = join(
      root,
      'openspec/changes/archive/2026-12-20-' + CHANGE_NAME,
      'proof',
    );
    await mkdir(archived, { recursive: true });
    const archivedReadme = join(archived, 'README.md');
    const archivedMigration = join(archived, 'docs-migration.md');
    await writeFile(archivedReadme, 'archived\n');
    await writeFile(archivedMigration, 'migration\n');
    await rm(join(root, 'openspec/changes', CHANGE_NAME), { recursive: true, force: true });
    assert.equal(resolveReadme(root), published);
    assert.equal(resolveMigration(root), archivedMigration);

    await rm(published);
    assert.throws(() => resolveReadme(root), /no active draft or published README/);
    assert.equal(resolveMigration(root), archivedMigration);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('anchor validation accepts headings and rejects missing fragments in a fixture', () => {
  const files = new Map([
    [
      'docs/guides/guide.md',
      '# Guide\n\n## Reviews\n\n### Reviews\n\nText with a [link](other.md#part).\n',
    ],
  ]);
  const cache = new Map<string, Set<string>>();
  assertDocTarget('fixture', 'guide.md#reviews', 'docs/guides/guide.md', 'reviews', cache, files);
  assertDocTarget('fixture', 'guide.md#reviews-1', 'docs/guides/guide.md', 'reviews-1', cache, files);
  assertDocTarget('fixture', 'guide.md', 'docs/guides/guide.md', '', cache, files);
  assert.throws(
    () => assertDocTarget('fixture', 'guide.md#gone', 'docs/guides/guide.md', 'gone', cache, files),
    /anchor "#gone" is missing in docs\/guides\/guide\.md/,
  );
  assert.throws(
    () => assertDocTarget('fixture', 'gone.md', 'docs/guides/gone.md', '', cache, files),
    /targets unpublished file docs\/guides\/gone\.md/,
  );
});

test('stages documentation pages under reserved doc trees and no docs-only file in the schema', () => {
  const { project, output } = state();

  for (const [id, source, published] of DOCS) {
    const unit = project.units.get(id);
    assert.equal(unit?.type, 'doc', id);
    assert.equal(unit?.path, `docs/${published}`, id);
    assert.equal(unit?.path, source, id);
    const destination = output.destinations.get(id);
    assert.deepEqual(destination, { kind: 'file', path: `docs/${published}` });
    assert.ok(output.files.has(`docs/${published}`), `missing published doc docs/${published}`);
  }

  const docIds = new Set(
    [...project.units.values()].filter((unit) => unit.type === 'doc').map((unit) => unit.id),
  );
  for (const [id, destination] of output.destinations) {
    if (docIds.has(id)) {
      assert.equal(destination.kind, 'file');
      assert.ok(destination.kind === 'file' && destination.path.startsWith('docs/'), id);
      continue;
    }
    if (destination.kind === 'file') {
      assert.ok(
        !destination.path.startsWith('docs/'),
        `runtime unit "${id}" is emitted into documentation: ${destination.path}`,
      );
    }
  }

  for (const path of output.files.keys()) {
    if (path.startsWith('docs/')) {
      assert.ok(path.startsWith('docs/'), path);
      const directory = path.split('/')[1] ?? '';
      assert.ok(
        ['tutorials', 'guides', 'concepts', 'reference', 'contributing'].includes(directory),
        `doc output outside reserved trees: ${path}`,
      );
    }
  }

  assert.ok(!output.files.has(`${SCHEMA}/README.md`), 'schema folder must not ship human README');
  assert.ok(
    !output.files.has(`${SCHEMA}/INTEGRATION.md`),
    'schema folder must not ship human INTEGRATION',
  );
  const manifest = rendered(`${SCHEMA}/schema.yaml`);
  for (const [, , published] of DOCS) {
    assert.ok(
      !manifest.includes(`docs/${published}`),
      `documentation path leaked into schema.yaml: docs/${published}`,
    );
  }
  for (const edge of state().graph.edges) {
    if (docIds.has(edge.to)) {
      assert.ok(docIds.has(edge.from), `runtime unit "${edge.from}" reads documentation "${edge.to}"`);
      assert.ok(edge.kind === 'navigation', `doc edge to "${edge.to}" has kind ${edge.kind}`);
    }
  }
});

test('changing a shared runtime rule updates its guide quotation', async () => {
  const original = rendered('docs/concepts/workflow.md');
  assert.ok(
    prose(original).includes(
      "The review's outcome is one of these four values.",
    ),
    'the workflow guide must quote the shared outcomes rule',
  );

  const root = await mkdtemp(join(tmpdir(), 'superspec-docs-'));
  try {
    await copySources(root);
    const outcomes = join(root, 'src/review/rules/outcomes.md');
    const before = await readFile(outcomes, 'utf8');
    assert.match(before, /id:\s*outcomes/);
    await writeFile(
      outcomes,
      '---\nid: outcomes\ntype: rule\n---\n\n# Review outcomes\n\nA changed shared rule quotation: four values remain.\n',
    );
    const output = render(analyze(load(root)));
    const changed = output.files.get('docs/concepts/workflow.md');
    assert.ok(changed !== undefined, 'missing rendered workflow guide in the copy');
    assert.ok(
      prose(changed).includes('A changed shared rule quotation: four values remain.'),
      'the guide did not pick up the changed outcomes rule',
    );
    assert.ok(
      !prose(changed).includes("The review's outcome is one of these four values."),
      'the old rule quotation stayed in the guide',
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('human documentation links and anchors resolve only to published docs', () => {
  const docFiles = [...state().output.files.keys()].filter((path) => path.startsWith('docs/'));
  assert.ok(docFiles.length >= DOCS.length);
  const anchorCache = new Map<string, Set<string>>();

  for (const source of docFiles) {
    const text = rendered(source);
    let localCount = 0;
    for (const url of links(text)) {
      if (isExternal(url)) {
        continue;
      }
      localCount += 1;
      const hash = url.indexOf('#');
      const reference = hash === -1 ? url : url.slice(0, hash);
      const anchor = hash === -1 ? '' : url.slice(hash + 1);
      const target =
        reference.length === 0
          ? source
          : posix.normalize(posix.join(posix.dirname(source), reference));
      assertLocalDocLink(source, url, target, anchor, anchorCache);
    }
    assert.ok(localCount > 0, `${source} has no navigation link`);
  }

  assert.ok(
    links(rendered('docs/reference/layout.md')).includes('fork.md#reviews'),
    'layout should link to the fork reviews section',
  );
  assert.ok(
    links(rendered('docs/concepts/workflow.md')).some((url) => url.startsWith('flow.md')),
    'workflow should link to its flowchart',
  );
});

test('documentation bodies, staged README and full budgets stay within limits', async () => {
  const { graph, output } = state();
  const reports = measure(graph, output);
  const docIds = [...graph.project.units.values()]
    .filter((unit) => unit.type === 'doc')
    .map((unit) => unit.id);
  for (const id of docIds) {
    for (const metric of ['source-words', 'source-lines', 'rendered-words', 'rendered-lines'] as const) {
      const report = reports.find(
        (candidate) => candidate.source === 'unit' && candidate.id === id && candidate.metric === metric,
      );
      assert.ok(report, `no ${metric} report for doc ${id}`);
      assert.equal(report.excess, 0, `${id} ${metric} is ${report.actual}/${report.limit}`);
    }
  }

  const draft = await readFile(README_DRAFT, 'utf8');
  assert.ok(words(draft) <= 500, `README draft has ${words(draft)} words`);
  assert.ok(lines(draft) < 500, `README draft has ${lines(draft)} lines`);

  const root = await mkdtemp(join(tmpdir(), 'superspec-docs-budget-'));
  try {
    await copySources(root);
    await writeFile(join(root, 'README.md'), draft);
    const project = load(root);
    const stagedGraph = analyze(project);
    const stagedOutput = render(stagedGraph);
    for (const report of measure(stagedGraph, stagedOutput)) {
      assert.equal(
        report.excess,
        0,
        `${report.id} ${report.metric} is ${report.actual}/${report.limit}`,
      );
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }

  const diagnostics = await verifyCopy(output);
  assert.deepEqual(diagnostics, []);
});

test('README links resolve to generated docs and keep install and attribution current', async () => {
  const draft = await readFile(README_DRAFT, 'utf8');
  const linked = new Set<string>();
  const anchorCache = new Map<string, Set<string>>();
  for (const url of links(draft)) {
    if (isExternal(url)) {
      continue;
    }
    const hash = url.indexOf('#');
    const reference = hash === -1 ? url : url.slice(0, hash);
    const anchor = hash === -1 ? '' : url.slice(hash + 1);
    const target = posix.normalize(reference);
    assertLocalDocLink('README', url, target, anchor, anchorCache);
    linked.add(target);
  }
  for (const required of REQUIRED_README_LINKS) {
    assert.ok(linked.has(required), `README is missing link to ${required}`);
  }
  for (const url of images(draft)) {
    if (isExternal(url)) {
      continue;
    }
    assert.fail(`README references a removed local asset: ${url}`);
  }

  const text = prose(draft);
  assert.match(text, /superspec-setup/i);
  assert.doesNotMatch(text, /\bplanned\b/i, 'README still calls superspec-setup planned');
  assert.match(text, /src\/docs/);
  assert.match(text, /openspec\/schemas\/superspec/);
  assert.match(text, /(?:do not|never) edit (?:the )?generated/i);
  assert.match(text, /compatible with OpenSpec CLI 2\.3\.0 or newer \(2\.3\.0 tested\) and Superpowers 7\.0\.2/);
  assert.match(text, /supports project-scoped or machine-wide skills/);
  assert.match(text, /change\.apply\.completed/);
  assert.match(text, /register the `change\.apply\.completed` lifecycle action/);
  for (const marker of ['danielhanold/superspec', 'e1c8f41', 'obra/superpowers', 'f2cbfbe']) {
    assert.ok(text.includes(marker), `README lost attribution marker ${marker}`);
  }
  for (const old of [
    'docs/workflow.md',
    'docs/workflow-details.md',
    'docs/workflow-mermaid.md',
    'docs/project-layout.md',
  ]) {
    assert.ok(!linked.has(old), `README still links obsolete page ${old}`);
  }
});

test('rendered workflow and fork guides cover required behavior and differences', () => {
  const workflow = rendered('docs/concepts/workflow.md');
  const workflowText = prose(workflow);
  for (const phrase of [
    '`brainstorm`',
    '`proposal`',
    '`design`',
    '`specs`',
    '`tasks`',
    '`plan`',
    '`apply`',
    '`verify`',
    '`finalize`',
    'archive',
    '`per-artifact`',
    '`batch`',
    'catch-up',
    'Checked tree',
    'Head review stopped',
    '`Stopped:`',
    '`, cleared`',
  ]) {
    assert.ok(workflowText.includes(phrase), `workflow guide is missing ${phrase}`);
  }
  assert.ok(
    workflowText.toLowerCase().includes('apply reviews'),
    'workflow guide is missing apply reviews',
  );
  const outcomeRule = state().output.bodies.get('outcomes');
  assert.ok(outcomeRule !== undefined);
  assert.ok(
    workflowText.includes(prose(outcomeRule)),
    'workflow guide must include the exact shared outcomes rule',
  );
  for (const outcome of ['`clean`', '`capped`', '`fixed after cap`', '`owner cleared`']) {
    assert.ok(workflowText.includes(outcome), `workflow guide is missing outcome ${outcome}`);
  }
  assert.match(workflowText, /Source: criteria/, 'workflow must qualify the batch re-check');
  assert.match(
    workflowText,
    /owner-selected `batch` stays/i,
    'workflow must say owner-selected batch stays',
  );

  const fork = rendered('docs/reference/fork.md');
  const forkText = prose(fork);
  for (const marker of [
    'danielhanold/superspec',
    'e1c8f41',
    'obra/superpowers',
    'f2cbfbe',
    'version: 6',
    'SuperSpec',
    'openspec/schemas/superspec/',
    'subagent-driven-development',
    'executing-plans',
    'Checked tree',
    'apply:',
    'tasks.md',
    'entrypoints/apply-completed.md',
    'change.apply.completed',
    'Session checkout',
    'Design',
    'templates',
    'pr-created',
    'merge-locally',
    'kept-as-is',
    'discarded',
  ]) {
    assert.ok(forkText.includes(marker), `fork guide is missing ${marker}`);
  }

  const reviews = markdownEntry(fork, 'Reviews');
  assert.ok(reviews.length > 0, 'fork guide has no Reviews entry');
  assert.match(reviews, /per-artifact/);
  assert.match(reviews, /batch/);
  assert.ok(reviews.includes('rules/reviewer.md'), 'Reviews entry must name the shared rule file');
  assert.ok(/apply/i.test(reviews), 'Reviews entry must cover apply reviews');
  assert.ok(/clean/.test(reviews) && /capped/.test(reviews), 'Reviews entry must name outcomes');
  assert.match(reviews, /check round/i);
  assert.match(reviews, /cleared/);
  assert.match(reviews, /Source: criteria/, 'Reviews entry must qualify the batch re-check');
  assert.match(
    reviews,
    /owner-selected `batch` stays/i,
    'Reviews entry must say owner-selected batch stays',
  );
  const owner = reviews.indexOf("owner's instruction");
  const runMark = reviews.indexOf("run mark's");
  const session = reviews.indexOf('session');
  assert.ok(owner >= 0 && runMark > owner && session > runMark, 'reviewer order is wrong');

  const executors = markdownEntry(fork, 'Executors');
  assert.ok(executors.length > 0, 'fork guide has no Executors entry');
  assert.doesNotMatch(executors, /the only ones/i);
  assert.doesNotMatch(executors, /requests no extra review/i);
  assert.match(executors, /reviews/i);

  assert.doesNotMatch(forkText, /the only ones/i);
  assert.doesNotMatch(forkText, /requests no extra review/i);

  const tutorial = prose(rendered('docs/tutorials/first-change.md'));
  assert.ok(tutorial.includes('openspec-apply-change'));
  assert.ok(
    !tutorial.includes('Ask for `openspec-continue-change` to write `verify.md`'),
    'the tutorial must not treat verify as a separate first-time skill',
  );
  assert.match(
    tutorial,
    /verification .*automatically|automatically .*verification|runs verification/i,
    'the tutorial must describe automatic verification after apply',
  );
  assert.match(tutorial, /interrupted/i, 'the tutorial must cover interrupted-run recovery');
  assert.match(
    tutorial,
    /apply reviews.*no .*stop/i,
    'the tutorial must not assign planning/head stop records to apply reviews',
  );
  assert.match(
    tutorial,
    /Task reviews keep the executor's fix loop/i,
    'the tutorial must credit task reviews with the executor fix loop',
  );
  assert.match(
    tutorial,
    /whole-branch review re-reviews fixes up to the cap/i,
    'the tutorial must describe the whole-branch review loop',
  );
  assert.match(
    tutorial,
    /fixes failing required checks, conflicts and write-access comments/,
    'the tutorial must name failing required checks in the ready-gate watch step',
  );

  const flow = prose(rendered('docs/concepts/flow.md'));
  assert.match(flow, /6 Archival/, 'the flowchart must label archival as phase 6');
  assert.match(flow, /normal flow/i, 'the flowchart must qualify when archival precedes the PR');
  assert.doesNotMatch(
    flow,
    /Archival runs inside finalization before the pull request opens\./,
    'the flowchart states archival order unconditionally',
  );

  const installation = prose(rendered('docs/guides/installation.md'));
  assert.match(installation, /OpenSpec CLI 2\.3\.0 or newer \(2\.3\.0 tested\)/);
  assert.match(installation, /CI pins 2\.3\.0/);
  assert.doesNotMatch(installation, /Other versions are not checked/);
  assert.match(installation, /supports project scope \(`--scope project`\) or machine-wide skill installation/);
  assert.match(installation, /Project scope is recommended \(self-contained and reproducible\); machine-wide installation is allowed/);
  assert.match(installation, /Commit `openspec\/` and any project-scoped skill folders/);
  assert.doesNotMatch(installation, /not a machine-wide folder/);
  assert.match(installation, /change\.apply\.completed/);
  assert.match(installation, /superspec-apply-completed/);
  assert.match(installation, /openspec\/schemas\/superspec\/entrypoints\/apply-completed\.md/);
});

test('runtime output never links to external sites or human documentation', () => {
  const { output } = state();
  for (const [path, text] of output.files) {
    if (!path.startsWith(`${SCHEMA}/`)) {
      continue;
    }
    assert.doesNotMatch(
      text,
      /\]\(\s*[^)\s]*https?:\/\//i,
      `${path}: runtime Markdown has an external link`,
    );
    assert.doesNotMatch(
      text,
      /\]\([^)\s]*\bdocs\//,
      `${path}: runtime Markdown links to human documentation`,
    );
  }
});

test('migration record maps old pages, removals and pending owner wording', async () => {
  const migration = prose(await readFile(resolveMigration(ROOT), 'utf8'));
  for (const item of [
    'docs/workflow.md',
    'docs/workflow-details.md',
    'docs/workflow-mermaid.md',
    'docs/project-layout.md',
    'openspec/schemas/superspec/README.md',
    'openspec/schemas/superspec/INTEGRATION.md',
    'README.md',
    'proof/README.md',
    'docs/superpowers',
    'docs/assets',
    'docs/concepts/workflow.md',
    'docs/concepts/flow.md',
    'docs/reference/layout.md',
    'docs/reference/fork.md',
    'docs/guides/installation.md',
    'docs/tutorials/first-change.md',
    'docs/contributing/authoring.md',
    'D19',
    'D28',
    'D29',
    'D30',
  ]) {
    assert.ok(migration.includes(item), `migration record is missing ${item}`);
  }
  assert.match(migration, /remov/i);
  assert.match(migration, /2\.3\.0/);
  assert.match(migration, /superspec-setup/);
  assert.doesNotMatch(migration, /preserved historical files/i);
});

test('docs/ contains only current generated documentation trees and no obsolete historical paths', async () => {
  const obsolete = [
    'docs/project-layout.md',
    'docs/workflow.md',
    'docs/workflow-details.md',
    'docs/workflow-mermaid.md',
    'docs/superpowers',
    'docs/assets',
  ];
  for (const path of obsolete) {
    assert.ok(!existsSync(join(ROOT, path)), `${path} must be removed`);
  }
  const docsRoot = join(ROOT, 'docs');
  assert.ok(existsSync(docsRoot), 'docs/ is missing');
  const allowedTrees = ['tutorials', 'guides', 'concepts', 'reference', 'contributing'];
  const top = await readdir(docsRoot, { withFileTypes: true });
  assert.deepEqual(
    top.map((entry) => entry.name).sort(),
    [...allowedTrees].sort(),
    'docs/ must contain only the five generated documentation trees',
  );
  for (const entry of top) {
    assert.ok(entry.isDirectory(), `docs/${entry.name} must be a generated tree directory`);
  }
  const actual: string[] = [];
  for (const entry of await readdir(docsRoot, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    actual.push(`docs/${relative(docsRoot, join(entry.parentPath, entry.name)).split('\\').join('/')}`);
  }
  actual.sort();
  const expected = [...state().output.files.keys()].filter((path) => path.startsWith('docs/')).sort();
  assert.deepEqual(actual, expected, 'docs/ must contain exactly the current generated outputs');
});
