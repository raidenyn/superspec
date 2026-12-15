import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { lines, measure, words, type Report } from '../tools/budget.ts';
import { analyze } from '../tools/graph.ts';
import { render, type Output } from '../tools/render.ts';
import { load } from '../tools/source.ts';
import { reach } from '../tools/stats.ts';

const STATS = fileURLToPath(new URL('../tools/stats.ts', import.meta.url));

const WORKFLOW = `name: Budget
version: 6
description: Workflow for the budget measurement tests.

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

const SHARED_WORKFLOW = `name: Shared
version: 6
description: Workflow with two artifacts bound to one instruction.

artifacts:
  - id: big
    generates: big.md
    requires: []
    description: Large output
    template: steps/one/template.md
    instruction: steps/one/instruction.md

  - id: small
    generates: small.md
    requires: [big]
    description: Small output
    template: steps/two/template.md
    instruction: steps/one/instruction.md

apply:
  requires: [small]
  tracks: tasks.md
  instruction: steps/apply/command.md
`;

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

/** The smallest valid project; `files` overrides or adds repository files. */
function defaults(): Record<string, string> {
  return {
    'src/workflow.yaml': WORKFLOW,
    'src/steps/one/instruction.md': unit(
      'one-instruction',
      'instruction',
      'Do the first thing.',
    ),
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

/** Write a disposable project and remove it after `run` finishes. A null file is deleted. */
async function withProject(
  files: Record<string, string | null>,
  run: (root: string) => Promise<void> | void,
): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'superspec-budget-'));
  try {
    for (const [path, text] of Object.entries({ ...defaults(), ...files })) {
      const target = join(root, path);
      if (text === null) {
        await rm(target, { force: true });
        continue;
      }
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, text);
    }
    await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

/** Measure a project root without touching the repository. */
function measured(root: string): { reports: Report[]; output: Output } {
  const graph = analyze(load(root));
  const output = render(graph);
  return { reports: measure(graph, output), output };
}

/** Find a report, failing with the metric and identity when it is absent. */
function report(
  reports: Report[],
  id: string,
  metric: Report['metric'],
  source?: Report['source'],
): Report {
  const found = reports.find(
    (candidate) =>
      candidate.id === id &&
      candidate.metric === metric &&
      (source === undefined || candidate.source === source),
  );
  assert.ok(found, `missing ${metric} report for ${id}`);
  return found;
}

/** A report fails when the measured amount exceeds its limit. */
function exceeds(candidate: Report): boolean {
  return candidate.actual > candidate.limit;
}

/** Total weight a contributor ID carries in one report. */
function weightOf(candidate: Report, id: string): number {
  return candidate.contributors
    .filter((contributor) => contributor.id === id)
    .reduce((total, contributor) => total + contributor.weight, 0);
}

test('measures an authored body at 500 words and fails at 501', async () => {
  await withProject(
    { 'src/steps/one/template.md': unit('one.md', 'template', fill(500)) },
    (root) => {
      const { reports } = measured(root);
      const words = report(reports, 'one.md', 'source-words');
      assert.equal(words.actual, 500);
      assert.equal(words.limit, 500);
      assert.equal(words.excess, 0);
      assert.equal(exceeds(words), false);
      assert.equal(weightOf(words, 'one.md'), 500);
    },
  );

  await withProject(
    { 'src/steps/one/template.md': unit('one.md', 'template', fill(501)) },
    (root) => {
      const words = report(measured(root).reports, 'one.md', 'source-words');
      assert.equal(words.actual, 501);
      assert.equal(words.limit, 500);
      assert.equal(words.excess, 1);
      assert.equal(exceeds(words), true);
    },
  );
});

test('counts physical lines without a phantom trailing line', async () => {
  await withProject(
    { 'src/steps/one/template.md': unit('one.md', 'template', physicalLines(499)) },
    (root) => {
      const { reports } = measured(root);
      const source = report(reports, 'one.md', 'source-lines');
      assert.equal(source.actual, 499);
      assert.equal(source.limit, 499);
      assert.equal(exceeds(source), false);
      const rendered = report(reports, 'one.md', 'rendered-lines');
      assert.equal(rendered.actual, 499);
      assert.equal(exceeds(rendered), false);
      assert.equal(report(reports, 'two.md', 'source-lines').actual, 1);
    },
  );

  await withProject(
    { 'src/steps/one/template.md': unit('one.md', 'template', physicalLines(500)) },
    (root) => {
      const { reports } = measured(root);
      const source = report(reports, 'one.md', 'source-lines');
      assert.equal(source.actual, 500);
      assert.equal(source.limit, 499);
      assert.equal(source.excess, 1);
      assert.equal(exceeds(source), true);
      assert.equal(report(reports, 'one.md', 'source-words').actual, 500);
      assert.equal(exceeds(report(reports, 'one.md', 'source-words')), false);
    },
  );
});

test('distinguishes an empty body from one terminating line', () => {
  assert.equal(lines(''), 0);
  assert.equal(lines('\n'), 1);
  assert.equal(lines('a'), 1);
  assert.equal(lines('a\n'), 1);
  assert.equal(lines('a\n\n'), 2);
  assert.equal(words('\n'), 0);
});

test('measures an instruction and its bound template at 800 words', async () => {
  await withProject(
    {
      'src/steps/one/instruction.md': unit('one-instruction', 'instruction', fill(400)),
      'src/steps/one/template.md': unit('one.md', 'template', fill(400, 'part')),
    },
    (root) => {
      const pair = report(measured(root).reports, 'one', 'pair-words');
      assert.equal(pair.actual, 800);
      assert.equal(pair.limit, 800);
      assert.equal(exceeds(pair), false);
      assert.equal(weightOf(pair, 'one-instruction'), 400);
      assert.equal(weightOf(pair, 'one.md'), 400);
      const unit = report(measured(root).reports, 'one', 'unit-words', 'artifact');
      assert.equal(unit.actual, 800);
      assert.equal(weightOf(unit, 'one.md'), 400, 'the bound template was left out of the step');
    },
  );

  await withProject(
    {
      'src/steps/one/instruction.md': unit('one-instruction', 'instruction', fill(401)),
      'src/steps/one/template.md': unit('one.md', 'template', fill(400, 'part')),
    },
    (root) => {
      const { reports } = measured(root);
      const pair = report(reports, 'one', 'pair-words');
      assert.equal(pair.actual, 801);
      assert.equal(pair.excess, 1);
      assert.equal(exceeds(pair), true);
      assert.equal(exceeds(report(reports, 'one-instruction', 'source-words')), false);
    },
  );
});

test('measures every artifact binding of a shared instruction', async () => {
  await withProject(
    {
      'src/workflow.yaml': SHARED_WORKFLOW,
      'src/steps/one/instruction.md': unit('shared-instruction', 'instruction', fill(500)),
      'src/steps/one/template.md': unit('big.md', 'template', fill(1200, 'big')),
      'src/steps/two/template.md': unit('small.md', 'template', fill(300, 'small')),
      'src/steps/two/instruction.md': null,
      'src/shared/references/base.md': null,
    },
    (root) => {
      const { reports } = measured(root);
      const big = report(reports, 'big', 'unit-words', 'artifact');
      assert.equal(big.actual, 1700);
      assert.equal(big.limit, 1500);
      assert.equal(exceeds(big), true);
      assert.equal(weightOf(big, 'big.md'), 1200);

      const small = report(reports, 'small', 'unit-words', 'artifact');
      assert.equal(small.actual, 800);
      assert.equal(exceeds(small), false);
      assert.equal(weightOf(small, 'small.md'), 300);
      assert.equal(
        reports.some(
          (candidate) =>
            candidate.id === 'shared-instruction' && candidate.metric === 'unit-words',
        ),
        false,
        'a shared instruction was measured once with one arbitrary template',
      );

      const totals = reach(root);
      const shared = totals.roots.find((entry) => entry.id === 'shared-instruction');
      assert.ok(shared, 'stats dropped the shared instruction root');
      assert.equal(shared.words, 2000);
      assert.deepEqual(shared.units, ['big.md', 'shared-instruction', 'small.md']);
    },
  );
});

test('measures a diamond at 1500 words only because the shared target counts once', async () => {
  await withProject(
    {
      'src/entrypoints/entry.md': unit(
        'entry-instruction',
        'instruction',
        `${fill(796)}\n\n[a](../shared/references/a.md "required") [b](../shared/references/b.md "required")`,
      ),
      'src/shared/references/a.md': unit(
        'a',
        'reference',
        `${fill(300, 'alpha')}\n\n[c](c.md "required")`,
      ),
      'src/shared/references/b.md': unit(
        'b',
        'reference',
        `${fill(300, 'beta')}\n\n[c](c.md "required")`,
      ),
      'src/shared/references/c.md': unit('c', 'reference', fill(100, 'gamma')),
    },
    (root) => {
      const { reports } = measured(root);
      const words = report(reports, 'entry-instruction', 'unit-words');
      assert.equal(words.actual, 1500);
      assert.equal(words.limit, 1500);
      assert.equal(exceeds(words), false);
      assert.equal(weightOf(words, 'a'), 301);
      assert.equal(weightOf(words, 'b'), 301);
      assert.equal(weightOf(words, 'c'), 100);
      assert.equal(
        words.contributors.filter((contributor) => contributor.id === 'c').length,
        1,
        'the shared target was counted more than once',
      );
      const hops = report(reports, 'entry-instruction', 'unit-hops');
      assert.equal(hops.actual, 2);
      assert.equal(hops.limit, 2);
      assert.equal(exceeds(hops), false);
    },
  );

  await withProject(
    {
      'src/entrypoints/entry.md': unit(
        'entry-instruction',
        'instruction',
        `${fill(796)}\n\n[a](../shared/references/a.md "required") [b](../shared/references/b.md "required")`,
      ),
      'src/shared/references/a.md': unit(
        'a',
        'reference',
        `${fill(300, 'alpha')}\n\n[c](c.md "required")`,
      ),
      'src/shared/references/b.md': unit(
        'b',
        'reference',
        `${fill(300, 'beta')}\n\n[c](c.md "required")`,
      ),
      'src/shared/references/c.md': unit('c', 'reference', fill(101, 'gamma')),
    },
    (root) => {
      const words = report(measured(root).reports, 'entry-instruction', 'unit-words');
      assert.equal(words.actual, 1501);
      assert.equal(exceeds(words), true);
    },
  );
});

test('fails a third required hop and resets the budget at a conditional edge', async () => {
  await withProject(
    {
      'src/entrypoints/entry.md': unit(
        'entry-instruction',
        'instruction',
        `entry\n\n[a](../shared/references/a.md "required") [b](../shared/references/b.md "required") [d](../shared/references/d.md "required")`,
      ),
      'src/shared/references/a.md': unit('a', 'reference', 'alpha\n\n[c](c.md "required")'),
      'src/shared/references/b.md': unit('b', 'reference', 'beta\n\n[c](c.md "required")'),
      'src/shared/references/c.md': unit('c', 'reference', 'gamma\n\n[d](d.md "required")'),
      'src/shared/references/d.md': unit('d', 'reference', 'delta'),
    },
    (root) => {
      const { reports } = measured(root);
      const hops = report(reports, 'entry-instruction', 'unit-hops');
      assert.equal(hops.actual, 3);
      assert.equal(hops.limit, 2);
      assert.equal(hops.excess, 1);
      assert.equal(exceeds(hops), true);
      assert.equal(hops.contributors[0]?.weight, 0, 'the root was charged a hop of its own');
      assert.equal(
        hops.contributors.reduce((total, contributor) => total + contributor.weight, 0),
        3,
        'the hop contributors do not add up to the longest path',
      );
      const words = report(reports, 'entry-instruction', 'unit-words');
      assert.equal(
        weightOf(words, 'd'),
        1,
        'a target reachable directly and through a third hop was not deduplicated',
      );
    },
  );

  await withProject(
    {
      'src/entrypoints/entry.md': unit(
        'entry-instruction',
        'instruction',
        `entry\n\n[a](../shared/references/a.md "required") [b](../shared/references/b.md "required")`,
      ),
      'src/shared/references/a.md': unit('a', 'reference', 'alpha\n\n[c](c.md "required")'),
      'src/shared/references/b.md': unit('b', 'reference', 'beta\n\n[c](c.md "required")'),
      'src/shared/references/c.md': unit('c', 'reference', 'gamma\n\n[d](d.md "conditional")'),
      'src/shared/references/d.md': unit(
        'd',
        'reference',
        `${fill(1501, 'delta')}\n\n[e](e.md "required")`,
      ),
      'src/shared/references/e.md': unit('e', 'reference', 'epsilon'),
    },
    (root) => {
      const { reports } = measured(root);
      const entryHops = report(reports, 'entry-instruction', 'unit-hops');
      assert.equal(entryHops.actual, 2);
      assert.equal(exceeds(entryHops), false);
      assert.equal(
        entryHops.contributors.reduce((total, contributor) => total + contributor.weight, 0),
        2,
      );

      const target = report(reports, 'd', 'unit-words');
      assert.equal(target.actual, 1503);
      assert.equal(target.limit, 1500);
      assert.equal(exceeds(target), true);
      assert.equal(weightOf(report(reports, 'entry-instruction', 'unit-words'), 'd'), 0);

      const targetHops = report(reports, 'd', 'unit-hops');
      assert.equal(targetHops.actual, 1, 'the conditional target inherited the caller hop depth');
      assert.equal(exceeds(targetHops), false);
    },
  );
});

test('counts two inline include copies twice in the rendered body', async () => {
  await withProject(
    {
      'src/shared/rules/note.md': unit('note', 'rule', fill(100, 'note')),
      'src/steps/apply/command.md': unit(
        'apply-command',
        'instruction',
        'Intro.\n\n{{include:note}}\n\n{{include:note}}',
      ),
    },
    (root) => {
      const { reports } = measured(root);
      const source = report(reports, 'apply-command', 'source-words');
      assert.equal(source.actual, 3);
      const rendered = report(reports, 'apply-command', 'rendered-words');
      assert.equal(rendered.actual, 201);
      assert.equal(weightOf(rendered, 'note'), 200);
      assert.equal(
        rendered.contributors.filter((contributor) => contributor.id === 'note').length,
        2,
      );
      assert.equal(report(reports, 'note', 'rendered-words').actual, 100);
    },
  );
});

test('measures the source without frontmatter and the rendered body with includes', async () => {
  await withProject(
    {
      'src/shared/rules/note.md': unit('note', 'rule', fill(50, 'policy')),
      'src/docs/guides/guide.md': unit(
        'guide-authoring',
        'doc',
        '# Guide\n\n{{include:note}}',
      ),
    },
    (root) => {
      const { reports } = measured(root);
      const source = report(reports, 'guide-authoring', 'source-words');
      assert.equal(source.actual, 3, 'frontmatter or the unexpanded directive was miscounted');
      const rendered = report(reports, 'guide-authoring', 'rendered-words');
      assert.equal(rendered.actual, 52);
      assert.equal(weightOf(rendered, 'note'), 50);
      assert.equal(
        reports.some(
          (candidate) => candidate.id === 'guide-authoring' && candidate.metric === 'unit-words',
        ),
        false,
        'human documentation was measured as a workflow unit',
      );
    },
  );
});

test('measures the root README and ignores historical and generated trees', async () => {
  const histories = {
    'docs/superpowers/plans/old-plan.md': fill(900, 'plan'),
    'openspec/changes/sample/proposal.md': fill(900, 'proposal'),
    'tools/notes.md': fill(900, 'tools'),
    'tests/notes.md': fill(900, 'tests'),
    'proof/notes.md': fill(900, 'proof'),
  };
  await withProject(
    {
      ...histories,
      'README.md': fill(10, 'readme'),
      'src/steps/one/template.md': unit('README.md', 'template', fill(3, 'template')),
    },
    (root) => {
      const { reports } = measured(root);
      const readme = report(reports, 'README.md', 'source-words', 'readme');
      assert.equal(readme.actual, 10);
      assert.equal(readme.limit, 500);
      assert.equal(report(reports, 'README.md', 'source-lines', 'readme').actual, 1);
      const template = report(reports, 'README.md', 'source-words', 'unit');
      assert.equal(template.actual, 3, 'the hand-authored README replaced the template unit');

      const known = new Set([
        'one',
        'one-instruction',
        'one.md',
        'two',
        'two-instruction',
        'two.md',
        'apply-command',
        'base',
        'README.md',
      ]);
      for (const candidate of reports) {
        assert.ok(known.has(candidate.id), `unexpected measured file ${candidate.id}`);
      }
    },
  );
});

test('reports total reachable words per root and overall without gating', async () => {
  await withProject(
    {
      'src/steps/one/instruction.md': unit('one-instruction', 'instruction', 'alpha beta gamma'),
      'src/steps/one/template.md': unit('one.md', 'template', 'one two'),
      'src/steps/two/instruction.md': unit(
        'two-instruction',
        'instruction',
        'delta epsilon\n\n[base](../../shared/references/base.md "required")',
      ),
      'src/steps/two/template.md': unit('two.md', 'template', 'four five'),
      'src/steps/apply/command.md': unit('apply-command', 'instruction', 'iota'),
      'src/shared/references/base.md': unit('base', 'reference', 'zeta eta theta'),
      'src/shared/rules/note.md': unit('note', 'rule', 'policy words'),
      'src/docs/guides/guide.md': unit(
        'guide-authoring',
        'doc',
        '# Guide\n\n{{include:note}}',
      ),
    },
    async (root) => {
      const totals = reach(root);
      const byRoot = new Map(totals.roots.map((entry) => [entry.id, entry.words]));
      assert.equal(byRoot.get('one-instruction'), 5);
      assert.equal(byRoot.get('two-instruction'), 8);
      assert.equal(byRoot.get('apply-command'), 1);
      assert.equal(byRoot.get('guide-authoring'), 4);
      assert.equal(totals.total, 18);

      const result = spawnSync(process.execPath, [STATS, root], { encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /two-instruction: 8 words/);
      assert.match(result.stdout, /total: 18 words/);
    },
  );

  await withProject(
    {
      'src/steps/one/instruction.md': unit('one-instruction', 'instruction', fill(600)),
    },
    (root) => {
      const result = spawnSync(process.execPath, [STATS, root], { encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /one-instruction: 602 words/);
    },
  );
});

test('counts a required edge authored in an included fragment after expansion', async () => {
  await withProject(
    {
      'src/entrypoints/entry.md': unit(
        'entry-instruction',
        'instruction',
        'Entry.\n\n{{include:fragment}}',
      ),
      'src/shared/procedures/fragment.md': unit(
        'fragment',
        'procedure',
        'Fragment prose.\n\n[leaf](../references/leaf.md "required")',
      ),
      'src/shared/references/leaf.md': unit('leaf', 'reference', 'Leaf words.'),
    },
    (root) => {
      const { reports } = measured(root);
      const words = report(reports, 'entry-instruction', 'unit-words');
      assert.equal(words.actual, 6);
      assert.equal(weightOf(words, 'leaf'), 2);
      const hops = report(reports, 'entry-instruction', 'unit-hops');
      assert.equal(hops.actual, 1);
      assert.equal(hops.contributors.at(-1)?.id, 'leaf');
      assert.equal(report(reports, 'fragment', 'rendered-words').actual, 3);
    },
  );
});

test('measures the README from the loaded project snapshot', async () => {
  await withProject({ 'README.md': fill(10, 'readme') }, async (root) => {
    const graph = analyze(load(root));
    const output = render(graph);
    const before = measure(graph, output);
    assert.equal(report(before, 'README.md', 'source-words', 'readme').actual, 10);

    await writeFile(join(root, 'README.md'), fill(200, 'changed'));
    const after = measure(graph, output);

    assert.deepEqual(after, before, 'measure read the README from disk a second time');
    assert.equal(report(after, 'README.md', 'source-words', 'readme').actual, 10);
  });
});

test('does not mutate the graph or the rendered output', async () => {
  await withProject(
    {
      'src/shared/rules/note.md': unit('note', 'rule', fill(20, 'note')),
      'src/steps/apply/command.md': unit(
        'apply-command',
        'instruction',
        'Intro.\n\n{{include:note}}',
      ),
    },
    (root) => {
      const graph = analyze(load(root));
      const output = render(graph);
      const bodies = new Map([...output.bodies].map(([id, body]) => [id, body]));
      const files = new Map([...output.files].map(([path, text]) => [path, text]));
      const units = new Map(
        [...graph.project.units].map(([id, value]) => [id, { ...value }]),
      );

      const first = measure(graph, output);
      const second = measure(graph, output);

      assert.deepEqual(second, first);
      assert.deepEqual(graph.project.units, units);
      assert.deepEqual(output.bodies, bodies);
      assert.deepEqual(output.files, files);
    },
  );
});
