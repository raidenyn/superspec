---
id: head-review-entry
type: instruction
---

# Head review

Review a pull request's head before it is marked ready, in every review mode. `finalize`, `task-run`'s care route and the `head-review` hook's recovery message reach this operation.

Follow the [head review procedure](../shipping/procedures/head-review.md "required"). It owns the review of `git diff origin/<base>...HEAD` with the archived change folder, the guard and ancestry check for a stopped line, the cleared-stop paths, the record and the ready ordering. This entry adds no rule of its own.

Only a `Head review: ` line naming the current pull request head counts; `Head review stopped` never counts as the review, and a stopped head review keeps the pull request a draft until the owner clears it. The head review procedure gives the line grammar.
