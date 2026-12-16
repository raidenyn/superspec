import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  cp,
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

import { publish, main as buildMain } from '../tools/build.ts';
import { check } from '../tools/check.ts';
import { verifyCopy } from '../tools/fixture.ts';
import { analyze } from '../tools/graph.ts';
import { render, type Output } from '../tools/render.ts';
import { load } from '../tools/source.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CHANGE_NAME = 'restructure-superspec-authoring';
const ACTIVE_PROOF = join(ROOT, 'openspec/changes', CHANGE_NAME, 'proof');
const STAGED_INTEGRATION = join(ACTIVE_PROOF, 'integration');

/** The active staged README draft, else the published root README after archive. */
function resolveReadme(root: string): string {
  const active = join(root, 'openspec/changes', CHANGE_NAME, 'proof', 'README.md');
  if (existsSync(active)) {
    return active;
  }
  const published = join(root, 'README.md');
  assert.ok(existsSync(published), `no active draft or published README found under ${root}`);
  return published;
}

const README_DRAFT = resolveReadme(ROOT);

/** The staged activation draft, or the published file after cutover. */
function activationFile(relativePath: string): string {
  const staged = join(STAGED_INTEGRATION, relativePath);
  if (existsSync(staged)) {
    return staged;
  }
  const live = join(ROOT, relativePath);
  assert.ok(existsSync(live), `missing activation draft ${relativePath}`);
  return live;
}

/** Snapshot a few live checkout files so a test can prove it never touched them. */
async function liveState(): Promise<Map<string, string | undefined>> {
  const state = new Map<string, string | undefined>();
  for (const path of [
    'README.md',
    '.pre-commit-config.yaml',
    'openspec/schemas/superspec/schema.yaml',
    'openspec/config.yaml',
    'docs/guides/installation.md',
  ]) {
    const file = join(ROOT, path);
    state.set(path, existsSync(file) ? await readFile(file, 'utf8') : undefined);
  }
  return state;
}

/** Run the exported check function and capture its diagnostics. */
async function runCheck(
  root: string,
  options: { cli?: boolean } = {},
): Promise<{ code: number; diagnostics: string[] }> {
  const diagnostics: string[] = [];
  const code = await check(root, (line) => diagnostics.push(line), options);
  return { code, diagnostics };
}

/** Every regular file below `root`, keyed by slash-separated relative path. */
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

/** Assert that a failure left every file byte-for-byte unchanged. */
async function expectUnchanged(root: string, before: Map<string, string>): Promise<void> {
  const after = await snapshot(root);
  assert.deepEqual([...after.keys()], [...before.keys()], 'check added or removed files');
  for (const [path, text] of before) {
    assert.equal(after.get(path), text, `check modified ${path}`);
  }
}

/** A rendered output with the shape publish accepts, for write-boundary tests. */
function stubOutput(files: Record<string, string>): Output {
  return {
    files: new Map(Object.entries(files)),
    bodies: new Map(),
    reads: [],
    destinations: new Map(),
  };
}

/** Copy the real authored sources and the staged README into `root`. */
async function prepareSources(root: string): Promise<void> {
  await cp(join(ROOT, 'src'), join(root, 'src'), { recursive: true });
  await copyFile(README_DRAFT, join(root, 'README.md'));
}

/** Write a rendered output's files into `root`. */
async function writeOutput(root: string, output: Output): Promise<void> {
  for (const [path, text] of output.files) {
    const target = join(root, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, text);
  }
}

/** Render the project at `root` without touching the live repository. */
function renderedFor(root: string): Output {
  return render(analyze(load(root)));
}

/** A disposable clean overlay of the real sources, staged README and rendered outputs. */
async function cleanOverlay(): Promise<{ root: string; output: Output }> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-check-'));
  await prepareSources(root);
  const output = renderedFor(root);
  await writeOutput(root, output);
  return { root, output };
}

/** Run `run` against a clean disposable overlay and remove it afterwards. */
async function withCleanOverlay(
  run: (context: { root: string; output: Output }) => Promise<void>,
): Promise<void> {
  const context = await cleanOverlay();
  try {
    await run(context);
  } finally {
    await rm(context.root, { recursive: true, force: true });
  }
}

/** A valid frontmatter header and body for one authored unit. */
function unit(id: string, type: string, body: string): string {
  return `---\nid: ${id}\ntype: ${type}\n---\n\n${body}\n`;
}

/** A run of distinct whitespace-separated tokens. */
function fill(count: number, prefix = 'word'): string {
  return Array.from({ length: count }, (_, index) => `${prefix}${index}`).join(' ');
}

/** A body of physical lines, one token per line. */
function physicalLines(count: number): string {
  return Array.from({ length: count }, (_, index) => `line${index}`).join('\n');
}

const SYNTHETIC_WORKFLOW = `name: Check
version: 6
description: Workflow for static check tests.

artifacts:
  - id: one
    generates: one.md
    requires: []
    description: First step
    template: steps/one/template.md
    instruction: steps/one/instruction.md

  - id: two
    generates: two.md
    requires: [one]
    description: Second step
    template: steps/two/template.md
    instruction: steps/two/instruction.md

apply:
  requires: [one]
  tracks: tasks.md
  instruction: steps/apply/command.md
`;

/** The smallest valid project for budget failures, with rendered outputs written. */
function syntheticDefaults(): Record<string, string> {
  return {
    'src/workflow.yaml': SYNTHETIC_WORKFLOW,
    'src/steps/one/instruction.md': unit('one-instruction', 'instruction', 'Do the first thing.'),
    'src/steps/one/template.md': unit('one.md', 'template', '## One'),
    'src/steps/two/instruction.md': unit(
      'two-instruction',
      'instruction',
      'Read [the base reference](../../shared/references/base.md "required").',
    ),
    'src/steps/two/template.md': unit('two.md', 'template', '## Two'),
    'src/steps/apply/command.md': unit('apply-command', 'instruction', 'Implement one task.'),
    'src/shared/references/base.md': unit('base', 'reference', 'Base facts.'),
  };
}

/** Run `run` on a synthetic project with its matching rendered outputs on disk. */
async function withSyntheticProject(
  files: Record<string, string>,
  run: (root: string) => Promise<void>,
): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-check-budget-'));
  try {
    for (const [path, text] of Object.entries({ ...syntheticDefaults(), ...files })) {
      const target = join(root, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, text);
    }
    const output = renderedFor(root);
    await writeOutput(root, output);
    await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

/** Assert the check failed with a diagnostic matching `pattern`. */
function expectDiagnostic(diagnostics: string[], pattern: RegExp): string {
  const match = diagnostics.find((diagnostic) => pattern.test(diagnostic));
  assert.ok(
    match !== undefined,
    `no diagnostic matched ${pattern}\n${diagnostics.join('\n')}`,
  );
  return match;
}

test('passes on a clean overlay with the staged README and full schema', async () => {
  await withCleanOverlay(async ({ root, output }) => {
    const before = await snapshot(root);
    const { code, diagnostics } = await runCheck(root);

    assert.equal(code, 0, diagnostics.join('\n'));
    assert.deepEqual(diagnostics, []);
    await expectUnchanged(root, before);
    assert.deepEqual(await verifyCopy(output), []);

    const config = parse(await readFile(join(ROOT, 'openspec/config.yaml'), 'utf8')) as {
      schema?: unknown;
      lifecycle?: {
        actions?: Record<string, { instructions?: unknown }>;
        triggers?: unknown;
      };
    };
    assert.equal(config.schema, 'superspec');
    assert.equal(
      config.lifecycle?.actions?.['superspec-apply-completed']?.instructions,
      'After the last task, follow `openspec/schemas/superspec/entrypoints/apply-completed.md`.\n',
    );
    assert.deepEqual(config.lifecycle?.triggers, [
      { on: 'change.apply.completed', action: 'superspec-apply-completed', mode: 'auto' },
    ]);
  });
});

test('fast check skips CLI validation but still reports static drift', async () => {
  await withCleanOverlay(async ({ root }) => {
    const previous = process.env.PATH;
    process.env.PATH = '';
    try {
      const fast = await runCheck(root, { cli: false });
      assert.equal(fast.code, 0, fast.diagnostics.join('\n'));
      assert.deepEqual(fast.diagnostics, []);
    } finally {
      if (previous === undefined) {
        delete process.env.PATH;
      } else {
        process.env.PATH = previous;
      }
    }

    const schema = join(root, 'openspec/schemas/superspec/schema.yaml');
    await writeFile(schema, `${await readFile(schema, 'utf8')}\n# drift\n`);
    const drifted = await runCheck(root, { cli: false });
    assert.equal(drifted.code, 1);
    assert.ok(
      drifted.diagnostics.some((line) => line.includes('schema.yaml')),
      drifted.diagnostics.join('\n'),
    );
  });
});

test('resolves the active README draft and falls back to the published README when archived', async () => {
  const root = await mkdtemp(join(tmpdir(), 'superspec-check-readme-'));
  try {
    await writeFile(join(root, 'README.md'), 'published\n');
    const archived = join(
      root,
      'openspec/changes/archive/2026-12-20-' + CHANGE_NAME,
      'proof',
    );
    await mkdir(archived, { recursive: true });
    await writeFile(join(archived, 'README.md'), 'archived\n');
    assert.equal(resolveReadme(root), join(root, 'README.md'));

    const active = join(root, 'openspec/changes', CHANGE_NAME, 'proof');
    await mkdir(active, { recursive: true });
    await writeFile(join(active, 'README.md'), 'active\n');
    assert.equal(resolveReadme(root), join(active, 'README.md'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('fails a missing or over-budget root README', async () => {
  await withCleanOverlay(async ({ root }) => {
    await rm(join(root, 'README.md'));
    const before = await snapshot(root);
    const missing = await runCheck(root);
    assert.notEqual(missing.code, 0);
    expectDiagnostic(missing.diagnostics, /^README\.md: missing hand-authored README/);
    await expectUnchanged(root, before);
  });

  await withCleanOverlay(async ({ root }) => {
    await writeFile(join(root, 'README.md'), `${fill(501, 'readme')}\n`);
    const before = await snapshot(root);
    const over = await runCheck(root);
    assert.notEqual(over.code, 0);
    expectDiagnostic(
      over.diagnostics,
      /^README\.md: source-words actual 501 exceeds limit 500 \(excess 1\)/,
    );
    await expectUnchanged(root, before);
  });
});

test('fails stale, missing and orphan outputs without repairing the checkout', async () => {
  await withCleanOverlay(async ({ root }) => {
    const guide = join(root, 'docs/guides/installation.md');
    await writeFile(guide, `${await readFile(guide, 'utf8')}\nStale text.\n`);
    const before = await snapshot(root);
    const stale = await runCheck(root);
    assert.notEqual(stale.code, 0);
    expectDiagnostic(stale.diagnostics, /docs\/guides\/installation\.md: stale/);
    await expectUnchanged(root, before);
  });

  await withCleanOverlay(async ({ root }) => {
    await rm(join(root, 'openspec/schemas/superspec/schema.yaml'));
    const before = await snapshot(root);
    const missing = await runCheck(root);
    assert.notEqual(missing.code, 0);
    expectDiagnostic(
      missing.diagnostics,
      /openspec\/schemas\/superspec\/schema\.yaml: missing generated output/,
    );
    await expectUnchanged(root, before);
  });

  await withCleanOverlay(async ({ root }) => {
    const orphan = join(root, 'docs/guides/orphan.md');
    await writeFile(orphan, 'orphan\n');
    const before = await snapshot(root);
    const result = await runCheck(root);
    assert.notEqual(result.code, 0);
    expectDiagnostic(result.diagnostics, /docs\/guides\/orphan\.md: .*orphan/);
    await expectUnchanged(root, before);
  });
});

test('fails a directory where a generated file belongs instead of calling it missing', async () => {
  await withCleanOverlay(async ({ root }) => {
    const guide = join(root, 'docs/guides/installation.md');
    await rm(guide);
    await mkdir(guide);
    const result = await runCheck(root);
    assert.notEqual(result.code, 0);
    expectDiagnostic(
      result.diagnostics,
      /docs\/guides\/installation\.md: expected generated file but found a directory/,
    );
    assert.ok(
      !result.diagnostics.some((line) =>
        line.includes('docs/guides/installation.md: missing generated output'),
      ),
      'a wrong-type output was reported as merely missing',
    );
  });
});

test('fails when docs or openspec is a symbolic link in an owned output path', async () => {
  for (const top of ['docs', 'openspec']) {
    await withCleanOverlay(async ({ root }) => {
      const outside = await mkdtemp(join(tmpdir(), 'superspec-check-outside-'));
      try {
        await cp(join(root, top), join(outside, top), { recursive: true });
        await rm(join(root, top), { recursive: true, force: true });
        await symlink(join(outside, top), join(root, top));

        const before = await snapshot(outside);
        const result = await runCheck(root);
        assert.notEqual(result.code, 0, `${top} symlink passed`);
        expectDiagnostic(
          result.diagnostics,
          new RegExp(`^${top}: symbolic link in an owned output path`),
        );
        await expectUnchanged(outside, before);
        assert.throws(() => buildMain([], root), /symbolic link/);
        await expectUnchanged(outside, before);
      } finally {
        await rm(outside, { recursive: true, force: true });
      }
    });
  }
});

test('fails a malformed schema on disk and a copied schema OpenSpec rejects', async () => {
  await withCleanOverlay(async ({ root }) => {
    const manifest = join(root, 'openspec/schemas/superspec/schema.yaml');
    await writeFile(manifest, 'name: [broken\n');
    const before = await snapshot(root);
    const malformed = await runCheck(root);
    assert.notEqual(malformed.code, 0);
    expectDiagnostic(
      malformed.diagnostics,
      /openspec\/schemas\/superspec\/schema\.yaml: stale/,
    );
    await expectUnchanged(root, before);
  });

  const root = await mkdtemp(join(tmpdir(), 'superspec-check-schema-'));
  try {
    await prepareSources(root);
    const workflow = join(root, 'src/workflow.yaml');
    const text = await readFile(workflow, 'utf8');
    assert.ok(text.includes('- id: tasks'));
    await writeFile(workflow, text.replace('- id: tasks', '- id: task-list'));
    await writeOutput(root, renderedFor(root));
    const before = await snapshot(root);
    const result = await runCheck(root);
    assert.notEqual(result.code, 0);
    expectDiagnostic(
      result.diagnostics,
      /openspec\/schemas\/superspec\/schema\.yaml.*missing the task artifact/,
    );
    await expectUnchanged(root, before);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('fails a malformed source with its path and leaves the checkout unchanged', async () => {
  await withCleanOverlay(async ({ root }) => {
    const source = join(root, 'src/steps/design/instruction.md');
    await writeFile(source, 'missing frontmatter\n');
    const before = await snapshot(root);
    const { code, diagnostics } = await runCheck(root);
    assert.notEqual(code, 0);
    expectDiagnostic(diagnostics, /steps\/design\/instruction\.md: missing frontmatter/);
    await expectUnchanged(root, before);
  });
});

test('fails each budget with the source path, actual, limit and excess', async () => {
  const cases: Array<{
    name: string;
    files: Record<string, string>;
    pattern: RegExp;
    assertMetric: (match: string) => void;
  }> = [
    {
      name: 'body words',
      files: { 'src/steps/one/template.md': unit('one.md', 'template', fill(501)) },
      pattern: /steps\/one\/template\.md.*source-words actual 501 exceeds limit 500 \(excess 1\)/,
      assertMetric: () => undefined,
    },
    {
      name: 'body lines',
      files: {
        'src/steps/one/template.md': unit('one.md', 'template', physicalLines(500)),
      },
      pattern: /steps\/one\/template\.md.*source-lines actual 500 exceeds limit 499 \(excess 1\)/,
      assertMetric: () => undefined,
    },
    {
      name: 'instruction and template pair',
      files: {
        'src/steps/one/instruction.md': unit('one-instruction', 'instruction', fill(401)),
        'src/steps/one/template.md': unit('one.md', 'template', fill(400, 'part')),
      },
      pattern: /pair-words actual 801 exceeds limit 800 \(excess 1\)/,
      assertMetric: () => undefined,
    },
    {
      name: 'unit words',
      files: {
        'src/steps/one/instruction.md': unit(
          'one-instruction',
          'instruction',
          `${fill(150)}\n\n[a](../../shared/references/a.md "required") [b](../../shared/references/b.md "required") [c](../../shared/references/c.md "required")`,
        ),
        'src/steps/one/template.md': unit('one.md', 'template', '## One'),
        'src/shared/references/a.md': unit('a', 'reference', fill(480, 'alpha')),
        'src/shared/references/b.md': unit('b', 'reference', fill(480, 'beta')),
        'src/shared/references/c.md': unit('c', 'reference', fill(480, 'gamma')),
      },
      pattern: /steps\/one\/instruction\.md.*unit-words actual (\d+) exceeds limit 1500 \(excess (\d+)\)/,
      assertMetric: (match) => {
        const values = /actual (\d+) exceeds limit 1500 \(excess (\d+)\)/.exec(match);
        assert.ok(values);
        const actual = Number(values[1]);
        const excess = Number(values[2]);
        assert.ok(actual > 1500);
        assert.equal(excess, actual - 1500);
      },
    },
    {
      name: 'required hops',
      files: {
        'src/steps/two/instruction.md': unit(
          'two-instruction',
          'instruction',
          'Read [the base reference](../../shared/references/base.md "required") and [a](../../shared/references/a.md "required").',
        ),
        'src/shared/references/a.md': unit('a', 'reference', '[b](b.md "required")'),
        'src/shared/references/b.md': unit('b', 'reference', '[c](c.md "required")'),
        'src/shared/references/c.md': unit('c', 'reference', 'End.'),
      },
      pattern: /unit-hops actual 3 exceeds limit 2 \(excess 1\)/,
      assertMetric: () => undefined,
    },
  ];

  for (const entry of cases) {
    await withSyntheticProject(entry.files, async (root) => {
      const before = await snapshot(root);
      const { code, diagnostics } = await runCheck(root);
      assert.notEqual(code, 0, `${entry.name} passed`);
      const match = expectDiagnostic(diagnostics, entry.pattern);
      entry.assertMetric(match);
      await expectUnchanged(root, before);
    });
  }

  await withSyntheticProject(
    { 'src/steps/one/template.md': unit('one.md', 'template', fill(501)) },
    async (root) => {
      const { diagnostics } = await runCheck(root);
      expectDiagnostic(
        diagnostics,
        /rendered-words actual 501 exceeds limit 500 \(excess 1\)/,
      );
    },
  );

  await withSyntheticProject(
    { 'src/steps/one/template.md': unit('one.md', 'template', physicalLines(500)) },
    async (root) => {
      const { diagnostics } = await runCheck(root);
      expectDiagnostic(
        diagnostics,
        /rendered-lines actual 500 exceeds limit 499 \(excess 1\)/,
      );
    },
  );
});

test('check runs with only node and openspec on the PATH, without agents or search tools', async () => {
  const context = await cleanOverlay();
  const bin = await mkdtemp(join(tmpdir(), 'superspec-check-bin-'));
  const realOpenspec = execFileSync('sh', ['-c', 'command -v openspec'], {
    encoding: 'utf8',
  }).trim();
  const previousPath = process.env.PATH;
  try {
    await symlink(process.execPath, join(bin, 'node'));
    await symlink(realOpenspec, join(bin, 'openspec'));
    process.env.PATH = bin;
    const { code, diagnostics } = await runCheck(context.root);
    assert.equal(code, 0, diagnostics.join('\n'));
  } finally {
    process.env.PATH = previousPath;
    await rm(bin, { recursive: true, force: true });
    await rm(context.root, { recursive: true, force: true });
  }
});

test('rebuilding removes a stale guide and preserves hand-authored files outside reserved trees', async () => {
  await withCleanOverlay(async ({ root }) => {
    const stale = join(root, 'docs/guides/deleted-guide.md');
    await writeFile(stale, 'obsolete generated guide\n');
    for (const [path, text] of [
      ['docs/notes.md', 'hand-authored notes\n'],
      ['docs/workflow.md', 'legacy redirect\n'],
      ['docs/assets/logo.txt', 'asset\n'],
      ['docs/superpowers/plans/old.md', 'historical plan\n'],
    ] as const) {
      const target = join(root, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, text);
    }

    const before = await snapshot(root);
    const failed = await runCheck(root);
    assert.notEqual(failed.code, 0);
    expectDiagnostic(failed.diagnostics, /docs\/guides\/deleted-guide\.md: .*orphan/);
    await expectUnchanged(root, before);

    const output: string[] = [];
    const originalWrite = process.stdout.write;
    process.stdout.write = ((chunk: string | Uint8Array) => {
      output.push(typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8'));
      return true;
    }) as typeof process.stdout.write;
    let written: string[];
    try {
      written = buildMain([], root);
    } finally {
      process.stdout.write = originalWrite;
    }
    assert.ok(written.includes('docs/guides/installation.md'));
    assert.match(output.join(''), /Removed docs\/guides\/deleted-guide\.md/);
    assert.ok(!existsSync(stale), 'rebuild did not remove the stale guide');
    assert.equal(await readFile(join(root, 'docs/notes.md'), 'utf8'), 'hand-authored notes\n');
    assert.equal(await readFile(join(root, 'docs/workflow.md'), 'utf8'), 'legacy redirect\n');
    assert.equal(await readFile(join(root, 'docs/assets/logo.txt'), 'utf8'), 'asset\n');
    assert.equal(
      await readFile(join(root, 'docs/superpowers/plans/old.md'), 'utf8'),
      'historical plan\n',
    );

    const clean = await runCheck(root);
    assert.equal(clean.code, 0, clean.diagnostics.join('\n'));
  });
});

test('rebuild refuses to traverse or remove a symbolic link in an owned tree', async () => {
  const root = await mkdtemp(join(tmpdir(), 'superspec-check-link-'));
  const outside = await mkdtemp(join(tmpdir(), 'superspec-check-outside-'));
  try {
    await mkdir(join(root, 'docs/guides'), { recursive: true });
    await writeFile(join(outside, 'target.md'), 'outside\n');
    await symlink(join(outside, 'target.md'), join(root, 'docs/guides/stale.md'));

    assert.throws(
      () => publish(stubOutput({ 'docs/guides/page.md': 'page\n' }), root),
      /symbolic link/,
    );
    assert.equal(await readFile(join(outside, 'target.md'), 'utf8'), 'outside\n');
    assert.ok(!existsSync(join(root, 'docs/guides/page.md')));
    assert.ok(existsSync(join(root, 'docs/guides/stale.md')));
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test('stages valid pre-commit, PR CI and agent verification activation drafts', async () => {
  const precommit = parse(
    await readFile(activationFile('.pre-commit-config.yaml'), 'utf8'),
  ) as {
    fail_fast: boolean;
    default_stages: string[];
    repos: Array<{
      repo: string;
      rev?: string;
      hooks: Array<Record<string, unknown>>;
    }>;
  };
  assert.equal(precommit.fail_fast, false);
  assert.deepEqual(precommit.default_stages, ['pre-commit', 'pre-push']);
  const existing = precommit.repos.find((repo) =>
    repo.repo.includes('pre-commit/pre-commit-hooks'),
  );
  assert.ok(existing);
  assert.equal(existing.rev, 'v6.0.0');
  for (const id of [
    'check-case-conflict',
    'check-illegal-windows-names',
    'check-merge-conflict',
    'trailing-whitespace',
    'mixed-line-ending',
    'end-of-file-fixer',
  ]) {
    assert.ok(existing.hooks.some((hook) => hook.id === id), `missing existing hook ${id}`);
  }
  const local = precommit.repos.find((repo) => repo.repo === 'local');
  assert.ok(local);
  const authoring = local.hooks.find((hook) => hook.id === 'authoring-check');
  assert.ok(authoring);
  assert.equal(authoring.entry, 'pnpm check');
  assert.equal(authoring.language, 'system');
  assert.equal(authoring.pass_filenames, false);
  assert.equal(authoring.always_run, true);

  const workflow = parse(
    await readFile(activationFile('.github/workflows/authoring.yml'), 'utf8'),
  ) as {
    on?: { pull_request?: unknown };
    jobs?: Record<
      string,
      {
        name?: string;
        steps?: Array<{ uses?: string; with?: Record<string, unknown>; run?: string }>;
      }
    >;
  };
  assert.ok(workflow.on?.pull_request !== undefined, 'workflow does not run on pull_request');
  const job = workflow.jobs?.['authoring-check'];
  assert.ok(job, 'missing authoring-check job');
  assert.equal(job.name, 'authoring-check');
  const steps = job.steps ?? [];
  const setupNode = steps.find((step) => step.uses?.startsWith('actions/setup-node@'));
  assert.equal(String(setupNode?.with?.['node-version']), '26');
  const setupPnpm = steps.find((step) => step.uses?.startsWith('pnpm/action-setup@'));
  assert.equal(String(setupPnpm?.with?.version), '12.18.0');
  const commands = steps.map((step) => step.run ?? '').join('\n');
  assert.match(commands, /pnpm install --frozen-lockfile/);
  assert.match(commands, /@fission-ai\/openspec@2\.3\.0/);
  assert.match(commands, /pnpm check:full/);
  assert.doesNotMatch(commands, /pnpm check\s*$/m);

  const agents = await readFile(activationFile('AGENTS.md'), 'utf8');
  assert.match(agents, /pnpm check/);
  assert.match(agents, /pnpm check:full/);
  assert.match(agents, /no\s+suppressions/i);
  assert.match(agents, /edit .*src/i);
  assert.match(agents, /do not edit .*generated/i);
  assert.match(agents, /repo-search/i);
  assert.match(agents, /docs\/contributing\/authoring\.md/);
});

test('overlays candidate outputs, README and activation drafts in a disposable checkout', async () => {
  const root = await mkdtemp(join(tmpdir(), 'superspec-check-overlay-'));
  try {
    assert.notEqual(await realpath(root), await realpath(ROOT));
    await prepareSources(root);
    await writeOutput(root, renderedFor(root));

    for (const relativePath of [
      '.pre-commit-config.yaml',
      '.github/workflows/authoring.yml',
      'AGENTS.md',
    ]) {
      const target = join(root, relativePath);
      await mkdir(dirname(target), { recursive: true });
      await copyFile(activationFile(relativePath), target);
    }
    for (const [path, text] of [
      ['docs/notes.md', 'hand-authored notes\n'],
      ['docs/assets/logo.txt', 'asset\n'],
      ['docs/superpowers/plans/old.md', 'historical plan\n'],
    ] as const) {
      const target = join(root, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, text);
    }

    const liveBefore = await liveState();
    const before = await snapshot(root);
    const { code, diagnostics } = await runCheck(root);
    assert.equal(code, 0, diagnostics.join('\n'));
    assert.deepEqual(diagnostics, []);
    await expectUnchanged(root, before);
    assert.equal(
      await readFile(join(root, 'README.md'), 'utf8'),
      await readFile(README_DRAFT, 'utf8'),
    );
    assert.equal(
      await readFile(join(root, '.github/workflows/authoring.yml'), 'utf8'),
      await readFile(activationFile('.github/workflows/authoring.yml'), 'utf8'),
    );
    assert.deepEqual(await liveState(), liveBefore);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
