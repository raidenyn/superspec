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
const markers = {
  'reviewer-docs': '<!-- superspec:child-role=reviewer-docs -->',
  'reviewer-implementation': '<!-- superspec:child-role=reviewer-implementation -->',
  writer: '<!-- superspec:child-role=writer -->',
};
const markerFiles = Object.fromEntries(
  Object.entries(markers).map(([role, marker]) => [
    role,
    files.filter((path) => readFileSync(path, 'utf8').includes(marker)).map((path) => path.slice(schemaDir.length + 1)),
  ]),
);
const markerReferencePresent = existsSync(join(schemaDir, 'references/child-role.md'));
const markedPrompt = (marker) => `  ${marker}\nReview the branch.`;
const markedRoles = (hostInput) => Object.fromEntries(
  Object.entries(markers).map(([role, marker]) => [
    role,
    classifyChild(hostInput(markedPrompt(marker)), cwd, [], home)?.role ?? null,
  ]),
);
const result = {
  schema_files_checked: files.length,
  obsolete_cli_or_restriction_hits: hits,
  mapping_trial_present: existsSync(join(schemaDir, 'references/mapping-trial.md')),
  child_role_marker_reference_present: markerReferencePresent,
  child_role_marker_files: markerFiles,
  child_role_markers_present: Object.values(markerFiles).every((paths) => paths.length > 0),
  all_three_marker_strings_owned_once: Object.values(markerFiles).every((paths) => paths.length === 1 && paths[0] === 'references/child-role.md'),
  consumer_in_session_claude_general: classifyChild(claude({ subagent_type: 'general-purpose' }), cwd, [], home)?.role ?? null,
  consumer_in_session_claude_no_type: classifyChild(claude({}), cwd, [], home)?.role ?? null,
  consumer_in_session_opencode_general: classifyChild(opencode({ agent: 'general' }), cwd, [], home)?.role ?? null,
  consumer_marked_claude: markedRoles((prompt) => claude({ subagent_type: 'general-purpose', prompt })),
  consumer_marked_opencode: markedRoles((prompt) => opencode({ agent: 'general', prompt })),
  legacy_cli_claude_plan: shellChildRole('claude -p "review" --permission-mode plan')?.role ?? null,
  legacy_cli_opencode_readonly: shellChildRole(`OPENCODE_CONFIG_CONTENT='{"agent":{"probe-reviewer":{"permission":{"edit":"deny"}}}}' opencode run --standalone --agent probe-reviewer "review"`)?.role ?? null,
  c17_status: 'unresolved',
  consumer_marker_mapping: 'pending raidenyn/agentic-development-skills#194 (added to project #6); consumer classifier is unchanged until released',
};
rmSync(temp, { recursive: true, force: true });
result.compatibility = 'PR17 removes the emitted CLI reviewer recipes the consumer classifier recognized. The Superspec candidate now emits exact child-role markers for the consumer bridge tracked in raidenyn/agentic-development-skills#194, but the unchanged consumer classifier still sees generic in-session subagent calls as writer (never review). C17 remains unresolved and requires #194 release plus owner-approved replacement or retirement; no fixed claim is made.';
console.log(JSON.stringify(result, null, 2));
