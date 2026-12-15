import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

import { analyze } from '../tools/graph.ts';
import { load } from '../tools/source.ts';
import { publish, main } from '../tools/build.ts';
import { render, type Output } from '../tools/render.ts';

const FIXTURE = fileURLToPath(new URL('./fixtures/render', import.meta.url));
const BUILD = fileURLToPath(new URL('../tools/build.ts', import.meta.url));
const MANIFEST = 'openspec/schemas/superspec/schema.yaml';

/** Render a project root without touching the repository. */
function rendered(root = FIXTURE): Output {
  return render(analyze(load(root)));
}

/** Read an emitted file, failing with its path when it is absent. */
function emitted(output: Output, path: string): string {
  const text = output.files.get(path);
  assert.ok(text !== undefined, `missing emitted file ${path}`);
  return text;
}

/** Parse the generated manifest. */
function manifest(output: Output): Record<string, unknown> {
  return parse(emitted(output, MANIFEST)) as Record<string, unknown>;
}

/** Every file under `root`, keyed by its slash-separated relative path. */
async function snapshot(root: string): Promise<Map<string, string>> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const files = new Map<string, string>();
  for (const entry of entries) {
    if (!entry.isFile()) {
      continue;
    }
    const path = relative(root, join(entry.parentPath, entry.name)).split(sep).join('/');
    files.set(path, await readFile(join(entry.parentPath, entry.name), 'utf8'));
  }
  return new Map([...files].sort(([left], [right]) => left.localeCompare(right)));
}

/** Run `mutate` against a disposable copy of the render fixture. */
async function withCopy(mutate: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-render-'));
  await cp(FIXTURE, root, { recursive: true });
  try {
    await mutate(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

/** Replace `pattern` in a fixture file, failing if the fixture drifted. */
async function edit(file: string, pattern: string, replacement: string): Promise<void> {
  const before = await readFile(file, 'utf8');
  assert.ok(before.includes(pattern), `fixture edit did not match in ${file}`);
  await writeFile(file, before.replace(pattern, replacement));
}

test('renders the same included anchor for CLI and standalone delivery', () => {
  const output = rendered();
  const artifacts = manifest(output).artifacts as Array<Record<string, unknown>>;
  const brainstorm = String(artifacts[0]?.instruction);
  assert.match(
    brainstorm,
    /If the step has a review guard, \[run the guard\]\(openspec\/schemas\/superspec\/references\/guard-rounds\.md#rounds\)\./,
  );
  assert.match(
    brainstorm,
    /Follow the \[review mode\]\(openspec\/schemas\/superspec\/rules\/mode\.md\)\./,
  );

  const round = emitted(output, 'openspec/schemas/superspec/procedures/round.md');
  assert.match(
    round,
    /If the step has a review guard, \[run the guard\]\(\.\.\/references\/guard-rounds\.md#rounds\)\./,
  );

  const entry = emitted(output, 'openspec/schemas/superspec/entrypoints/reviewer-selection.md');
  assert.match(
    entry,
    /If a review is interrupted, \[resume the guard rounds\]\(\.\.\/references\/guard-rounds\.md#rounds\)\./,
  );

  for (const [path, text] of output.files) {
    assert.doesNotMatch(text, /"(?:required|conditional)"/, `${path} kept an execution title`);
  }

  const effective = output.reads.filter(
    (edge) => edge.to === 'guard-rounds' && edge.kind === 'conditional',
  );
  assert.ok(
    effective.some((edge) => edge.from === 'brainstorm-instruction'),
    'the CLI instruction did not record its expanded conditional read',
  );
  assert.ok(
    effective.some((edge) => edge.from === 'review-round'),
    'the standalone procedure did not record its expanded conditional read',
  );
  for (const edge of effective) {
    assert.equal(edge.origin, 'shared/procedures/step-entry.md');
  }
});

test('strips frontmatter, directives and execution titles', () => {
  const output = rendered();

  for (const [path, text] of output.files) {
    assert.doesNotMatch(text, /^\s*---\s*$/m, `${path} kept a frontmatter fence`);
    assert.doesNotMatch(text, /\{\{\s*include\b/, `${path} kept an include directive`);
    if (path !== MANIFEST) {
      assert.doesNotMatch(text, /^id:\s/m, `${path} kept id metadata`);
      assert.doesNotMatch(text, /^type:\s/m, `${path} kept type metadata`);
    }
  }
  assert.match(emitted(output, MANIFEST), /instruction: \|\n/);
});

test('serializes the manifest with both apply roles and the artifact graph', () => {
  const output = rendered();
  const document = manifest(output);

  assert.equal(document.name, 'SuperSpec');
  assert.equal(document.version, 6);
  assert.match(String(document.description), /Fixture workflow for the render tests/);

  const artifacts = document.artifacts as Array<Record<string, unknown>>;
  assert.deepEqual(
    artifacts.map((artifact) => artifact.id),
    ['brainstorm', 'specs', 'apply'],
  );
  assert.deepEqual(
    artifacts.map((artifact) => artifact.generates),
    ['brainstorm.md', 'specs/**/*.md', 'apply.md'],
  );
  assert.deepEqual(
    artifacts.map((artifact) => artifact.requires),
    [[], ['brainstorm'], ['specs']],
  );
  assert.deepEqual(
    artifacts.map((artifact) => artifact.template),
    ['brainstorm.md', 'spec.md', 'apply.md'],
  );
  assert.equal(artifacts[0]?.description, 'Collaborative design exploration');

  const apply = document.apply as Record<string, unknown>;
  assert.deepEqual(apply.requires, ['specs']);
  assert.equal(apply.tracks, 'tasks.md');

  const receipt = String(artifacts[2]?.instruction);
  const command = String(apply.instruction);
  assert.notEqual(receipt, command);
  assert.match(receipt, /implementation receipt/i);
  assert.match(command, /isolated worktree/);
  assert.match(command, /Ask the owner only for the decisions the repository policy leaves open\./);
  assert.equal(receipt, output.bodies.get('apply-instruction'));
  assert.equal(command, output.bodies.get('apply-command'));
  assert.equal(
    String(artifacts[1]?.instruction),
    output.bodies.get('specs-instruction'),
  );
});

test('renders handoff destinations as manifest keys, commands and entry paths', () => {
  const output = rendered();
  const applyTemplate = emitted(output, 'openspec/schemas/superspec/templates/apply.md');

  assert.match(applyTemplate, /\[resume\]\(\.\.\/schema\.yaml "apply:"\)/);
  assert.match(
    applyTemplate,
    /\[receipt\]\(\.\.\/schema\.yaml "artifacts\[id=apply\]\.instruction"\)/,
  );

  const brainstormTemplate = emitted(output, 'openspec/schemas/superspec/templates/brainstorm.md');
  assert.match(
    brainstormTemplate,
    /Run the specs step \(`openspec instructions specs`\) next\./,
  );

  const specs = String((manifest(output).artifacts as Array<Record<string, unknown>>)[1]?.instruction);
  assert.match(
    specs,
    /Then open \[reviewer selection\]\(openspec\/schemas\/superspec\/entrypoints\/reviewer-selection\.md\)\./,
  );
  assert.match(specs, /Read \[the round procedure\]\(openspec\/schemas\/superspec\/procedures\/round\.md\)\./);
});

test('emits reachable runtime files and omits inclusion-only sources', () => {
  const output = rendered();
  const paths = [...output.files.keys()];

  assert.ok(paths.includes('openspec/schemas/superspec/rules/mode.md'));
  assert.ok(paths.includes('openspec/schemas/superspec/procedures/round.md'));
  assert.ok(paths.includes('openspec/schemas/superspec/references/guard-rounds.md'));
  assert.ok(!paths.includes('openspec/schemas/superspec/rules/question-boundary.md'));
  assert.ok(!paths.includes('openspec/schemas/superspec/procedures/step-entry.md'));

  assert.match(
    emitted(output, 'docs/guides/authoring.md'),
    /Ask the owner only for the decisions the repository policy leaves open\./,
  );
  assert.match(
    emitted(output, MANIFEST),
    /Ask the owner only for the decisions the repository policy leaves open\./,
  );
});

test('maps templates and docs to their delivery paths', () => {
  const output = rendered();
  const paths = [...output.files.keys()];

  assert.ok(paths.includes('openspec/schemas/superspec/templates/brainstorm.md'));
  assert.ok(paths.includes('openspec/schemas/superspec/templates/spec.md'));
  assert.ok(paths.includes('openspec/schemas/superspec/templates/apply.md'));
  assert.ok(!paths.includes('openspec/schemas/superspec/templates/specs.md'));
  assert.ok(paths.includes('docs/guides/authoring.md'));
  assert.ok(paths.includes('docs/concepts/workflow.md'));

  assert.match(
    emitted(output, 'docs/guides/authoring.md'),
    /Continue with \[the workflow concepts\]\(\.\.\/concepts\/workflow\.md#gates\)\./,
  );
  assert.match(
    emitted(output, 'docs/concepts/workflow.md'),
    /Read \[the authoring guide\]\(\.\.\/guides\/authoring\.md#quotes\) for how a rule is quoted\./,
  );

  for (const path of paths) {
    assert.match(path, /^(?:openspec\/schemas\/superspec\/|docs\/)/, `${path} is not an owned output`);
    assert.ok(!path.split('/').includes('..'), `${path} escapes the repository root`);
    assert.ok(!path.includes('decision-policy'), `${path} packages a consumer input`);
  }
});

test('keeps emitted paths and links stable when a domain source moves', async () => {
  const baseline = rendered();

  await withCopy(async (root) => {
    await mkdir(join(root, 'src/review/references'), { recursive: true });
    await rename(
      join(root, 'src/shared/references/guard-rounds.md'),
      join(root, 'src/review/references/guard-rounds.md'),
    );
    await edit(
      join(root, 'src/shared/procedures/step-entry.md'),
      '../references/guard-rounds.md#rounds',
      '../../review/references/guard-rounds.md#rounds',
    );
    await edit(
      join(root, 'src/entrypoints/reviewer-selection.md'),
      '../shared/references/guard-rounds.md#rounds',
      '../review/references/guard-rounds.md#rounds',
    );

    const moved = rendered(root);
    assert.deepEqual([...moved.files.keys()], [...baseline.files.keys()]);
    for (const [path, text] of baseline.files) {
      assert.equal(moved.files.get(path), text, `${path} changed after an internal move`);
    }
  });
});

test('updates documentation quotes when the shared rule changes', async () => {
  await withCopy(async (root) => {
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only',
      'Ask the maintainer only',
    );

    const output = rendered(root);
    const guide = emitted(output, 'docs/guides/authoring.md');
    assert.match(guide, /Ask the maintainer only for the decisions/);
    assert.doesNotMatch(guide, /Ask the owner only for the decisions/);
    assert.match(emitted(output, MANIFEST), /Ask the maintainer only for the decisions/);
  });
});

test('rejects two domain units that map to the same emitted file', async () => {
  await withCopy(async (root) => {
    await writeFile(
      join(root, 'src/shared/rules/mode.md'),
      '---\nid: mode-rule-copy\ntype: rule\n---\n\nUse the fork policy when the upstream rule is silent.\n',
    );
    await edit(
      join(root, 'src/steps/apply/command.md'),
      'Implement one task',
      'Follow [the fork policy](../../shared/rules/mode.md "required").\n\nImplement one task',
    );

    assert.throws(
      () => rendered(root),
      /rules\/mode\.md.*review\/rules\/mode\.md.*shared\/rules\/mode\.md/s,
    );
  });
});

test('rejects a type violation introduced by an expanded body', () => {
  const graph = analyze(load(FIXTURE));
  const rule = graph.project.units.get('question-boundary');
  const procedure = graph.project.units.get('step-entry');
  assert.ok(rule);
  assert.ok(procedure);
  graph.edges.push({
    from: rule.id,
    to: procedure.id,
    kind: 'required',
    origin: rule.path,
    span: {
      start: { line: 1, column: rule.body.length + 1, offset: rule.body.length },
      end: { line: 1, column: rule.body.length + 1, offset: rule.body.length },
    },
    raw: '[step](../procedures/step-entry.md "required")',
  });

  assert.throws(() => render(graph), /after expansion the rule reads a procedure/);
});

test('rejects a content cycle introduced by an expanded body', () => {
  const graph = analyze(load(FIXTURE));
  const round = graph.project.units.get('review-round');
  assert.ok(round);
  graph.edges.push({
    from: round.id,
    to: round.id,
    kind: 'required',
    origin: round.path,
    span: {
      start: { line: 1, column: round.body.length + 1, offset: round.body.length },
      end: { line: 1, column: round.body.length + 1, offset: round.body.length },
    },
    raw: '[round](round.md "required")',
  });

  assert.throws(() => render(graph), /cycle after expansion: review-round -> review-round/);
});

test('refuses to stage over the project root', async () => {
  await withCopy(async (root) => {
    assert.throws(() => main(['--out', root], root), /must not contain the project root/);
    assert.ok(existsSync(join(root, 'src/workflow.yaml')));
  });
});

test('builds byte-identical clean staging twice', async () => {
  const project = await mkdtemp(join(tmpdir(), 'superspec-render-project-'));
  const first = await mkdtemp(join(tmpdir(), 'superspec-render-out-'));
  const second = await mkdtemp(join(tmpdir(), 'superspec-render-out-'));
  try {
    await cp(FIXTURE, project, { recursive: true });
    await writeFile(join(first, 'stale.md'), 'stale staging file\n');

    for (const out of [first, second]) {
      const result = spawnSync(process.execPath, [BUILD, '--out', out], {
        cwd: project,
        encoding: 'utf8',
      });
      assert.equal(result.status, 0, result.stderr);
    }

    assert.ok(!existsSync(join(first, 'stale.md')), 'staging was not cleaned');
    const left = await snapshot(first);
    const right = await snapshot(second);
    assert.ok(left.size > 0);
    assert.deepEqual([...left.keys()], [...right.keys()]);
    for (const [path, text] of left) {
      assert.equal(right.get(path), text, `${path} differs between builds`);
    }
  } finally {
    await rm(project, { recursive: true, force: true });
    await rm(first, { recursive: true, force: true });
    await rm(second, { recursive: true, force: true });
  }
});

test('publishes owned outputs only', async () => {
  const root = await mkdtemp(join(tmpdir(), 'superspec-publish-'));
  try {
    await writeFile(join(root, 'README.md'), 'hand-authored\n');
    await mkdir(join(root, 'docs/guides'), { recursive: true });
    await writeFile(join(root, 'docs/guides/unrelated.md'), 'keep me\n');

    const output = rendered();
    const written = publish(output, root);

    assert.deepEqual(written, [...output.files.keys()]);
    assert.equal(await readFile(join(root, 'README.md'), 'utf8'), 'hand-authored\n');
    assert.equal(await readFile(join(root, 'docs/guides/unrelated.md'), 'utf8'), 'keep me\n');
    for (const [path, text] of output.files) {
      assert.equal(await readFile(join(root, path), 'utf8'), text, path);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
