// C17 impact check for the PR17 candidate. Usage: node check-c17.mjs <schema-dir> <consumer-repo>
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [schemaDir, consumerRoot] = process.argv.slice(2);
if (!schemaDir || !consumerRoot) throw new Error('usage: check-c17.mjs <schema-dir> <consumer-repo>');
const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else files.push(path);
  }
}
walk(schemaDir);
const obsolete = /claude -p|opencode run|--standalone|PIPESTATUS|--permission-mode|OPENCODE_CONFIG_CONTENT|SIGKILL|INTEGRATION\.md|Reviewer restriction/;
const hits = files.filter((path) => obsolete.test(readFileSync(path, 'utf8'))).map((path) => path.slice(schemaDir.length + 1));
const childrenModule = join(consumerRoot, 'skills/agent-harness-hooked-rules/assets/hooked-rules/lib/children.mjs');
const { classifyChild, shellChildRole } = await import(pathToFileURL(childrenModule).href);
const temp = `/tmp/opencode/c17-empty-repo-${process.pid}`;
import { mkdirSync, rmSync } from 'node:fs';
mkdirSync(temp, { recursive: true });
const cwd = temp;
const home = temp;
const claude = (input) => ({ type: 'tool.before', host: 'claude-code', tool: { name: 'Agent', kind: 'other', input, callId: 'c' } });
const opencode = (input) => ({ type: 'tool.before', host: 'opencode', tool: { name: 'subagent', kind: 'other', input, callId: 'c' } });
const result = {
  schema_files_checked: files.length,
  obsolete_cli_or_restriction_hits: hits,
  mapping_trial_present: existsSync(join(schemaDir, 'references/mapping-trial.md')),
  consumer_in_session_claude_general: classifyChild(claude({ subagent_type: 'general-purpose' }), cwd, [], home)?.role ?? null,
  consumer_in_session_claude_no_type: classifyChild(claude({}), cwd, [], home)?.role ?? null,
  consumer_in_session_opencode_general: classifyChild(opencode({ agent: 'general' }), cwd, [], home)?.role ?? null,
  legacy_cli_claude_plan: shellChildRole('claude -p "review" --permission-mode plan')?.role ?? null,
  legacy_cli_opencode_readonly: shellChildRole(`OPENCODE_CONFIG_CONTENT='{"agent":{"probe-reviewer":{"permission":{"edit":"deny"}}}}' opencode run --standalone --agent probe-reviewer "review"`)?.role ?? null,
};
rmSync(temp, { recursive: true, force: true });
result.compatibility = 'PR17 removes the emitted CLI reviewer recipes the consumer classifier recognized. The in-session subagent calls PR17 directs at Claude Code/OpenCode classify as writer (never review) under the unchanged consumer classifier, so C17 has no continued-compatibility claim; it requires an owner-approved consumer replacement or retirement.';
console.log(JSON.stringify(result, null, 2));
