import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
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
  const copy = cloneOutput(output);
  const text = copy.files.get(path);
  assert.ok(text !== undefined, `missing rendered file ${path}`);
  assert.ok(text.includes(search), `fixture edit did not match in ${path}: ${search}`);
  copy.files.set(path, text.replace(search, replacement));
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

test('validates a copy of the generated schema with the real OpenSpec CLI', async () => {
  const output = rendered();
  const files = snapshotOutput(output);
  const fixture = await snapshot(FIXTURE);

  const diagnostics = await verifyCopy(output);

  assert.deepEqual(diagnostics, []);
  assert.deepEqual(snapshotOutput(output), files, 'verifyCopy mutated the rendered output');
  assert.deepEqual(await snapshot(FIXTURE), fixture, 'verifyCopy mutated the fixture');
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

test('fails a post-tick handoff that points at the receipt instead of the command', async () => {
  const output = editFile(
    rendered(),
    TASKS_TEMPLATE,
    '"apply:"',
    '"artifacts[id=apply].instruction"',
  );

  const diagnostics = await verifyCopy(output);

  named(diagnostics, TASKS_TEMPLATE, /post-tick handoff is missing/);
  named(diagnostics, TASKS_TEMPLATE, /"apply:"/);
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
