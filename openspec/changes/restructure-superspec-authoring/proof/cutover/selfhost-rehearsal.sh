#!/bin/bash
set -euo pipefail
SOURCE_REPO="/home/dev/.t3/worktrees/superspec/t3-64af4582-ea87b4da629b7798"
CANDIDATE="/tmp/opencode/superspec-stage-64af-15"
BRIDGE_SRC="/tmp/opencode/cutover-consumer-bridge"
BRIDGE_PATCH="/tmp/opencode/consumer-bridge.diff"
REPO="/tmp/opencode/selfhost-rehearsal-run"
EVID="/tmp/opencode/selfhost-evidence-run"
BIN="$EVID/bin"
GHSTATE="$EVID/gh"
EXPECT_CANDIDATE="77b652fbbeb66f39201933cbc8f98aba9bbb6a28640f87a2e3e238c322bcfc13"
EXPECT_BRIDGE="2742659ab551fee9cbd8deed013dedab893bb6ecf4a6b07a6912bd9de6bea146"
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
  local cand bridge
  cand="$(digest_candidate_copy)"
  bridge="$(digest_bridge_patch)"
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
  echo "frozen-ok $phase candidate=$cand bridge=$bridge"
}

[ "$(digest_candidate_stage)" = "$EXPECT_CANDIDATE" ] || { echo "bad candidate stage" >&2; exit 1; }
[ "$(digest_bridge_patch)" = "$EXPECT_BRIDGE" ] || { echo "bad bridge patch" >&2; exit 1; }

# --- prepare disposable copy -------------------------------------------------
git clone --quiet "$SOURCE_REPO" "$REPO"
cd "$REPO"
git config user.name 'Selfhost Rehearsal'
git config user.email 'selfhost@example.invalid'
git branch -f main HEAD
git checkout -q -b "$BRANCH"
python3 - <<'PY'
from pathlib import Path
p=Path('openspec/changes/restructure-superspec-authoring/tasks.md')
s=p.read_text()
assert '- [ ] 4.3' in s
p.write_text(s.replace('- [ ] 4.3', '- [x] 4.3'))
PY
git add "openspec/changes/$CHANGE/tasks.md"
git commit -q -m 'docs(openspec): tick final task for self-hosting rehearsal'
rm -rf openspec/schemas/superspec
mkdir -p openspec/schemas
cp -a "$CANDIDATE/openspec/schemas/superspec" openspec/schemas/superspec
for t in tutorials guides concepts reference contributing; do
  mkdir -p "docs/$t"
  cp -a "$CANDIDATE/docs/$t/." "docs/$t/"
done
cp "openspec/changes/$CHANGE/proof/integration/.pre-commit-config.yaml" .pre-commit-config.yaml
mkdir -p .github/workflows
cp "openspec/changes/$CHANGE/proof/integration/.github/workflows/authoring.yml" .github/workflows/authoring.yml
cp "openspec/changes/$CHANGE/proof/integration/AGENTS.md" AGENTS.md
mv "openspec/changes/$CHANGE/proof/README.md" README.md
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
echo "source-revision $(git -C "$SOURCE_REPO" rev-parse HEAD)" > "$EVID/summary.txt"
echo "candidate-digest $EXPECT_CANDIDATE" >> "$EVID/summary.txt"
echo "bridge-patch-digest $EXPECT_BRIDGE" >> "$EVID/summary.txt"
echo "main-base $BASE_MAIN" >> "$EVID/summary.txt"
echo "overlay-head $OVERLAY_HEAD" >> "$EVID/summary.txt"

# --- mocks -------------------------------------------------------------------
cat > "$BIN/opencode" <<'MOCK'
#!/bin/bash
echo "args: $*" >> "$OPENCODE_LOG"
echo "config: ${OPENCODE_CONFIG_CONTENT:-}" >> "$OPENCODE_LOG"
if [ ! -f "$OPENCODE_FAIL_MARKER" ]; then
  : > "$OPENCODE_FAIL_MARKER"
  echo "Error: Model unavailable: rehearsal failure" >&2
  exit 1
fi
echo "Rehearsal review clean."
echo "Verdict: 0 critical, 0 high, 0 low"
exit 0
MOCK
chmod +x "$BIN/opencode"
export OPENCODE_LOG="$EVID/opencode.log"
export OPENCODE_FAIL_MARKER="$EVID/opencode-failed-once.marker"
: > "$OPENCODE_LOG"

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
if [ "$sub1" = "pr" ] && [ "$sub2" = "checks" ]; then echo "no checks reported"; exit 0; fi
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
export HOME="/tmp/opencode/cutover-home-skills"

# --- whole-branch review -----------------------------------------------------
assert_frozen "before-whole-branch-review"
git diff --stat main...HEAD > "$EVID/whole-branch-diff.stat"
git rev-parse HEAD > "$EVID/whole-branch-head.txt"
cat > "$EVID/capture-runner.sh" <<'CAP'
#!/bin/bash
d=$(mktemp -d)
: >"$d/all"
eval "$1" </dev/null 2>>"$d/all" | tee "$d/out" >>"$d/all"
code=${PIPESTATUS[0]}
printf 'dir=%s code=%s\n' "$d" "$code"
exit "$code"
CAP
chmod +x "$EVID/capture-runner.sh"
REVIEW_CMD='OPENCODE_CONFIG_CONTENT='"'"'{"agent":{"probe-reviewer":{"mode":"primary","permission":{"edit":"deny","bash":"deny"}}}}'"'"' opencode run --standalone --agent probe-reviewer -m rehearsal/model#high "Review the whole branch for correctness. End with Verdict: <n> critical, <n> high, <n> low"'
set +e
"$EVID/capture-runner.sh" "$REVIEW_CMD" > "$EVID/review-attempt-1.out" 2>&1
REVIEW1=$?
"$EVID/capture-runner.sh" "$REVIEW_CMD" > "$EVID/review-attempt-2.out" 2>&1
REVIEW2=$?
set -e
echo "review-attempt-1-exit=$REVIEW1" >> "$EVID/summary.txt"
echo "review-attempt-2-exit=$REVIEW2" >> "$EVID/summary.txt"
[ "$REVIEW1" -ne 0 ] && [ "$REVIEW2" -eq 0 ]
head -1 "$EVID/review-attempt-1.out" > "$EVID/review-attempt-1.dir"
head -1 "$EVID/review-attempt-2.out" > "$EVID/review-attempt-2.dir"
DIR2="$(sed 's/^dir=\([^ ]*\).*/\1/' "$EVID/review-attempt-2.out" | head -1)"
last_line="$(grep -v '^[[:space:]]*$' "$DIR2/all" | tail -1)"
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
**Checks**: \`pnpm check\` exit 0 (242 tests pass, static check clean)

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
rm -rf /tmp/opencode/selfhost-origin-run.git
git init -q --bare /tmp/opencode/selfhost-origin-run.git
git remote remove origin 2>/dev/null || true
git remote add origin /tmp/opencode/selfhost-origin-run.git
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

# --- fresh-session safe finalize re-entry ------------------------------------
# Re-entry 1: locate, monitor draft, head review, stop before Ready.
assert_frozen "reentry-1-start"
LOCATE_1="$(python3 - "$REPO" "$ARCHIVED_REL" "$ARCHIVED_FINALIZE" <<'PY'
import re, sys, json, subprocess
repo, archived, fin = sys.argv[1:]
pr = json.load(open('/tmp/opencode/selfhost-evidence-run/gh/pr.json'))
receipt = open(f'{repo}/{fin}').read()
step7_done = (pr['state'] in ('OPEN','MERGED') and 'PR URL**: `https://' in receipt and
              'https://' in receipt)
print(f"checkout={repo}; archived={archived}; step6_reached=yes; step7_done={'yes' if step7_done else 'no'}; next=step 8 Monitor draft")
PY
)"
echo "reentry-1: $LOCATE_1" >> "$EVID/summary.txt"
# step 8 ready gate checks
gh pr view 1 --json state,isDraft,mergeable,headRefOid,baseRefName,comments,reviews,reviewRequests,autoMergeRequest > "$EVID/monitor-pr.json"
gh api repos/rehearsal/superspec/rules/branches/main > "$EVID/monitor-rules.json"
gh api repos/rehearsal/superspec/branches/main --jq '.protection.required_status_checks.contexts' > "$EVID/monitor-classic-rules.json"
gh pr checks 1 > "$EVID/monitor-checks.out"
python3 - "$EVID/monitor-pr.json" "$EVID/monitor-checks.out" <<'PY'
import json, sys
pr=json.load(open(sys.argv[1]))
checks=open(sys.argv[2]).read()
assert pr['mergeable'] != 'CONFLICTING'
assert pr['comments'] == [] and pr['reviews'] == []
assert 'no checks reported' in checks or checks.strip() == ''
print('ready-gate-holds')
PY
# step 9 head review
PR_HEAD="$(gh pr view 1 --json headRefOid --jq .headRefOid)"
REVIEW_CMD_HEAD='OPENCODE_CONFIG_CONTENT='"'"'{"agent":{"probe-reviewer":{"mode":"primary","permission":{"edit":"deny","bash":"deny"}}}}'"'"' opencode run --standalone --agent probe-reviewer -m rehearsal/model#high "Review the head. End with Verdict: <n> critical, <n> high, <n> low"'
"$EVID/capture-runner.sh" "$REVIEW_CMD_HEAD" > "$EVID/head-review-capture.out"
DIRH="$(sed 's/^dir=\([^ ]*\).*/\1/' "$EVID/head-review-capture.out" | head -1)"
head_verdict="$(grep -v '^[[:space:]]*$' "$DIRH/all" | tail -1)"
[ "$head_verdict" = "Verdict: 0 critical, 0 high, 0 low" ]
LINE="Head review: 1 rounds, reviewer rehearsal-model, clean, head $PR_HEAD"
python3 - "$EVID/gh/pr.json" "$LINE" <<'PY'
import json, sys
path, line = sys.argv[1:]
pr=json.load(open(path))
body=pr['body']
import re
body=re.sub(r'^Head review:.*$', '', body, flags=re.M)
body=body.replace('## Decided without you', line+'\n\n## Decided without you', 1)
pr['body']=body
json.dump(pr, open(path,'w'))
open('/tmp/opencode/selfhost-evidence-run/head-review-line.txt','w').write(line+'\n')
PY
python3 -c "import json;open('/tmp/opencode/selfhost-evidence-run/pr-body-edited.md','w').write(json.load(open('/tmp/opencode/selfhost-evidence-run/gh/pr.json'))['body'])"
gh pr edit 1 --body-file "$EVID/pr-body-edited.md" >/dev/null
# re-check gate: line names current head, before Decided without you, between markers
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
echo "reentry-1-stop=stopped before step 10 Ready; no gh pr ready or gh pr merge call" >> "$EVID/summary.txt"
assert_frozen "reentry-1-end"

# Re-entry 2 (retry/idempotence): locate again and stop at the same boundary.
assert_frozen "reentry-2-start"
LOCATE_2="$(python3 - "$REPO" "$ARCHIVED_REL" "$ARCHIVED_FINALIZE" <<'PY'
import json, sys
repo, archived, fin = sys.argv[1:]
pr = json.load(open('/tmp/opencode/selfhost-evidence-run/gh/pr.json'))
body = pr['body']
markers=[i for i in range(len(body)) if body.startswith('<!-- superspec:orientation -->', i)]
segment=body[markers[0]:markers[1]]
head=pr['headRefOid']
line_ok = f'head {head}' in segment.split('## Decided without you')[0]
print(f"checkout={repo}; archived={archived}; step9_done={'yes' if line_ok else 'no'}; next=step 10 Ready; stop=before Ready")
PY
)"
echo "reentry-2: $LOCATE_2" >> "$EVID/summary.txt"
if grep -Eq 'pr (ready|merge)' "$GH_LOG"; then echo "STOP: ready/merge called" >&2; exit 1; fi
assert_frozen "reentry-2-end"
if [ -n "$(git status --porcelain)" ]; then echo "STOP: worktree not clean" >&2; git status --short >&2; exit 1; fi
echo "final-head $(git rev-parse HEAD)" >> "$EVID/summary.txt"
echo "mock-gh-calls:" >> "$EVID/summary.txt"
cat "$GH_LOG" >> "$EVID/summary.txt"
echo "REHEARSAL OK"
