---
id: ship-monitor
type: procedure
---

# Rules

- **Push**: `git push -u origin <feature branch>`, never forced; rejected: [push](monitor-push.md "conditional").
- **Monitoring**: comments/reviews (`gh pr view <n> --json comments,reviews`; inline `gh api --paginate repos/<owner>/<repo>/pulls/<n>/comments`), write access (`gh api repos/<owner>/<repo>/collaborators/<login>/permission --jq .permission`: `admin`/`write`/`maintain`, unreadable no), thread resolution (`gh api graphql` `repository.pullRequest.reviewThreads` `isResolved`/comment ids paginated; REST no); ignore others/flow posts; addressed: resolved or replied with fixing commit/why unchanged. Failed check/conflict/unaddressed: [monitoring fixes](monitor-fixes.md "conditional"); commit/tests/push.
- **Ready gate**: no failing/unfinished check, conflict (`gh pr view <n> --json mergeable` ≠ `CONFLICTING`; `UNKNOWN` re-read), unaddressed write-access comment; wait until required base checks are reported for the PR head (rulesets `gh api repos/<owner>/<repo>/rules/branches/<base>` `required_status_checks`; classic `gh api repos/<owner>/<repo>/branches/<base> --jq '.protection.required_status_checks.contexts'`), none required waits two minutes after push; `gh pr checks <n>`: 0 green, 8 pending, 1 failing; `no checks reported` green.
- **Review**: no request/review in `gh pr view <n> --json reviewRequests,reviews`: [review request](review-request.md "conditional").
- **Auto-merge**: `gh repo view --json squashMergeAllowed,mergeCommitAllowed,rebaseMergeAllowed` picks squash, else merge, else rebase; `gh pr merge <n> --auto --<method> --match-head-commit <sha>` for gate head (immediate counts); only merge command after gate, never `--admin`/`--delete-branch`; arm when `autoMergeRequest` null, head untried (fresh none); cannot arm: stays ready, report, retry new head.
