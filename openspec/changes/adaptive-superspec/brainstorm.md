## Design Summary

Align schema v6 with the Adaptive SuperSpec RFC (working RFC v0.4, 18 December 2026). The RFC has two goals: spend the least time and tokens that reliably deliver one change, and limit SuperSpec to the development process of that change. Project rules, checks and all harness automation stay with the repository.

The work ships as one change and one pull request. Each numbered item under "Planned tasks" becomes a task group in `tasks.md`.

### Gap between the RFC and the sources

| RFC area | Sources today | Gap |
|---|---|---|
| Static graph, receipts, checked tree, head review (§6) | Present | None. Keep unchanged |
| Zero additional runtime (§2) | The installed folder holds Markdown and the manifest | Holds, but no test asserts it (A15) |
| Harness-agnostic (§2) | `src/review/rules/reviewer.md` reads the conductor run mark. `src/review/references/claude-code.md`, `opencode.md` and `selection.md` give host-specific forms. `src/steps/apply/command.md` names Claude Code, Cursor and OpenCode. Brainstorm, plan and several review procedures name `task-run`, the conductor and the task thread | Conflicts with "SuperSpec never detects a harness" |
| Brainstorm and feasibility (§3) | `src/steps/brainstorm/instruction.md` hands over to `superpowers:brainstorming` with 2-3 approaches and an approval prompt in every case. The template demands 2-3 alternatives | No material assumption checks, no silent path, no outcome record, no recheck at apply or resume |
| Design depth (§4) | `design.md` is always written in full | No inline mode |
| Planning depth (§4) | `plan` always runs `superpowers:writing-plans` | No tasks-only mode |
| Execution (§4) | `command.md` says to always use subagents where the host has them | Opposite default. No delegation test, no direct executor |
| Planning review (§4) | `batch` or `per-artifact`, chosen by five size criteria, re-checked at `tasks`. An invalid entry means `per-artifact` | The mechanism fits. Default, criteria and the recheck before apply differ |
| Project guidance (§5) | Only `openspec/decision-policy.md` is consulted | No discovery of rules for planned files. The planning review question does not cover feasibility or constraints |
| Verification evidence (§5) | The five verify checks run no project check. A ticked box counts as a completed task. An unverified check gives `PASS_WITH_WARNINGS` | A required check that failed, is missing or is stale can pass (A9, A11, A16) |
| Pilot acceptance tests (§8) | Tests assert on authored text and build output | No A1–A16 scenarios |

### Planned tasks

1. **Acceptance scenarios.** Write A1–A16 as scenarios in the delta specs and add static tests that the delivered instructions carry each rule. Agent-run pilots and the cost baseline are not part of this pull request.
2. **Brainstorm feasibility and owner boundary.** Add the §3.1 procedure, the §3.2 situation table and the four outcomes (`ready`, `awaiting-owner`, `research`, `blocked`). Override the brainstorming skill's alternatives quota and approval prompt. Rework the `brainstorm.md` template: decision and evidence record, no alternatives quota. Covers A1–A4 and A14.
3. **Project guidance.** Brainstorm discovers the constraints that apply to intended behavior and planned files, including files that do not exist yet. Design, tasks and plan carry the guidance that would change an implementer's choice. The planning review question adds feasibility and constraints, with the §3.3 rejection test. Covers A5 and A6.
4. **Verification evidence.** A task is complete when its acceptance criteria and the applicable project checks hold. Verify references the project check results for the checked tree. A required check that failed, is missing or is stale is FAIL. An advisory finding never overrides a required failure and is not reported to the owner. Missing evidence records the prerequisite and keeps the work. Covers A9, A10, A11 and A16.
5. **Decision records and review mode.** Record the four decisions (design, planning, execution, planning review) in `brainstorm.md`, each with one sentence of evidence when it escalates; unset means pending. Replace the five size criteria with the RFC escalation test, with `batch` as the default. The review guard rechecks the brainstorm outcome and the review choice before apply.
6. **Inline design and tasks-only plan.** Inline `design.md` points to the approved decisions and constraints. Tasks-only `plan.md` is a short execution reference written without `superpowers:writing-plans`; it still exists, so the review guard and Batched review find it. Covers A12.
7. **Direct execution and delegation test.** Add a direct executor with TDD and the whole-branch review. Delegate only with a detailed plan that passes the delegation test. The `apply.md` receipt gains the executor value `direct`. Covers A7 and A8.
8. **Harness neutrality.** Remove the conductor run mark, `task-run`, task thread and every host name from the sources. The reviewer is the owner's instruction, else an independent reviewer on the session's model; the cap is the owner's instruction, else 5. Delete the Claude Code and OpenCode references and the host forms in the selection reference. Entry points name "the caller", not a skill. Add a static test that no source names a harness or host, and one that the installed folder holds no executable. Covers A13 and A15.
9. **Docs.** Update the workflow, flow, fork, layout, installation and tutorial docs and the root README.

Every task changes the living specs it touches through delta specs and keeps `pnpm check:full` passing.

## Alternatives Considered

- **One change per RFC area, one pull request each.** Smaller reviews and an early stop after the correctness fixes. Rejected by the owner: the work is one pull request with one task per area.
- **Follow the RFC §6 change list only and keep the harness references.** Less text to move and no change outside this repository. Rejected by the owner: SuperSpec makes no harness-specific or host-specific assumption.
- **Change the artifact graph now** (drop `plan` for tasks-only changes). Rejected by the RFC: keep the static v6 graph for the pilot, because review recovery reads `plan.md`.

## Agreed Approach

One change, one pull request, the nine tasks above in that order. The order in `tasks.md` differs from the list above: the tasks review moved harness neutrality to second place and verification evidence to eighth, for the word budgets. Only tasks-only planning is opt-in.

## Key Decisions

- **Owner (2026-12-18):** remove the conductor run mark, `task-run` and all harness-specific and host-specific references. SuperSpec makes no explicit assumption about harness or host.
- **Owner (2026-12-18):** one pull request. Each plan item is a task in it.
- **Owner (2026-12-18):** "Ok" to the default approval record: an owner entry in Key Decisions with the date and the owner's quoted words, accepted by later sessions; a repository may name a stricter record in its decision policy.
- Keep the static v6 graph and `version: 6` (RFC §6).
- **Owner (2026-12-18):** "Keep as is." Only tasks-only planning is behind the opt-in row of `openspec/decision-policy.md`; direct execution follows the delegation test without the row. This departs from RFC §9 step 4, which gates both. No new configuration file is added (RFC §5).
- Keep the OpenSpec `change.apply.completed` lifecycle action and its plain-text fallback. OpenSpec is an existing dependency in scope (RFC §2).
- Keep the child role marker lines. They are a passive, host-neutral label a harness may observe; SuperSpec requests nothing through them.
- Keep the `breakdown-review` and `reviewer-selection` entry points and remove the caller names from them. RFC decomposition is outside the RFC but these are existing entry points that callers reach.
- Keep every existing mandatory review stop during the pilot (RFC §10).
- The finalize ship flow keeps using `gh`. A forge is not a harness, and the RFC preserves the PR checks.
- New rules go in new source files: a body is limited to 500 words and a unit to 1,500 words.

## Review mode

Mode: per-artifact
Source: criteria
- Scope (2 or fewer capabilities): fails — review mode selection, artifact and head review, apply reviews, verify receipt and new brainstorm and execution capabilities.
- No breaking spec change: fails — the run mark, host references and the five review mode criteria are removed.
- No migration: fails — consumers that use the conductor must pass the reviewer and cap as an owner instruction.
- Small work (8 or fewer checkboxes): fails — nine task groups.
- No sensitive area: unsure — the reviewer rule and owner approval records change.

## Decided without you

Mode: per-artifact (criteria).
- Reviewer: opencode/openai/gpt-6.3-astra for planning reviews (owner instruction: "Use Astra to review")
- Planning review of proposal: 3 rounds, clean. Round 1: 2 high, 4 low, all fixed. Round 2: 1 high, fixed. Round 3: 1 low, fixed.
- Planning review of design: 5 rounds (cap), then the check round. Stop list, awaiting the owner:
  - Round 5, high, "Outcome restored before the revision is recorded": fixed by you: design.md — awaiting the owner
  - Round 5, high, "Revision obligation lost after a clean catch-up review": fixed by you: design.md — awaiting the owner
  - Round 5, high, "Recovered tasks-only plan bypasses the opt-in": fixed by you: design.md — awaiting the owner
  - Check round, high, "Interrupted revision can retain PASS": open. Step 1 of the revision edits `brainstorm.md` and `verify.md`; an interruption between the two resumes at step 2 without invalidating the PASS — awaiting the owner
  - Check round, high, "Direct verify can erase the revision obligation": open. After the catch-up review clears its pending line, a session entering verify directly can overwrite the `revision pending` FAIL on the existing receipt — awaiting the owner
  - Reviewer in use: opencode/openai/gpt-6.3-astra. Cap in use: 5.
- Stopped: open after check Interrupted revision can retain PASS; Direct verify can erase the revision obligation in design.md, cleared
- Owner decision (2026-12-18, "fix and continue"): fix both open findings of the design check round in design.md, have the reviewer check the fix once, then continue with specs, tasks and plan.
- Planning review of design: 5 rounds, owner cleared. The check of the cleared fix confirmed both findings closed and raised one high finding in the same mechanism (the revision's reason was lost if the session ended between the two records); fixed in design.md D5 by keeping the reason and the recorded failures in the FAIL line. No further round was run.
- Planning review of specs: 5 rounds (cap), then the check round. Round 1: 7 high, 5 low. Round 2: 3 high. Round 3: 2 high. Round 4: 1 high. Round 5: 1 high. All fixed. The check round confirmed the round 5 finding closed and raised one high finding introduced by its fix:
  - Conflicting escalation rules: an unreviewed artifact is never a revision, yet raising an inline design to `detailed` was always a revision (review-mode-selection, "A revision after a review is recorded and reviewed").
- Cleared stop (open after check, owner cleared on 2026-12-18 with "Cleared, continue with the direct executor"): finding "Conflicting escalation rules in specs", fixed in the specs and design.md before the owner cleared it; the owner made no change. The second Fable round then judged the fix resolved with no new defect.
- That finding was fixed after the check round (the escalation is a revision only for artifacts whose review has a result; the unreviewed rule takes precedence; scenario "Design raised before any review"; design.md D4 says the same). No reviewer has checked this last fix. The agent went on to the tasks and plan reviews on the strength of the owner's earlier "fix and continue" for the same situation in design; the owner has not cleared this stop.
- Planning review of tasks: 4 rounds, clean. Round 1: 9 high, 4 low. Round 2: 5 high, 1 low. Round 3: 1 high. All fixed; the groups were reordered (harness neutrality second, verification evidence eighth) and plan.md follows the new order.
- Planning review of plan: not done. Round 1 failed before any finding: the reviewer's provider reported a usage limit. No other reviewer was substituted; the owner chose this one.
- Reviewer: the session's model at medium effort for a review of all artifacts (owner instruction: "Make all artifacts review with Fable medium"). One round, three reviewers in parallel: proposal and design (2 high, 12 low), specs (3 high, 9 low), tasks and plan (1 critical, 2 high, 13 low). The critical and high findings were all fixed: the budgets are recomputed in design D11 with three more conditional units (`entry-recovery`, `convergence-exceptions`, `apply-executor-choice`); a revision after a task is ticked and before the first receipt; the unreviewed-artifact rule limited to artifacts a named review still covers; the default approval record; gate listings in the pull request body only; the artifact-level fix of convergence following the revision procedure; the entry-check test reading rendered reads. Most low findings were fixed too. Not taken: a missing prerequisite alongside an ordinary failure, the fallback of criterion 3 without a readable policy, where a non-required failure is listed, the two RFC §6 rows on proposal and delta specs. These fixes have not been reviewed again.
- Second round of the same review (owner: "Another round"): proposal and design 0 high, 9 low; specs 2 high, 3 low; tasks and plan 3 high, 4 low. All high findings fixed: the `plan` and apply command budget rows recomputed with named cuts and the executor step moved in group 3; the direct executor reads the executor instructions; the guard and the record forms know `Re-check: holds (apply)`; a ship-flow stop records `Outcome: awaiting-owner`. Most low findings fixed. These fixes have not been reviewed.
- Reviewer: opus for apply reviews and later reviews (owner instruction: "Use Opus for review"), started as a separate read-only child agent.
- Execution: direct, by `executor-2b` with `superpowers:executing-plans` (owner instruction: "continue with the direct executor"). The installed schema's apply command says to use subagents; the owner's instruction replaces that choice.
- The session host's subagent tool cannot start that model; the reviewer runs as a separate child agent started through the host's delegation tool, read-only by instruction.

## Open Questions


- Follow-up outside this repository: `task-run` and `project-conductor` must pass the reviewer model and round cap as an owner instruction once the run mark is no longer read. `superspec-setup` installs a reminder hook; it stays a harness-side concern.
- The cost baseline and the agent-run pilot (RFC §9 steps 1 to 3) need agents and a second repository. They run after this pull request merges.
- RFC §10 leaves four decisions open. This change takes the RFC's proposed starting point for each.
