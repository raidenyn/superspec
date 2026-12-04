# Review

The Superspec review rule. A step names the section it needs; follow that section and the sections it
refers to.

## Review mode

Decide the review mode at the end of brainstorm, once the approach is agreed. Decide it yourself: do
not ask the owner which mode to use.

The mode is `batch` only when every criterion below holds. A criterion that fails, or that you cannot
settle, makes it `per-artifact`.

1. **Scope**: 2 or fewer capabilities touched, new or modified.
2. **No breaking spec change**: no REMOVED or RENAMED requirement, and no incompatible change of
   behaviour existing users rely on.
3. **No migration**: no data, config or install migration, and no rollback plan needed.
4. **Small work**: 8 or fewer `- [ ]` checkboxes in `tasks.md`; at brainstorm, the number you expect.
5. **No sensitive area**: nothing touching security, permissions, money, data loss or irreversible
   actions, and nothing a row of `openspec/decision-policy.md` marks Ask or Stop. Only rows whose
   situation describes the change's planned work count: rows that start "In a conductor run:", rows
   about pull request comments and the catch-all row ("No row fits") do not count. Without a readable
   policy, only the named areas apply.

**Owner override.** When the change's task file, or the owner unprompted during brainstorm, names
`batch` or `per-artifact` for review, that mode wins over the criteria in either direction. Record it as
`Source: owner (task file)` or `Source: owner (brainstorm)`. The Re-check does not change it. Never set
an override yourself.

**Entry.** Write the decision in the `## Review mode` section of the change's `brainstorm.md`:

```
Mode: batch | per-artifact
Source: criteria | owner (task file) | owner (brainstorm)
- Scope (2 or fewer capabilities): holds | fails | unsure — <reason>
- No breaking spec change: holds | fails | unsure — <reason>
- No migration: holds | fails | unsure — <reason>
- Small work (8 or fewer checkboxes): holds | fails | unsure — <reason>
- No sensitive area: holds | fails | unsure — <reason>
```

With an owner source the criterion lines may be left out. Later steps add the lines of Recording.

The entry is valid when `Mode` and `Source` each carry one of their values and, for `Source: criteria`
with `Mode: batch`, all five criterion lines read `holds`. A change whose `brainstorm.md` has no valid
entry is `per-artifact`.

List the mode, and the override when there is one, under "Decided without you" in `brainstorm.md`.

## Recording

The entry also records the reviews of the planning artifacts:

- `Re-check: holds` or `Re-check: switched (<criterion>)`, written by every Re-check.
  `<criterion>` is the criterion's name as in the entry without its parenthesis, e.g.
  `switched (Small work)`.
- `Batched review: <rounds> rounds, <outcome>`, written when the Batched review ends.
- `Catch-up review: pending`, written by a Re-check that switches, then
  `Catch-up review: <rounds> rounds, <outcome>` when the catch-up review ends.

`<outcome>` is an outcome value of the Review rule. Copy each of these lines under "Decided without
you" in `brainstorm.md`; when a line changes, replace its copy there instead of adding one.

## Review rule

Have a separate reviewer review what the calling step names; the caller gives the inputs, the question
and where to list: every listing this rule calls for goes there. Reviewer and round cap: when
`$(git rev-parse --git-dir)/agent-harness/conductor-run.json` exists,
read it and never write it; the reviewer runs on its `reviewModel` cell
and the cap is its `reviewRounds`. Split the cell at the first `/` and
the last `#` into provider instance, model id and effort. Without that
file, the reviewer is a separate child agent on the session's own model
and the cap is 5 rounds. A missing or invalid field, or a cell without
three non-empty parts, takes its default and is listed under "Decided
without you"; when the host cannot start a child agent on that
instance, model and effort, decide by the policy. How each host starts
such a child, read-only for the rounds and writable for the fix, is in
`openspec/schemas/superspec/INTEGRATION.md` (Reviewer restriction); it
leaves no file in the worktree. Where a host has no read-only
restriction, trust the reviewer. In each round, give
the reviewer the caller's inputs and ask the caller's question. It returns findings classed critical,
high or low (Superpowers' code reviewer's Critical, Important and Minor). Fix the findings you accept
and note why you reject any critical or high one; the next round judges the fixes and the rejections.
The review ends after a round with no critical or high finding, or at the cap. After the cap, every
critical or high finding of the last round that you did not fix is open, rejected ones included. If any
is open, start the reviewer once more, writable, to fix them, and check its fix once. Then go on, and
list each such finding and its fix under "Decided without you" where the caller says.

Outcome values: `clean` when the review ended on a round with no critical or high finding; `capped`
when the cap was reached and you fixed every critical or high finding of the last round, none open and
no reviewer fix; `fixed after cap` when the reviewer made the fix after the cap.

## Planning inputs

For a review of planning artifacts, the inputs are the artifacts reviewed, the change's input (the task
file when there is one), `brainstorm.md` and every artifact they depend on, directly or indirectly. The
question: can the change be implemented correctly from these files alone in a fresh session? The
listing goes under "Decided without you" in the change's `brainstorm.md`; finalize copies it into the
pull request.

## Batched review

In `batch` mode, `plan` runs the Review rule once with the Planning inputs covering `proposal.md`,
`design.md`, the specs, `tasks.md` and `plan.md`, and also asks whether these artifacts agree with each
other. Findings may name any of them; keep them consistent when you fix. It does not re-check the
criteria: the Review guard runs a missing Re-check first. When it ends, record `Batched review:`
(Recording). It ends before the hand-off to apply and before `task-run`'s phase report.

## Re-check

At `tasks`, in `batch` mode with `Source: criteria`, check every criterion again against the written
artifacts before going on.

- All hold: write `Re-check: holds`. Do not review `tasks.md` here: `plan` reviews it.
- One or more fail or are unsure: switch by replacing the Review mode entry once, with one edit call
  that rewrites the entire section content, never line by line. It sets `Mode: per-artifact` (keeping
  `Source: criteria`), sets each such line to `fails` or `unsure` with its reason, and adds
  `Re-check: switched (<criterion>)`, naming the first of them in criterion order, and
  `Catch-up review: pending`. If it ever takes more than one edit, write `Catch-up review: pending`
  first, so that the Review guard resumes the review. Under "Decided without you", update the listed
  mode to `per-artifact` too. The copy of the `Re-check:` line there (Recording) is the listing of the
  switch; add no second entry. Then run one catch-up review: the Review rule with the Planning inputs
  covering `proposal.md`, `design.md`, the specs and `tasks.md`, plus `plan.md` when it exists, also
  asking whether they agree with each other, and record it. A `plan.md` not written yet is reviewed at
  the `plan` step.

## Review guard

Run at `plan` before writing the plan, and at the start of the apply phase before implementing: a
session resumed after an interruption never sees an earlier step's instruction again. Read the entry;
an invalid entry is `per-artifact`. Then, in order:

1. A valid entry with `Mode: batch` and `Source: criteria`, `tasks.md` exists and no `Re-check:` line:
   run the Re-check.
2. `Catch-up review: pending`: run the catch-up review over `proposal.md`, `design.md`, the specs and
   `tasks.md`, plus `plan.md` when it exists, and record it.
3. A valid entry with `Mode: batch`, `plan.md` exists and no `Batched review:` line: run the Batched
   review.

Do not hand off or implement before the guard has finished. An interrupted per-artifact review of
`plan.md` is not resumed.
