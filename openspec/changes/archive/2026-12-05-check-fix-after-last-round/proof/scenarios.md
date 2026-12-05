# Proof: scenarios to implementing text

Tasks 4.2. Every `#### Scenario:` of the three delta specs (43) with the file and a short fragment of
the sentence that implements it. `review.md` and `stop-check.md` are under
`openspec/schemas/superspec/rules/`; `schema.yaml` step 9 is finalize step 9. Gaps found: none.

## artifact-and-head-review

| Scenario | File | Fragment |
|---|---|---|
| Author fixes the last round | review.md step 7, step 9 | "When the cap was reached on a round with a critical or high finding, run one more read-only round"; "`capped` when ... the check round found no critical or high finding" |
| Check round finds the fix wrong | review.md step 7, step 8 | "Fix nothing after it."; "go to step 8 with the reason `open after check <findings>`"; "undo nothing, retry nothing and do not go on" |
| Clean last round | review.md step 5 | "ends the review with the outcome `clean`, and no check round runs, even when you fixed low findings of that round" |
| Check round's reviewer fails | review.md step 7, step 3 | "the check round, as in steps 2 and 3"; "run the rest of this review ... on a separate child on the session's own model id ... and list `Reviewer for <step>: ...`" |
| Finding the owner left open | review.md step 7 | "A finding the owner left open when clearing a stop does not count: tell the reviewer not to raise it again, and list it as already decided by the owner." |
| Check round not counted | schema.yaml step 9 | "`<rounds>`: completed rounds only, the check round excluded; `<model>`: the reviewer of the last completed round, the check round included" |
| Clean round ends the review | review.md step 5 | "A round with no critical or high finding ends the review with the outcome `clean`" |
| Rejected finding | review.md step 4, step 5 | "note why you reject any critical or high one; the next round judges the fixes and the rejections"; "The rounds end after a round with no critical or high finding" |
| Cap reached with a high finding | review.md step 5, step 7 | "At the cap, every critical or high finding of the last round that you did not fix in step 4 is open ... go to step 6; otherwise go to step 7" |
| High finding open after the cap | review.md step 6, step 7 | "Otherwise check its fix once, then go to step 7."; "list its low findings and each finding fixed after the cap with its fix under \"Decided without you\"" |
| Stray write after the cap | review.md step 6, step 8 | "On a stray write, retry nothing and go to step 8 with the reason `stray write <files>`"; "write the caller's stop record" |
| Fix run fails | review.md step 6 | "The fix has failed when its command exits non-zero or cannot start, and gets the same retry, fallback and listing as a round (step 3)" |
| The outcome values | review.md step 9 | "`clean` when ...; `capped` when ...; `fixed after cap` when ... (kept by the owner when its stop was cleared) ...; `owner cleared` when ..." |
| Ready waits for the head review | schema.yaml step 9 | "With the ready gate holding, review the head"; "Done when: a line starting `Head review: ` names the PR's current head" |
| A fix during the head review | schema.yaml step 9 | "run the tests and push once (Push rule), then monitor until the ready gate holds again"; "`<sha>` the PR head" |
| The check round sees the fixes after the cap | schema.yaml step 9 | "commit the fixes after the cap ... with their listings before the check round, so that its `git diff origin/<base>...HEAD` shows them" |
| Resume after the head review | schema.yaml step 9 | "Done when: a line starting `Head review: ` names the PR's current head (a `Head review stopped` line never counts)" |
| Head review fell back | schema.yaml step 9 | "written `<session model> (fallback from <cell>)` when that round ran on the fallback" |
| Planning stop is visible to a fresh session | stop-check.md | "Run it before anything else in the step"; "`Stopped:` without `, cleared` means report it and stop" |
| Planning stop clears | stop-check.md | "check the fix it names once against its `<artifact>`"; "after the one check of the fix, run that review's check round ... from the stop list"; "With no critical or high finding, ... replace the entry and go on" |
| Check after a cleared stop finds a defect | stop-check.md | "in one edit call replace the entry with its record ... followed by `Stopped: open after check <findings> in <artifact>` ... report the new entry to the owner and stop" |
| Open after check cleared | stop-check.md | "A cleared `open after check` entry runs no check round: replace the entry with the findings, any change the owner made and the owner's call, and go on"; "the same edit replaces the \"awaiting the owner\" mark" |
| Stop from before this rule | stop-check.md | "with no stop list, written before this rule, is cleared as before it, with no check round ... list `Cleared stop without a stop list: no check round`" |
| Stopped head review is not done | schema.yaml step 9 | "A `Head review stopped` line without `, cleared`: report it again and stop; start no round." |
| Cleared stopped head review | schema.yaml step 9 | "take the findings from its `open` and `fixed by the reviewer` entries ... check the fix once ... commit the fix's remaining changes ... Then run the check round ... replace the line with `Head review: <rounds> rounds, reviewer <model>, fixed after cap, head <sha>`" |
| Checkout without the stopped head | schema.yaml step 9 | "`git merge-base --is-ancestor <stopped sha> HEAD` must succeed; if it does not ... change nothing, leave the line" |
| Cleared without the fix | schema.yaml step 9 | "or `owner cleared` in place of `fixed after cap` when neither the worktree nor those commits hold the fix, the finding then listed as left open by the owner"; review.md step 7 "its reviewer fix is no longer there at the one check of the fix" |
| Head check round stops | schema.yaml step 9 | "commit and push nothing further, keep the PR a draft, write `Head review stopped: ... <reason>, head <stopped sha>` (`<reason>`: ... `open after check <findings>`" with "the Review rule's stop list ... marked as awaiting the owner" |
| Open after check cleared at the head | schema.yaml step 9 | "An `open after check` line: run no check round. ... commit the uncommitted changes to the files named by the check round's critical and high findings ... Run the tests, push once ... `owner cleared`"; "any uncommitted non-ignored file outside the files below (left uncommitted)" |

## review-mode-selection

| Scenario | File | Fragment |
|---|---|---|
| Review shows in the pull request | review.md Recording, Planning inputs | "`Batched review: <rounds> rounds, <outcome>`"; "Copy each of these lines under \"Decided without you\""; "finalize copies it into the pull request" |
| Pending line replaced in the listing | review.md Recording | "`Catch-up review: pending` ... then `Catch-up review: <rounds> rounds, <outcome>`"; "when a line changes, replace its copy there instead of adding one" |
| Batched review capped after a clean check | review.md step 9, Recording | "`capped` when the cap was reached ... and the check round found no critical or high finding"; "`<rounds>` does not count the check round" |
| Stopped batched review cleared with the fix | review.md Recording; stop-check.md | "for a stray-write or `fix failed` entry, only after a clean check round, with `fixed after cap`"; "write the batched or catch-up result line when there is one, then replace the entry"; "The Review guard then does not run that review again." |
| Stopped catch-up review cleared without the fix | review.md step 7; stop-check.md | "A finding is left open by the owner when its stop-list entry is still `open`"; "`owner cleared` when no fix was kept (the owner reverted it, or a `fix failed` stop left none)"; "`<rounds>` is `<cap>`" |
| Catch-up review open after check cleared | stop-check.md; review.md Recording | "A cleared `open after check` entry runs no check round ... gets `<cap> rounds, owner cleared` as its result line"; "for an `open after check` entry, with `owner cleared` and no check round" |
| Re-check holds is recorded | review.md Re-check | "All hold: write `Re-check: holds`." |

## shared-schema-rules

| Scenario | File | Fragment |
|---|---|---|
| One copy of the question boundary | rules/question-boundary.md | contains "This also answers the questions and pauses of every skill"; `schema.yaml` does not (search.md) |
| One copy of the review rule | review.md step 1; Planning inputs | "Split the cell at the first `/`"; "from these files alone in a fresh session"; `schema.yaml` lacks it (search.md) |
| One copy of the stop check | stop-check.md | "`, cleared` means check the fix it names once against its `<artifact>`"; `schema.yaml` lacks it (search.md) |
| Main's review rule is in the rule file | review.md steps 2, 3, 6, 8 | each string present in `review.md`, absent from the six instruction outputs (search.md) |
| The Review rule is numbered steps | review.md Review rule | steps 1-9 labelled Reviewer and cap ... Outcome (check-review.sh (a)); every old clause mapped (clauses.md) |
| The stop check holds the check round | stop-check.md | "Its `, cleared` half applies to a stray-write or `fix failed` entry (an uncleared entry of any reason stops); when the entry has a stop list the check round (step 7 of the Review rule) runs between the check of the fix and the replacement of the entry"; "A cleared `open after check` entry runs no check round" |
| CLI accepts the folder | (CLI) | `openspec schemas` lists `superspec (project)`; `openspec validate --all`: 4 passed, 0 failed (instructions.md, search.md) |

Unmapped scenarios: none.
