#!/bin/bash
# Scripted self-hosting cutover rehearsal (NOT a fresh agent session).
# Args: source-repo candidate-stage bridge-consumer bridge-patch rehearsal-repo evidence-dir expected-source-revision expected-candidate-digest expected-bridge-digest
set -euo pipefail
SOURCE_REPO="${1:?source repo path}"
CANDIDATE="${2:?candidate stage path}"
BRIDGE_SRC="${3:?bridge consumer checkout}"
BRIDGE_PATCH="${4:?bridge patch file}"
REPO="${5:?disposable rehearsal repo}"
EVID="${6:?evidence directory}"
EXPECT_SOURCE_REVISION="${7:?expected source git revision}"
EXPECT_CANDIDATE="${8:?expected candidate schema digest}"
EXPECT_BRIDGE="${9:?expected bridge patch digest}"
BIN="$EVID/bin"
GHSTATE="$EVID/gh"
CHANGE="restructure-superspec-authoring"
BRANCH="change/$CHANGE"
rm -rf "$REPO" "$EVID"
mkdir -p "$EVID" "$BIN" "$GHSTATE"
digest_candidate_stage() {
  (cd "$CANDIDATE" && find openspec/schemas/superspec -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum | cut -d' ' -f1)
}
digest_candidate_copy() {
  (cd "$REPO" && find openspec/schemas/superspec -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum | cut -d' ' -f1)
}
digest_bridge_patch() { sha256sum "$BRIDGE_PATCH" | cut -d' ' -f1; }
assert_frozen() {
  local phase="$1"
  local cand bridge source
  source="$(git -C "$SOURCE_REPO" rev-parse HEAD)"
  cand="$(digest_candidate_copy)"
  bridge="$(digest_bridge_patch)"
  if [ "$source" != "$EXPECT_SOURCE_REVISION" ]; then
    echo "STOP: source revision mismatch at $phase: $source" >&2
    exit 1
  fi
  if [ "$cand" != "$EXPECT_CANDIDATE" ]; then
    echo "STOP: candidate digest mismatch at $phase: $cand" >&2
    exit 1
  fi
  if [ "$bridge" != "$EXPECT_BRIDGE" ]; then
    echo "STOP: bridge digest mismatch at $phase: $bridge" >&2
    exit 1
  fi
  if ! diff -rq "$REPO/skills" "$BRIDGE_SRC/skills" >/dev/null; then
    echo "STOP: bridge skills differ at $phase" >&2
    exit 1
  fi
  if ! diff -rq "$REPO/.agents/hooked-rules" "$BRIDGE_SRC/.agents/hooked-rules" >/dev/null; then
    echo "STOP: bridge hook rules differ at $phase" >&2
    exit 1
  fi
  echo "frozen-ok $phase source=$source candidate=$cand bridge=$bridge"
}

[ "$(git -C "$SOURCE_REPO" rev-parse HEAD)" = "$EXPECT_SOURCE_REVISION" ] || { echo "bad source revision $(git -C "$SOURCE_REPO" rev-parse HEAD)" >&2; exit 1; }
[ "$(digest_candidate_stage)" = "$EXPECT_CANDIDATE" ] || { echo "bad candidate stage" >&2; exit 1; }
[ "$(digest_bridge_patch)" = "$EXPECT_BRIDGE" ] || { echo "bad bridge patch" >&2; exit 1; }

# --- prepare disposable copy -------------------------------------------------
git clone --quiet "$SOURCE_REPO" "$REPO"
cd "$REPO"
git config user.name 'Selfhost Rehearsal'
git config user.email 'selfhost@example.invalid'
git branch -f main HEAD
git checkout -q -b "$BRANCH"
if grep -q '^- \[ \] 4.3' "openspec/changes/$CHANGE/tasks.md"; then
  python3 - <<'PY'
from pathlib import Path
p=Path('openspec/changes/restructure-superspec-authoring/tasks.md')
s=p.read_text(); assert '- [ ] 4.3' in s; p.write_text(s.replace('- [ ] 4.3', '- [x] 4.3'))
PY
  git add "openspec/changes/$CHANGE/tasks.md"
  git commit -q -m 'docs(openspec): tick final task for self-hosting rehearsal'
elif ! grep -q '^- \[x\] 4.3' "openspec/changes/$CHANGE/tasks.md"; then
  echo "STOP: task 4.3 checkbox not found" >&2; exit 1
fi
rm -rf openspec/schemas/superspec
mkdir -p openspec/schemas
cp -a "$CANDIDATE/openspec/schemas/superspec" openspec/schemas/superspec
for t in tutorials guides concepts reference contributing; do
  mkdir -p "docs/$t"
  cp -a "$CANDIDATE/docs/$t/." "docs/$t/"
done
if [ -f "openspec/changes/$CHANGE/proof/integration/.pre-commit-config.yaml" ]; then
  cp "openspec/changes/$CHANGE/proof/integration/.pre-commit-config.yaml" .pre-commit-config.yaml
fi
if [ -f "openspec/changes/$CHANGE/proof/integration/.github/workflows/authoring.yml" ]; then
  mkdir -p .github/workflows
  cp "openspec/changes/$CHANGE/proof/integration/.github/workflows/authoring.yml" .github/workflows/authoring.yml
fi
if [ -f "openspec/changes/$CHANGE/proof/integration/AGENTS.md" ]; then
  cp "openspec/changes/$CHANGE/proof/integration/AGENTS.md" AGENTS.md
fi
if [ -f "openspec/changes/$CHANGE/proof/README.md" ]; then
  mv "openspec/changes/$CHANGE/proof/README.md" README.md
fi
cp -a "$BRIDGE_SRC/skills" ./skills
mkdir -p .agents/hooked-rules
cp -a "$BRIDGE_SRC/.agents/hooked-rules/." .agents/hooked-rules/
git add -A
git commit -q -m 'chore: overlay tested candidate package and bridge skills'
ln -s "$SOURCE_REPO/node_modules" node_modules
echo "node_modules" >> .git/info/exclude
assert_frozen "overlay"
BASE_MAIN="$(git rev-parse main)"
OVERLAY_HEAD="$(git rev-parse HEAD)"
{
  echo "method scripted-simulation"
  echo "fresh-agent-session no"
  echo "bridge-skills-source $BRIDGE_SRC/skills (copied locally; not loaded by a host agent)"
  echo "source-revision $EXPECT_SOURCE_REVISION"
  echo "candidate-digest $EXPECT_CANDIDATE"
  echo "bridge-patch-digest $EXPECT_BRIDGE"
  echo "main-base $BASE_MAIN"
  echo "overlay-head $OVERLAY_HEAD"
} > "$EVID/summary.txt"

# --- mocks -------------------------------------------------------------------
cat > "$BIN/in-session-subagent" <<'MOCK'
#!/bin/bash
echo "tool-call: $*" >> "$SUBAGENT_LOG"
if [ ! -f "$SUBAGENT_FAIL_MARKER" ]; then
  : > "$SUBAGENT_FAIL_MARKER"
  echo "Error: Model unavailable: rehearsal tool failure" >&2
  exit 1
fi
echo "Rehearsal review clean."
echo "Verdict: 0 critical, 0 high, 0 low"
exit 0
MOCK
chmod +x "$BIN/in-session-subagent"
export SUBAGENT_LOG="$EVID/subagent-tool.log"
export SUBAGENT_FAIL_MARKER="$EVID/subagent-failed-once.marker"
: > "$SUBAGENT_LOG"

cat > "$BIN/gh" <<'MOCK'
#!/usr/bin/env bash
echo "$*" >> "$GH_LOG"
state="$GH_STATE/pr.json"
sub1="${1:-}"; sub2="${2:-}"
if [ "$sub1" = "pr" ] && [ "$sub2" = "create" ]; then
  body_file=""; title=""; base="main"; head_branch=""; draft=false
  shift 2
  while [ $# -gt 0 ]; do
    case "$1" in
      --draft) draft=true; shift;;
      --body-file) body_file="$2"; shift 2;;
      --title) title="$2"; shift 2;;
      --base) base="$2"; shift 2;;
      --head) head_branch="$2"; shift 2;;
      *) shift;;
    esac
  done
  head_oid="$(git rev-parse HEAD)"
  python3 - "$state" "$body_file" "$title" "$base" "$head_oid" "$head_branch" "$draft" <<'PY'
import json, sys
state, body_file, title, base, head_oid, head_branch, draft = sys.argv[1:]
body = open(body_file).read()
pr = {"number": 1, "url": "https://github.com/rehearsal/superspec/pull/1", "state": "OPEN",
      "isDraft": draft == "true", "headRefOid": head_oid, "headRefName": head_branch,
      "baseRefName": base, "title": title,
      "mergeable": "MERGEABLE", "body": body, "reviewRequests": [], "reviews": [], "comments": [],
      "autoMergeRequest": None}
json.dump(pr, open(state, "w"))
print(pr["url"])
PY
  exit 0
fi
if [ "$sub1" = "pr" ] && [ "$sub2" = "list" ]; then echo '[]'; exit 0; fi
if [ "$sub1" = "pr" ] && [ "$sub2" = "view" ]; then
  shift 2
  fields=""; jqexpr=""
  while [ $# -gt 0 ]; do
    case "$1" in
      --json) fields="$2"; shift 2;;
      --jq) jqexpr="$2"; shift 2;;
      *) shift;;
    esac
  done
  python3 - "$state" "$fields" "$jqexpr" <<'PY'
import json, subprocess, sys
state, fields, jqexpr = sys.argv[1:]
pr = json.load(open(state))
if fields:
    out = {}
    for f in fields.split(','):
        out[f] = pr.get(f)
else:
    out = pr
text = json.dumps(out)
if jqexpr:
    r = subprocess.run(['jq', '-r', jqexpr], input=text, text=True, capture_output=True)
    sys.stdout.write(r.stdout)
    sys.exit(r.returncode)
print(text)
PY
  exit 0
fi
if [ "$sub1" = "pr" ] && [ "$sub2" = "edit" ]; then
  body_file=""
  shift 2
  while [ $# -gt 0 ]; do
    case "$1" in --body-file) body_file="$2"; shift 2;; *) shift;; esac
  done
  python3 - "$state" "$body_file" <<'PY'
import json, sys
state, body_file = sys.argv[1:]
pr = json.load(open(state))
pr["body"] = open(body_file).read()
json.dump(pr, open(state, "w"))
PY
  echo "edited"
  exit 0
fi
if [ "$sub1" = "pr" ] && [ "$sub2" = "checks" ]; then
  case "$*" in
    *--required*) echo "no required checks reported"; exit 0;;
    *) echo "BLOCKED: rehearsal policy reads no non-required check" >&2; exit 1;;
  esac
fi
if [ "$sub1" = "pr" ] && { [ "$sub2" = "ready" ] || [ "$sub2" = "merge" ]; }; then
  echo "BLOCKED: rehearsal stops before ready/merge" >&2; exit 1
fi
if [ "$sub1" = "repo" ] && [ "$sub2" = "view" ]; then
  echo '{"squashMergeAllowed":true,"mergeCommitAllowed":true,"rebaseMergeAllowed":true}'; exit 0
fi
if [ "$sub1" = "api" ]; then
  jqexpr=""
  prev=""
  for arg in "$@"; do
    if [ "$prev" = "--jq" ]; then jqexpr="$arg"; fi
    prev="$arg"
  done
  if [ -n "$jqexpr" ]; then
    jq -r "$jqexpr" <<'JSON'
{"protection":{"required_status_checks":{"contexts":[]}},"required_status_checks":[]}
JSON
    exit 0
  fi
  echo '[]'; exit 0
fi
echo "mock gh: unhandled: $*" >&2
exit 1
MOCK
chmod +x "$BIN/gh"
export GH_LOG="$EVID/gh.log"
export GH_STATE="$GHSTATE"
: > "$GH_LOG"
export PATH="$BIN:$PATH"
export HOME="$EVID/home"
mkdir -p "$HOME"
openspec config set profile custom >/dev/null 2>&1 || true
openspec config set workflows '["explore","new","continue","apply","ff","verify","sync","archive"]' >/dev/null 2>&1 || true

# --- whole-branch review (scripted mock in-session tool) ---------------------
assert_frozen "before-whole-branch-review"
openspec lifecycle actions --at change.apply.completed --json > "$EVID/lifecycle-actions.json"
openspec instructions apply --change "$CHANGE" --json > "$EVID/apply-all-done.json"
python3 - "$EVID/lifecycle-actions.json" "$EVID/apply-all-done.json" "$EVID/summary.txt" <<'PY'
import json, sys
actions = json.load(open(sys.argv[1])).get('actions', [])
action = next((a for a in actions if a.get('id') == 'superspec-apply-completed'), None)
assert action is not None and action.get('mode') == 'auto', actions
assert 'openspec/schemas/superspec/entrypoints/apply-completed.md' in action.get('instructions', ''), action
applied = json.load(open(sys.argv[2]))
assert applied.get('state') == 'all_done', applied.get('state')
completed = applied.get('lifecycle', {}).get('completed', [])
matched = next((a for a in completed if a.get('id') == 'superspec-apply-completed' and a.get('mode') == 'auto'), None)
assert matched is not None and 'openspec/schemas/superspec/entrypoints/apply-completed.md' in matched.get('instructions', ''), completed
with open(sys.argv[3], 'a') as out:
    out.write('lifecycle-action superspec-apply-completed auto\n')
    out.write('lifecycle-completed superspec-apply-completed auto\n')
print('lifecycle-hook-delivered')
PY
git diff --stat main...HEAD > "$EVID/whole-branch-diff.stat"
git rev-parse HEAD > "$EVID/whole-branch-head.txt"
set +e
"$BIN/in-session-subagent" --host opencode --model openai/gpt-6.2-sol#high --effort high --prompt "Review the whole branch for correctness. End with Verdict: <n> critical, <n> high, <n> low" > "$EVID/review-attempt-1.out" 2> "$EVID/review-attempt-1.err"
REVIEW1=$?
"$BIN/in-session-subagent" --host opencode --model openai/gpt-6.2-sol#high --effort high --prompt "Review the whole branch for correctness. End with Verdict: <n> critical, <n> high, <n> low" > "$EVID/review-attempt-2.out" 2> "$EVID/review-attempt-2.err"
REVIEW2=$?
set -e
cat "$EVID/review-attempt-1.out" "$EVID/review-attempt-1.err" > "$EVID/review-attempt-1.all"
cat "$EVID/review-attempt-2.out" "$EVID/review-attempt-2.err" > "$EVID/review-attempt-2.all"
echo "review-attempt-1-exit=$REVIEW1" >> "$EVID/summary.txt"
echo "review-attempt-2-exit=$REVIEW2" >> "$EVID/summary.txt"
[ "$REVIEW1" -ne 0 ] && [ "$REVIEW2" -eq 0 ]
reason_line="$(grep -E '^Error:' "$EVID/review-attempt-1.all" | head -1 || true)"
echo "whole-branch-failure-reason: error: ${reason_line#Error: }" >> "$EVID/summary.txt"
last_line="$(grep -v '^[[:space:]]*$' "$EVID/review-attempt-2.all" | tail -1)"
echo "whole-branch-verdict: $last_line" >> "$EVID/summary.txt"
case "$last_line" in "Verdict: 0 critical, 0 high, 0 low") ;; *) echo "bad verdict $last_line" >&2; exit 1;; esac
ROUND_HEAD="$(git rev-parse --short=7 HEAD)"
echo "Final: round 1/5, head $ROUND_HEAD, 0 critical, 0 high, 0 low" > "$EVID/whole-branch-progress.md"
# --- apply receipt -----------------------------------------------------------
assert_frozen "before-apply-receipt"
COUNT="$(git rev-list --count main..HEAD)"
RANGE="$(git rev-parse --short main)..$(git rev-parse --short HEAD)"
mkdir -p ".changes-dir"
cat > "openspec/changes/$CHANGE/apply.md" <<EOF
# Apply Receipt

**Change**: \`$CHANGE\`
**Iteration**: \`1\`
**Executor**: \`executing-plans\`

---

## Workspace

- **Worktree**: \`$REPO\`
- **Branch**: \`$BRANCH\`
- **Session checkout**: \`$REPO\`
- **Session branch**: \`$BRANCH\`

---

## Commits

- **Range**: \`$RANGE\`
- **Count**: \`$COUNT\`

---

## Tasks

- **Completed**: \`15 of 15\` checkboxes in tasks.md flipped to \`- [x]\`
- **Remaining**: \`none\`

---

## Next step

\`Produce verify.md per openspec instructions verify --change $CHANGE\`
EOF
git add "openspec/changes/$CHANGE/apply.md"
git commit -q -m "docs(openspec): apply receipt for $CHANGE"
APPLY_HEAD="$(git rev-parse HEAD)"
echo "apply-receipt-head $APPLY_HEAD" >> "$EVID/summary.txt"

# --- verify ------------------------------------------------------------------
assert_frozen "before-verify"
checked_tree() {
  local c="openspec/changes/$CHANGE"
  local idx
  idx="$(git rev-parse --git-dir)/superspec-checked-tree.$$.idx"
  rm -f "$idx" "$idx.lock"
  GIT_INDEX_FILE="$idx" git read-tree HEAD
  GIT_INDEX_FILE="$idx" git add -A
  GIT_INDEX_FILE="$idx" git rm -r -q --cached --ignore-unmatch -- \
    "$c/apply.md" "$c/verify.md" "$c/finalize.md" "$c/retrospective.md" "$c/brainstorm.md"
  local tree
  tree="$(GIT_INDEX_FILE="$idx" git write-tree)"
  rm -f "$idx" "$idx.lock"
  echo "$tree"
}
TREE1="$(checked_tree)"
openspec validate --all --json > "$EVID/verify-openspec.json"
pnpm check > "$EVID/verify-pnpm-check.log" 2>&1
TEST_COUNT="$(grep -E '^ℹ tests [0-9]+$' "$EVID/verify-pnpm-check.log" | tail -1 | awk '{print $3}')"
TEST_FAIL="$(grep -E '^ℹ fail [0-9]+$' "$EVID/verify-pnpm-check.log" | tail -1 | awk '{print $3}')"
case "$TEST_COUNT" in ''|*[!0-9]*) echo "STOP: could not read test count" >&2; exit 1;; esac
[ "$TEST_FAIL" = "0" ] || { echo "STOP: pnpm check had test failures: $TEST_FAIL" >&2; exit 1; }
echo "verify-test-count $TEST_COUNT" >> "$EVID/summary.txt"
TREE2="$(checked_tree)"
[ "$TREE1" = "$TREE2" ]
HEAD1="$(git rev-parse HEAD)"
cat > "openspec/changes/$CHANGE/verify.md" <<EOF
# Verification Report

**Change**: \`$CHANGE\`
**Checked head**: \`$HEAD1\`
**Checked tree**: \`$TREE1\`
**Iteration**: \`1\`
**Verifier**: \`self-hosting rehearsal\`

---

## 1. Structural Validation (\`openspec validate --all --json\`)

- [x] All items \`"valid": true\`

**Result**:

\`\`\`text
openspec validate --all --json: all items valid (exit 0)
\`\`\`

## 2. Task Completion (\`tasks.md\`)

- [x] All \`- [ ]\` have been changed to \`- [x]\`

**Incomplete tasks** (if any):

| Task | Reason incomplete | Blocks archive? |
|---|---|---|
| — | — | — |

---

## 3. Delta Spec Sync State

| Capability | Sync status | Notes |
|---|---|---|
| all seven capabilities | ✗ pending sync | archive step 6 syncs them |

---

## 4. Design / Specs Coherence Spot Check

| Sample item | design description | specs counterpart | Gap |
|---|---|---|---|
| authored domains and entry points | \`design.md\` Decisions Sources/Composition/Gates | \`specs/authoring-composition\`, \`specs/authoring-validation\` | none |

**Drift warnings**: None

## 5. Implementation Signal

- [x] No unstaged files in the worktree
- [x] Checked tree computed again after the checks equals the recorded one

**Commit range**: \`$RANGE\`
**Checks**: \`pnpm check\` exit 0 ($TEST_COUNT tests pass, static check clean)

## Overall Decision

- [x] ✅ PASS
- [ ] ⚠️ PASS_WITH_WARNINGS
- [ ] ❌ FAIL

**Next step**: Produce the finalize artifact.
EOF
echo "checked-tree $TREE1" >> "$EVID/summary.txt"
echo "verify-head $(git rev-parse HEAD)" >> "$EVID/summary.txt"
git add "openspec/changes/$CHANGE/verify.md"
git commit -q -m "docs(openspec): verification report for $CHANGE"
VERIFY_HEAD="$(git rev-parse HEAD)"
echo "verify-commit-head $VERIFY_HEAD" >> "$EVID/summary.txt"

# --- finalize ----------------------------------------------------------------
assert_frozen "before-finalize"
# Step 1 Gate: verify PASS, tasks ticked, no finalize, checked tree matches
grep -q '^\- \[x\] ✅ PASS' "openspec/changes/$CHANGE/verify.md"
! grep -q '^\- \[ \]' "openspec/changes/$CHANGE/tasks.md"
[ ! -e "openspec/changes/$CHANGE/finalize.md" ]
TREE_GATE="$(checked_tree)"
[ "$TREE_GATE" = "$TREE1" ]
[ -z "$(git status --porcelain)" ]
echo "gate-pass checked-tree=$TREE_GATE" >> "$EVID/summary.txt"
# origin + pushes (steps 2-3)
rm -rf "$EVID/origin.git"
git init -q --bare "$EVID/origin.git"
git remote remove origin 2>/dev/null || true
git remote add origin "$EVID/origin.git"
git push -q origin main
git push -q -u origin "$BRANCH"
# Step 4 merge-back one checkout recheck tree
TREE_MERGE="$(checked_tree)"
[ "$TREE_MERGE" = "$TREE1" ]
# Step 5 receipt
ARCHIVE_DIR="openspec/changes/archive/2026-12-16-$CHANGE"
cat > "openspec/changes/$CHANGE/finalize.md" <<EOF
# Finalize Receipt

**Change**: \`$CHANGE\`
**Outcome**: \`pr-created\`

## Branch state
- **Branch**: \`$BRANCH\`
- **Base branch**: \`main\`
- **Final state**: \`pending\`
- **PR URL**: \`pending\`
- **Archive**: \`pending\`

## Workspace
- **Worktree**: \`$REPO\`

## Orientation
- **Orientation**: \`PR body\`

## Tests
- **Baseline status at finish**: \`passing\`

## Next step
- \`pr-created\`: "Continue the ship flow at step 6 (archive); on a later entry, at the first step not done."
EOF
git add "openspec/changes/$CHANGE/finalize.md"
git commit -q -m "docs(openspec): finalize receipt for $CHANGE"
# Step 6 archive
openspec archive "$CHANGE" --yes --json > "$EVID/archive.json"
ARCHIVED_PATH="$(python3 -c "import json;print(json.load(open('$EVID/archive.json'))['archive']['path'])")"
ARCHIVED_REL="${ARCHIVED_PATH#$REPO/}"
ARCHIVED_FINALIZE="$ARCHIVED_REL/finalize.md"
openspec validate --all --json > "$EVID/archive-validate.json"
git add -A openspec/changes openspec/specs
git commit -q -m "docs(openspec): archive $CHANGE"
ARCHIVE_HEAD="$(git rev-parse HEAD)"
echo "archive-head $ARCHIVE_HEAD" >> "$EVID/summary.txt"
echo "archived-path $ARCHIVED_REL" >> "$EVID/summary.txt"
# Step 7 draft PR
cat > "$EVID/pr-body.md" <<EOF
<!-- superspec:orientation -->
## Orientation

- Change: $CHANGE
- Capabilities: authoring-composition, authoring-validation; modified review/schema contracts
- Reading order: archived proposal, specs, design, diff, verify.md
- Tasks: all ticked
- Iterations: 1
- Verify: PASS, checked tree $TREE1
- Tests: pnpm check exit 0
- Retrospective: none

## Decided without you

- none (rehearsal)
<!-- superspec:orientation -->
EOF
PR_URL="$(gh pr create --draft --base main --head "$BRANCH" --title "feat: superspec authoring restructuring" --body-file "$EVID/pr-body.md")"
python3 - "$ARCHIVED_FINALIZE" "$PR_URL" "$ARCHIVED_REL" <<'PY'
import sys, re
path, url, archive = sys.argv[1:]
s = open(path).read()
s = s.replace('- **Final state**: `pending`', '- **Final state**: `pr-open`')
s = s.replace('- **PR URL**: `pending`', f'- **PR URL**: `{url}`')
s = s.replace('- **Archive**: `pending`', f'- **Archive**: `{archive}, specs synced: yes`')
open(path, 'w').write(s)
PY
git add "$ARCHIVED_FINALIZE"
git commit -q -m "docs(openspec): record pull request for $CHANGE"
git push -q origin "$BRANCH"
# step 7 done condition checks
git fetch -q origin "$BRANCH"
C_COMMIT="$(git log -1 --format=%H -- "$ARCHIVED_FINALIZE")"
git merge-base --is-ancestor "$C_COMMIT" "origin/$BRANCH"
[ -z "$(git status --porcelain -- "$ARCHIVED_FINALIZE")" ]
DRAFT_HEAD="$(git rev-parse HEAD)"
python3 - "$GHSTATE/pr.json" "$DRAFT_HEAD" <<'PY'
import json, sys
path, head = sys.argv[1:]
pr = json.load(open(path))
pr['headRefOid'] = head
json.dump(pr, open(path, 'w'))
PY
echo "draft-pr-url $PR_URL" >> "$EVID/summary.txt"
echo "draft-pr-commit $DRAFT_HEAD" >> "$EVID/summary.txt"
assert_frozen "after-step7-before-reentry"

# --- scripted safe finalize re-entry (not a fresh agent session) ------------------------------------
# Re-entry 1: locate, monitor draft, head review, stop before Ready.
assert_frozen "reentry-1-start"
LOCATE_1="$(python3 - "$REPO" "$ARCHIVED_REL" "$ARCHIVED_FINALIZE" "$EVID" <<'PY'
import re, sys, json, subprocess, os
repo, archived, fin, evid = sys.argv[1:]
pr = json.load(open(os.path.join(evid, 'gh/pr.json')))
receipt = open(f'{repo}/{fin}').read()
step7_done = (pr['state'] in ('OPEN','MERGED') and 'PR URL**: `https://' in receipt and
              'https://' in receipt)
print(f"checkout={repo}; archived={archived}; step6_reached=yes; step7_done={'yes' if step7_done else 'no'}; next=step 8 Monitor draft")
PY
)"
echo "scripted-reentry-1: $LOCATE_1" >> "$EVID/summary.txt"
# step 8 ready gate checks (rulesets + classic protection; no required checks -> read none)
gh pr view 1 --json state,isDraft,mergeable,headRefOid,baseRefName,comments,reviews,reviewRequests,autoMergeRequest > "$EVID/monitor-pr.json"
gh api repos/rehearsal/superspec/rules/branches/main > "$EVID/monitor-rules.json"
gh api repos/rehearsal/superspec/branches/main --jq '.protection.required_status_checks.contexts' > "$EVID/monitor-classic-rules.json"
python3 - "$EVID/monitor-pr.json" "$EVID/monitor-rules.json" "$EVID/monitor-classic-rules.json" <<'PY'
import json, sys
pr=json.load(open(sys.argv[1]))
rules=json.load(open(sys.argv[2]))
classic=open(sys.argv[3]).read().strip()
required=set()
for rule in rules:
    if rule.get('type')=='required_status_checks':
        for entry in rule.get('parameters', {}).get('required_status_checks', []):
            if isinstance(entry, dict):
                context = entry.get('context') or entry.get('name')
                if context:
                    required.add(context)
            elif entry:
                required.add(str(entry))
if classic:
    try:
        parsed = json.loads(classic)
    except json.JSONDecodeError:
        parsed = classic.splitlines()
    if isinstance(parsed, list):
        required.update(x for x in parsed if x)
    elif parsed:
        required.add(str(parsed))
assert not required, f'rehearsal expected no required checks, got {required}'
assert pr['mergeable'] != 'CONFLICTING'
assert pr['comments'] == [] and pr['reviews'] == []
print('ready-gate-holds')
PY
# step 9 head review (scripted mock in-session tool)
PR_HEAD="$(gh pr view 1 --json headRefOid --jq .headRefOid)"
"$BIN/in-session-subagent" --host opencode --model openai/gpt-6.2-sol#high --effort high --prompt "Review the head. End with Verdict: <n> critical, <n> high, <n> low" > "$EVID/head-review.out" 2> "$EVID/head-review.err"
head_verdict="$(cat "$EVID/head-review.out" "$EVID/head-review.err" | grep -v '^[[:space:]]*$' | tail -1)"
[ "$head_verdict" = "Verdict: 0 critical, 0 high, 0 low" ]
LINE="Head review: 1 rounds, reviewer rehearsal-model, clean, head $PR_HEAD"
python3 - "$EVID/gh/pr.json" "$LINE" "$EVID" <<'PY'
import json, sys, os, re
path, line, evid = sys.argv[1:]
pr=json.load(open(path))
body=pr['body']
body=re.sub(r'^Head review:.*$', '', body, flags=re.M)
body=body.replace('## Decided without you', line+'\n\n## Decided without you', 1)
pr['body']=body
json.dump(pr, open(path,'w'))
open(os.path.join(evid, 'head-review-line.txt'),'w').write(line+'\n')
PY
python3 - "$EVID" <<'PY'
import json, sys, os
evid = sys.argv[1]
open(os.path.join(evid, 'pr-body-edited.md'),'w').write(json.load(open(os.path.join(evid, 'gh/pr.json')))['body'])
PY
gh pr edit 1 --body-file "$EVID/pr-body-edited.md" >/dev/null
python3 - "$EVID/gh/pr.json" "$LINE" "$PR_HEAD" <<'PY'
import json, sys
pr=json.load(open(sys.argv[1])); line=sys.argv[2]; head=sys.argv[3]
body=pr['body']
markers=[i for i in range(len(body)) if body.startswith('<!-- superspec:orientation -->', i)]
assert len(markers) >= 2
segment=body[markers[0]:markers[1]]
before=segment.split('## Decided without you')[0]
assert before.count('Head review:') == 1, before
assert line in before and line.endswith(head)
print('head-review-record-valid')
PY
echo "head-review-line $LINE" >> "$EVID/summary.txt"
echo "head-review-verdict $head_verdict" >> "$EVID/summary.txt"
# re-entry 1 stops before step 10 Ready
if grep -Eq 'pr (ready|merge)' "$GH_LOG"; then echo "STOP: ready/merge called" >&2; exit 1; fi
echo "scripted-reentry-1-stop=stopped before step 10 Ready; no gh pr ready or gh pr merge call" >> "$EVID/summary.txt"
assert_frozen "reentry-1-end"

# Re-entry 2 (retry/idempotence): locate again and stop at the same boundary.
assert_frozen "reentry-2-start"
LOCATE_2="$(python3 - "$REPO" "$ARCHIVED_REL" "$ARCHIVED_FINALIZE" "$EVID" <<'PY'
import json, sys, os
repo, archived, fin, evid = sys.argv[1:]
pr = json.load(open(os.path.join(evid, 'gh/pr.json')))
body = pr['body']
markers=[i for i in range(len(body)) if body.startswith('<!-- superspec:orientation -->', i)]
segment=body[markers[0]:markers[1]]
head=pr['headRefOid']
line_ok = f'head {head}' in segment.split('## Decided without you')[0]
print(f"checkout={repo}; archived={archived}; step9_done={'yes' if line_ok else 'no'}; next=step 10 Ready; stop=before Ready")
PY
)"
echo "scripted-reentry-2: $LOCATE_2" >> "$EVID/summary.txt"
if grep -Eq 'pr (ready|merge)' "$GH_LOG"; then echo "STOP: ready/merge called" >&2; exit 1; fi
assert_frozen "reentry-2-end"
if [ -n "$(git status --porcelain)" ]; then echo "STOP: worktree not clean" >&2; git status --short >&2; exit 1; fi
echo "final-head $(git rev-parse HEAD)" >> "$EVID/summary.txt"
echo "mock-gh-calls:" >> "$EVID/summary.txt"
cat "$GH_LOG" >> "$EVID/summary.txt"
echo "REHEARSAL OK"
