## Why

The Review rule ends at the cap and the fixes made after it go unchecked: the author's fix of the last
round's critical or high findings (outcome `capped`) is never reviewed, and the reviewer's fix after the
cap is only checked by the author. In PR raidenyn/agentic-development-skills#141 head review round 5 said
"Not ready" with one high finding; the author fixed it and shipped with no review of the fix. The rule is
also one paragraph of about 60 lines, which is hard to follow step by step, and is where the gap hid.

## What Changes

**Fixes after the cap**
- From: after the cap the author fixes the last round's findings, the reviewer fixes what is still open
  and the author checks that fix once; the review then ends.
- To: when the cap is reached on a last round with a critical or high finding, the fixes made after it
  (the author's, and the reviewer's writable fix when one runs) get one read-only check round by a
  separate reviewer, which follows the author's "check its fix once" (that check stays):
  - The check round is a round: same reviewer selection, `Verdict:` line, failed-round rule, retry,
    fallback and stop. It is not counted in `<rounds>`; the head line's `<model>` counts it.
  - Nothing is fixed after it; its low findings are listed under "Decided without you", not fixed.
  - A critical or high finding it reports stops the review for the owner with the stop reason
    `open after check <findings>`. A planning step writes `Stopped: open after check <findings> in
    <artifact>` (for a batched or catch-up review, `<artifact>` is `batched review of <files>` or
    `catch-up review of <files>`, `<files>` being the planning files the findings name, else the planning
    files under review). The head review writes `Head review stopped: <rounds> rounds, reviewer <model>,
    open after check <findings>, head <stopped sha>` and keeps the PR a draft. The owner clears it with
    `, cleared`; the outcome is then always `owner cleared`.
  - A stray-write or `fix failed` stop after the cap is still made before the check round. Once the
    owner has cleared it, the check round runs (started by the stop check for planning, by step 9's guard
    for the head) over the author's fixes and whatever the owner kept of the reviewer's fix; findings the
    owner left open when clearing are passed to it as the owner's call and are not raised again.
  - So that a later session can give the check round its inputs, every stop after the cap first lists,
    under "Decided without you" where the caller lists (planning: `brainstorm.md`; head: the PR body and
    the archived `brainstorm.md`, marked as awaiting the owner), each critical or high finding of the
    last round with its state (fixed by the author or the reviewer, and the files; rejected with the
    reason; or open), the low findings the author fixed after the cap, and the reviewer in use; for an `open after check` stop it also lists the check round's critical and high
    findings. The check round after the clear takes its inputs from that list.
  - A check round run after a clear runs on the reviewer the stop list records as in use (the cell or
    the fallback). If it fails for good (the stop-and-ask of a failed round), the
    cleared entry or line is left as it is and the check round runs again on resume.
- Exception (decided in brainstorm, listed under "Decided without you"): a review that ends on a clean
  round gets no check round, even when the author fixed low findings of that round (they are not the
  serious findings the issue is about, and a check would add a round to most reviews).
- Reason: issue raidenyn/superspec#8; a fix that no reviewer has seen can ship a defect.
- Impact: non-breaking; one more reviewer round when a review hits the cap with a serious finding.

**Outcome values**
- From: `capped` = the cap was reached and the author fixed every critical or high finding of the last
  round; `fixed after cap` = the reviewer fixed after the cap; `owner cleared` = the owner cleared a stop
  without keeping the fix.
- To: same names; `capped` and `fixed after cap` also require a check round with no critical or high
  finding; `owner cleared` is a cleared stop where no reviewer fix was kept (then checked by the check
  round) or a cleared `open after check` stop.
- Reason: the outcome must say the fix was checked.
- Impact: non-breaking; the names finalize and the review lines use are unchanged.

**Form of the Review rule**
- From: one paragraph in `rules/review.md` › Review rule, required to be the old "Separate review"
  paragraph word for word.
- To: numbered steps (reviewer and cap, a round, a failed round, fixing, end of rounds, fix after the
  cap, check round, stop for the owner, outcome), keeping the current rules.
- Reason: issue raidenyn/superspec#8.
- Impact: non-breaking; callers keep naming the Review rule and supplying the same slots, except that the
  stop record slot now takes a reason (`stray write <files>`, `fix failed (<reason>)` or
  `open after check <findings>`) and what follows the owner's `, cleared` covers the new reason.

**Callers**
- `rules/stop-check.md`: on a cleared stray-write or `fix failed` entry it checks the fix once as today,
  then runs the check round of the review that stopped, from the list above. A clean check: for a
  batched or catch-up review write the result line (`fixed after cap` when the fix was kept, else
  `owner cleared`), then replace the entry, as today. A check stop: in one edit call replace the cleared
  entry with its record (finding, fix, stray files, owner's call) followed by the new
  `Stopped: open after check …` entry, and write no result line; if one call is not possible, add the new
  entry first. An uncleared `Stopped:` entry always wins over a cleared one, so a resumed stop check
  reports it and stops without running the cleared one's check again; once that newer entry is cleared,
  only it is processed, and the older cleared entry is finished as its record without running its check
  again. Whenever the stop check resolves any `Stopped:` entry, the same edit replaces the "awaiting the
  owner" mark of each entry that stop listed with the owner's call or the check's result. A cleared
  `open after check` entry names no fix and no stray files; the stop check replaces it with the findings,
  any change the owner made and the owner's call, runs no check round, and for a batched or catch-up
  review writes the result line `<cap> rounds, owner cleared`. Its existing searched sentence stays.
- finalize step 9: the fixes after the cap (the author's and the reviewer's) and their listings are
  committed before the check round, so its `git diff origin/<base>...HEAD` shows them; after a clean
  check round its own listings are committed, the tests run, the head is pushed once and the ready gate
  is awaited, as today after the last round. On an `open after check` stop nothing further is committed
  or pushed, `<stopped sha>` is HEAD at the check round, and the PR body lists, marked as awaiting the
  owner, the check round's critical and high findings and the post-cap fixes they judged. Its guard, on
  a cleared stray-write or `fix failed` line, checks and commits the kept fix as today and then runs the
  check round before the tests and push; if that check stops, the new `Head review stopped … open after
  check …` line replaces the cleared one, the resolved entries in the PR body and the archived
  `brainstorm.md` get the owner's call in place of their "awaiting the owner" mark, and the check
  findings are added as awaiting the owner. Whenever the head review's stop is resolved, the mark is
  replaced in both places. On a
  cleared `open after check` line it runs no check round, commits the uncommitted changes to the files
  the open findings name and the files the owner names in their call, with the archived
  `brainstorm.md`, and lists any other uncommitted file without committing it (commits the owner made
  since `<stopped sha>` stay as they are), runs the tests, pushes,
  waits for the ready gate and always writes `owner cleared`. Exact inputs and text are in `design.md`.
- Docs that describe the end of a review mention the check round.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `artifact-and-head-review`: "The reviewer fixes once after the cap" (a check round follows the
  author's check), "Rounds end on no open critical or high finding" (the check round follows the cap), "The head
  review is recorded and resumable" (outcome definitions), "A planning stop is
  recorded and cleared by the owner" and "A stopped head review blocks ready until the owner clears it"
  (the `open after check` reason and its clearing); a new requirement for the check round.
- `review-mode-selection`: "Batched and catch-up reviews are recorded" (a cleared stray-write or
  `fix failed` stop runs the check round before the result line, which is written only on a clean
  check; a stop after the check round writes no result line; its clear records `owner cleared`).
- `shared-schema-rules`: "Shared instruction text lives in rule files" (the Review rule is numbered steps
  holding the same rules rather than the old paragraph word for word; the stop record slot takes a
  reason; outcome values defined with the check round; `rules/stop-check.md` keeps its searched sentence
  and adds the check round and the `open after check` clear).

## Impact

- `openspec/schemas/superspec/rules/review.md` (Review rule rewritten as steps; check round; outcome
  values; Planning inputs' stop record gains the new reason).
- `openspec/schemas/superspec/rules/stop-check.md` (clearing an `open after check` stop).
- `openspec/schemas/superspec/schema.yaml` finalize step 9 (stop record and cleared guard for the new
  reason; the head review's inputs for the check round).
- Docs: `docs/workflow.md`, `docs/workflow-details.md`, `docs/workflow-mermaid.md`, the schema
  `README.md` Fork › Reviews entry and `openspec/schemas/superspec/INTEGRATION.md` (Reviewer restriction
  intro: the check round is a read-only round).
- Repositories that installed the schema pick the change up through the superspec-setup update flow
  (raidenyn/agentic-development-skills#147).
