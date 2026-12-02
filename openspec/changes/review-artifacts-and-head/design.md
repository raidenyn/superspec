## Context

- The schema (`openspec/schemas/superspec/schema.yaml`, v6) repeats a "Question boundary" paragraph at
  the top of every step after brainstorm. Reviews today come only from the executors inside apply
  (`subagent-driven-development` per task and whole branch).
- The `finalize` ship flow has steps 1–10: … 7 draft PR, 8 monitor the draft until the ready gate holds,
  9 ready (ready, request review, arm auto-merge), 10 monitor to merge. "Run steps 3 to 10" and "Rules for
  steps 7 to 10" refer to the range. The `finalize.md` template refers only to step 6.
- Sources: the model-switch ADR's "Reviews" bullet (5 rounds, then the review model fixes once, the author
  checks once; host read-only restriction or trust); the PR-flow ADR's step 3 "review the whole head"
  before ready; the SF RFC's open tasks (#41 keeps only the head review, placement is ours).
- Run mark (task #38, not merged yet): `<git dir>/agent-harness/conductor-run.json`, `git rev-parse
  --git-dir` of the worktree; fields `reviewModel` (cell `<providerInstanceId>/<model id>#<effort>`, as
  written) and `reviewRounds` (number). Read only here.
- Superpowers 7.0.2's code reviewer (`requesting-code-review/code-reviewer.md`) classes issues Critical /
  Important / Minor.
- No `openspec/decision-policy.md` in this repository; the task file names the open choices.

## Goals / Non-Goals

**Goals:**
- Each of proposal, design, specs, tasks, plan and the head before ready is reviewed by a separate
  reviewer with a round cap, the fix after the cap and the listing, stated in that step's instructions.
- Reviewer model and cap from the run mark when present, else the session's model and 5.
- The read-only restriction each host offers is tried and recorded.

**Non-Goals:**
- How the review model reaches the thread (task #38); the verify loop and its limit of 5; this
  repository's role in other repositories' schema copies (`superspec-setup`, task …/4); archive order,
  draft PR, auto-merge; PR care after ready (M3); enforcing read-only by comparing trees.
- Shipping agent definitions or other files outside the schema folder and docs.

## Decisions

1. **One "Separate review" paragraph, repeated in each reviewed step** (named so it does not collide with the ship flow's existing **Review** rule) (proposal, design, specs, tasks, plan, and
   finalize step 9), placed after the step's own work and before "go on". Alternative: one copy and
   pointers — rejected because the CLI hides blocks (the `apply:` block precedent) and each step's
   instructions must state cap, fix and listing. The paragraph text is identical except the object
   reviewed, its inputs, the question asked and where the listing goes (four slots), so a later edit is a
   find-and-replace. Exact text: plan.md Task 1 Step 2 and Task 2 Step 2.
   Shape of the paragraph:
   - Reviewer and cap: read `$(git rev-parse --git-dir)/agent-harness/conductor-run.json` if it exists;
     reviewer on its `reviewModel` cell, split at the first `/` and the last `#` (instance, model id,
     effort; the rule `project-conductor` uses), cap `reviewRounds`; missing file → child agent on the
     session's own model, cap 5; a missing or invalid field, or a cell without three non-empty parts →
     its default, listed. A host that cannot start a child on that instance, model and effort → decision
     policy. How to start it, read-only and writable, is the per-host recipe in `INTEGRATION.md`; it
     leaves no file in the worktree (finalize step 1 needs a clean tree).
   - Round: reviewer is given the artifact path(s), the change's input (the task file when there is
     one), `brainstorm.md` and the artifacts it depends on, directly or indirectly (a reviewer of `plan` or `tasks` also gets proposal, specs and design), and the question "can this be implemented correctly from these files alone in
     a fresh session"; returns findings classed critical / high / low (Superpowers' Critical / Important /
     Minor). Author fixes accepted findings or records why it rejects a critical or high one; the next round
     judges fixes and rejections.
   - End: a round with no critical or high finding, or the cap.
   - After the cap: every critical or high finding of the last round the author did not fix, rejected
     ones included, is open; the reviewer is started once more with write access to fix them; the
     author checks the fix once; go on; list finding and fix under "Decided without you" (finalize copies it into the PR).
   - Read-only: review rounds use the host's read-only restriction for a child agent where it exists
     (see `INTEGRATION.md` › Reviewer restriction); otherwise the reviewer is trusted.
2. **Planning review in the artifact's own instruction**, so `openspec instructions <artifact>` shows it.
   In `plan`, the review comes before "Then go on to apply; in a conductor-started run, follow
   `task-run`'s phase report", so the phase report follows a reviewed plan.
3. **Head review as ship-flow step 9.** Steps 9 and 10 become 10 and 11; "Run steps 3 to 11" and "Rules
   for steps 7 to 11". Step 9: with the ready gate holding, `git fetch origin <base>` and review
   `git diff origin/<base>...HEAD` plus the archived change folder (the local base is never pulled, and
   monitoring merges `origin/<base>`), asking whether the head implements the change correctly and
   completely and is ready to merge; commit each round's fixes and the after-cap listing, push once at the end, then wait for the
   ready gate again; write the line `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>`
   into the orientation section of the PR body with `gh pr edit --body-file`, `<outcome>` being `clean` (ended on a round with no critical or high finding), `capped` (cap reached, author fixed every critical or high finding of the last round, none open, no reviewer fix) or `fixed after cap` (the reviewer made the fix after the cap); list after-cap fixes in the
   archived `brainstorm.md` (commit, push) and the PR body's "Decided without you". Done when the
   orientation section's `Head review` line names the PR's current head, or the PR is merged, closed or
   no longer a draft. Step 8's text "until the ready gate holds" and step 10's "with the ready gate
   holding" stay; step 10 also requires step 9 done.
   Alternative: fold into Ready — rejected (no resumable "Done when").
4. **Severity**: three classes named in the paragraph with the Superpowers mapping; only critical and
   high gate the rounds.
5. **Reviewer restriction by trial.** During implementation, with the probing session allowed the Write
   and Edit tools and `Bash(echo:*)` (never `bypassPermissions`), each probe tries a Write-tool write and
   a Bash write, against a control child that makes both. Routes tried: on Claude Code, the Agent tool
   with `Explore`/`Plan` and a `model` (in-session), a nested `claude -p --model <id> --effort <effort>
   --permission-mode plan` (read-only) or `acceptEdits` (fixer), and startup-only `--agents` definitions; on OpenCode, the
   built-in `plan`/`explore` subagents, a nested `opencode run --agent plan -m <provider/model>#<effort>` (read-only) or `--agent build` (fixer), and a startup-only `OPENCODE_CONFIG_CONTENT` agent.
   `INTEGRATION.md`'s "Reviewer restriction" section records, per host, the restriction or "none,
   trusted", and only recipes that work from inside a running session without restart or worktree
   files, for a read-only and a writable child on a given model and effort, or "cannot pin, decide by the
   policy".
6. **Docs**: schema README "Fork" gains a "Reviews" bullet and its "Executors" bullet stops calling the executors' reviews the only ones; `INTEGRATION.md` gains the restriction
   section and notes the reviewer in the DAG section; `docs/workflow-details.md` (plan section, finalize
   list), `docs/workflow.md` and `docs/workflow-mermaid.md` mention the reviews.
7. **Proof** in a scratch repository (`openspec init`, the fork's schema copied in, `schema: superspec`):
   `openspec schema validate superspec`; `openspec instructions <step>` for each step quoted in the PR; a
   toy change run with and without a run mark carrying `reviewRounds: 2`, with edits allowed for that
   session; only trimmed excerpts are committed (raw stream-json exposes local paths and tool lists).

## Risks / Trade-offs

- [Six copies drift] → identical text; the plan's last task greps that all six copies match.
- [Reviews add cost and time to every session, not only conductor runs] → the owner's decision of
  2026-12-02 says the step runs in every session; the cap bounds it.
- [Renumbering breaks resumption of a flow already past step 8 under the old text] → resumption keys on
  each step's "Done when", not on numbers; the new step 9 is done for a PR no longer a draft.
- [Host gives no true read-only child] → the ADR accepts a trusted reviewer; recorded in docs.
- [The reviewer's model cannot be proven] → noted in the ADR; the transcript shows the request.
- [A host cannot pin the review model for a child] → decision policy; the trial records it.
- [A context ends mid head review] → the `Head review` line is written only at the end, so the next
  entry starts again from round 1; accepted, the cap still bounds each entry.
- [Head review loops with monitoring fixes] → the cap counts rounds per entry of step 9; a monitoring
  fix after the record changes the head, so step 9 runs again for that head, still capped.

## Migration Plan

None in this repository beyond the schema edit. Other repositories receive it through `superspec-setup`
update or migrate; no guard needed. Rollback: revert the commit.

## Open Questions

- The trial's result per host (Decision 5); it changes only `INTEGRATION.md`.
