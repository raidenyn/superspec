---
id: moved-head
type: procedure
---

# Moved head after review

When the PR head differs from the reviewed head after the head review's tests, push and monitor, this procedure decides what may be recorded. The reviewed head is the head reviewed by the last completed head-review round, including the check round.

If the current PR head equals the reviewed head, record the normal `Head review:` line.

If it differs, inspect every change since the reviewed head:

- **Automatic clean merge:** the only changes are one or more clean merges, such as a push-retry pull-merge or a base merge, completed with no conflict resolution and no manual edits or other changes. No new head review runs: record the normal `Head review:` line naming the current PR head and keep the review's outcome.
- **Conflict resolution or monitoring change:** any conflict-resolution commit (manual conflicts resolved during a pull or merge), any monitoring code fix, comment or check fix, or any other non-merge change requires a new head review of the current head. Run the normal head-review rounds, check, stop and recording rules again on the current head; record the new outcome and current head only once that review is eligible.
- **Unexpected change:** any head change not accounted for as an automatic clean merge above requires a new head review the same way.

Never record a `Head review:` line naming a head that has not been reviewed; do not attribute conflict-resolution, monitoring-fix or unexpected commits to the earlier review.
