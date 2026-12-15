import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { KINDS, load, type Project } from '../tools/source.ts';

const FIXTURE = fileURLToPath(new URL('./fixtures/minimal', import.meta.url));

/** Run `mutate` against a disposable copy of the minimal fixture. */
async function withCopy(mutate: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-source-'));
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

async function expectSourceError(
  mutate: (root: string) => Promise<void>,
  pattern: RegExp,
): Promise<void> {
  await withCopy(async (root) => {
    await mutate(root);
    assert.throws(() => load(root), pattern);
  });
}

test('offers the authored kinds', () => {
  assert.deepEqual([...KINDS], [
    'instruction',
    'template',
    'rule',
    'procedure',
    'reference',
    'doc',
  ]);
});

test('loads sources synchronously', () => {
  const project: Project = load(FIXTURE);

  assert.ok(project.units instanceof Map);
  assert.equal(project.workflow.name, 'SuperSpec');
  assert.equal(project.roots.length, 10);
  assert.equal(project.readme, undefined);
});

test('snapshots the hand-authored root README at load time', async () => {
  await withCopy(async (root) => {
    await writeFile(join(root, 'README.md'), 'hand-authored overview\n');

    const project = load(root);
    assert.equal(project.readme, 'hand-authored overview\n');

    await writeFile(join(root, 'README.md'), 'changed after loading\n');
    assert.equal(project.readme, 'hand-authored overview\n');
  });
});

test('binds instructions to bodies and templates to names', () => {
  const project = load(FIXTURE);

  assert.equal(project.workflow.name, 'SuperSpec');
  assert.equal(project.workflow.version, 6);
  assert.match(project.workflow.description, /Fixture workflow/);
  assert.deepEqual(
    project.workflow.artifacts.map((artifact) => artifact.id),
    ['brainstorm', 'proposal', 'design', 'specs', 'tasks', 'plan', 'apply'],
  );

  const receipt = project.workflow.artifacts.find((artifact) => artifact.id === 'apply');
  assert.ok(receipt);
  assert.equal(receipt.generates, 'apply.md');
  assert.equal(receipt.description, 'Implementation receipt');
  assert.deepEqual(receipt.requires, ['plan']);
  assert.equal(receipt.instruction.id, 'apply-instruction');
  assert.match(receipt.instruction.body, /implementation receipt/i);
  assert.doesNotMatch(receipt.instruction.body, /^---/);
  assert.equal(receipt.template.id, 'apply.md');
  assert.equal(receipt.template.name, 'apply.md');

  assert.deepEqual(project.workflow.apply.requires, ['plan']);
  assert.equal(project.workflow.apply.tracks, 'tasks.md');
  assert.equal(project.workflow.apply.instruction.id, 'apply-command');
  assert.match(project.workflow.apply.instruction.body, /isolated worktree/);
  assert.doesNotMatch(project.workflow.apply.instruction.body, /^---/);
});

test('separates the apply receipt from the implementation command', () => {
  const project = load(FIXTURE);
  const receiptArtifact = project.workflow.artifacts.find((artifact) => artifact.id === 'apply');
  assert.ok(receiptArtifact);

  const receipt = project.units.get(receiptArtifact.instruction.id);
  const command = project.units.get(project.workflow.apply.instruction.id);
  assert.ok(receipt);
  assert.ok(command);

  assert.notEqual(receipt.id, command.id);
  assert.equal(receipt.path, 'steps/apply/instruction.md');
  assert.equal(command.path, 'steps/apply/command.md');
  assert.notEqual(receipt.path, command.path);
  assert.equal(receipt.type, 'instruction');
  assert.equal(command.type, 'instruction');
  assert.equal(receiptArtifact.generates, 'apply.md');
  assert.equal(project.workflow.apply.tracks, 'tasks.md');
  assert.ok(project.roots.includes(receipt.id));
  assert.ok(project.roots.includes(command.id));
});

test('indexes units by id with source-relative paths and frontmatter-free bodies', () => {
  const project = load(FIXTURE);

  assert.equal(project.units.size, 18);
  for (const unit of project.units.values()) {
    assert.equal(project.units.get(unit.id), unit);
    assert.doesNotMatch(unit.path, /^\/|\.\.\//);
    assert.ok(unit.path.endsWith('.md'));
    assert.doesNotMatch(unit.body, /^---\n/);
  }

  const rule = project.units.get('question-boundary');
  assert.ok(rule);
  assert.equal(rule.type, 'rule');
  assert.equal(rule.path, 'shared/rules/question-boundary.md');
  assert.equal(rule.body, 'Ask the owner only for the decisions the repository policy leaves open.\n');

  const instruction = project.units.get('brainstorm-instruction');
  assert.ok(instruction);
  assert.equal(instruction.type, 'instruction');
  assert.equal(instruction.path, 'steps/brainstorm/instruction.md');
  assert.ok(instruction.body.startsWith('Invoke **superpowers:brainstorming**'));
});

test('treats manifest instructions, entry points and docs as roots', () => {
  const project = load(FIXTURE);

  const expected = [
    ...project.workflow.artifacts.map((artifact) => artifact.instruction.id),
    project.workflow.apply.instruction.id,
    'entry-reviewer-selection',
    'guide-authoring',
  ];
  for (const id of expected) {
    assert.ok(project.roots.includes(id), `${id} is not a root`);
  }
  assert.equal(new Set(project.roots).size, project.roots.length);
  assert.equal(project.roots.length, expected.length);

  for (const id of ['apply.md', 'spec.md', 'question-boundary']) {
    assert.ok(!project.roots.includes(id), `${id} must not be a root`);
  }
  for (const id of project.roots) {
    const unit = project.units.get(id);
    assert.ok(unit, `${id} is an unknown root`);
    assert.ok(unit.type === 'instruction' || unit.type === 'doc');
  }
});

test('keeps a consumer input as literal prose in a runtime instruction', () => {
  const project = load(FIXTURE);

  const brainstorm = project.workflow.artifacts.find((artifact) => artifact.id === 'brainstorm');
  assert.ok(brainstorm);
  assert.match(brainstorm.instruction.body, /`openspec\/decision-policy\.md`/);
  assert.match(brainstorm.instruction.body, /Decide open questions/);

  for (const unit of project.units.values()) {
    assert.ok(!unit.path.startsWith('openspec/'), `${unit.path} packages a consumer file`);
    assert.ok(!unit.path.includes('decision-policy'));
    assert.ok(!unit.id.includes('decision-policy'));
  }
  assert.ok(!project.roots.some((id) => id.includes('decision-policy')));
});

test('rejects an apply block bound to the receipt instruction', async () => {
  await expectSourceError(
    async (root) => {
      await edit(
        join(root, 'src/workflow.yaml'),
        '  instruction: steps/apply/command.md',
        '  instruction: steps/apply/instruction.md',
      );
    },
    /src\/workflow\.yaml: artifact "apply" and the apply block bind the same instruction "apply-instruction"/,
  );
});

test('rejects a template name containing a path separator', async () => {
  await expectSourceError(
    async (root) => {
      await edit(
        join(root, 'src/steps/apply/template.md'),
        'id: apply.md',
        'id: nested/apply.md',
      );
    },
    /steps\/apply\/template\.md: template id "nested\/apply\.md" must be a single Markdown file name/,
  );
});

test('rejects a template name that traverses directories', async () => {
  await expectSourceError(
    async (root) => {
      await edit(join(root, 'src/steps/apply/template.md'), 'id: apply.md', 'id: ../apply.md');
    },
    /steps\/apply\/template\.md: template id "\.\.\/apply\.md" must be a single Markdown file name/,
  );
});

test('rejects a template name that is not Markdown', async () => {
  await expectSourceError(
    async (root) => {
      await edit(join(root, 'src/steps/apply/template.md'), 'id: apply.md', 'id: apply.txt');
    },
    /steps\/apply\/template\.md: template id "apply\.txt" must be a single Markdown file name/,
  );
});

test('rejects a source without frontmatter', async () => {
  await expectSourceError(
    async (root) => {
      await writeFile(join(root, 'src/shared/rules/question-boundary.md'), '# No frontmatter\n');
    },
    /shared\/rules\/question-boundary\.md: missing frontmatter/,
  );
});

test('rejects unterminated frontmatter', async () => {
  await expectSourceError(
    async (root) => {
      await writeFile(
        join(root, 'src/shared/rules/question-boundary.md'),
        '---\nid: broken\ntype: rule\n\nNo closing fence.\n',
      );
    },
    /shared\/rules\/question-boundary\.md: unterminated frontmatter/,
  );
});

test('rejects malformed frontmatter YAML', async () => {
  await expectSourceError(
    async (root) => {
      await writeFile(
        join(root, 'src/shared/rules/question-boundary.md'),
        '---\nid: [unclosed\ntype: rule\n---\n\nBody\n',
      );
    },
    /shared\/rules\/question-boundary\.md: invalid frontmatter/,
  );
});

test('rejects frontmatter that is not a mapping', async () => {
  await expectSourceError(
    async (root) => {
      await writeFile(
        join(root, 'src/shared/rules/question-boundary.md'),
        '---\n- id\n- type\n---\n\nBody\n',
      );
    },
    /shared\/rules\/question-boundary\.md: frontmatter must be a mapping/,
  );
});

test('rejects a source missing its id', async () => {
  await expectSourceError(
    async (root) => {
      await edit(join(root, 'src/steps/plan/instruction.md'), 'id: plan-instruction\n', '');
    },
    /steps\/plan\/instruction\.md: missing id/,
  );
});

test('rejects a source missing its type', async () => {
  await expectSourceError(
    async (root) => {
      await edit(join(root, 'src/steps/design/instruction.md'), 'type: instruction\n', '');
    },
    /steps\/design\/instruction\.md: missing type/,
  );
});

test('rejects unknown unit types', async () => {
  await expectSourceError(
    async (root) => {
      await edit(join(root, 'src/steps/tasks/instruction.md'), 'type: instruction', 'type: widget');
    },
    /steps\/tasks\/instruction\.md: unknown type "widget"/,
  );
});

test('rejects unsupported metadata such as public', async () => {
  await expectSourceError(
    async (root) => {
      await edit(
        join(root, 'src/steps/plan/instruction.md'),
        'type: instruction\n---',
        'type: instruction\npublic: true\n---',
      );
    },
    /steps\/plan\/instruction\.md: unsupported frontmatter field "public"/,
  );
});

test('rejects entry points that are not instructions', async () => {
  await expectSourceError(
    async (root) => {
      await edit(
        join(root, 'src/entrypoints/reviewer-selection.md'),
        'type: instruction',
        'type: rule',
      );
    },
    /entrypoints\/reviewer-selection\.md: entry points must be instructions/,
  );
});

test('rejects documentation that is not a doc', async () => {
  await expectSourceError(
    async (root) => {
      await edit(join(root, 'src/docs/guides/authoring.md'), 'type: doc', 'type: rule');
    },
    /docs\/guides\/authoring\.md: documentation sources must be docs/,
  );
});

test('rejects a doc source outside src/docs', async () => {
  await expectSourceError(
    async (root) => {
      await mkdir(join(root, 'src/misc'), { recursive: true });
      await writeFile(
        join(root, 'src/misc/README.md'),
        '---\nid: misplaced-doc\ntype: doc\n---\n\nRead me.\n',
      );
    },
    /misc\/README\.md: documentation sources must live under docs\//,
  );
});

test('rejects a doc source outside the reserved documentation trees', async () => {
  await expectSourceError(
    async (root) => {
      await writeFile(
        join(root, 'src/docs/notes.md'),
        '---\nid: stray-doc\ntype: doc\n---\n\nRead me.\n',
      );
    },
    /docs\/notes\.md: documentation sources must live under docs\//,
  );
});

test('rejects duplicate unit ids and names the conflicting owner', async () => {
  await expectSourceError(
    async (root) => {
      await edit(
        join(root, 'src/shared/rules/question-boundary.md'),
        'id: question-boundary',
        'id: apply-instruction',
      );
    },
    /duplicate id "apply-instruction".*shared\/rules\/question-boundary\.md/s,
  );
});

test('rejects duplicate workflow artifact ids', async () => {
  await expectSourceError(
    async (root) => {
      await edit(join(root, 'src/workflow.yaml'), '- id: proposal', '- id: brainstorm');
    },
    /src\/workflow\.yaml: duplicate artifact id "brainstorm"/,
  );
});

test('rejects repeated keys in the workflow YAML', async () => {
  await expectSourceError(
    async (root) => {
      await edit(join(root, 'src/workflow.yaml'), 'name: SuperSpec', 'name: SuperSpec\nname: Again');
    },
    /src\/workflow\.yaml: .*unique/i,
  );
});

test('rejects repeated keys in frontmatter YAML', async () => {
  await expectSourceError(
    async (root) => {
      await edit(
        join(root, 'src/steps/plan/instruction.md'),
        'type: instruction',
        'type: instruction\ntype: rule',
      );
    },
    /steps\/plan\/instruction\.md: invalid frontmatter: .*unique/i,
  );
});

test('rejects a workflow missing a required field', async () => {
  await expectSourceError(
    async (root) => {
      await edit(join(root, 'src/workflow.yaml'), '  tracks: tasks.md\n', '');
    },
    /src\/workflow\.yaml: apply: missing field "tracks"/,
  );
});

test('rejects an artifact missing a required field', async () => {
  await expectSourceError(
    async (root) => {
      await edit(join(root, 'src/workflow.yaml'), '    description: Implementation receipt\n', '');
    },
    /src\/workflow\.yaml: artifacts\[6\]: missing field "description"/,
  );
});

test('rejects a source path that escapes the source root', async () => {
  await expectSourceError(
    async (root) => {
      await edit(
        join(root, 'src/workflow.yaml'),
        '  instruction: steps/apply/command.md',
        '  instruction: ../outside.md',
      );
    },
    /src\/workflow\.yaml: .*escapes the source root/,
  );
});

test('rejects an absolute source path', async () => {
  await expectSourceError(
    async (root) => {
      await edit(
        join(root, 'src/workflow.yaml'),
        '    template: steps/apply/template.md',
        '    template: /tmp/template.md',
      );
    },
    /src\/workflow\.yaml: .*escapes the source root/,
  );
});

test('rejects a manifest source path that does not resolve', async () => {
  await expectSourceError(
    async (root) => {
      await edit(
        join(root, 'src/workflow.yaml'),
        '    template: steps/plan/template.md',
        '    template: steps/plan/missing.md',
      );
    },
    /src\/workflow\.yaml: .*steps\/plan\/missing\.md.*not found/,
  );
});

test('rejects a manifest source bound to the wrong type', async () => {
  await expectSourceError(
    async (root) => {
      await edit(
        join(root, 'src/workflow.yaml'),
        '    template: steps/apply/template.md',
        '    template: steps/apply/instruction.md',
      );
    },
    /src\/workflow\.yaml: .*expected a template/,
  );
});
