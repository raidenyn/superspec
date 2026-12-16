// Checks that the bridge-patched consumer skills resolve their stable entrypoints
// when the installed schema has them and fall back to the actual baseline files
// otherwise. Usage: node check-bridge-routes.mjs <consumer-repo-root>
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
if (!root) throw new Error('usage: check-bridge-routes.mjs <consumer-repo-root>');
const schema = join(root, 'openspec/schemas/superspec');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const schemaText = read('openspec/schemas/superspec/schema.yaml');
const has = (rel) => existsSync(join(schema, rel));
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const entrypoints = [
  'entrypoints/reviewer-selection.md',
  'entrypoints/breakdown-review.md',
  'entrypoints/head-review.md',
  'entrypoints/ship-resume.md',
];
const hasEntrypoints = entrypoints.every((rel) => has(rel));
const schemaFinalize = /^  - id: finalize$/m.test(schemaText) && /^    instruction:/m.test(schemaText);
const schemaApply = /^apply:/m.test(schemaText);

function checkFallback(fallback) {
  if (fallback === 'rules/review.md') {
    assert(has('rules/review.md'), 'baseline fallback rules/review.md is missing');
    return 'rules/review.md exists';
  }
  if (fallback === 'schema.yaml' || fallback === 'finalize') {
    assert(has('schema.yaml'), 'baseline fallback schema.yaml is missing');
    assert(schemaFinalize, 'baseline fallback schema.yaml has no finalize instruction');
    return 'schema.yaml finalize exists';
  }
  if (fallback === 'apply:') {
    assert(has('schema.yaml'), 'baseline fallback schema.yaml is missing');
    assert(schemaApply, 'baseline fallback schema.yaml has no top-level apply key');
    return 'schema.yaml top-level apply exists';
  }
  throw new Error(`unknown fallback ${fallback}`);
}

const routes = [];
function route(file, entry, fallback) {
  const text = read(file);
  assert(text.includes(entry), `${file}: missing entry path ${entry}`);
  assert(text.includes(fallback), `${file}: missing fallback name ${fallback}`);
  if (has(entry)) {
    routes.push(`${file}: ${entry} (entry present)`);
  } else {
    routes.push(`${file}: ${fallback} (${checkFallback(fallback)})`);
  }
}

route('skills/task-run/SKILL.md', 'entrypoints/reviewer-selection.md', 'rules/review.md');
route('skills/task-run/SKILL.md', 'entrypoints/ship-resume.md', 'schema.yaml');
route('skills/task-run/references/item-run.md', 'entrypoints/reviewer-selection.md', 'rules/review.md');
route('skills/task-run/references/workflow-run.md', 'entrypoints/ship-resume.md', 'finalize');
route('skills/rfc-breakdown/SKILL.md', 'entrypoints/breakdown-review.md', 'rules/review.md');
route('skills/milestone-breakdown/SKILL.md', 'entrypoints/breakdown-review.md', 'rules/review.md');
route('skills/milestone-breakdown/SKILL.md', 'entrypoints/reviewer-selection.md', 'rules/review.md');
route('skills/task-run/references/care-github.md', 'entrypoints/ship-resume.md', 'schema.yaml');
route('skills/superspec-setup/references/superspec-reminder.md', 'entrypoints/ship-resume.md', 'schema.yaml');
route('.agents/hooked-rules/superspec-reminder.md', 'entrypoints/ship-resume.md', 'schema.yaml');
route('skills/task-run/references/care-github.md', 'entrypoints/ship-resume.md', 'schema.yaml');

const taskRun = read('skills/task-run/SKILL.md');
assert(taskRun.includes('entrypoints/ship-resume.md') && taskRun.includes('first unfinished step'), 'task-run resume wording');
const care = read('skills/task-run/references/care-github.md');
assert(!/\bstep (9|10|11)\b|steps (8 to 11|7 to 11)/.test(care), 'care-github still cites finalize step numbers');
const finalizeHook = read('.agents/hooked-rules/repo-superspec-finalize.md');
assert(finalizeHook.includes('openspec/schemas/superspec/schema.yaml') && finalizeHook.includes('apply:'), 'finalize hook lacks post-tick fallback');
routes.push(`.agents/hooked-rules/repo-superspec-finalize.md: apply: (${checkFallback('apply:')})`);
const setup = read('skills/superspec-setup/SKILL.md');
assert(setup.includes("grep -rohE 'superpowers:[a-z0-9-]+' openspec/schemas/superspec"), 'setup name check is not recursive');
assert(
  read('skills/superspec-setup/references/superspec-reminder.md') === read('.agents/hooked-rules/superspec-reminder.md'),
  'reminder template and repo rule copy differ',
);

console.log(`layout=${hasEntrypoints ? 'new-entrypoints' : 'baseline-rules'} entrypoints=${hasEntrypoints}`);
for (const line of routes) console.log(line);
console.log('routes-ok');
