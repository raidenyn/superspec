---
id: ship-monitor
type: procedure
---

# Merge rules

- **Push**: `git push -u origin <feature branch>`, never forced; rejected: [push](monitor-push.md "conditional").
- **Monitoring**: comments/reviews (`gh pr view <n> --json comments,reviews`; inline `gh api --paginate repos/<owner>/<repo>/pulls/<n>/comments`), write access (`gh api repos/<owner>/<repo>/collaborators/<login>/permission --jq .permission`: `admin`/`write`/`maintain`, unreadable no), thread resolution (`gh api graphql` `repository.pullRequest.reviewThreads` `isResolved`/comment ids paginated; REST no); ignore non-authoritative/flow comments; addressed if resolved or replied fixing commit/why no change. Failed check/conflict/unaddressed write-access: [monitoring fixes](monitor-fixes.md "conditional"); commit fixes, tests, push; new calls under "Decided without you" in archived `brainstorm.md` (commit, push) and PR body; host watches.
- **Ready gate**: no failing/unfinished check, conflict (`gh pr view <n> --json mergeable` ≠ `CONFLICTING`; `UNKNOWN` re-read), unaddressed write-access comment; required base checks reported (rulesets `gh api repos/<owner>/<repo>/rules/branches/<base>` `required_status_checks`; classic `gh api repos/<owner>/<repo>/branches/<base> --jq '.protection.required_status_checks.contexts'`), none required waits two minutes after push; `gh pr checks <n>`: 0 green, 8 pending, 1 failing; `no checks reported` green.
- **Review**: Code owners; no request/review in `gh pr view <n> --json reviewRequests,reviews`: `gh pr edit <n> --add-reviewer <owner>` (repo owner); failure reported, not retried.
- **Auto-merge**: `gh repo view --json squashMergeAllowed,mergeCommitAllowed,rebaseMergeAllowed` picks squash/merge/rebase; `gh pr merge <n> --auto --<method> --match-head-commit <sha>` for gate head (immediate merge counts); only merge command after gate, never `--admin`/`--delete-branch`; arm when `autoMergeRequest` null and head untried (fresh none); cannot arm: stays ready, report, retry new head.
