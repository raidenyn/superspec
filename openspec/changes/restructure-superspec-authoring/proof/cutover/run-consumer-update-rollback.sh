#!/bin/bash
# Disposable consumer stamped-update and rollback rehearsal.
# Args: base-consumer-repo work-repo bridge-patch gitconfig-new output-log
set -euo pipefail
BASE_CONSUMER="${1:?base consumer repo}"
WORK="${2:?disposable work repo}"
BRIDGE_PATCH="${3:?bridge patch file}"
GITCONFIG_NEW="${4:?gitconfig mapping the new fork main}"
OUT="${5:?output log}"
HOMEDIR="$(mktemp -d /tmp/cutover-update-home-XXXX)"
mkdir -p "$HOMEDIR/.claude/plugins/superspec-test"
for n in brainstorming executing-plans finishing-a-development-branch requesting-code-review subagent-driven-development test-driven-development using-git-worktrees writing-plans; do
  mkdir -p "$HOMEDIR/.claude/plugins/superspec-test/$n"
  printf '# %s\n' "$n" > "$HOMEDIR/.claude/plugins/superspec-test/$n/SKILL.md"
done
export HOME="$HOMEDIR"
export GIT_CONFIG_GLOBAL="$GITCONFIG_NEW"
rm -rf "$WORK"
git clone --quiet "$BASE_CONSUMER" "$WORK"
cd "$WORK"
git config user.name 'Cutover Test'
git config user.email 'cutover@example.invalid'
git apply "$BRIDGE_PATCH"
git add -A
git commit -q -m 'feat: bridge superspec entrypoints'
BRIDGE_COMMIT="$(git rev-parse HEAD)"
python3 - <<'PY'
from pathlib import Path
p=Path('openspec/schemas/superspec/templates/design.md')
s=p.read_text()
s += "\n<!-- consumer local edit: keep this design note -->\n"
p.write_text(s)
PY
git add openspec/schemas/superspec/templates/design.md
git commit -q -m 'docs: local design template note'
LOCAL_EDIT_COMMIT="$(git rev-parse HEAD)"
extract() { awk -v marker="# update:$2" '
  /^```bash$/ {inblk=1; buf=""; first=""; next}
  inblk && /^```$/ { if (first==marker) { printf "%s", buf; found=1; exit } inblk=0; next }
  inblk { if (first=="") first=$0; buf=buf $0 "\n" }
  END { if (!found) exit 1 }
' "$1"; }
extract skills/superspec-setup/references/update.md prepare > "$WORK/../update-prepare.sh"
extract skills/superspec-setup/references/update.md merge > "$WORK/../update-merge.sh"
extract skills/superspec-setup/references/update.md apply > "$WORK/../update-apply.sh"
extract skills/superspec-setup/references/update.md report > "$WORK/../update-report.sh"
extract skills/superspec-setup/references/update.md commit > "$WORK/../update-commit.sh"
{
echo "=== base consumer $(git -C "$BASE_CONSUMER" rev-parse HEAD)"
echo "=== bridge commit $BRIDGE_COMMIT"
echo "=== local edit commit $LOCAL_EDIT_COMMIT"
echo "=== prepare"
sh "$WORK/../update-prepare.sh" | tee "$WORK/../prepare.out"
THEIRS="$(sed -n 's/^theirs: //p' "$WORK/../prepare.out")"
BASE="$(sed -n 's/^base: //p' "$WORK/../prepare.out")"
REPORT="$(sed -n 's/^report: //p' "$WORK/../prepare.out")"
echo "=== merge"
sh "$WORK/../update-merge.sh" > "$WORK/../merge.out" 2>&1
awk -F'\t' '{c[$1]++} END{for(k in c) print k, c[k]}' "$WORK/../merge.out" | sort
grep -E $'^(conflict|from-ours)\t' "$WORK/../merge.out"
echo "=== apply before resolution"
set +e
sh "$WORK/../update-apply.sh" > "$WORK/../apply-before.out" 2>&1
APPLY_BEFORE=$?
set -e
echo "apply-before-exit=$APPLY_BEFORE"
tail -1 "$WORK/../apply-before.out"
echo "=== resolve conflict and owner local policy edit"
work=.git/superspec-update
cp "$work/theirs/schema.yaml" "$work/result/schema.yaml"
python3 - <<'PY'
from pathlib import Path
p=Path('.git/superspec-update/result/procedures/monitor.md')
s=p.read_text()
old_mon='Failed check/conflict/unaddressed: [monitoring fixes](monitor-fixes.md); commit/tests/push.'
new_mon='Failed required check/conflict/unaddressed: [monitoring fixes](monitor-fixes.md); a failed check that is not required goes in the report; commit/tests/push.'
assert old_mon in s; s=s.replace(old_mon,new_mon)
old_gate='- **Ready gate**: no failing/unfinished check, conflict (`gh pr view <n> --json mergeable` ≠ `CONFLICTING`; `UNKNOWN` re-read), unaddressed write-access comment; wait until required base checks are reported for the PR head (rulesets `gh api repos/<owner>/<repo>/rules/branches/<base>` `required_status_checks`; classic `gh api repos/<owner>/<repo>/branches/<base> --jq \'.protection.required_status_checks.contexts\'`), none required waits two minutes after push; `gh pr checks <n>`: 0 green, 8 pending, 1 failing; `no checks reported` green.'
new_gate='- **Ready gate**: no failing or unfinished required check, conflict (`gh pr view <n> --json mergeable` ≠ `CONFLICTING`; `UNKNOWN` re-read), unaddressed write-access comment; wait until required base checks are reported for the PR head (rulesets `gh api repos/<owner>/<repo>/rules/branches/<base>` `required_status_checks`; classic `gh api repos/<owner>/<repo>/branches/<base> --jq \'.protection.required_status_checks.contexts\'`); with none required, no check gates the PR: read none; otherwise read `gh pr checks <n> --required`: 0 green, 8 pending, 1 failing; a check that is not required is not waited for.'
assert old_gate in s; s=s.replace(old_gate,new_gate)
p.write_text(s)
PY
echo "=== apply after resolution"
sh "$WORK/../update-apply.sh" > "$WORK/../apply.out" 2>&1
tail -3 "$WORK/../apply.out"
echo "=== checks"
openspec schema validate superspec
for name in $(grep -rohE 'superpowers:[a-z0-9-]+' openspec/schemas/superspec | sed 's/^superpowers://' | sort -u); do
  [ -n "$(find ~/.claude/plugins ~/.config/opencode/skills .claude/skills .agents/skills -path "*/$name/SKILL.md" -print -quit 2>/dev/null)" ] \
    || echo "not on disk: superpowers:$name"
done
openspec validate --all > "$WORK/../openspec-validate.out" 2>&1
tail -1 "$WORK/../openspec-validate.out"
echo "=== report"
DATE="$(cat "$work/date")"
REPORT_PATH="openspec/superspec-updates/$DATE-$(printf '%s' "$THEIRS" | cut -c1-7).md"
{
  echo "# Superspec update $DATE"
  echo
  echo "- Source: https://github.com/raidenyn/superspec"
  echo "- Base: $BASE (install stamp)"
  echo "- Fork commit: $THEIRS"
  echo "- Consistency check: 3 changed files read, 1 finding (owner answered: required-only Ready-gate policy kept in the moved monitoring owner)"
  echo
  echo "| Source file | Change | Kind | Destination file | Owner's answer |"
  echo "|---|---|---|---|---|"
  while IFS=$'\t' read -r kind rel; do
    [ "$kind" = unchanged ] && continue
    src="openspec/schemas/superspec/$rel"
    if [ -f "$work/theirs/$rel" ]; then dest="$src"; else dest="deleted"; fi
    case "$kind" in
      from-fork) ch="taken from the fork"; k="taken from the fork";;
      from-ours) ch="local edit kept"; k="taken from ours";;
      same-on-both) ch="same change on both sides"; k="same on both sides";;
      merged) ch="merged with the local edit"; k="merged";;
      conflict) ch="conflict resolved to the fork's schema"; k="conflict";;
      *) ch="$kind"; k="$kind";;
    esac
    ans="-"
    if [ "$rel" = schema.yaml ]; then
      ch="conflict; owner took the fork's schema and moved the local Ready-gate policy to procedures/monitor.md"
      ans="take the fork's schema; keep the required-only Ready-gate policy in procedures/monitor.md"
    fi
    printf '| %s | %s | %s | %s | %s |\n' "$src" "$ch" "$k" "$dest" "$ans"
  done < "$work/status"
  echo "| openspec/schemas/superspec/procedures/monitor.md | local edit added to the fork's monitoring owner: failed required checks only and required-only Ready gate | taken from the fork (owner edit) | openspec/schemas/superspec/procedures/monitor.md | keep the required-only Ready-gate policy from the consumer's old schema.yaml |"
  echo
  echo "## Differences the replace dropped (local edits and fork changes alike)"
  echo
  echo "None: the update kept the nonconflicting local edit and the owner answered the schema.yaml clash."
} > "$work/report.md"
sh "$WORK/../update-report.sh" > "$WORK/../report.out" 2>&1
tail -2 "$WORK/../report.out"
sh "$WORK/../update-commit.sh" > "$WORK/../commit.out" 2>&1
UPDATE_COMMIT="$(git rev-parse HEAD)"
echo "=== update result"
echo "update-commit=$UPDATE_COMMIT"
git log --oneline -3
cat openspec/schemas/superspec/.superspec-source.yaml
echo "local-edit-preserved=$(grep -c 'consumer local edit: keep this design note' openspec/schemas/superspec/templates/design.md)"
echo "owner-monitor-edit=$(grep -c 'required-only\|required check' openspec/schemas/superspec/procedures/monitor.md)"
echo "report=$REPORT"
cp "$REPORT" "$WORK/../update-report.md"
echo "=== rollback schema first"
git revert --no-edit "$UPDATE_COMMIT" > "$WORK/../revert-schema.out" 2>&1
echo "revert-schema-commit=$(git rev-parse HEAD)"
cat openspec/schemas/superspec/.superspec-source.yaml
test ! -d openspec/schemas/superspec/entrypoints && echo "entrypoints-absent"
test -f openspec/schemas/superspec/rules/review.md && echo "rules-review-present"
openspec validate --all > "$WORK/../rollback-schema-validate.out" 2>&1
tail -1 "$WORK/../rollback-schema-validate.out"
openspec new change cutover-check --schema superspec --json > /dev/null
openspec instructions finalize --change cutover-check --json > "$WORK/../b1s0-finalize.json"
node -e "const fs=require('fs'),c=require('crypto');const j=JSON.parse(fs.readFileSync(process.argv[1]));const s=j.instruction||'';console.log('B1+S0 finalize instruction sha256='+c.createHash('sha256').update(s).digest('hex')+' len='+s.length)" "$WORK/../b1s0-finalize.json"
echo "=== rollback skills"
git revert --no-edit "$BRIDGE_COMMIT" > "$WORK/../revert-skills.out" 2>&1
echo "revert-skills-commit=$(git rev-parse HEAD)"
echo "diff-vs-base:"
git diff --stat "$(git -C "$BASE_CONSUMER" rev-parse HEAD)" HEAD
rm -rf openspec/changes/cutover-check
openspec new change post-rollback-check --schema superspec --json > /dev/null
openspec instructions finalize --change post-rollback-check --json > "$WORK/../b0s0-finalize.json"
node -e "const fs=require('fs'),c=require('crypto');const j=JSON.parse(fs.readFileSync(process.argv[1]));const s=j.instruction||'';console.log('B0+S0 finalize instruction sha256='+c.createHash('sha256').update(s).digest('hex')+' len='+s.length)" "$WORK/../b0s0-finalize.json"
rm -rf openspec/changes/post-rollback-check
openspec validate --all > "$WORK/../final-validate.out" 2>&1
tail -1 "$WORK/../final-validate.out"
echo "=== status"
git status --short
} > "$OUT" 2>&1
cat "$OUT"
