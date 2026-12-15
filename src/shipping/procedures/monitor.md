---
id: ship-monitor
type: procedure
---

# Monitoring, push, ready gate, review and auto-merge

Rules for steps 7 to 11.

- **Push**: `git push -u origin <feature branch>`, never forced. If rejected because the remote moved, follow the [push procedure](monitor-push.md "conditional").
- **Monitoring**: if a check fails, a conflict exists or a write-access comment or review is unaddressed, follow the [monitoring fixes procedure](monitor-fixes.md "conditional"); commit fixes, run tests, push; new calls go under "Decided without you" in archived `brainstorm.md` (commit, push) and PR body; how to watch is the host's business.
- **Ready gate**: no failing or unfinished check, conflict (`gh pr view <n> --json mergeable` not `CONFLICTING`; `UNKNOWN` re-read) or unaddressed write-access comment. Wait until every required base check reports for the head, taking rulesets (`gh api repos/<owner>/<repo>/rules/branches/<base>`, type `required_status_checks`) and classic protection (`gh api repos/<owner>/<repo>/branches/<base> --jq '.protection.required_status_checks.contexts'`) together; none required waits two minutes after the last push. `gh pr checks <n>`: exit 0 green, 8 pending, 1 failing; `no checks reported` green.
- **Review**: GitHub requests code owners; if `gh pr view <n> --json reviewRequests,reviews` shows neither, `gh pr edit <n> --add-reviewer <owner>` with the repository owner; failure is reported and not retried in this context.
- **Auto-merge**: `gh repo view --json squashMergeAllowed,mergeCommitAllowed,rebaseMergeAllowed` picks squash, else merge, else rebase. `gh pr merge <n> --auto --<method> --match-head-commit <sha>` for the gate head merges at once when nothing is pending (counts as auto-merge); only merge command, after the gate, never `--admin`/`--delete-branch`; arm while `autoMergeRequest` null and head untried (fresh context: none); cannot arm: the PR stays ready, the report says so, retry only a new head.
