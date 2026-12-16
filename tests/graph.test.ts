import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { analyze, type Edge, type Graph } from '../tools/graph.ts';
import { load } from '../tools/source.ts';

const FIXTURE = fileURLToPath(new URL('./fixtures/graph', import.meta.url));

/** Run `mutate` against a disposable copy of the graph fixture. */
async function withCopy(mutate: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-graph-'));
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

async function expectGraphError(
  mutate: (root: string) => Promise<void>,
  pattern: RegExp,
): Promise<void> {
  await withCopy(async (root) => {
    await mutate(root);
    assert.throws(() => analyze(load(root)), pattern);
  });
}

function findEdge(graph: Graph, from: string, to: string, kind: Edge['kind']): Edge {
  const edge = graph.edges.find(
    (candidate) => candidate.from === from && candidate.to === to && candidate.kind === kind,
  );
  assert.ok(edge, `missing ${kind} edge ${from} -> ${to}`);
  return edge;
}

test('classifies includes, execution links, navigation and handoffs', () => {
  const project = load(FIXTURE);
  const graph = analyze(project);

  assert.equal(graph.project, project);
  assert.deepEqual(
    [...new Set(graph.edges.map((edge) => edge.kind))].sort(),
    ['conditional', 'handoff', 'include', 'navigation', 'required'],
  );

  findEdge(graph, 'proposal-instruction', 'question-boundary', 'include');
  findEdge(graph, 'proposal-instruction', 'step-entry', 'include');
  findEdge(graph, 'proposal-instruction', 'mode-rule', 'required');
  findEdge(graph, 'step-entry', 'review-guard', 'conditional');
  findEdge(graph, 'guide-authoring', 'question-boundary', 'include');
  const navigation = findEdge(graph, 'guide-authoring', 'concept-workflow', 'navigation');
  assert.equal(navigation.anchor, 'gates');
  findEdge(graph, 'concept-workflow', 'guide-authoring', 'navigation');
  findEdge(graph, 'tasks.md', 'apply-command', 'handoff');
  findEdge(graph, 'tasks.md', 'apply-instruction', 'handoff');

  for (const edge of graph.edges) {
    assert.ok(project.units.has(edge.from), `${edge.from} is not a unit`);
    assert.ok(project.units.has(edge.to), `${edge.to} is not a unit`);
  }
});

test('records the source span, raw text and origin of every reference', () => {
  const project = load(FIXTURE);
  const graph = analyze(project);

  const include = findEdge(graph, 'proposal-instruction', 'question-boundary', 'include');
  const proposal = project.units.get('proposal-instruction');
  assert.ok(proposal);
  assert.equal(include.origin, 'steps/proposal/instruction.md');
  assert.equal(include.raw, '{{include:question-boundary}}');
  assert.equal(
    proposal.body.slice(include.span.start.offset, include.span.end.offset),
    include.raw,
  );
  assert.ok(include.span.start.line >= 1);
  assert.ok(include.span.end.column > include.span.start.column);

  const conditional = findEdge(graph, 'step-entry', 'review-guard', 'conditional');
  const procedure = project.units.get('step-entry');
  assert.ok(procedure);
  assert.equal(conditional.origin, 'shared/procedures/step-entry.md');
  assert.equal(conditional.raw, '[run the guard](guard.md "conditional")');
  assert.equal(
    procedure.body.slice(conditional.span.start.offset, conditional.span.end.offset),
    conditional.raw,
  );
});

test('pins handoffs to their OpenSpec destination', () => {
  const project = load(FIXTURE);
  const graph = analyze(project);
  const template = project.units.get('tasks.md');
  assert.ok(template);

  const resume = findEdge(graph, 'tasks.md', 'apply-command', 'handoff');
  assert.equal(resume.raw, '[resume](../apply/command.md)');
  assert.deepEqual(resume.destination, {
    kind: 'manifest',
    path: 'openspec/schemas/superspec/schema.yaml',
    key: 'apply:',
  });

  const receipt = findEdge(graph, 'tasks.md', 'apply-instruction', 'handoff');
  assert.equal(receipt.raw, '[receipt](../apply/instruction.md)');
  assert.deepEqual(receipt.destination, {
    kind: 'manifest',
    path: 'openspec/schemas/superspec/schema.yaml',
    key: 'artifacts[id=apply].instruction',
  });

  const proposal = findEdge(graph, 'tasks.md', 'proposal-instruction', 'handoff');
  assert.deepEqual(proposal.destination, {
    kind: 'cli',
    artifact: 'proposal',
    command: 'openspec instructions proposal',
  });

  const entrypoint = findEdge(graph, 'tasks.md', 'entry-reviewer-selection', 'handoff');
  assert.deepEqual(entrypoint.destination, {
    kind: 'entrypoint',
    path: 'openspec/schemas/superspec/entrypoints/reviewer-selection.md',
  });
});

test('ignores fenced examples, output syntax and reciprocal human navigation', () => {
  const project = load(FIXTURE);
  const graph = analyze(project);

  // The rule's fenced block and HTML comment contain an unresolved include,
  // a runtime link and prose identical to another rule; parsing them would
  // fail or duplicate.
  assert.deepEqual(
    graph.edges.filter((edge) => edge.from === 'question-boundary'),
    [],
  );
  assert.deepEqual(graph.edges.filter((edge) => edge.from === 'mode-rule'), [
    findEdge(graph, 'mode-rule', 'records-reference', 'include'),
  ]);

  // Reciprocal doc links are navigation, so the graph has no cycle.
  findEdge(graph, 'guide-authoring', 'concept-workflow', 'navigation');
  findEdge(graph, 'concept-workflow', 'guide-authoring', 'navigation');
});

test('rejects a cycle across an include and a conditional link', async () => {
  await expectGraphError(async (root) => {
    await writeFile(
      join(root, 'src/shared/procedures/cycle-a.md'),
      '---\nid: cycle-a\ntype: procedure\n---\n\n{{include:cycle-b}}\n',
    );
    await writeFile(
      join(root, 'src/shared/procedures/cycle-b.md'),
      '---\nid: cycle-b\ntype: procedure\n---\n\n[back](cycle-a.md "conditional")\n',
    );
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      '{{include:step-entry}}',
      '{{include:step-entry}}\n\n{{include:cycle-a}}',
    );
  }, /cycle/);
});

test('rejects a reference-style conditional link instead of bypassing the cycle check', async () => {
  await expectGraphError(async (root) => {
    await writeFile(
      join(root, 'src/shared/procedures/cycle-a.md'),
      '---\nid: cycle-a\ntype: procedure\n---\n\n{{include:cycle-b}}\n',
    );
    await writeFile(
      join(root, 'src/shared/procedures/cycle-b.md'),
      '---\nid: cycle-b\ntype: procedure\n---\n\n[back][a]\n\n[a]: cycle-a.md "conditional"\n',
    );
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      '{{include:step-entry}}',
      '{{include:step-entry}}\n\n{{include:cycle-a}}',
    );
  }, /reference-style definition "a" links to local/);
});

test('rejects a reference-style handoff instead of bypassing root resolution', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/tasks/template.md'),
      '[resume](../apply/command.md)',
      '[resume][later]',
    );
    await edit(
      join(root, 'src/steps/tasks/template.md'),
      '[reviewer](../../entrypoints/reviewer-selection.md)',
      '[reviewer](../../entrypoints/reviewer-selection.md)\n\n[later]: ../apply/command.md',
    );
  }, /reference-style definition "later" links to local/);
});

test('rejects an unresolved reference-style link', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/tasks/template.md'),
      '[resume](../apply/command.md)',
      '[resume][later]',
    );
  }, /unresolved reference-style link "later"/);
});

test('rejects a reference-style definition with an empty destination', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/tasks/template.md'),
      '[resume](../apply/command.md)',
      '[resume][later]',
    );
    await edit(
      join(root, 'src/steps/tasks/template.md'),
      '[reviewer](../../entrypoints/reviewer-selection.md)',
      '[reviewer](../../entrypoints/reviewer-selection.md)\n\n[later]: <>',
    );
  }, /reference-style definition "later" has an empty destination/);
});

test('rejects an inline link with an empty destination', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/tasks/template.md'),
      '[resume](../apply/command.md)',
      '[resume]()',
    );
  }, /link has an empty destination/);
});

test('derives include spans from original source coordinates', async () => {
  await withCopy(async (root) => {
    await edit(
      join(root, 'src/shared/rules/mode.md'),
      '{{include:records-reference}}',
      'A &amp; B {{include:records-reference}}.\n\n> quoted &amp; text\n> {{include:records-reference}} and more.',
    );

    const project = load(root);
    const graph = analyze(project);
    const unit = project.units.get('mode-rule');
    assert.ok(unit);

    const includes = graph.edges.filter(
      (edge) => edge.from === 'mode-rule' && edge.kind === 'include',
    );
    assert.equal(includes.length, 2);
    for (const edge of includes) {
      assert.equal(edge.raw, '{{include:records-reference}}');
      assert.equal(unit.body.slice(edge.span.start.offset, edge.span.end.offset), edge.raw);
    }

    const firstOffset = unit.body.indexOf('{{include:records-reference}}');
    assert.equal(includes[0]?.span.start.offset, firstOffset);
    assert.equal(unit.body.slice(firstOffset - 10, firstOffset), 'A &amp; B ');
  });
});

test('rejects a rule that reads a procedure', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only for the decisions the repository policy leaves open.',
      'Ask the owner only for the decisions the repository policy leaves open.\n\n[guard](../procedures/guard.md "required")',
    );
  }, /rule cannot read a procedure/);
});

test('rejects a rule that includes a procedure', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only for the decisions the repository policy leaves open.',
      'Ask the owner only for the decisions the repository policy leaves open.\n\n{{include:review-guard}}',
    );
  }, /rule cannot include a procedure/);
});

test('rejects a template that reads a runtime unit', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/tasks/template.md'),
      '[proposal](../proposal/instruction.md)',
      '[proposal](../proposal/instruction.md)\n\n[records](../../shared/references/records.md "required")',
    );
  }, /template cannot read a reference/);
});

test('rejects an unresolved include id', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      '{{include:question-boundary}}',
      '{{include:missing-rule}}',
    );
  }, /unresolved include "missing-rule"/);
});

test('rejects an empty include directive', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      '{{include:question-boundary}}',
      '{{include:}}',
    );
  }, /empty include directive/);
});

test('rejects a whitespace-only include directive', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      '{{include:question-boundary}}',
      '{{include:   }}',
    );
  }, /empty include directive/);
});

test('rejects a malformed include directive', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      '{{include:question-boundary}}',
      '{{include}}',
    );
  }, /malformed include directive/);
});

test('rejects an unterminated include directive', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      '{{include:question-boundary}}',
      '{{include:records-reference}',
    );
  }, /malformed include directive/);
});

test('rejects a nested include directive', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      '{{include:question-boundary}}',
      '{{include:missing{}}}',
    );
  }, /malformed include directive/);
});

test('keeps escaped include and reference syntax literal', async () => {
  await withCopy(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      'Follow the [review mode](../../shared/rules/mode.md "required").',
      'Follow the [review mode](../../shared/rules/mode.md "required").\n\n\\{{include:missing}}\n\n\\[not a link\\]\\[example\\]',
    );

    const graph = analyze(load(root));
    assert.ok(graph.edges.length > 0);
  });
});

test('rejects an unresolved link path', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      'Follow the [review mode](../../shared/rules/mode.md "required").',
      '[mode](../../shared/rules/mode.md "required")\n\n[missing](../../shared/references/missing.md "required")',
    );
  }, /unresolved link "\.\.\/\.\.\/shared\/references\/missing\.md"/);
});

test('rejects an untitled runtime link to a non-root', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      'Follow the [review mode](../../shared/rules/mode.md "required").',
      '[mode](../../shared/rules/mode.md "required")\n\n[records](../../shared/references/records.md)',
    );
  }, /untitled link/);
});

test('rejects a runtime unit that reads human documentation', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      'Follow the [review mode](../../shared/rules/mode.md "required").',
      '[mode](../../shared/rules/mode.md "required")\n\n[guide](../../docs/guides/authoring.md)',
    );
  }, /human documentation/);
});

test('rejects a mistyped execution title', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      'Follow the [review mode](../../shared/rules/mode.md "required").',
      '[mode](../../shared/rules/mode.md "required")\n\n[records](../../shared/references/records.md "mandatory")',
    );
  }, /expected "required" or "conditional"/);
});

test('rejects an untitled link to an instruction that is not a declared root', async () => {
  await expectGraphError(async (root) => {
    await mkdir(join(root, 'src/steps/extra'), { recursive: true });
    await writeFile(
      join(root, 'src/steps/extra/instruction.md'),
      '---\nid: extra-instruction\ntype: instruction\n---\n\nUnbound instruction.\n',
    );
    await edit(
      join(root, 'src/steps/proposal/instruction.md'),
      'Follow the [review mode](../../shared/rules/mode.md "required").',
      'Follow the [review mode](../../shared/rules/mode.md "required").\n\n[extra](../extra/instruction.md)',
    );
  }, /not a declared root/);
});

test('rejects documentation that adds a runtime obligation', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/docs/guides/authoring.md'),
      '[the workflow concepts](../concepts/workflow.md#gates)',
      '[the workflow concepts](../concepts/workflow.md#gates "required")',
    );
  }, /human navigation carries no execution title/);
});

test('rejects human navigation to an inclusion-only rule', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/docs/guides/authoring.md'),
      '[the workflow concepts](../concepts/workflow.md#gates)',
      '[the workflow concepts](../concepts/workflow.md#gates)\n\n[the question rule](../../shared/rules/question-boundary.md)',
    );
  }, /which is not published documentation/);
});

test('rejects human navigation to an embedded manifest instruction', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/docs/guides/authoring.md'),
      '[the workflow concepts](../concepts/workflow.md#gates)',
      '[the workflow concepts](../concepts/workflow.md#gates)\n\n[the proposal step](../../steps/proposal/instruction.md)',
    );
  }, /which is not published documentation/);
});

test('rejects an orphaned unit', async () => {
  await expectGraphError(async (root) => {
    await writeFile(
      join(root, 'src/shared/references/unused.md'),
      '---\nid: unused-reference\ntype: reference\n---\n\nUnreferenced detail.\n',
    );
  }, /orphan "unused-reference"/);
});

test('rejects identical normalized prose paragraphs across rules and procedures', async () => {
  await expectGraphError(async (root) => {
    await edit(
      join(root, 'src/shared/rules/mode.md'),
      'Choose batch review only when every criterion holds.',
      'Ask  the owner only for the decisions the\nrepository policy leaves open.',
    );
  }, /duplicate prose/);
});

test('detects duplicate prose when the matching paragraphs also contain an include', async () => {
  await expectGraphError(async (root) => {
    const sentence = 'Shared review sentence {{include:records-reference}}.';
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only for the decisions the repository policy leaves open.',
      `Ask the owner only for the decisions the repository policy leaves open.\n\n${sentence}`,
    );
    await edit(
      join(root, 'src/shared/procedures/step-entry.md'),
      'Read the question boundary before anything else.',
      `Read the question boundary before anything else.\n\n${sentence}`,
    );
  }, /duplicate prose/);
});

/** Append `placeholder` to a rule and a procedure and require a clean graph. */
async function expectTemplateSyntaxHarmless(placeholder: string): Promise<void> {
  await withCopy(async (root) => {
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only for the decisions the repository policy leaves open.',
      `Ask the owner only for the decisions the repository policy leaves open.\n\n${placeholder}`,
    );
    await edit(
      join(root, 'src/shared/procedures/step-entry.md'),
      'Read the question boundary before anything else.',
      `Read the question boundary before anything else.\n\n${placeholder}`,
    );

    const graph = analyze(load(root));
    assert.ok(graph.edges.length > 0);
  });
}

test('ignores output-only field placeholders across rules and procedures', async () => {
  await expectTemplateSyntaxHarmless('**Change**: `<change-name>`');
});

test('ignores output-only scenario placeholders across rules and procedures', async () => {
  await expectTemplateSyntaxHarmless('- **WHEN** <!-- condition -->');
});

test('ignores output-only field comments across rules and procedures', async () => {
  await expectTemplateSyntaxHarmless('**Reason**: <!-- why it is being removed -->');
});

test('ignores output-only checklist placeholders across rules and procedures', async () => {
  await expectTemplateSyntaxHarmless('- [ ] 1.1 <!-- Task description -->');
});

test('ignores output-only iteration comments across rules and procedures', async () => {
  await expectTemplateSyntaxHarmless('**Iteration**: <!-- number -->');
});

test('ignores unquoted placeholder fields across rules and procedures', async () => {
  await expectTemplateSyntaxHarmless('**Approach**: <brief description>');
});

test('ignores unquoted placeholder list fields across rules and procedures', async () => {
  await expectTemplateSyntaxHarmless('**Pros**: <bullet points>');
});

test('detects duplicate prose containing an unquoted placeholder and authored prose', async () => {
  await expectGraphError(async (root) => {
    const policy = '**Approach**: <brief description> must stop now.';
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only for the decisions the repository policy leaves open.',
      `Ask the owner only for the decisions the repository policy leaves open.\n\n${policy}`,
    );
    await edit(
      join(root, 'src/shared/procedures/step-entry.md'),
      'Read the question boundary before anything else.',
      `Read the question boundary before anything else.\n\n${policy}`,
    );
  }, /duplicate prose/);
});

test('detects duplicate policy prose that contains markup and a placeholder', async () => {
  await expectGraphError(async (root) => {
    const policy = '**Policy**: reviewers must stop for <reason>.';
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only for the decisions the repository policy leaves open.',
      `Ask the owner only for the decisions the repository policy leaves open.\n\n${policy}`,
    );
    await edit(
      join(root, 'src/shared/procedures/step-entry.md'),
      'Read the question boundary before anything else.',
      `Read the question boundary before anything else.\n\n${policy}`,
    );
  }, /duplicate prose/);
});

test('detects duplicate prose ending in a colon without template evidence', async () => {
  await expectGraphError(async (root) => {
    const sentence = 'The entry also records the reviews of the planning artifacts:';
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only for the decisions the repository policy leaves open.',
      `Ask the owner only for the decisions the repository policy leaves open.\n\n${sentence}`,
    );
    await edit(
      join(root, 'src/shared/procedures/step-entry.md'),
      'Read the question boundary before anything else.',
      `Read the question boundary before anything else.\n\n${sentence}`,
    );
  }, /duplicate prose/);
});

test('detects duplicate colon prose that contains a placeholder', async () => {
  await expectGraphError(async (root) => {
    const sentence = 'The entry also records the reviews of <artifact>:';
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only for the decisions the repository policy leaves open.',
      `Ask the owner only for the decisions the repository policy leaves open.\n\n${sentence}`,
    );
    await edit(
      join(root, 'src/shared/procedures/step-entry.md'),
      'Read the question boundary before anything else.',
      `Read the question boundary before anything else.\n\n${sentence}`,
    );
  }, /duplicate prose/);
});

test('detects duplicate colon prose with paired bold formatting', async () => {
  await expectGraphError(async (root) => {
    const sentence = 'Wait for <b>owner</b> approval:';
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only for the decisions the repository policy leaves open.',
      `Ask the owner only for the decisions the repository policy leaves open.\n\n${sentence}`,
    );
    await edit(
      join(root, 'src/shared/procedures/step-entry.md'),
      'Read the question boundary before anything else.',
      `Read the question boundary before anything else.\n\n${sentence}`,
    );
  }, /duplicate prose/);
});

test('detects duplicate colon prose with paired strong formatting', async () => {
  await expectGraphError(async (root) => {
    const sentence = 'Do <strong>not</strong> proceed:';
    await edit(
      join(root, 'src/shared/rules/question-boundary.md'),
      'Ask the owner only for the decisions the repository policy leaves open.',
      `Ask the owner only for the decisions the repository policy leaves open.\n\n${sentence}`,
    );
    await edit(
      join(root, 'src/shared/procedures/step-entry.md'),
      'Read the question boundary before anything else.',
      `Read the question boundary before anything else.\n\n${sentence}`,
    );
  }, /duplicate prose/);
});
