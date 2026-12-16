// Checks that the bridge-patched consumer skills resolve their stable entrypoints
// when the installed schema has them and fall back to the baseline paths otherwise.
// Usage: node check-bridge-routes.mjs <consumer-repo-root>
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
if (!root) throw new Error('usage: check-bridge-routes.mjs <consumer-repo-root>');
const schema = join(root, 'openspec/schemas/superspec');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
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
const hasFallback = has('rules/review.md') && has('schema.yaml');

const routes = [];
function route(file, entry, fallback) {
  const text = read(file);
  assert(text.includes(entry), `${file}: missing entry path ${entry}`);
  assert(text.includes(fallback), `${file}: missing fallback ${fallback}`);
  if (has(entry)) {
    assert(has(entry), `${file}: entry path missing in schema: ${entry}`);
    routes.push(`${file}: ${entry} (entry)`);
  } else {
    assert(has('schema.yaml'), `${file}: fallback schema.yaml missing`);
    routes.push(`${file}: ${fallback} (baseline fallback)`);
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

const taskRun = read('skills/task-run/SKILL.md');
assert(taskRun.includes('entrypoints/ship-resume.md') && taskRun.includes('first unfinished step'), 'task-run resume wording');
const care = read('skills/task-run/references/care-github.md');
assert(!/\bstep (9|10|11)\b|steps (8 to 11|7 to 11)/.test(care), 'care-github still cites finalize step numbers');
route('skills/task-run/references/care-github.md', 'entrypoints/ship-resume.md', 'schema.yaml');
const finalizeHook = read('.agents/hooked-rules/repo-superspec-finalize.md');
assert(finalizeHook.includes('openspec/schemas/superspec/schema.yaml') && finalizeHook.includes('apply:'), 'finalize hook lacks post-tick fallback');
routes.push('.agents/hooked-rules/repo-superspec-finalize.md: schema.yaml apply: (post-tick fallback)');
const setup = read('skills/superspec-setup/SKILL.md');
assert(setup.includes("grep -rohE 'superpowers:[a-z0-9-]+' openspec/schemas/superspec"), 'setup name check is not recursive');
for (const rel of ['references/superspec-reminder.md']) {
  assert(
    read('skills/superspec-setup/' + rel) === read('.agents/hooked-rules/superspec-reminder.md'),
    'reminder template and repo rule copy differ',
  );
}
assert(/^apply:/m.test(read('openspec/schemas/superspec/schema.yaml')), 'schema has no top-level apply key');

console.log(`layout=${hasEntrypoints ? 'new-entrypoints' : 'baseline-rules'} entrypoints=${hasEntrypoints}`);
console.log(`fallback=${hasFallback}`);
for (const line of routes) console.log(line);
console.log('routes-ok');
