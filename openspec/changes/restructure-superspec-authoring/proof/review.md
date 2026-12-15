# Independent review and acceptance audit record

Independent reviewer: Claude Opus 5.5 sessions separate from the implementer and observer; reviews compare emitted instructions, host recipes, conditional reads, artifacts and sanitized trial traces with [baseline.md](baseline.md), [trial.md](trial.md) and [decisions.md](decisions.md). The reviewer does not edit the trial repository. Evidence is sanitized; no raw session/environment transcript, environment dump or credential is copied here.

## Task 1 — baseline inventory comparison

The Task 1 inventory in [baseline.md](baseline.md) records the source revisions, measured distribution cost, all 35 requirements, 9 artifacts plus the implementation command, operation branches, stable entry paths and consumer contracts. The independent comparison checked that the staged candidate's emitted instructions, host recipes, conditional reads and record formats could be traced to that inventory, and logged missing or contradictory obligations for the later trials and audits. This inventory remains the comparison baseline for the trial rounds below.

## Task 14 trials and audit rounds

### Trial 1 — exploratory run audit (fixed in `8caf6fc`)

Trial 1 completed the workflow through archive before Draft PR and exposed record/instruction regressions. Independent audit findings and dispositions:

- **A1 (High) — review result line location lost.** Fixed in `8caf6fc`: `Re-check`, `Batched review` and `Catch-up review` lines are written in the `## Review mode` entry of `brainstorm.md` and copied under “Decided without you”; wording and tests cover `records.md`, `batch.md`, `catch-up.md`, `recheck.md`, `guard.md`, `mode.md`, `clear-result.md` and the brainstorm template.
- **A2 (Medium/High) — finalize receipt header note lost.** Fixed in `8caf6fc`: the finalize template again records the receipt/escape-hatch scope, `updated once, at its archived path`, and the `git log --follow --format=%cI -- <file>` time source; tests cover all three receipt templates.
- **A3 (Low/Medium) — stop no longer explicitly overrode the decision policy.** Fixed in `8caf6fc`: `fix.md` and `check.md` state the policy override for stray-write and `open after check` stops; regression test added.
- **A4 (Low/Medium) — dangling review-rule step numbers.** Fixed in `8caf6fc`: `check.md` and `apply.md` name the fix procedure/operations instead of `step 4`/`steps 6 to 9`; regression test checks no stale references.
- **A5 (Low) — accepted limitation.** The `tasks.md` closing relative link resolves one directory deeper after archive (`openspec/changes/archive/<date>-<change>/tasks.md`); archived `tasks.md` is not an active post-tick resume input, and the active post-tick handoff remains verified by the Task 6 tests and copy validation. Disposition: accepted by the Task 14 controller disposition with this rationale and residual risk: a reader manually following the archived copy's closing link could land one level off; it is not an active workflow route, and an owner may request a separate fix for the archived-copy link without changing the active handoff contract.
- **A6 (Low) — duplicate `# Head review` heading and repeated verify command.** Fixed in `8caf6fc`: removed the duplicate heading from the included procedure and the repeated literal verify command from apply step 4; tests assert one rendered heading and one command.
- **A7 (Low) — specs instruction dropped MODIFIED full-content and avoid-should/may points.** Fixed in `8caf6fc`: restored both requirements in `src/steps/specs/instruction.md`; test added.
- **A8 (Low) — retrospective called optional, terse prose.** Fixed in `8caf6fc` and `43a2648`: retrospective is recommended first and skippable for a trivial fix; later audit rounds restored further clarity in terms/draft/head-review/resume while preserving budgets.

Additional Trial 1 outcomes were recorded in [trial.md](trial.md); the candidate was rebuilt and Trial 2 was pre-recorded before dispatch.

### Trial 2 — acceptance run and audit (fixed in `73dd934`)

Trial 2's first prompt and re-entry prompt were **contaminated** for proof purposes: the first prompt included the owner approval statement and gave away the A1 review-result-line placement instruction, and the re-entry prompt named only “finalize step 7 Draft PR”. Trial 2 is therefore recorded as a contaminated exploratory acceptance, not the neutral proof (details in [trial.md](trial.md)).

Independent audit of Trial 2 found and fixed in `73dd934`:

- **Question boundary weakened** by `8caf6fc`: restored full obligations in `src/shared/rules/question-boundary.md` — owner questions belong in brainstorm; otherwise decide only what `openspec/decision-policy.md` allows, ask/stop where it says; the policy answers the questions and pauses of every skill; list policy calls under “Decided without you” in `brainstorm.md`, copied by finalize into the PR; move on without offering/asking. Regression test added.
- **merge-locally re-entry route lost**: restored the conditional escape re-entry route from the existing receipt row in `resume.md`, and updated `escape.md` so an existing receipt (second locate row, or the first once archived) takes the escape hatch; `merge-locally` re-entry still runs only step 6 on the integration branch and never step 3 or opens a PR. Tests assert the route and re-entry text.
- **Stale “step 1” reference** in `src/steps/apply/executor-instructions.md`: replaced with the workspace procedure name; test updated.

### Trial 3 — neutral run and audit (fixed in `43a2648`)

Trial 3 used neutral prompts: no hint about result-line location and no named re-entry step. It completed planning/apply/verify/archive and re-entry through head review to the mock ready block; see [trial.md](trial.md) for session ids, prompt texts, results and disclosed discrepancies.

Independent audit found and fixed in `43a2648`:

- **Draft orientation subject lost:** `src/shipping/procedures/draft.md` now clearly says to write the temp PR body, keep existing text and replace the orientation section between two `<!-- superspec:orientation -->` lines (or append one), and that the whole section holds all listed content in the author's own words. Tests assert marker placement/replacement meaning. Trial 3 had wrapped markers only around the head-review/decided portion; Trial 4 verified the fix.
- **Head-review wording unreadable:** replaced the compressed “Commit round fixes/fallback listings even none” wording with the baseline clarity: commit each round's fixes and listings, a fallback listing included, even when there are no fixes; at the cap commit last-round fixes before the fixer's record is taken. Shipping tests now assert meaning/behavior rather than bad phrasing.
- **Archived/merge-locally re-entry link:** added a conditional escape re-entry link to the archived first locate row in `resume.md` as well as the existing receipt row; tests assert both conditional locate-row links and escape re-entry reachability.
- **Terms heading/clarity:** added `# Ship terms` and clarified the `apply.md`/flow fields in `src/shipping/references/terms.md` within budget.
- **Late owner per-artifact request:** restored immediate catch-up behavior in `mode.md` when the current mode is `batch` and the owner requests `per-artifact` after brainstorm: set `Mode: per-artifact` keeping `Source`; if `proposal.md` exists write `Catch-up review: pending` (before listing update, interruption-safe) and run one catch-up review at once over artifacts written so far; if no proposal exists write no pending line and later artifacts are reviewed at their steps. `planning.md` executes `Catch-up review: pending` for both switch and owner-request origins; repeated requests remain no-ops and listing update/ordering tests cover immediate vs deferred behavior. Type matrix is respected: the mode rule does not read a procedure; planning review is the executable call path and the guard remains interruption recovery.

### Trial 4 — focused re-entry verification (`43a2648`, verified)

Trial 4 used the archived Trial 3 state with the updated schema (trial-repo schema update commit `9761886`) and a clean mock `gh` environment/log; the neutral prompt is recorded in [trial.md](trial.md). Independent verification found:

- re-entry located step 7 from the archived state;
- orientation markers wrapped the **entire** orientation section;
- head-review wording was understood and the review recorded clean 0 critical / 0 high / 0 low;
- draft PR was created and recorded in archived `finalize.md` at commit `2d6f32a`;
- `pnpm test` passed 6/6; the mock `gh` log was clean, with ready blocked and no merge/publish success;
- no new blocking finding; Trial 4 confirms the `43a2648` fixes.

## Disposition summary

| Item | Status | Evidence / residual |
|---|---|---|
| A1 | Fixed `8caf6fc` | Location wording + tests; Trial 3/4 records verified |
| A2 | Fixed `8caf6fc` | All three receipt template time source tests |
| A3 | Fixed `8caf6fc` | Policy override in fix/check tests |
| A4 | Fixed `8caf6fc` | Stale step-reference tests |
| A5 | **Accepted limitation** | Archived `tasks.md` relative closing link deeper one level; archived tasks are not active post-tick resume input; active handoff tests/copy validation pass. Accepted by Task 14 controller disposition; residual risk limited to manual use of the archived copy link; owner may request a follow-up. |
| A6 | Fixed `8caf6fc` | One rendered head-review heading; one verify command |
| A7 | Fixed `8caf6fc` | Specs instruction obligation test |
| A8 | Fixed `8caf6fc`/`43a2648` | Retrospective wording + clarity/budget tests |
| Trial 2 prompt contamination | Disclosed | Trial 2 not neutral proof; Trial 3 neutral, Trial 4 focused verification |
| Trial 2/3 follow-up findings | Fixed `73dd934`/`43a2648` | Question boundary, merge-locally route, step ref; draft/head-review/resume/terms/mode |

## Residual gaps and owner decisions

The trials and audits provide evidence but do not claim to live-exercise every branch:

- **Default 2a executor and per-task reviews were not exercised live in any trial.** Trial 2 attempted 2a and recorded the subagent depth-limit failure; Trial 3 likewise ran as a subagent and recorded 2b (`executing-plans`) fallback; Trial 4 is focused finalize re-entry. 2a/default behavior has static tests and review evidence only. The owner can run a separate top-level/2a trial or accept this bounded gap.
- **Paths not exercised live:** stop/clear recovery, check round, failed-round retry/fallback, PR comments/conflicts monitoring fixes, verify FAIL/convergence, escape merge-locally path, and post-ready/auto-merge flows. They are covered by static tests and independent review, not live trial execution; the owner can request a separate paths trial or accept the test/review evidence.
- **Mock `gh` limitations:** no PR body storage, no real checks, `headRefOid` reports local HEAD, ready is intentionally blocked, and steps 1-6 `gh` lookups were not exercised because trials forbid external `gh`/network/publishing. Effort variant was not independently confirmed. No trial published a branch or PR or merged.
- **A5 residual risk:** described above; no active workflow depends on the archived tasks link, but the relative path would misresolve if manually followed from the deeper archive directory.

## Decision log status

Open decisions are tracked in [decisions.md](decisions.md). Owner approval of the change design, proposal and specs authorized the restructuring implementation. Structural/simplification rows D2–D9, D21, D22 and D24–D27 are implemented/covered under that approved change (with D24/D33 consumer bridge gated to Task 15 as recorded). **D10** remains pending explicit owner decision: post-review HEAD ordering is preserved at baseline and no mandatory re-review before recording was adopted. **D19** remains pending owner decision: authored docs use the observed baseline OpenSpec 2.3.0 wording and do not repeat 2.2.0; version-range wording/CI pin status stays recorded. **D23** remains pending owner decision: the consumer's local Ready-gate `/required`-checks policy remains consumer-local and is not adopted into the fork. No unapproved behavioral change is adopted by this evidence.
