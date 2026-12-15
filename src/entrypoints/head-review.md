---
id: head-review-entry
type: instruction
---

# Head review

Review a pull request's head before it is marked ready, in every review mode. `finalize`, `task-run` care and the `head-review` hook use this. Only a `Head review: ` line naming the current PR head counts; `Head review stopped` never counts as the review and keeps the PR draft until cleared.

{{include:head-review}}
