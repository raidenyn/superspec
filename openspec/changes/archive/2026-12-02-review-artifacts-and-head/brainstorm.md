## Design Summary

Input: task file [raidenyn/agentic-development-skills#40](https://github.com/raidenyn/agentic-development-skills/issues/40)
("Review each artifact and the head with a separate reviewer"), milestone UR M2 "One task, unattended".
It comes from an accepted feature RFC, so it is brainstorming's design approval: nothing it settles was
asked again, and its open choices are decided below.

The fork's v6 schema gains one review rule, run by a separate reviewer:

- **Where.** After each planning artifact is written (proposal, design, specs, tasks, plan), and on the
  whole head in the ship flow, after the ready gate holds on the draft and before the PR is marked ready.
  `brainstorm` is not reviewed: it is the owner's step.
- **Who and how many rounds.** When `<git dir>/agent-harness/conductor-run.json` exists
  (`git rev-parse --git-dir`, per worktree), the reviewer runs on its `reviewModel` cell
  (`<providerInstanceId>/<model id>#<effort>`, split at the first `/` and the last `#`) for at most `reviewRounds` rounds.
  Without the mark, the reviewer is a separate child agent on the session's own model, for at most 5
  rounds. The mark is only read.
- **A round.** The reviewer reads the artifact (or the head's diff against the base) with its inputs and
  returns findings classed critical, high or low. The author fixes what it accepts and records why it
  leaves any critical or high finding. The review ends when a round leaves no critical or high finding
  open, or when the cap is reached.
- **After the cap.** If a critical or high finding is still open, the reviewer is started once more,
  this time allowed to write, to make the fix. The author checks the fix once. The step goes on either
  way, and lists each such finding and its fix under "Decided without you" (in `brainstorm.md` for
  planning; for the head, in the archived `brainstorm.md` and the PR body).
- **Read-only.** Review rounds run with the host's read-only restriction where one exists (recorded per
  host in `INTEGRATION.md`); otherwise the reviewer is trusted. No tree comparison.
- **Docs.** `INTEGRATION.md` gains a "Reviewer restriction" section with the trial result for Claude Code
  and OpenCode; the schema README's "Fork" list gains the new difference; the workflow docs mention the
  head review.

## Alternatives Considered

### Alternative A: One rule paragraph repeated in each step
- **Approach**: The same "Separate review" paragraph is placed in the instructions of proposal, design, specs,
  tasks, plan and in the ship flow's new head-review step, as the "Question boundary" paragraph already is.
- **Pros**: `openspec instructions <step>` shows the whole rule for that step; follows the schema's own
  precedent; meets the criterion that each place names the cap, the fix and the listing.
- **Cons**: About 15 lines repeated six times; an edit must touch all copies.
- **Why not chosen**: Chosen.

### Alternative B: The rule once, other steps point to it
- **Approach**: The full rule lives in one step (or the `apply:` block) and the others say "review as the
  proposal step says".
- **Pros**: One copy.
- **Cons**: After archive and in a fresh coding session the pointed-to step may not resolve in the CLI
  (the `apply:` block already hides itself once tasks are ticked); the acceptance criterion needs each
  step's instructions to name the cap, the fix and the listing.
- **Why not chosen**: Fails "Every place" and adds a hop that the schema already had to work around once.

### Alternative C: Head review folded into step 9 "Ready"
- **Approach**: Step 9 reviews the head first, then marks ready.
- **Pros**: No renumbering.
- **Cons**: A review that pushes a fix must wait for the ready gate again, so step 9 would need its own
  loop back to monitoring, and a fresh context could not tell whether the review ran for this head.
- **Why not chosen**: A step of its own gets its own "Done when", which is how every ship-flow step resumes.

## Agreed Approach

Alternative A, with the head review as its own ship-flow step: **9. Head review**, between monitoring the
draft (8) and Ready (now 10); monitor to merge becomes 11. The step is done when the PR body's orientation
section records the head review for the PR's current head, or the PR is no longer a draft. Every
reference to the step range ("steps 7 to 10", "Run steps 3 to 10") moves with the renumbering.

## Key Decisions

- The task file is the design approval (schema `brainstorm` rule).
- Severity follows Superpowers' code reviewer (`requesting-code-review`, Critical / Important / Minor),
  renamed to the task's terms: critical = Critical, high = Important, low = Minor. The schema names the
  mapping in one sentence so a reviewer prompted from either side agrees.
- A malformed or partial run mark: a missing or invalid field falls back to its default (session model,
  5 rounds) and the fallback is listed under "Decided without you".
- When the host cannot start a child agent on the mark's model, the decision policy decides.
- The paragraph is labelled "Separate review" so it does not collide with the ship flow's **Review** rule.
- The cell is split at the first `/` and the last `#`, as `project-conductor` splits it; the per-host recipe for a read-only and a writable child lives in `INTEGRATION.md` and leaves no file in the worktree.
- A finding the author fixed or rejected is judged by the next round; after the cap, every critical or high finding of the last round not fixed, rejected ones included, is open.
- The head review diffs against `origin/<base>` after a fetch and asks whether the head implements the change, not whether it can be implemented.
- The head review's record is a line in the PR body's orientation section,
  `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>`, because editing the body does not
  change the head; a commit recording it would.
- Fixes made during the head review are committed each round and pushed once at its end; the ready gate must hold again before step
  10, and the record names the head after the last fix.
- Read-only restriction facts per host live in `INTEGRATION.md` (description), the rule "use it where it
  exists" lives in the schema (single source).

## Decided without you

- `raidenyn/superspec` has no `openspec/decision-policy.md`. The task file names its open choices
  (instruction wording, where the head review sits, how findings are classed); they were decided here as
  open design choices, as the generic policy template's first row would.
- Head review is its own ship-flow step 9; Ready and Monitor to merge become 10 and 11.
- Findings are classed critical / high / low, mapped to Superpowers' Critical / Important / Minor.
- The rule paragraph is repeated in each reviewed step, as "Question boundary" is.
- A missing or invalid run-mark field falls back to its default and is listed.
- The README's Executors bullet is reworded, since the executors' reviews are no longer the only ones.
- Change name `review-artifacts-and-head`; capability `artifact-and-head-review`.
- Apply phase: every task review and the whole-branch review ran on Opus at the owner's request, not on the session's own model that the schema defaults to without a run mark.
- Apply phase: the controller fixed one Minor itself (the writable-reviewer sentence read as "always start it", but the spec says only when a finding is open), because the paragraph is copied into five places and Task 2 reused it.
- Final review: the pre-existing sentence in `plan` became "Do not ask the owner for a plan review or an execution choice", so it no longer reads as cancelling the new review.
- Final review: the planning paragraph says "the artifacts it depends on, directly or indirectly", so reviewers of `plan` and `tasks` also get proposal, specs and design.
- Final review: the head-review line uses `<rounds>` (not `<n>`, which is also the PR number), and its outcome is `clean`, `capped` or `fixed after cap`.
- Final review: a head change after step 9 restarts the review, and the round count is not kept when a fresh context resumes mid-review. Left as is, per the design's Risks.
- The machine had no git identity; commits use the identity of earlier agent commits (the `Shadow` agent account), passed per command.

## Open Questions

- Which read-only restriction each host offers for a child agent is answered by the trial during
  implementation (Claude Code: plan mode, an agent definition without write tools; OpenCode: the same).
  The schema text does not depend on the answer; `INTEGRATION.md` records it.
