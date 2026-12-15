---
id: checked-tree
type: reference
---

# Checked tree

Verify records, finalize Gate compares: checkout tree for `<change-name>` without the change's receipts/decision log, so committing them after `verify.md` is written does not change it; any other change does.

Run by bash from a checkout directory (another shell, quoted heredoc). A non-zero exit gives no checked tree; the checkout's own index and working tree do not change; gitignored files are not included. ```bash
cd "$(git rev-parse --show-toplevel)" || exit 1
c="openspec/changes/<change-name>"
idx="$(git rev-parse --git-dir)/superspec-checked-tree.$$.idx"
rm -f "$idx" "$idx.lock"
GIT_INDEX_FILE="$idx" git read-tree HEAD &&
GIT_INDEX_FILE="$idx" git add -A &&
GIT_INDEX_FILE="$idx" git rm -r -q --cached --ignore-unmatch -- \
  "$c/apply.md" "$c/verify.md" "$c/finalize.md" "$c/retrospective.md" "$c/brainstorm.md" &&
GIT_INDEX_FILE="$idx" git write-tree
rc=$?
rm -f "$idx" "$idx.lock"
test "$rc" -eq 0
```

Left out: receipts/decision log. `tasks.md` stays in: ticks at verify stay in, committing them keeps the hash; new tasks need new verify.
