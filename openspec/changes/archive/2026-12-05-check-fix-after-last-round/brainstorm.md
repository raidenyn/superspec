## Design Summary

Input: issue [raidenyn/superspec#8](https://github.com/raidenyn/superspec/issues/8) ("Review rule: check
every fix made after the last round, and split the rule into steps"), a bug found by the run of
raidenyn/agentic-development-skills#108 (PR raidenyn/agentic-development-skills#141). The issue states the
problem and three expectations; it is the design input. There is no RFC task file and no
`openspec/decision-policy.md` in this repository, so the open calls are decided below and listed under
"Decided without you".

**Problem.** The Review rule in `openspec/schemas/superspec/rules/review.md` ends the rounds at the cap.
The author then fixes the last round's critical or high findings and nothing looks at that fix again: the
outcome `capped` means exactly "the cap was reached and the author fixed every critical or high finding
of the last round". The reviewer's own fix after the cap is "checked once" by the author, not by a
reviewer. In PR #141 head review round 5 said "Not ready" with one high finding; the author fixed it in
two commits that changed `src/verify-gate/lib/phases.mts` and shipped unreviewed. The gap dates from #4;
#7 named the outcome. It applies with or without a run mark.

**Expected (from the issue).**

1. Any fix made after the last round, by the author or by the reviewer, gets one check round.
2. A critical or high finding still open after that check keeps the PR a draft (head review), or stops
   the planning step, and asks the owner.
3. The Review rule, today one paragraph of about 60 lines, becomes numbered steps.

**Design.**

- **Check round.** When the cap is reached on a round with a critical or high finding, the author fixes
  what it accepts, the reviewer's writable fix runs for what is still open (as today, with its stray-write
  check), and then one more read-only round runs: the check round. It uses the same reviewer selection,
  verdict, failed-round, retry and fallback rules as any round. Its inputs are the caller's inputs plus
  the last round's critical and high findings with, for each, the fix made (by whom) or the reason it was
  rejected; its question is the caller's question plus whether each fix resolves its finding without a
  new defect. It follows the author's "check its fix once" after a reviewer fix, which stays.
- **After the check round nothing is fixed.** A check round with no critical or high finding ends the
  review (`capped` or `fixed after cap`); its low findings are listed, not fixed. A check round with a
  critical or high finding stops the review for the owner with a new stop reason, `open after check
  <findings>`, through the caller's stop record, exactly as a stray write stops it today: a planning
  step writes `Stopped: open after check <findings> in <artifact>`, the head review writes
  `Head review stopped: <rounds> rounds, reviewer <model>, open after check <findings>, head <sha>` and
  keeps the PR a draft. The owner clears it by appending `, cleared`; the outcome is then `owner cleared`.
- **Outcome values** keep their names (finalize, the planning review lines and downstream readers use
  them) and gain the check: `clean` (a round with no critical or high finding, before or at the cap);
  `capped` (cap reached, the author fixed every critical or high finding of the last round, no reviewer
  fix, and the check round found none); `fixed after cap` (the reviewer fixed after the cap and the check
  round found none, including after the owner cleared a stray-write stop keeping the fix); `owner
  cleared` (the owner cleared a stopped review without keeping the reviewer's fix and the check round
  then found none, or cleared an `open after check` stop).
- **Numbered steps.** The Review rule becomes an ordered list: reviewer and cap; a round; a failed round
  (retry, fallback, stop); fixing a round's findings; when the rounds end; the fix after the cap
  (writable reviewer, stray-write record and compare, failure); the check round; the stop for the owner;
  the outcome. The text keeps the current rules; only the end of the review changes.
- **Callers.** finalize step 9 and `rules/stop-check.md` learn the new stop reason and how its
  `, cleared` is handled; the docs that describe the end of a review say a check round follows any fix
  after the cap.

## Alternatives Considered

### Alternative A: Raise the cap by one when the last round has a critical or high finding
- **Approach**: Make the last round "not count" when it has critical or high findings, so one more round
  always runs after the author's fixes.
- **Pros**: No new concept; the existing round loop does the check.
- **Cons**: The new round can raise new findings that get fixed and again go unchecked: the gap moves one
  round later instead of closing. It also changes what the cap means for every caller and for `<rounds>`.
- **Why not chosen**: Does not close the gap; the check needs a defined end with no further fix.

### Alternative B: A check round after any post-cap fix, stop on what it leaves open (chosen)
- **Approach**: One read-only check round after the author's and the reviewer's post-cap fixes; nothing
  is fixed after it; a critical or high finding it reports stops the review for the owner, by the same
  stop record and `, cleared` as a stray write.
- **Pros**: Closes the gap for both kinds of fix; bounded (exactly one extra round); reuses the
  stop-and-clear mechanics the owner already knows; keeps the outcome names.
- **Cons**: One more reviewer run whenever a review hits the cap with a serious finding; a new stop
  reason the callers must handle.
- **Why not chosen**: Chosen.

### Alternative C: The author checks its own fix, as for the reviewer's fix today
- **Approach**: Extend "check its fix once" to the author's fixes of the last round.
- **Pros**: No extra reviewer run.
- **Cons**: The author reviewing its own fix is the gap the separate reviewer exists to close; it is what
  happened in PR #141.
- **Why not chosen**: Not a check by a separate reviewer.

## Agreed Approach

Alternative B. The issue asks for a check of every fix after the last round and for open findings to
reach the owner; a single read-only check round with no fix after it is the smallest rule that has a
defined end, and the stop for the owner reuses the stray-write stop and its `, cleared`.

## Key Decisions

- The issue is the design input; there is no RFC task file and no decision policy, so the calls below
  are listed under "Decided without you".
- The check round runs only when the cap was reached on a round with a critical or high finding. A
  review that ends on a clean round gets no check round, even when the author fixed low findings of that
  round.
- The check round does not count in `<rounds>` (which stays "completed rounds up to the cap", so the stop
  check's "`<rounds>` is the cap" still holds); it is shown by the outcome. The head line's `<model>` is
  the reviewer of the last completed round, the check round included.
- Nothing is fixed after the check round; its low findings are listed under "Decided without you".
- A failed check round gets the same retry, fallback and stop as any round.
- A stray-write or `fix failed` stop comes before the check round. Once the owner clears it, the check
  round still runs (stop check for planning, step 9's guard for the head), over the author's fixes and
  what the owner kept of the reviewer's fix; findings the owner left open are passed as the owner's call
  and not raised again. Every stop after the cap first lists each critical or high finding of the last
  round with its fix or rejection, so a later session can give the check round its inputs. (Proposal
  review round 2: the owner's clear does not look at the author's fixes,
  so letting it stand as the check would leave the issue's gap open.)
- Stop reason text: `open after check <findings>`, `<findings>` being the check round's critical and high
  findings, each named in a few words.
- Head review: the fixes after the cap (the author's and the reviewer's) and their listings are committed
  before the check round, so its diff shows them; tests, the one push and the ready gate follow a clean
  check round. On its stop nothing further is committed or pushed and `<stopped sha>` is HEAD at the
  check round. After `, cleared`, step 9's
  guard takes the owner's changes since `<stopped sha>`, runs the tests, pushes, waits for the ready gate
  and writes `Head review: <rounds> rounds, reviewer <model>, owner cleared, head <sha>`.
- Outcome names stay `clean`, `capped`, `fixed after cap`, `owner cleared`; only their definitions gain
  the check round.
- The Review rule's numbered steps replace its paragraph; the shared-schema-rules requirement that it be
  the old paragraph "word for word" becomes "the same rules as numbered steps".

## Review mode

Mode: per-artifact
Source: criteria
- Scope (2 or fewer capabilities): fails — modifies artifact-and-head-review, review-mode-selection
  (result lines after a stop) and shared-schema-rules (the Review rule's form and outcome values)
- No breaking spec change: holds — no requirement removed or renamed; outcome names unchanged
- No migration: holds — schema text only; installed copies update by the existing superspec-setup flow
- Small work (8 or fewer checkboxes): unsure — expect about 10 (rule rewrite, stop check, finalize step 9,
  specs, docs, checks)
- No sensitive area: holds — review flow text; no security, money or irreversible action

## Decided without you

- Review mode: `per-artifact` (Scope fails, Small work unsure).
- The check round runs only after the cap with a critical or high finding in the last round; low fixes
  after a clean last round are not checked.
- The check round is not counted in `<rounds>`; `<model>` counts it.
- Nothing is fixed after the check round; its low findings are listed only.
- A cleared stray-write or `fix failed` stop is followed by the check round; findings the owner left
  open are not raised again.
- New stop reason `open after check <findings>`, cleared with `, cleared`, outcome `owner cleared`.
- Outcome names unchanged; definitions gain the check round.
- Proposal review: 5 rounds, capped. Round 5 had 1 high (stale "awaiting the owner" marks after a
  cleared `open after check` planning stop) and 4 low; all fixed by the author. Under the rule in force
  the fix gets no check round (the gap this change closes).
- Design review: 2 rounds, clean. Round 2's 6 low findings fixed (stop-list wording, parsing, the
  old-stop branch in both callers, the head `<model>` clause, the check round as a full round).
- Specs review: 2 rounds, clean. Round 2's 5 low findings fixed (stop-list test by the reviewer in use,
  the head's failed check round on resume, `<artifact>` for `open after check`, the check round's low
  findings on a stop, the stop check's kept sentence).
- Tasks review: 2 rounds, clean. Round 2's 4 low findings fixed (result-line wording, the head guard's
  check round, the scenario searches, `docs/project-layout.md`).
- Plan review: 2 rounds, clean. Round 2's 4 low findings fixed (check round on an existing fallback,
  search literals, head stop record search, ticking `tasks.md`).
- Extra review on Fable (`claude-fable-5-2`) at the owner's request: 1 high (stop list placement and
  the "has a stop list" test at the head), 10 low; all fixed before apply (head stop list = PR body
  entries awaiting the owner; default for findings left open; owner-cleared path in "The reviewer fixes
  once after the cap"; recorded reviewer that cannot start; check round failing outside a clear; rule
  steps not numbered in `schema.yaml`; plan references and literals; docs checked for `, cleared`;
  Non-Goals note on the low-fix exception).
- Apply (subagent-driven): an old stop without a stop list is cleared as before with no check round and
  keeps its result line (added to `rules/review.md`, the review-mode-selection spec and task 2.2).
- Apply: a finding the author rejected that the reviewer's fix did not fix is listed `open` with the
  reason; `fixed by the reviewer` when it did (final review).
- Apply: plan search literals treated as suggestions; Task 1 (scratch baselines, no commits) checked by
  the controller instead of a diff review; tasks.md ticked by the controller after each task review.
- No git identity is configured on this machine; commits use the repository's author `Shadow`.
- Head review round 1: 1 high (a clean check round after a clear ran again after an interruption,
  possibly contradicting a written result line), 5 low (docs promised a check round after any fix;
  wrong entry named in workflow-details; a recorded fallback after a clear; the unreachable
  `rejected: <reason>` state, removed; restart claim for per-artifact reviews); all fixed.
- Head review round 2: clean (0 critical, 0 high, 4 low). The low findings were fixed after it: the main
  spec states the round-1 rules as SHALL; the "same edit" sentence names the clean-check exception; the
  resume marker is the literal `check round: clean`; `<model>` after a head resume skip is defined.
- Head review: 2 rounds, reviewer claude-opus-5-5, clean.

## Open Questions

- Should low-finding fixes after a clean last round also get a check round? Decided no (cost: one more
  round on most reviews); the owner may override.
