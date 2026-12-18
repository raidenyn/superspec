## Context

Schema v6 is authored as typed Markdown under `src/` and built into `openspec/schemas/superspec/` and `docs/`. Static gates limit every body to 500 words, an instruction with its template to 800, and a unit with its required tree to 1,500 words and two required hops. `brainstorm.md` holds the approach and the owner's decisions; `proposal.md` holds the scope. This document says how the sources change.

Several files to change are close to a limit: `src/review/rules/reviewer.md` (493 words), `src/steps/verify/template.md` (496), `src/docs/reference/fork.md` (499).

## Goals / Non-Goals

**Goals:**
- Every rule the RFC adds has one owning source file and a static test that it is delivered.
- Existing review recovery (the stop check, the review guard, Batched and catch-up reviews, review stops) keeps working unchanged in both planning depths.
- No source names a harness or host.

**Non-Goals:**
- Changing the artifact graph or `version`.
- Removing `plan.md` or `design.md` for small changes.
- Agent-run pilots, cost measurement, and changes to `task-run`, `project-conductor` or `superspec-setup`.
- A parser, state file or validator for the new records.

## Decisions

### D1. New source units

| File | Type, id | Owns |
|---|---|---|
| `src/steps/brainstorm/feasibility.md` | procedure `brainstorm-feasibility` | Discover, identify approaches, test material assumptions, resolve choices, record; experiment limits |
| `src/shared/rules/owner-boundary.md` | rule `owner-boundary` | The six situations in which the owner hears from SuperSpec, and the form of an owner question |
| `src/shared/rules/outcome.md` | rule `brainstorm-outcome` | The four outcomes, allowed transition and required evidence for each, what cannot establish authority, recovery |
| `src/shared/procedures/entry-check.md` | procedure `entry-check` | What every entry checks: stops first, a `ready` outcome whose basis still holds, no pending revision or catch-up review |
| `src/review/procedures/revision.md` | procedure `revision` | Revising a planning artifact after its review: the pending record, finishing it, the catch-up review |
| `src/steps/plan/detailed.md` | procedure `plan-detailed` | The `superpowers:writing-plans` call, moved from the plan instruction |
| `src/shipping/procedures/project-checks.md` | procedure `ship-project-checks` | Repository-required checks at the ready gate, keyed by head commit; when auto-merge may be armed |
| `src/shared/rules/project-guidance.md` | rule `project-guidance` | The condition for progress at each boundary: brainstorm, design and planning, implementation, task completion, change completion, finalization |
| `src/verification/rules/evidence.md` | rule `verification-evidence` | What counts as evidence, stale and missing results, advisory findings, failure and recovery |
| `src/shared/rules/work-decisions.md` | rule `work-decisions` | The design, planning and execution decisions: default, escalation condition, record line, opt-in, pending |
| `src/steps/apply/delegation-test.md` | reference `delegation-test` | The five conditions and the split table |
| `src/steps/apply/executor-direct.md` | procedure `apply-executor-direct` | Direct execution from `tasks.md` |
| `src/steps/plan/tasks-only.md` | procedure `plan-tasks-only` | The short execution reference |
| `src/shared/procedures/entry-recovery.md` | procedure `entry-recovery` | What follows when the entry check does not pass, and the fuller check at apply and on resume: basis re-read, unreviewed artifacts, the rule after the ship flow has started, dispatch to the guard and the revision procedure |
| `src/verification/procedures/convergence-exceptions.md` | procedure `convergence-exceptions` | Convergence for a missing prerequisite, for a pending revision and for an artifact-level fix |
| `src/steps/apply/executor-choice.md` | procedure `apply-executor-choice` | The whole executor step of the apply command: recompute Execution, decide pending lines, reconcile recorded depth with the artifacts, the three-row choice, the fallbacks |

Steps reach these with `"conditional"` links wherever the rule applies only on one branch, because a conditional link starts a new budget. Every new unit except `entry-check` is reached conditionally: `work-decisions`, `project-guidance`, `verification-evidence`, `delegation-test`, `revision` (and its link on to the catch-up procedure) included. **Dependency rule.** A rule may link only to rules and references, so a rule only states a decision; the unit that acts on it dispatches. `revision` is therefore linked from procedures and instructions only: `entry-recovery`, the review guard, `convergence-exceptions`, `apply-executor-choice` and the `tasks` instruction (which may raise Design or Planning). The outcome rule's recovery text sits in `outcome.md` itself and is reached through `entry-recovery`'s conditional link to that rule. `owner-boundary` extends, and does not replace, `question-boundary`: the question boundary still governs every step after brainstorm.

Alternative considered: put the rules into the existing step instructions. Rejected: brainstorm, guard and verify would exceed 500 words.

### D2. Brainstorm instruction and template

The instruction still invokes `superpowers:brainstorming` and still redirects its output to `brainstorm.md`. It adds overrides: follow the feasibility procedure; propose alternatives only where a material trade-off exists; do not ask for approval when the owner boundary says to proceed; write no approach to `design.md`. The list of what the skill "will" do is removed.

The sentence about a task file from an accepted feature RFC becomes host-neutral: when the change's input is a record that `openspec/decision-policy.md` trusts as owner approval, it is the approval for the scope it settles.

Template sections, in order: `Design Summary`, `Outcome`, `Approach and alternatives`, `Key Decisions`, `Work decisions`, `Review mode`, `Decided without you`, `Open Questions`. `Alternatives Considered` and `Agreed Approach` merge into `Approach and alternatives`, with no quota.

```text
## Outcome
Outcome: ready | awaiting-owner | research | blocked
Authority: <precedent cited, or the owner decision and where it is recorded>
Assumptions:
- <material assumption> — <evidence and its source>
Constraints: <applicable project rules and where they are written>
```

`awaiting-owner` records the unresolved choice and consequences; `research` records hypothesis, decisive experiment, exit criterion and return point; `blocked` records the missing prerequisite and the recovery action. Only `ready` allows a downstream artifact.

### D3. Entry check at every entry

A new procedure, `src/shared/procedures/entry-check.md` (procedure `entry-check`), holds what every entry does before going on. It is a procedure, not a rule, because it links to other procedures.

**Two units, for the budget.** `entry-check` is in the required tree of every step, so it carries only the triggers, in at most 60 words: an uncleared stop is handled first; the `Outcome:` line must read `ready`; the Review mode entry must hold no `Revision: pending` and no `Catch-up review: pending` line; and at the apply command, and at the first entry of a session that resumes a change, the fuller check runs even when the three hold. When a trigger fires it follows `entry-recovery`, linked `"conditional"`. Everything else described below (the basis re-read, the comparison of unreviewed artifacts, the dispatch to the outcome rule's recovery, the guard and the revision procedure, the rule after the ship flow has started) is in `entry-recovery`. The full basis re-read is thus done at apply and on resume, as RFC §3.3 asks, not at each of some ten entries per change. `entry-recovery` links `"conditional"` to `outcome.md`, the review guard, `revision` and the head-stopped procedure. **Order inside it:** stops, then the outcome, then pending planning work; while the outcome is not `ready` nothing is rewritten and the guard is not run. An outcome of `awaiting-owner`, `research` or `blocked` is first rechecked: when the decision, the return condition or the prerequisite is now present, the agent returns to brainstorm for it instead of stopping again.

- **Stops first.** With an uncleared `Stopped:` entry, or an uncleared `Head review stopped` line in the pull request body, that stop's own handling applies and nothing below runs: no recovery, no rewrite, no review round. The link to the head-stopped procedure is `"conditional"`.
- **(a) Outcome still valid.** The `## Outcome` section of `brainstorm.md`, or of its archived copy, reads `ready`, names its authority, its assumptions with evidence and its constraints, and its basis still holds now. A complete record is not enough: the agent re-reads the cited sources (the approval record, the rules named as constraints) and checks that the authority has not been withdrawn, that nothing it now knows contradicts a recorded assumption, and that the named constraints are still the applicable ones for the current scope. A probe is rerun only when something it depended on has changed, such as a dependency version. Otherwise follow the outcome rule's recovery, linked `"conditional"`.
- **(b) No pending planning work.** The Review mode entry holds no `Revision: pending` and no `Catch-up review: pending` line. Otherwise run the review guard first, linked `"conditional"`; it finishes the revision and runs the catch-up review (D5).
- **After the ship flow has started.** Once `finalize.md` exists, here or archived, (a) and (b) permit only completing the record in `brainstorm.md`. Anything that would need a planning artifact rewritten, or an owner decision, stops the flow as D5 "After the ship flow has started" says.

It is reached by one required link from three places:

- the shared `step-entry` procedure, after the stop check. `step-entry` is included by every instruction after brainstorm: `proposal`, `design`, `specs`, `tasks`, `plan`, the `apply` artifact instruction, the apply command, `verify`, `finalize` and the apply-completed entry;
- the `ship-resume` entry point, before its first step;
- the `head-review` entry point, before the review.

So every route that can write an artifact, change code, converge after a failed verify, fix a check, review the head or ship runs the check, on first entry and on resume, including a caller that enters shipping directly. `brainstorm.md` is outside the checked tree, so a revoked approval, an invalidated assumption or a pending revision recorded there after the receipt is still seen. Order: question boundary, stop check, entry check. Both kinds of uncleared stop take precedence over every recovery the entry check can start, including on direct entry to the head review; the review guard at `plan` and apply runs after the entry check.

Recovery, in the outcome rule, separates two cases:

- **Evidence the agent can obtain** (a precedent to cite, a probe to rerun, a rule to re-read, a record that is incomplete, a change started before this schema): the agent completes the Outcome record itself and continues. Nothing is asked.
- **A decision or prerequisite outside the agent's authority** (`awaiting-owner`, `research`, `blocked`, or `ready` whose authority needs an owner decision that is not recorded): stop and report to the owner the choice, return condition or prerequisite.

A changed decision, an invalidated assumption or a newly applicable rule invalidates only the downstream evidence it affects. The agent returns to brainstorm for that decision. **Order of the edits:** when artifacts already written and already reviewed depend on what changed (an affected artifact with no review result is not a revision only when a named review will still cover it: the Batched review not yet recorded in `batch` mode, a `Catch-up review: pending`, or the own review of the step now running. Then it is rewritten by its step's writing part, before any further artifact or review, and that review covers it; in every other case, such as a per-artifact review that was interrupted and whose step has been left, the rewrite is a revision with its pending line and catch-up review. A resumed session compares artifacts without a review result with the Outcome, the Key Decisions and the Work decisions lines first), the `Revision: pending <artifacts>` line of D5 is written before, or in the same edit as, the Outcome section is brought back to `ready`; the Outcome is never restored first. An interruption therefore leaves either an outcome that is not `ready` or a pending revision, and both stop a fresh entry from going on with obsolete artifacts. The artifacts are then rewritten by the revision procedure of D5. Text written by the implementing agent cannot establish owner approval.

**Default approval record.** Unless the decision policy names another place, the approval record of an owner decision is its entry in Key Decisions, written in the session in which the owner answered, with the date and the owner's words quoted. A later session accepts such an entry and does not ask again. What cannot establish approval is text without the owner's quoted words (an inference or a paraphrase by the agent), and an owner entry added or altered in a session in which the owner did not say so: a session never adds or changes an owner entry without an owner message in that session or a record the policy trusts. Markdown cannot prove who wrote a line; a repository that needs proof names its own trusted record in the decision policy.

### D4. Work decisions record

```text
## Work decisions
Design: inline | detailed — <reason>
Planning: tasks-only | detailed — <reason>
Execution: direct | delegated — <reason>
```

Every line carries a one-sentence reason, for the default as well as for an escalation, so a `direct` choice is explained (A7). The planning review decision stays in the `Review mode` entry (D5).

When each is decided, and by which rule:

1. **Design**, at the end of brainstorm and again at `tasks` once specs exist: `detailed` when two competent implementers could satisfy the text and still decide incompatibly; else `inline`. It is never lowered.
2. **Planning**, at `tasks` after `tasks.md` is written: `tasks-only` only when the opt-in is present and correctness depends on no ordering constraint, intermediate state or hand-off the checklist cannot express; else `detailed`. It is never lowered. `plan.md` repeats the value in its first line (`Planning: tasks-only` or `Planning: detailed`), so the plan depth survives a lost record.
3. **Execution**, at the end of `plan` and recomputed by the apply command before every dispatch until the first receipt exists: `delegated` only when Planning is `detailed` and the split passes the delegation test; in every other case `direct`. A tasks-only change is always `direct`. Execution may go down as well as up: a recorded `delegated` whose split no longer passes becomes `direct` with the reason. A change of execution alone never asks the owner.

**Raising a value after its artifact exists.** When Design becomes `detailed` after an inline `design.md` was written, at `tasks` or when the apply command decides a pending line, the agent, before doing anything else and by the writing part of the design step under the revision procedure, adds the missing contract to `design.md`, reconciles the specs and `tasks.md` that depend on it, and the change follows the revision procedure of D5, so the revised artifacts are reviewed. The same holds when Planning is raised after a tasks-only `plan.md` was written: `plan.md` is rewritten by the writing part of the plan step as a revision. A recorded `detailed` whose artifact is still in the lower form is an unfinished revision. The revision procedure applies to each affected artifact whose review has a result; one with no review result yet is rewritten as an unreviewed artifact (D3), with no `Revision: pending` line, when a named review still covers it (D3); otherwise it is a revision.

**Pending or invalid lines.** A missing or malformed line is pending. The step where it is due decides it; the apply command decides any line still pending before dispatch. For Planning it reads the form of `plan.md`: its first line, or, when that is missing, micro-steps mean `detailed` and their absence means a tasks-only plan. A tasks-only form is accepted only when the opt-in row is present and readable at that moment and the Planning rule's condition holds. Otherwise Planning is `detailed`, which raises the value after its artifact exists: `plan.md` is rewritten with `superpowers:writing-plans` through the revision procedure before any executor starts. A recovered value never bypasses the opt-in.

**Opt-in.** Only tasks-only planning is behind the opt-in: a row of `openspec/decision-policy.md` that allows it. Without the row or a readable policy, Planning is `detailed`. The Execution decision and the delegation test apply to every change. Inline design needs no opt-in.

### D5. Review mode

The entry keeps its grammar: `Mode`, `Source`, one line per criterion with `holds`, `fails` or `unsure` and a reason, and the review lines. Only the criteria change. `batch` applies when all three hold; a criterion that fails or cannot be settled makes it `per-artifact`:

1. **Downstream cost**: no intermediate decision whose mistake would invalidate substantial downstream work.
2. **Reversible**: nothing difficult to reverse: no REMOVED or RENAMED requirement, no migration, no irreversible action.
3. **No staged review required**: nothing the decision policy marks Ask or Stop for the planned work, and no owner instruction for staged review.

Because the lines keep their form, the validity rule ("all criterion lines read `holds`"), the guard's interrupted-switch test (a `fails` or `unsure` line) and `Re-check: switched (<criterion>)` work as today with the new names. A missing or invalid entry stays `per-artifact`. `owner (task file)` is renamed `owner (input)`.

**Re-check before apply.** The guard's Re-check item runs when no `Re-check:` line exists, as today, and also at the start of apply while no `apply.md` exists, even when the line reads `Re-check: holds`. It runs once, before the first task starts; one that holds is recorded as `Re-check: holds (apply)`, so a session resumed during implementation does not run it again. One that fails switches exactly as the Re-check at `tasks` does; the catch-up review then covers all five artifacts, and an existing `Batched review:` line stays as the record of the earlier review.

**Revision after a review.** When a planning artifact must be revised after its review has a result (a `Batched review:` or `Catch-up review:` result line, or its own per-artifact review), the earlier result no longer covers it. The new conditional procedure `revision` has three steps, each one edit:

1. Before revising, in the Review mode entry set `Mode: per-artifact` (keeping `Source`) and write `Revision: pending <artifacts> (<reason>)`, naming every artifact to be revised.
2. Rewrite the named artifacts. The procedure applies only the writing part of each artifact's step instruction (its content rules and template). It does not enter the step: no step entry, no review guard and no planning review run for these rewrites. Step 3's catch-up review reviews them.
3. When all are revised, replace the line with `Catch-up review: pending` (replacing an earlier catch-up result line), list `Revision: <artifacts> after <review> (<reason>)`, ending with `, receipt iteration <n>` when `apply.md` exists, and the `per-artifact` mode under "Decided without you", and run the catch-up review.

`Revision: pending` means revisions are outstanding; `Catch-up review: pending` means they are done and await review. An entry with a `Revision: pending` line is invalid, so the mode is `per-artifact`, and no planning, Batched or catch-up review is dispatched while it is there. Recovery has one owner: the guard gets a first item, "with a `Revision: pending` line, follow the revision procedure from step 2 before any other item". The guard runs at `plan` and at the start of apply as today, and the entry check (D3) sends every other entry to it when a pending line exists, including verify, finalize, the apply-completed entry and the two shipping entry points. Because step 2 does not enter a step, the procedure cannot call itself. An interruption before, during or after the rewrites resumes at step 2, where the agent first compares each named artifact with the recorded reason and rewrites those that still need it; the old files are never reviewed as if revised.

**After implementation has started, before the first receipt.** When a task is already ticked and no `apply.md` exists (a scope that grows during apply), the revision procedure applies with these additions: a rewrite of `tasks.md` keeps the existing ticks and evidence references; every task whose outcome or evidence the revision affects is unticked and its reference removed, as convergence does for a traced failure; new work is added as unticked tasks. The same untick rule applies to fixes made in the rounds of the catch-up review. After the catch-up review, apply resumes at the first unticked task, and no receipt is written before every box is ticked again. The Re-check at the start of apply runs once, before the first task starts: it runs after any Batched review still owed has its result; its result is recorded as `Re-check: holds (apply)` or as a switch, and a session resumed during implementation does not run it again. With a task already ticked and a plain `Re-check: holds` line (a change in flight when the schema is updated) it does not run and `Re-check: holds (apply)` is recorded.

**After the first receipt, before the ship flow.** A revision made once `apply.md` exists and before `finalize.md` exists, including the artifact-level fix of verify convergence ("fix the artifact"), follows the revision procedure and always ends with the remaining code changes, a new receipt iteration and a fresh verify. The obligation is made durable before anything else. When a receipt exists, the procedure first makes `verify.md` read, for the receipt's iteration, Overall Decision `FAIL` with the reason `revision pending: <artifacts> (<reason>)`, the same artifacts and reason the pending line will carry. In a `verify.md` of that iteration it changes only the Overall Decision and adds that line, keeping the recorded check results and failures; a missing report, or one of an older iteration, is replaced by a report of the receipt's iteration holding that decision. Only then does step 1 write the `Revision: pending` line. `verify.md` is a receipt outside the checked tree. Recovery checks the same thing in the same order: the guard's revision item, before it resumes at step 2, establishes that FAIL whenever a receipt exists and `verify.md` does not already hold it, so an interruption between the two edits cannot leave a PASS. If the interruption fell after the FAIL and before the pending line, the FAIL line carries the artifacts and the reason, so convergence writes the pending line from it and continues the revision, unless "Decided without you" already holds the step 3 listing for the same artifacts, the same reason and the receipt's current iteration (the listing ends with `, receipt iteration <n>` when a receipt exists, so a later revision for the same reason is not mistaken for a finished one): then the revision is done and only the code, the next receipt and verify remain.

Verify recognises the obligation too. When the `verify.md` of the receipt's iteration reads `FAIL` with a `revision pending:` reason, the verify step runs no checks and overwrites nothing: it follows convergence for that FAIL, and the checks run only for the receipt of the next iteration. A session that enters verify directly therefore cannot replace the revision FAIL with a PASS on the old receipt. From then on the apply-completed entry cannot match its PASS state: it matches the same-iteration FAIL state, whose convergence is "finish the revision and its catch-up review through the guard, make the remaining code changes, write the next receipt once, verify". This holds through an interruption at any point and when the catch-up review ends by the owner clearing a stop, because the `FAIL` stays until the receipt of the next iteration and its verify exist. In addition the ship Gate would in any case refuse a tree that differs from `Checked tree`, since the planning artifacts other than `brainstorm.md` are inside it.

**After the ship flow has started.** Once `finalize.md` exists, here or archived, no planning artifact is rewritten: the Gate no longer compares the tree, and after archive the living specs are already synced. The ship Gate (step 1) gains the condition that no `Revision: pending` or `Catch-up review: pending` line exists, so the flow does not start with pending work. If, after that point, the entry check finds an outcome that needs an owner decision or a planning artifact that would need revising, the flow withdraws an armed auto-merge request and returns the pull request to draft by the rules of D8, sets the `Outcome:` line of the archived `brainstorm.md` to `awaiting-owner` naming the finding (the file is outside the checked tree, and the record makes every later session stop at the entry check), writes nothing else, stops and reports to the owner what was found. What follows is the owner's choice: a follow-up change that corrects the specs through the normal flow, or closing the pull request. The owner's choice of a follow-up is recorded as an owner entry in Key Decisions naming the finding and the follow-up change; that entry returns the outcome to `ready` for that finding, so the flow can continue. A pending line found at that point is reported the same way and not acted on. After step 3 the entry has the form of the owner-requested switch, which the guard already completes without a `Re-check: switched` line. The catch-up review covers the planning artifacts that exist; the `Batched review:` line is kept. Fixes made inside a review's own rounds are not revisions.

### D6. Design and plan depth

`design` and `plan` instructions branch on the Work decisions record.

- Inline `design.md`: the template headings, with Context and Decisions pointing to `brainstorm.md` and naming the constraints that apply.
- Tasks-only `plan.md` (procedure `plan-tasks-only`, conditional): the `Planning: tasks-only` line, the goal, a pointer to `tasks.md` as the execution order, the applicable project checks and the constraints from the Outcome record. `superpowers:writing-plans` is not invoked.
- Detailed `plan.md` (procedure `plan-detailed`, conditional): today's `superpowers:writing-plans` text moves here from the plan instruction.

The planning review step runs in both. `plan.md` always exists, so the guard's "when `plan.md` exists" tests, the Batched review inputs and the whole-branch review's use of `plan.md` as the brief need no change. Each task in `tasks.md` states an independently verifiable outcome; a task that determines the design is rejected by the planning review and returned to brainstorm.

### D7. Execution

The whole executor step moves out of the apply command into the conditional procedure `apply-executor-choice`; the command keeps one sentence that follows it. There the session recomputes Execution (D4) and then picks the executor:

| Execution | Planning | Executor | Receipt value |
|---|---|---|---|
| direct | tasks-only | `executor-direct`: each task under `superpowers:test-driven-development`, then the whole-branch review | `direct` |
| direct | detailed | `superpowers:executing-plans` (2b) | `executing-plans` |
| delegated | detailed | `superpowers:subagent-driven-development` (2a) | `subagent-driven-development` |

The fourth combination cannot be recorded. The split table (deliverable, inputs, write scope, check) is the evidence for `delegated` and is written under the Execution line. No detailed plan is written only to enable delegation.

**Unavailable skill.** When `superpowers:subagent-driven-development` cannot run, Execution becomes `direct`. When `superpowers:executing-plans` cannot run, the session uses `executor-direct` over `tasks.md`, reading `plan.md` for detail, and the receipt records `direct`. When `superpowers:test-driven-development` cannot run, the session writes the failing test first by hand. Each fallback is listed under "Decided without you". This replaces the manual fallback paragraph. The whole-branch review follows the apply reviews procedure in every row, as 2b does today.

### D8. Verification evidence

**Task evidence.** A box is ticked only when the task's stated outcome and the applicable project checks hold. The tick carries a reference on the same line: `- [x] 1.2 <task> (evidence: <check or test> at <short commit>)`. The line stays a valid checkbox for OpenSpec, and it is committed, so it survives a restart. Verify check 2 passes when every box is ticked and carries a reference. A check that fails before the tick leaves the box open (A9). When a later failure at verify is traced to a task, convergence unticks it and removes the reference; it is ticked again with a new one.

**Sixth verify check, Project checks.** The checks the repository documents as required for the change, each with its result for the checked tree, produced after the checked-tree record or cited from a current, trustworthy result for that same tree.

- A required check failed, is absent or was produced for another tree: FAIL.
- A required check cannot be run because a prerequisite is unavailable: FAIL, with `Missing prerequisite: <what> — <recovery action>` in `verify.md`. Convergence gets a branch for it: keep the work, stop and report to the owner, attempt no fix, write no new receipt. The apply-completed entry's same-iteration FAIL state gets the same exception: with a `Missing prerequisite:` line, recheck the prerequisite first; while it is unavailable, stop again without a new iteration; once available, run verify again in the same iteration.
- No required check is documented: recorded as such; the check passes.

`PASS_WITH_WARNINGS` no longer covers an unverified required check.

**One receipt per failed verify.** Unticking and re-ticking a task, like adding and ticking a new one today, fires the completion action again while convergence for the same FAIL is still running. The apply-completed entry's same-iteration FAIL state is therefore defined as the continuation of that convergence, not a new pass: fix only what the recorded failures still show as unfixed, never repeat a committed fix, and write the next receipt exactly once, when every box is ticked with its reference and the fixes are committed. Whichever invocation reaches that point writes it. Once the receipt of the next iteration exists the state no longer matches, and the entry's "verify missing or of another iteration" state runs verify. One failed verify thus consumes one iteration.

**Ready gate.** New conditional procedure `src/shipping/procedures/project-checks.md`, reached from the monitor procedure's Ready gate rule:

- The key is the pull request head commit, not the checked tree: the archive step changes the tree, and the forge reports checks per commit.
- At every evaluation of the gate, read the repository's documented required set again at that head, so a check added by a base merge counts.
- A check in the set that the base branch enforces is covered by the existing required-check wait. A check in the set that the forge reports but does not enforce is waited for and must be green for the head. A check the forge does not report is run in the session checkout at that head commit and listed as `Project check: <name> passed at <head sha>` in the pull request body only (nothing is committed for it, or the commit would move the head and void the result; the same holds for the `Auto-merge not armed:` line); a result for another commit does not count. A failure is fixed as a failed required check.
- Auto-merge is armed only when the base branch enforces every check in the set; the existing `--match-head-commit` stays. Otherwise the pull request is marked ready, auto-merge is not armed, and `Auto-merge not armed: <check> is not enforced by the base branch` is listed: the forge could merge a later head that the check never saw.
- An existing auto-merge request is withdrawn (`gh pr merge <n> --disable-auto`) in two cases: before the flow changes the head itself (a monitoring fix, a base merge, any push), and whenever an evaluation finds a check in the set that the base branch does not enforce. After the head change the gate is evaluated again and auto-merge is armed again only if it is still eligible. If the request cannot be withdrawn, the pull request is returned to draft (`gh pr ready <n> --undo`), which the forge will not merge; if that fails too, the flow stops and reports to the owner. A head change made by someone else cannot be intercepted; it is handled at the next evaluation by the same rule.
- The clean-merge exception of the moved-head procedure concerns the head review only. Check freshness is always by head commit.

**Convergence.** The new branches (missing prerequisite, pending revision) and the changed artifact-level branch live in the conditional procedure `convergence-exceptions`, linked from `convergence`: the artifact-level fix of a reviewed artifact follows the revision procedure from there. `convergence` itself gains only the link sentence and the untick rule.

**Non-required failure.** Today "reported, not fixed". It is listed under "Decided without you" in the pull request listing with no fix commit and is not raised to the owner as a warning or question. An advisory finding never overrides a required failure, and a finding that shows a violated requirement is treated as required.

### D9. Harness neutrality

- `reviewer.md`: the order is the owner's instruction, then a separate child on the session's model. The run mark item is removed.
- **Cap.** The cap is the owner's instruction, else 5. An owner-named cap is listed as `Review cap: <n> for <scope> (owner instruction: "<words>")`, with the scope values and withdrawal form of the `Reviewer:` line (`Review cap: default for <scope> (...)`). Without a visible conversation, the newest line whose scope covers the review is the instruction. A stop list also names the cap in use, next to the reviewer in use. The cleared-result procedure takes `<rounds>` from the stop list, else from the covering `Review cap:` line, else 5, so a stopped review keeps its original cap.
- `claude-code.md` and `opencode.md` are deleted. `selection.md` keeps value parsing without host forms: model and effort are passed as the owner gave them, and a model the environment cannot start is `cannot start`.
- "The session host's in-session subagent tool" becomes "a separate child agent, started by whatever means the environment offers".
- `task-run`, "conductor", "phase report" and "task thread" are removed: reports go "to the owner", and entry points say "the caller".
- A static test fails on any of these terms in `src/`: `Claude Code`, `OpenCode`, `Cursor`, `conductor`, `task-run`, `run mark`, `task thread`, `agent-harness`, `phase report`, `reviewModel`, `rfc-breakdown`, `milestone-breakdown`, `superspec-reminder`, `repo-superspec-finalize`, `care-github`. The installer skill named in the installation guide is not a harness and stays. A second test asserts the built schema folder holds only `.md` files and `schema.yaml`.

The child role markers stay as they are.

### D11. Budgets

Measured with the repository's budget tool, in words of a unit with its required tree (limit 1,500): `finalize` 1,500, `head-review-entry` 1,494, `plan` 1,438, apply command 1,396, `specs` 1,351, `verify` 1,247, `proposal` 1,227. Bodies at the 500-word limit: `records` 500, `clear` 499, the fork doc 499, `verify.md` 496, `head-review` entry 496, `ship-head-review-clear` 492, `reviewer` 488. The figures below for added text are estimates; each task measures before it commits, and the structure is chosen so that every unit has a lever left.

Structure that keeps shared growth out of the required trees:

- `entry-check` carries only the triggers (at most 60 words, plus about 12 for the link sentence in `step-entry`); the rest is in the conditional `entry-recovery` (D3). Later tasks add to `entry-recovery`, never to `entry-check`.
- `convergence` gains a link sentence and the untick rule (about 35 words); the new branches are in the conditional `convergence-exceptions` (D8).
- The review guard gains one line for a pending revision that links `revision`, and the apply condition in its Re-check item (about 40 words in all); the record form `Re-check: holds (apply)` is stated in `recheck`. The FAIL-establishing rule is in `revision.md`.
- The apply command loses its whole executor step to the conditional `apply-executor-choice` (D7) and its host sentence; it gains the sentence that follows the choice, the scope sentence with the `project-guidance` link and the `verification-evidence` link (about 60 words).
- The planning question in `planning-inputs` grows by at most 25 words, paid for inside that unit where possible.
- `work-decisions` stays within 500 words by holding the three lines, their conditions, the pending rule and the opt-in; the delegation test and the split table are in the `delegation-test` reference; the "raising a value" procedure text is in `revision.md`.
- Every new unit except `entry-check` is linked `"conditional"`.

Per unit, with the order of the tasks:

| Unit | Now | Change | Estimate | Lever if over |
|---|---|---|---|---|
| `finalize` | 1,500 | −27 "Borrowing" paragraph (deleted; the fork doc already records the commit), −18 merged "Next step" lines, +72 entry check, + auto-merge wording in the ship procedures | over without the lever | `ship-draft` linked `"conditional"` from ship resume step 7 (−164), applied in the same task as the entry check |
| `head-review-entry` | 1,494 | −90 or more in `reviewer` (run mark item; the cap line is added after), −caller sentence, +72 | about 1,470 | move the reviewer's withdrawal-form sentence to `selection.md` behind its existing link |
| `plan` | 1,438 | −88 `writing-plans` block, −9 caller clause, +72, +40 guard, +25 planning question, +4 cap in the stop record, +30 branch on Planning, +12 work-decisions link, +12 project-guidance link, +8 `mode`, +10 `planning-review`, −9 template | about 1,545 before cuts | planned cuts, made in the group that first needs them (group 5): the instruction's 38-word guard sentence shortened to about 15 (−23, the guard states its own order), the hand-off paragraph trimmed (−23); the `Re-check: holds (apply)` record sentence goes in `recheck`, which the guard links conditionally, not in the guard; result about 1,490. Last resort: compress the guard's first item |
| apply command | 1,396 | −22 host sentence (group 2), −about 70 executor step, moved unchanged to `apply-executor-choice` in group 3 with the entry check and rewritten there in group 7, +72, +40 guard, +8 `mode`, +35 convergence, +60 links | about 1,500 | planned cut in group 3: the command's 38-word "Review guard:" sentence shortened to about 15 (−23), giving about 1,475. Last resort: link `convergence` `"conditional"` from step 4 (about −146) |
| `specs` | 1,351 | +72, +25 | about 1,450 | trim the instruction's examples |
| `verify` | 1,247 | +72, +45 instruction, +40 check 6, +35 convergence | about 1,440; pair about 790 of 800 | check 6 detail in `verification-evidence` (conditional) |
| `proposal` | 1,227 | +72, +25 | about 1,325 | — |

- `verify.md` (496): the sixth check is paid for inside the template by shortening its existing sections and by replacing the restated convergence reminder with a pointer.
- `records` (500), `clear` (499), `ship-head-review-clear` (492): the cap in the stop list is paid for by cutting inside the same unit first.
- The fork doc (499) receives nothing from the finalize instruction; its reviewer-order sentence is reworded at equal length.
- `verify` pair: about 748 of 800 after the entry check sentence; the instruction additions are paid for by cutting its sentence "The loop is in the top-level apply command…".
- `revision`, `entry-recovery` and `brainstorm-outcome` must each fit 500 words. `entry-recovery` owns the unreviewed-artifact rule and `outcome.md` only refers to it (the same sentence is not authored twice). If `revision` exceeds the limit, its two receipt-phase cases move to a conditional unit `revision-after-apply`.
- The `head-review` entry body lands at about 499 of 500: its link sentence is at most 12 words.
- The brainstorm unit: the instruction links `brainstorm-feasibility`, `owner-boundary`, `brainstorm-outcome` and `work-decisions` conditionally, so its required tree grows only by the link sentences.

### D10. Acceptance scenarios

Each of A1–A16 becomes a `#### Scenario:` in the delta spec of the capability that owns it. `tests/adaptive.test.ts` asserts, per scenario, that the delivered text of the owning unit carries the rule, in the style of the existing domain tests. Behavior under an agent is not tested here.

## Risks / Trade-offs

- [After the ship flow has started, an invalidated outcome cannot be repaired in place] → Accepted: the pull request goes back to draft and the owner chooses a follow-up change or closing it; in-place revision would ship unverified specs.
- [Markdown cannot enforce the entry check] → It runs at every entry after brainstorm and at both shipping entry points; repositories that need a guarantee enforce their own checks before merge, as the RFC states.
- [Budgets] → See D11; the verify template and docs are trimmed in the same task that grows them.
- [Callers that set the reviewer and cap through the run mark lose both until they pass them as an owner instruction] → Reviews fall back to the session's model and cap 5, which is safe; the follow-up is listed in the pull request.
- [`batch` applies more often] → The three criteria cover costly, irreversible and policy-marked work; the Re-check runs at `tasks` and again before apply, and a revision after a review forces a catch-up review.
- [A catch-up review after a revision covers every planning artifact, not only the revised ones] → Accepted: it reuses the existing procedure and is correct, at the cost of some repeated reading.
- [Auto-merge is not armed where a required check is not forge-enforced] → The owner merges, or the repository adds the check to branch protection.
- [Someone else pushes to the branch while auto-merge is armed] → Every documented check was forge-enforced when it was armed; a check that such a push newly requires and the forge does not enforce is the residual gap, closed only by branch protection.
- [Old `brainstorm.md` records] → An old Review mode entry is invalid under D5 and therefore `per-artifact`; a change without an Outcome record has it completed by the agent under D3's recovery where the evidence is obtainable. Changes in flight should still finish before the schema update.
- [Sixth verify check in repositories with slow required checks] → A current result for the same tree may be cited.

## Migration Plan

Consumers update through `superspec-setup` between changes. To use tasks-only planning and direct execution, add the opt-in row to `openspec/decision-policy.md`. Conductor users update `task-run` and `project-conductor` first or accept the default reviewer and cap. Rollback is restoring the previous schema commit and stamp.

## Open Questions

None that block the specs. The exact wording of the opt-in row is fixed in the `adaptive-work-decisions` spec.
