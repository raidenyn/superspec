import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';

import { verifyCopy } from '../tools/fixture.ts';
import { analyze } from '../tools/graph.ts';
import { render, type Output } from '../tools/render.ts';
import { load } from '../tools/source.ts';

const FIXTURE = fileURLToPath(new URL('./fixtures/consumer', import.meta.url));
const MANIFEST = 'openspec/schemas/superspec/schema.yaml';
const APPLY_TEMPLATE = 'openspec/schemas/superspec/templates/apply.md';
const TASKS_TEMPLATE = 'openspec/schemas/superspec/templates/tasks.md';
/** A template copied to openspec/changes/sample/<artifact>.md reaches the manifest here. */
const COPIED_DESTINATION = '../../schemas/superspec/schema.yaml';
const ENTRYPOINT = 'openspec/schemas/superspec/entrypoints/reviewer-selection.md';
const HOST_RECIPE = 'openspec/schemas/superspec/references/opencode.md';

/** Render the consumer fixture without touching the repository. */
function rendered(): Output {
  return render(analyze(load(FIXTURE)));
}

/** A shallow copy of an output whose maps can be mutated by a test. */
function cloneOutput(output: Output): Output {
  return {
    files: new Map(output.files),
    bodies: new Map(output.bodies),
    reads: [...output.reads],
    destinations: new Map(output.destinations),
  };
}

/** Replace exact text in one rendered file, failing if the fixture drifted. */
function editFile(output: Output, path: string, search: string, replacement: string): Output {
  return mapFile(output, path, (text) => {
    assert.ok(text.includes(search), `fixture edit did not match in ${path}: ${search}`);
    return text.replace(search, replacement);
  });
}

/** Rewrite one rendered file with a caller-supplied transformation. */
function mapFile(output: Output, path: string, mutate: (text: string) => string): Output {
  const copy = cloneOutput(output);
  const text = copy.files.get(path);
  assert.ok(text !== undefined, `missing rendered file ${path}`);
  copy.files.set(path, mutate(text));
  return copy;
}

/** Rewrite one rendered unit body with a caller-supplied transformation. */
function mapBody(output: Output, id: string, mutate: (text: string) => string): Output {
  const copy = cloneOutput(output);
  const text = copy.bodies.get(id);
  assert.ok(text !== undefined, `missing rendered body ${id}`);
  copy.bodies.set(id, mutate(text));
  return copy;
}

/** Edit the generated manifest through its parsed YAML document. */
function editManifest(output: Output, edit: (document: ManifestDocument) => void): Output {
  const copy = cloneOutput(output);
  const text = copy.files.get(MANIFEST);
  assert.ok(text !== undefined, `missing rendered file ${MANIFEST}`);
  const document = parse(text, { uniqueKeys: true }) as ManifestDocument;
  edit(document);
  copy.files.set(MANIFEST, stringify(document, { lineWidth: 0, blockQuote: 'literal' }));
  return copy;
}

type ManifestArtifact = {
  id?: string;
  generates?: string;
  template?: string;
  instruction?: string;
  requires?: string[];
};

type ManifestDocument = {
  artifacts?: ManifestArtifact[];
  apply?: { instruction?: string };
};

/** Every file below `root`, keyed by slash-separated relative path. */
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

/** Snapshot the in-memory output so non-mutation can be asserted. */
function snapshotOutput(output: Output) {
  return {
    files: new Map(output.files),
    bodies: new Map(output.bodies),
    destinations: new Map(output.destinations),
    reads: output.reads.map((edge) => ({ ...edge })),
  };
}

/** The apply receipt artifact from an edited manifest. */
function applyArtifact(output: Output): ManifestArtifact {
  const text = output.files.get(MANIFEST);
  assert.ok(text !== undefined);
  const document = parse(text, { uniqueKeys: true }) as ManifestDocument;
  const artifact = document.artifacts?.find((candidate) => candidate.id === 'apply');
  assert.ok(artifact, 'missing apply artifact');
  return artifact;
}

/** Assert that one diagnostic names both the source and the target. */
function named(diagnostics: string[], source: string, target: RegExp): string {
  const match = diagnostics.find(
    (diagnostic) => diagnostic.includes(source) && target.test(diagnostic),
  );
  assert.ok(
    match !== undefined,
    `no diagnostic named ${source} and matched ${target}\n${diagnostics.join('\n')}`,
  );
  return match;
}

test('validates a copy in an isolated offline CLI environment', async () => {
  const output = rendered();
  const files = snapshotOutput(output);
  const fixture = await snapshot(FIXTURE);

  const realCli = execFileSync('sh', ['-c', 'command -v openspec'], {
    encoding: 'utf8',
  }).trim();
  const outer = await mkdtemp(join(tmpdir(), 'superspec-cli-wrapper-'));
  const bin = join(outer, 'bin');
  const log = join(outer, 'calls.log');
  const script = join(bin, 'openspec');
  const previous = {
    path: process.env.PATH,
    log: process.env.SUPERSPEC_CLI_LOG,
    real: process.env.SUPERSPEC_REAL_OPENSPEC,
    sentinel: process.env.OPENSPEC_TEST_SENTINEL,
  };
  const originalHome = process.env.HOME;

  try {
    await mkdir(bin, { recursive: true });
    await writeFile(
      script,
      [
        '#!/bin/sh',
        '{',
        '  printf \'HOME=%s\\n\' "$HOME"',
        '  printf \'XDG_CONFIG_HOME=%s\\n\' "$XDG_CONFIG_HOME"',
        '  printf \'XDG_CACHE_HOME=%s\\n\' "$XDG_CACHE_HOME"',
        '  printf \'XDG_DATA_HOME=%s\\n\' "$XDG_DATA_HOME"',
        '  printf \'XDG_STATE_HOME=%s\\n\' "$XDG_STATE_HOME"',
        '  printf \'OPENSPEC_TELEMETRY=%s\\n\' "$OPENSPEC_TELEMETRY"',
        '  printf \'OPENSPEC_TEST_SENTINEL=%s\\n\' "$OPENSPEC_TEST_SENTINEL"',
        '  printf \'DO_NOT_TRACK=%s\\n\' "$DO_NOT_TRACK"',
        '  printf \'CI=%s\\n\' "$CI"',
        '  printf \'PWD=%s\\n\' "$PWD"',
        '} >> "$SUPERSPEC_CLI_LOG"',
        'exec "$SUPERSPEC_REAL_OPENSPEC" "$@"',
        '',
      ].join('\n'),
    );
    await chmod(script, 0o755);
    process.env.PATH = `${bin}:${previous.path ?? ''}`;
    process.env.SUPERSPEC_CLI_LOG = log;
    process.env.SUPERSPEC_REAL_OPENSPEC = realCli;
    process.env.OPENSPEC_TEST_SENTINEL = 'must-not-leak';

    const diagnostics = await verifyCopy(output);

    assert.deepEqual(diagnostics, []);
    assert.deepEqual(snapshotOutput(output), files, 'verifyCopy mutated the rendered output');
    assert.deepEqual(await snapshot(FIXTURE), fixture, 'verifyCopy mutated the fixture');

    const values = new Map<string, string>();
    for (const line of (await readFile(log, 'utf8')).split('\n')) {
      const index = line.indexOf('=');
      if (index > 0) {
        values.set(line.slice(0, index), line.slice(index + 1));
      }
    }
    assert.equal(values.get('OPENSPEC_TELEMETRY'), '0');
    assert.equal(values.get('OPENSPEC_TEST_SENTINEL'), '', 'an external OpenSpec variable leaked');
    assert.equal(values.get('DO_NOT_TRACK'), '1');
    assert.equal(values.get('CI'), '1');
    const home = values.get('HOME');
    assert.ok(home, 'the CLI did not receive an isolated HOME');
    assert.notEqual(home, originalHome, 'the CLI inherited the developer HOME');
    for (const key of [
      'XDG_CONFIG_HOME',
      'XDG_CACHE_HOME',
      'XDG_DATA_HOME',
      'XDG_STATE_HOME',
    ]) {
      const value = values.get(key);
      assert.ok(value, `the CLI did not receive ${key}`);
      assert.ok(
        value.startsWith(`${dirname(home)}/`),
        `${key} was not isolated inside the fixture: ${value}`,
      );
    }
    assert.match(values.get('PWD') ?? '', /superspec-fixture-/);
  } finally {
    if (previous.path === undefined) {
      delete process.env.PATH;
    } else {
      process.env.PATH = previous.path;
    }
    if (previous.log === undefined) {
      delete process.env.SUPERSPEC_CLI_LOG;
    } else {
      process.env.SUPERSPEC_CLI_LOG = previous.log;
    }
    if (previous.real === undefined) {
      delete process.env.SUPERSPEC_REAL_OPENSPEC;
    } else {
      process.env.SUPERSPEC_REAL_OPENSPEC = previous.real;
    }
    if (previous.sentinel === undefined) {
      delete process.env.OPENSPEC_TEST_SENTINEL;
    } else {
      process.env.OPENSPEC_TEST_SENTINEL = previous.sentinel;
    }
    await rm(outer, { recursive: true, force: true });
  }
});

test('verifyCopy skips only the CLI stage when cli is false', async () => {
  const output = rendered();
  const previous = process.env.PATH;
  process.env.PATH = '';
  try {
    assert.deepEqual(await verifyCopy(output, { cli: false }), []);
  } finally {
    if (previous === undefined) {
      delete process.env.PATH;
    } else {
      process.env.PATH = previous;
    }
  }

  const broken = editFile(output, ENTRYPOINT, '#read-only', '#missing-anchor');
  assert.ok((await verifyCopy(broken, { cli: false })).length > 0);
});

test('names the source and missing anchor of a broken link', async () => {
  const output = editFile(rendered(), ENTRYPOINT, '#read-only', '#missing-anchor');

  const diagnostics = await verifyCopy(output);

  named(diagnostics, ENTRYPOINT, /#missing-anchor/);
  named(diagnostics, ENTRYPOINT, /references\/opencode\.md/);
});

test('names the source and missing target of a broken host recipe link', async () => {
  const output = editFile(
    rendered(),
    ENTRYPOINT,
    '../references/opencode.md',
    '../references/missing.md',
  );

  const diagnostics = await verifyCopy(output);

  named(diagnostics, ENTRYPOINT, /references\/missing\.md/);
});

test('names the manifest instruction and missing anchor of a repository-root link', async () => {
  const output = editManifest(rendered(), (document) => {
    const tasks = document.artifacts?.find((artifact) => artifact.id === 'tasks');
    assert.ok(tasks?.instruction);
    tasks.instruction = tasks.instruction.replace('#read-only', '#missing-anchor');
  });

  const diagnostics = await verifyCopy(output);

  named(diagnostics, `${MANIFEST} artifacts[id=tasks].instruction`, /#missing-anchor/);
  named(diagnostics, `${MANIFEST} artifacts[id=tasks].instruction`, /references\/opencode\.md/);
});

/** Apply the same edit to the tasks template file and its rendered body. */
function mutateTasksTemplate(output: Output, mutate: (text: string) => string): Output {
  return mapBody(mapFile(output, TASKS_TEMPLATE, mutate), 'tasks.md', mutate);
}

/** Swap the receipt and apply command keys in the plain-text fallback line. */
function swapFallbackKeys(text: string): string {
  return text
    .replace('`artifacts[id=apply].instruction`', '`__swap__`')
    .replace('`apply:`', '`artifacts[id=apply].instruction`')
    .replace('`__swap__`', '`apply:`');
}

test('fails swapped receipt and command keys in the post-tick plain-text fallback', async () => {
  const output = mutateTasksTemplate(rendered(), swapFallbackKeys);

  const diagnostics = await verifyCopy(output);

  named(diagnostics, TASKS_TEMPLATE, /post-tick fallback receipt role is missing/);
  named(diagnostics, TASKS_TEMPLATE, /post-tick fallback command role is missing/);
});

test('fails a clickable or manifest-less post-tick plain-text fallback', async () => {
  const clickable = mutateTasksTemplate(rendered(), (text) =>
    text.replace(
      '`apply:` block of `openspec/schemas/superspec/schema.yaml`',
      '[`apply:` block](openspec/schemas/superspec/schema.yaml)',
    ),
  );
  named(
    await verifyCopy(clickable),
    TASKS_TEMPLATE,
    /post-tick fallback must be plain text, not a Markdown link/,
  );

  const missing = mutateTasksTemplate(rendered(), (text) =>
    text.replaceAll(MANIFEST, 'openspec/schemas/superspec/other.yaml'),
  );
  named(
    await verifyCopy(missing),
    TASKS_TEMPLATE,
    /post-tick fallback is missing the exact manifest path/,
  );
});

test('requires the lifecycle target and well-formed live fallback clauses', async () => {
  const APPLY_COMPLETED = 'openspec/schemas/superspec/entrypoints/apply-completed.md';

  const missingTarget = cloneOutput(rendered());
  missingTarget.files.delete(APPLY_COMPLETED);
  named(
    await verifyCopy(missingTarget),
    APPLY_COMPLETED,
    /lifecycle target apply-completed\.md is missing/,
  );

  const noopTarget = mapFile(rendered(), APPLY_COMPLETED, () => 'Do nothing.\n');
  named(
    await verifyCopy(noopTarget),
    APPLY_COMPLETED,
    /lifecycle target does not carry apply-completion instructions/,
  );

  const relativePath = mutateTasksTemplate(rendered(), (text) =>
    text.replace(
      '`openspec/schemas/superspec/entrypoints/apply-completed.md`',
      '`../../../../openspec/schemas/superspec/entrypoints/apply-completed.md`',
    ),
  );
  named(
    await verifyCopy(relativePath),
    TASKS_TEMPLATE,
    /post-tick fallback must use repository-root paths, not relative paths/,
  );

  const noBackticks = mutateTasksTemplate(rendered(), (text) =>
    text.replace(
      '`openspec/schemas/superspec/entrypoints/apply-completed.md`',
      'openspec/schemas/superspec/entrypoints/apply-completed.md',
    ),
  );
  named(
    await verifyCopy(noBackticks),
    TASKS_TEMPLATE,
    /missing the exact lifecycle target .* inside backticks/,
  );

  const referenceStyle = mutateTasksTemplate(rendered(), (text) =>
    text.replace(
      '`openspec/schemas/superspec/entrypoints/apply-completed.md`',
      '[apply-completed][target]',
    ),
  );
  named(
    await verifyCopy(referenceStyle),
    TASKS_TEMPLATE,
    /post-tick fallback must not use a reference-style link/,
  );

  const missingLifecycle = mutateTasksTemplate(rendered(), (text) =>
    text.replace(
      'when the apply-completed lifecycle action for `openspec/schemas/superspec/entrypoints/apply-completed.md` is configured, follow it; ',
      '',
    ),
  );
  named(
    await verifyCopy(missingLifecycle),
    TASKS_TEMPLATE,
    /post-tick fallback is missing the apply-completed lifecycle clause/,
  );

  const negativeReceipt = mutateTasksTemplate(rendered(), (text) =>
    text.replace('write the receipt', 'Never write the receipt'),
  );
  named(
    await verifyCopy(negativeReceipt),
    TASKS_TEMPLATE,
    /post-tick fallback must tell the agent to write the receipt, not negate it/,
  );
});

test('fails a missing apply receipt template path', async () => {
  const output = editManifest(rendered(), (document) => {
    const apply = document.artifacts?.find((artifact) => artifact.id === 'apply');
    assert.ok(apply);
    apply.template = 'missing.md';
  });

  const diagnostics = await verifyCopy(output);

  named(diagnostics, `${MANIFEST} artifacts[id=apply].template`, /templates\/missing\.md/);
});

test('validates the template actually bound to the tasks artifact', async () => {
  const output = editManifest(rendered(), (document) => {
    const tasks = document.artifacts?.find((artifact) => artifact.id === 'tasks');
    assert.ok(tasks);
    tasks.template = 'plan.md';
  });

  const diagnostics = await verifyCopy(output);

  named(
    diagnostics,
    'openspec/schemas/superspec/templates/plan.md',
    /expected one plain-text post-tick closing line/,
  );
});

test('fails a verify handoff that points at the receipt instead of the command', async () => {
  const output = editManifest(rendered(), (document) => {
    const verify = document.artifacts?.find((artifact) => artifact.id === 'verify');
    assert.ok(verify?.instruction);
    verify.instruction = verify.instruction.replace(
      /"apply:"/,
      '"artifacts[id=apply].instruction"',
    );
  });

  const diagnostics = await verifyCopy(output);

  named(
    diagnostics,
    `${MANIFEST} artifacts[id=verify].instruction`,
    /command handoff "the apply block" targets "artifacts\[id=apply\]\.instruction"/,
  );
});

test('requires a genuine command-role verify handoff, not a receipt label', async () => {
  const output = editManifest(rendered(), (document) => {
    const verify = document.artifacts?.find((artifact) => artifact.id === 'verify');
    assert.ok(verify);
    verify.instruction =
      'Write the [receipt](openspec/schemas/superspec/schema.yaml "apply:").\n';
  });

  const diagnostics = await verifyCopy(output);

  named(
    diagnostics,
    `${MANIFEST} artifacts[id=verify].instruction`,
    /command handoff is missing/,
  );
  named(
    diagnostics,
    `${MANIFEST} artifacts[id=verify].instruction`,
    /receipt handoff "receipt" targets "apply:"/,
  );
});

test('requires the verify artifact instead of folding it into finalize', async () => {
  const output = editManifest(rendered(), (document) => {
    assert.ok(document.artifacts);
    document.artifacts = document.artifacts.filter((artifact) => artifact.id !== 'verify');
    const finalize = document.artifacts.find((artifact) => artifact.id === 'finalize');
    assert.ok(finalize);
    finalize.requires = ['apply'];
  });

  const diagnostics = await verifyCopy(output);

  named(diagnostics, `${MANIFEST} artifacts[id=verify]`, /missing the verify artifact/);
});

test('rejects an external host recipe in a runtime schema file', async () => {
  const output = editFile(
    rendered(),
    ENTRYPOINT,
    '../references/opencode.md#read-only',
    'https://example.invalid/docs.md#read-only',
  );

  const diagnostics = await verifyCopy(output);

  named(diagnostics, ENTRYPOINT, /example\.invalid/);
});

test('rejects an external host recipe in a manifest instruction', async () => {
  const output = editManifest(rendered(), (document) => {
    const tasks = document.artifacts?.find((artifact) => artifact.id === 'tasks');
    assert.ok(tasks?.instruction);
    tasks.instruction = tasks.instruction.replace(
      'openspec/schemas/superspec/references/opencode.md#read-only',
      'https://example.invalid/docs.md#read-only',
    );
  });

  const diagnostics = await verifyCopy(output);

  named(diagnostics, `${MANIFEST} artifacts[id=tasks].instruction`, /example\.invalid/);
});

test('rejects an anchor on a manifest handoff', async () => {
  const output = editFile(
    rendered(),
    APPLY_TEMPLATE,
    `${COPIED_DESTINATION} "apply:"`,
    `${COPIED_DESTINATION}#missing "apply:"`,
  );

  const diagnostics = await verifyCopy(output);

  named(diagnostics, APPLY_TEMPLATE, /#missing/);
});

test('rejects a post-tick fallback that uses a copied-change relative manifest path', async () => {
  const output = mutateTasksTemplate(rendered(), (text) =>
    text.replaceAll(MANIFEST, COPIED_DESTINATION),
  );

  const diagnostics = await verifyCopy(output);

  named(diagnostics, TASKS_TEMPLATE, /post-tick fallback is missing the exact manifest path/);
});

test('names the source and missing key of a broken apply handoff', async () => {
  const output = editFile(rendered(), APPLY_TEMPLATE, '"apply:"', '"apply-command:"');

  const diagnostics = await verifyCopy(output);

  named(diagnostics, APPLY_TEMPLATE, /apply-command:/);
  named(diagnostics, APPLY_TEMPLATE, /schema\.yaml/);
});

test('fails a corrupted receipt instruction while the command stays valid', async () => {
  const output = editManifest(rendered(), (document) => {
    const apply = document.artifacts?.find((artifact) => artifact.id === 'apply');
    assert.ok(apply);
    apply.instruction = 'Corrupted receipt.\n';
  });

  const diagnostics = await verifyCopy(output);
  const joined = diagnostics.join('\n');

  assert.match(joined, /artifacts\[id=apply\]: receipt instruction differs from unit "apply-instruction"/);
  assert.doesNotMatch(joined, /apply: implementation command differs/);
  assert.doesNotMatch(joined, /openspec instructions apply .*implementation instruction differs/);
});

test('fails a corrupted command instruction while the receipt stays valid', async () => {
  const output = editManifest(rendered(), (document) => {
    assert.ok(document.apply);
    document.apply.instruction = 'Corrupted command.\n';
  });

  const diagnostics = await verifyCopy(output);
  const joined = diagnostics.join('\n');

  assert.match(joined, /apply: implementation command differs from unit "apply-command"/);
  assert.doesNotMatch(joined, /artifacts\[id=apply\]: receipt instruction differs/);
});

test('fails a corrupted apply receipt template while both instructions stay valid', async () => {
  const output = editFile(rendered(), APPLY_TEMPLATE, '**Iteration**', '**Changed iteration**');

  const diagnostics = await verifyCopy(output);
  const joined = diagnostics.join('\n');

  assert.match(
    joined,
    /openspec\/schemas\/superspec\/templates\/apply\.md: template content differs from unit "apply\.md"/,
  );
  assert.doesNotMatch(joined, /receipt instruction differs/);
  assert.doesNotMatch(joined, /implementation command differs/);
});

test('fails a changed apply generates value while both instructions stay valid', async () => {
  const output = editManifest(rendered(), (document) => {
    const apply = document.artifacts?.find((artifact) => artifact.id === 'apply');
    assert.ok(apply);
    apply.generates = 'apply-receipt.md';
  });

  const diagnostics = await verifyCopy(output);

  assert.match(
    diagnostics.join('\n'),
    /artifacts\[id=apply\]\.generates: expected "apply\.md", found "apply-receipt\.md"/,
  );
});

test('requires the exact top-level apply key after every task is ticked', async () => {
  const output = editManifest(rendered(), (document) => {
    delete document.apply;
  });

  const diagnostics = await verifyCopy(output);

  named(diagnostics, MANIFEST, /apply: missing top-level "apply" mapping/);
});

test('keeps receipt and command surfaces independently checkable', async () => {
  const output = rendered();
  const apply = applyArtifact(output);

  assert.equal(apply.generates, 'apply.md');
  assert.equal(apply.template, 'apply.md');
  assert.notEqual(apply.instruction, (parse(output.files.get(MANIFEST) ?? '') as ManifestDocument).apply?.instruction);
  assert.ok(output.files.has(HOST_RECIPE), 'the fixture emits no host recipe');
});
