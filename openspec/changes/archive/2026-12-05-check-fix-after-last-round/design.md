## Context

`openspec/schemas/superspec/rules/review.md` › Review rule is one paragraph (lines 75–127) followed by the
outcome values (129–132). Every planning review (per artifact, batched, catch-up) and the head review
(finalize step 9 in `schema.yaml`) follow it; callers supply the inputs, the question, `<step>`, the
files the writable fix may change, the stop record and the listing location. `rules/stop-check.md`
handles a cleared planning `Stopped:` entry; finalize step 9's opening guard handles a cleared
`Head review stopped` line.

Today the review ends "after a round with no critical or high finding, or at the cap". After the cap the
author fixes the last round's accepted findings, the reviewer's writable fix handles what is still open
(with the stray-write record and compare), and the author "checks its fix once". Nothing reviews the
author's post-cap fixes; the outcome `capped` names exactly that case. Issue raidenyn/superspec#8 asks
for a check of every fix after the last round, a stop for the owner on what that check leaves open, and
numbered steps.

## Goals / Non-Goals

**Goals:**
- One read-only check round by a separate reviewer after any fix made after the cap, by the author or
  the reviewer.
- A critical or high finding open after the check stops the review for the owner (planning `Stopped:`,
  head `Head review stopped`, PR stays a draft), cleared by `, cleared`.
- The Review rule as numbered steps with the same rules otherwise.
- Callers (`rules/stop-check.md`, finalize step 9) and docs updated for the new stop reason.

**Non-Goals:**
- No change to the cap, reviewer selection, verdict, failed-round, retry or fallback rules.
- No check round after a review that ends on a clean round, even when low findings were fixed. This
  narrows the issue's "any fix after the last round"; it is listed under "Decided without you" so the
  owner can override it in the PR.
- No change to the review mode framework, the Re-check or the Review guard beyond the outcome text.
- No rename of outcome values.

## Decisions

1. **Numbered steps of the Review rule.** The section keeps its first sentence (the caller supplies the
   inputs, the question, `<step>`, the files the writable fix may change, the stop record and the listing
   location) and then lists:
   1. *Reviewer and cap* — run mark read and never written, `reviewModel` cell split at the first `/` and
      last `#`, `reviewRounds`; defaults (session model, 5); invalid fields listed; host recipe from
      `INTEGRATION.md` (Reviewer restriction), leaving no file in the worktree; no read-only restriction →
      trust the reviewer.
   2. *A round* — caller's inputs and question; findings critical/high/low; the `Verdict:` line; the
      reviewer command run with the host's longest timeout, in the background where allowed.
   3. *A failed round* — the failure conditions, own-tool timeout rerun as the retry, no findings, not
      counted; retry once; fallback to the session's model with the `Reviewer for <step>:` listing and the
      `<reason>` forms; the next review starts from the cell; a reviewer on the session's model failing
      twice stops and asks.
   4. *Fixing a round's findings* — fix those you accept, note why you reject a critical or high one; the
      next round judges both.
   5. *End of the rounds* — after a round with no critical or high finding (outcome `clean`, the review
      ends here), or at the cap. At the cap, every critical or high finding of the last round you did not
      fix in step 4 is open, rejected ones included.
   6. *Fix after the cap* — only when one is open: the writable reviewer of the last completed round, the
      allowed files named in its prompt, the record before the first attempt and after each, the stray
      write definition, failure, retry and fallback as for a round, the stray write and `fix failed`
      stops (go to step 8 with that reason), the listing written after the last comparison; with no
      stray write and no failure, check its fix once, then go to step 7.
   7. *Check round* — when the cap was reached on a round with a critical or high finding: one more
      read-only round as in steps 2 and 3, on the reviewer the cell gives (or the fallback already in use
      for this review; after a clear, the reviewer the stop list records, a recorded cell that cannot
      start being a failed round with the usual retry and fallback to the current session's model), whose inputs are the caller's inputs plus the last round's critical and high
      findings, each with its fix and who made it (you or the reviewer) or the reason it was rejected,
      plus, as context only, the low findings of that round you fixed, and
      whose question is the caller's question plus whether each fix resolves its finding without a new
      defect. It is a full round: a new critical or high finding anywhere in the inputs, related to the
      post-cap fixes or not, counts for the stop. A finding the owner left open when clearing a stop is
      not counted for the stop; it is listed as already decided by the owner. It does not count in
      `<rounds>`. Fix nothing after it. No critical or high finding: list its
      low findings and each post-cap finding and fix under "Decided without you" where the caller says,
      and end the review. A critical or high finding: go to step 8 with the reason
      `open after check <findings>`; the check round's low findings are then listed with the stop list,
      not marked as awaiting the owner. A check round that fails for good outside a cleared stop stops
      and asks like any failed round; a fresh session then restarts the review, as for any round.
      Findings the owner left open: by default each stop-list entry still `open`, or whose reviewer fix
      is no longer there at the one check of the fix, unless the owner says they fixed it, in which case
      it is passed as `fixed by the owner` and judged.
   8. *Stop for the owner* — on a stray write, a fix failed for good, or a finding open after the check:
      whatever the policy says, undo nothing, retry nothing, do not go on; first list under "Decided
      without you", where the caller lists, the stop list: one entry per critical or high finding of the
      last round, each with its state (`fixed by you: <files>` with the commit for the head,
      `fixed by the reviewer: <files>`, `rejected: <reason>`, or `open`; a finding you rejected that the
      reviewer's fix did not fix is `open` with the reason), the low findings you fixed after
      the cap (context), the reviewer in use (the cell, `<session model> (fallback from <cell>)`, or the
      session's model when there is no run mark), and
      for an `open after check` stop also the check round's critical and high findings, all marked as
      awaiting the owner
      (this is what a later session gives the check round after the clear), placed where the caller
      says: for planning, one block directly before the `Stopped:` entry, so an entry belongs to the stop
      that follows it; for the head, the entries marked "awaiting the owner" under "Decided without you"
      in the PR body (and the same in the archived `brainstorm.md`) are the current stop's list; a stop
      has a stop list when its list names the reviewer in use; the stop of an `open after check` raised
      after a clear lists only the check round's critical and high findings and the reviewer in use,
      since the last round's entries then carry the owner's call; at the head, your fixes of the last round are
      committed before the fixer's record is taken; then write the caller's stop
      record with the reason (`stray write <files>`, `fix failed (<reason>)`, `open after check
      <findings>`), tell the owner in the task thread and end the turn; once the owner has appended
      `, cleared`, go on as the caller says: after a stray-write or `fix failed` stop, that includes the
      check round (step 7), with the owner's call among its inputs.
   9. *Outcome* — the four values with their new definitions (below).

   *Why steps rather than sub-headings:* the issue asks for numbered steps; an ordered list keeps the
   section one unit the stubs name ("its Review rule") while making the order of the end of a review
   explicit.

2. **Check round on the same reviewer selection.** The check round is a round: same cell, retry and
   fallback. If the review already fell back to the session's model, the check round runs on it (the
   fallback lasts for the rest of that review). A failed check round with its retry failing on the
   session's model stops and asks, as any round. *Alternative:* the author checks (rejected: the gap the
   issue reports).

3. **Nothing fixed after the check round.** A fix after the check would again be unchecked; the check
   round therefore ends the review, and what it leaves open goes to the owner. Its low findings are
   listed, not fixed.

4. **Outcome definitions.**
   - `clean`: the review ended on a round with no critical or high finding (step 5).
   - `capped`: the cap was reached, you fixed every critical or high finding of the last round (none
     open, no reviewer fix), and the check round found no critical or high finding.
   - `fixed after cap`: the reviewer fixed after the cap (kept by the owner when its stop was cleared)
     and the check round found no critical or high finding.
   - `owner cleared`: the owner cleared a stray-write or `fix failed` stop without keeping the reviewer's
     fix and the check round then found no critical or high finding, or the owner cleared an
     `open after check` stop.

5. **`<findings>` form.** `<findings>` in a stop reason is the findings' short names joined by `; `,
   with no comma, so `<rounds>`, `<model>` and `<stopped sha>` still parse from the stop line; the
   parser takes `<stopped sha>` from the last `, head ` of the line, and `<artifact>` of a planning
   `Stopped:` line from its last ` in `.

6. **`<rounds>` excludes the check round; `<model>` includes it.** `<rounds>` stays "completed rounds up
   to the cap", so `rules/stop-check.md`'s "`<rounds>` is the cap that review used" still holds for every
   stop after the cap. The head line's `<model>`, the reviewer of the last completed round, is the check
   round's reviewer when one ran.

7. **Planning stop record.** Planning inputs' stop record becomes
   `Stopped: <reason> in <artifact>` where `<reason>` is `stray write <files> by the fix of <finding>`,
   `fix failed (<reason>) by the fix of <finding>` or `open after check <findings>`. `<artifact>` keeps its
   current definition; for an `open after check` stop of a batched or catch-up review, `<files>` in
   `batched review of <files>` is the planning files the findings name, else the planning files under
   review.

8. **Clearing a stop after the cap.**
   - A cleared stray-write or `fix failed` stop is followed by the check round (rule step 7) of
     the review that stopped, before the review's result is recorded. Its inputs add the owner's call:
     what of the reviewer's fix the owner kept, and the findings the owner left open, which the reviewer
     is told not to raise again (they are listed, not judged). A check round that leaves a critical or
     high finding open stops again with `open after check`.
   - Planning (`rules/stop-check.md`): its existing sentence for a cleared entry stays (the author's one
     check of the fix still runs); it gains that, for a stray-write or `fix failed` entry, after that
     check it runs that review's check round by the Review rule with the Planning inputs of the stopped
     step (for a batched or catch-up review, those of that review), its findings and fixes taken from the
     list step 8 wrote. Then, in order: a clean check writes, for a batched or catch-up review, the
     result line (`fixed after cap` when the fix was kept, else `owner cleared`) and then replaces the
     entry, as today; a check stop, in one edit call, replaces the cleared entry with its record
     (finding, fix, stray files, owner's call), gives the stop list entries the owner's call, and adds
     the new stop's list (only the check round's critical and high findings) followed by the new
     `Stopped: open after check …` entry, and writes no result line (if one call is not possible, the
     new list and entry are added first). An uncleared
     `Stopped:` entry wins over a cleared one: a resumed stop check reports it and stops without running
     the cleared one's check again; once that newer entry is cleared, only it is processed and the older
     cleared entry is finished as its record without running its check again. Whenever the stop check
     resolves any `Stopped:` entry, an `open after check` one included, the same edit replaces the
     "awaiting the owner" mark of each entry that stop listed with the owner's call or the check's
     result, so finalize never copies a stale mark into the PR body.
   - The stop list names the reviewer in use, which no list written before this change does; that is the
     test for "has a stop list".
   - Both `rules/stop-check.md` and the step 9 guard gain the old-stop branch of the Migration Plan: a
     cleared stray-write or `fix failed` stop with no stop list runs no check round, is cleared as before
     this change, and lists `Cleared stop without a stop list: no check round` under "Decided without
     you".
   - A check round run after a clear runs on the reviewer the stop list records as in use (the fallback
     or the cell), not on a `Reviewer for <step>:` listing found elsewhere, which may belong to an
     earlier review. If it fails for good (a failed round's stop-and-ask), the
     cleared entry or line is left as it is and the check round runs again on resume. For an `open after check` entry
     (no fix, no stray files) it runs no check round, replaces the entry with the findings, any change
     the owner made and the owner's call, and for a batched or catch-up review writes
     `<cap> rounds, owner cleared`. The guard against running the review again is unchanged: the result
     line is written before the entry is replaced.
   - Head (finalize step 9 guard), cleared stray-write or `fix failed` line: as today (ancestor check,
     list, commit the kept fix and the archived `brainstorm.md`), then the check round on the new HEAD,
     then the tests, push and ready gate; outcome as above. A check-round stop writes a new
     `Head review stopped … open after check …` line in place of the cleared one; in the same
     `gh pr edit`, the resolved entries in the PR body get the owner's call in place of their "awaiting
     the owner" mark and the check round's critical and high findings are added as awaiting the owner;
     the archived `brainstorm.md` gets the same marks. Whenever a head stop is resolved, the mark is
     replaced in both the PR body and the archived `brainstorm.md`.
   - Head (finalize step 9 guard): `<stopped sha>` is HEAD when the check round ran (the round fixes are
     already committed). With `, cleared`, the guard checks `<stopped sha>` is an ancestor of HEAD as
     today, lists the findings, the owner's changes since `<stopped sha>` and the owner's call in the
     archived `brainstorm.md`, commits the uncommitted changes to the files named by the check round's
     critical and high findings and the stop list's `open` entries, and the files the owner names in
     their call, with the archived `brainstorm.md`, and lists any other
     uncommitted non-ignored file under "Decided without you" without committing it (commits the owner
     made since `<stopped sha>` stay as they are), runs no
     check round, runs the tests, pushes, waits for the ready gate, and writes `Head review: <rounds>
     rounds, reviewer <model>, owner cleared, head <sha>`, replacing the "awaiting the owner" mark in the
     PR body.
   - On an `open after check` stop the PR body gets the step-8 stop list (which for this reason includes
     the check round's critical and high findings), marked as awaiting the owner, with the stop line, in
     one `gh pr edit`; the archived `brainstorm.md` gets the same list.
   - Listings the guard writes on a cleared line (finding, fix, stray files, owner's call) are replaced or
     added, never added twice, so a guard re-run after a failed check round does not repeat them.

9. **Head review step 9 inputs.** Step 9 already supplies the inputs, question, files and stop record.
   Its stop record's listing ("each open finding and the files the fixer reported … marked as awaiting
   the owner") is replaced by the rule's stop list (step 8), written to the PR body and the archived
   `brainstorm.md`. Its guard's clearing text changes with it: "start no round" becomes "start no review
   round; the check round of the Review rule runs after a cleared stray-write or `fix failed` line" (in
   `schema.yaml` the rule's steps are named, never numbered, since finalize has its own step 7); the
   findings it checks and the files it commits are only the stop list's `open` and
   `fixed by the reviewer` entries and the fixer's files, never the files of findings the author already
   fixed and committed. Its `<model>` clause "a fallback used only by the fix does not change it" now
   applies only when no check round follows the fix; the `Head review:` line the guard writes after a
   check round on a cleared line names the check round's reviewer, not the stopped line's `<model>`.
   It gains: the stop record's reason slot (`stray write <files>`, `fix failed (<reason>)` or
   `open after check <findings>`) and, for the check round, that the fixes after the cap (the author's
   and the reviewer's) and their listings are committed before it runs so its
   `git diff origin/<base>...HEAD` shows them. The check round's own listings (low findings, a fallback)
   are committed after it. Tests and the one push run after the review ends (after the check round); on
   an `open after check` stop nothing further is committed or pushed.

10. **Spec deltas.** `artifact-and-head-review` modifies "The reviewer fixes once after the cap" (a check
   round follows the author's check), "The head review is recorded and resumable" (outcome scenario),
   "Rounds end on no open critical or high finding" (a check round follows the cap), "A planning stop is
   recorded and cleared by the owner" and "A stopped head review blocks ready until the owner clears it"
   (new reason; a cleared stray-write or `fix failed` stop is followed by the check round; the scenario
   "Cleared stopped head review" runs the check round before `fixed after cap`), and adds
   "Any fix after the cap gets one check round".
   `review-mode-selection` modifies "Batched and catch-up reviews are recorded" (stop reasons and
   `owner cleared` after a check stop). `shared-schema-rules` modifies "Shared instruction text lives in
   rule files" (numbered steps holding the same rules, not the old paragraph word for word; outcome
   values defined with the check round; `rules/stop-check.md` keeps its searched sentence).

## Risks / Trade-offs

- [The restructure silently drops or changes a rule] → tasks carry a clause-by-clause comparison of the
  old paragraph against the new steps; the existing search checks (`Split the cell at the first \`/\``,
  `Verdict: <n> critical, <n> high, <n> low`, `Retry a failed round once on the same reviewer.`,
  `Reviewer for <step>:`, `fix failed (<reason>)`) must still match `rules/review.md`.
- [One more reviewer run per review that hits the cap with a serious finding] → bounded to one round;
  accepted by the issue.
- [More stops for the owner] → the check round is a full round, so a new critical or high finding
  anywhere stops the review, not only one about the post-cap fixes; at that point no round is left to
  fix it, and the issue wants the owner to see it. Findings the owner already left open do not stop it
  again.
- [Installed copies in other repositories] → they update through superspec-setup; no data migration.

## Migration Plan

Schema text only. Installed copies pick it up through the superspec-setup update flow. Rollback is a
revert of the commit. Changes already mid-review keep working: a review that ended before the update has
its line; one in progress follows the new rule from its next step.

A stop written by the old rule (a `Stopped: stray write …` / `fix failed` entry or a
`Head review stopped … stray write …` line with no stop list) and cleared after the update is handled
as before the change: no check round, the outcome as the old rule gives it, and
`Cleared stop without a stop list: no check round` listed under "Decided without you". A stop has a stop
list when its list (planning: the block before the entry; head: the PR body's entries awaiting the
owner) names the reviewer in use.

## Open Questions

- Low-finding fixes after a clean last round get no check round (brainstorm, Decided without you); the
  owner may ask for it.
