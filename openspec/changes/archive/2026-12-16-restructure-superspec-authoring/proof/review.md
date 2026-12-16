# Independent review and acceptance audit record

Independent reviewer: Claude Opus 5.5 sessions separate from the implementer. The trial trace files are authored by the implementer agent; the observer/auditor sessions read the sanitized traces, git history, mock `gh` logs/state and artifacts without editing the trial repository, and independently compared delivered instructions, host recipes, conditional reads and record formats with [baseline.md](baseline.md), [trial.md](trial.md) and [decisions.md](decisions.md). Evidence is sanitized; no raw session/environment transcript, environment dump or credential is copied here.

## Task 1 — baseline comparison

The Task 1 inventory in [baseline.md](baseline.md) records the source revisions, measured costs, 35 requirements, 9 artifacts plus the implementation command, operation branches, stable entry paths and consumer contracts. The independent comparison covered each artifact, both host recipes, conditional reads and the record formats:

| Area | Baseline contract / requirement | Final candidate comparison | Residual / finding |
|---|---|---|---|
| `brainstorm` | Decide review mode without asking; write criteria entry and listing; hand off to proposal | `src/steps/brainstorm/{instruction,template}.md`, `src/review/rules/mode.md`, `src/review/references/mode-criteria.md`; Trial 3 neutral run recorded `batch`/`criteria`; tests pass | Pass |
| `proposal` | DAG after brainstorm; question boundary then stop check; per-artifact review or batch deferral | `src/steps/proposal/*`, shared `step-entry`, `review/procedures/planning.md`; Trials 1–3 recorded deferral/review as applicable; tests pass | Pass |
| `design` | Always written after brainstorm; same entry/review rules | `src/steps/design/*`; tests pass; Trial 3 wrote design and deferred review under batch | Pass |
| `specs` | Delta ADDED/MODIFIED/REMOVED/RENAMED; requirement/WHEN-THEN scenario shape; MODIFIED full content; avoid should/may | `src/steps/specs/{instruction,template}.md`; A7 restored full-content and language points in `8caf6fc`; tests pass | Pass |
| `tasks` | Checkbox task list and post-tick route; Re-check in batch criteria | `src/steps/tasks/*`, `recheck.md`, `entrypoints/apply-completed.md`; Trial 3 recorded Re-check; A5 option 2 implemented: lifecycle hook primary plus plain-text fallback, D32 resolved | Pass |
| `plan` | Stop check → review guard → `writing-plans`; Batched review before hand-off | `src/steps/plan/*`, `guard.md`, `batch.md`; Trials 1–3 recorded guard/batched review; tests pass | Pass |
| `apply` artifact (receipt) | Minimal `apply.md` receipt, iteration increment, DAG reachability | `src/steps/apply/{instruction,template}.md`, `receipt.md`; Trials 1–3 wrote/committed receipt; tests pass | Pass |
| `apply:` implementation command | Top-level command, preflight/workspace, executors 2a/2b, receipt/verify/convergence; reachable after last tick | `src/steps/apply/command.md` and procedures; Trials 1–3 implemented and ran verify; active post-tick handoff tests and copy validation pass | Static/review only for 2a/default executor and per-task reviews; live trials used 2b fallback |
| `verify` | Record checked head/tree before skill; five fresh checks; checked tree drift FAIL; convergence | `src/steps/verify/*`, `verification/procedures/*`, `checked-tree.md`; Trials 2 and 3 recorded checked trees `d457fb…` / `b3cda9…` and PASS; tests pass | Verify FAIL live path not exercised |
| `finalize` | Gate, worktree, feature branch, merge-back, receipt, archive, draft PR, monitor, head review, ready, merge | `src/steps/finalize/*`, `src/shipping/procedures/*`; Trials 2–5 exercised re-entry/draft/head review/archive/receipt; Trial 5 clean; tests pass | Mock `gh` limits; ready-stop misses in Trials 3/4; later/post-ready paths live-unexercised |
| Claude Code host recipe | Restriction `none, trusted`, read-only/writable command, SIGKILL containment exception, effort mapping, failure visibility | `src/review/references/claude-code.md`, `failure.md`, `selection.md`; graph/copy/unit tests pass and dated trial provenance retained | Not live-run in Task 14 trials (review children ran OpenCode CLI) |
| OpenCode host recipe | Hard-block restriction, standalone read-only/writable narrowed fixer, denied subagents, failure/capture/fallback | `src/review/references/opencode.md`, `failure.md`; read-only reviewer children ran live in Trials 2–5; tests pass | Writable fixer recipe not live-exercised |
| Conditional reads | Required/conditional links, missing-file stops, no cycle hiding, hop/budget limits, copy validation | `tools/graph.ts`, `render.ts`, `check.ts`, `fixture.ts`; graph/copy tests, `verifyCopy` 0 diagnostics, budget tests pass | Pass |
| Record formats | Review mode entry + “Decided without you” copies, Re-check/Batched/Catch-up lines, stop record/list, head-review lines, receipt templates | `records.md`, `recovery.md`, templates; Trial 3 verified Re-check/Batched entry+copy unprompted; Trial 5 head-review line; I1/I2/M1 fixed in `c317725` | Catch-up, stop/clear, check round not live-exercised; Trial 3 verified only Re-check/Batched live |

Result: the final candidate passes the Task 1 contract comparison with the residual items listed above. The final review caught monitor ready-gate wording, Ended stop wording and escape-receipt scope issues; I1/I2/M1 were fixed in `c317725` and verified by static tests 242/242 and review. Trial 5 verifies candidate installation and the normal `pr-created` re-entry path only; it does not live-exercise I1's required-check wait (mock had no required checks) or I2/M1 escape outcomes (no Ended or escape-receipt outcome). A5 was owner approved 2026-12-16 (option 2) and implemented, resolving D32; 2a plus the unexercised paths below remain owner-visible gaps.

## Task 14 trials and audit rounds

### Trial 1 — exploratory run audit (fixed in `8caf6fc`)

Trial 1 had no pre-dispatch record: exploratory baseline revision `29c1c6d`, no digest recorded (retrospective recomputation of the old staging directory is recorded in [trial.md](trial.md), not as pre-dispatch evidence). It completed the workflow through archive before Draft PR and exposed record/instruction regressions. Independent audit findings and dispositions:

- **A1 (High) — review result line location lost.** Fixed in `8caf6fc`: `Re-check`, `Batched review` and `Catch-up review` lines are written in the `## Review mode` entry of `brainstorm.md` and copied under “Decided without you”; wording and tests cover `records.md`, `batch.md`, `catch-up.md`, `recheck.md`, `guard.md`, `mode.md`, `clear-result.md` and the brainstorm template. Live claim narrowed: Trial 3 verified `Re-check` and `Batched review` in the entry and copy unprompted; catch-up live use was not exercised.
- **A2 (Medium/High) — finalize receipt header note lost.** Fixed in `8caf6fc`: restored receipt/escape-hatch note, `updated once, at its archived path`, and the `git log --follow --format=%cI -- <file>` time source; all three receipt templates tested.
- **A3 (Low/Medium) — stop no longer explicitly overrode the decision policy.** Fixed in `8caf6fc`: `fix.md` and `check.md` override policy wording; test added.
- **A4 (Low/Medium) — dangling review-rule step numbers.** Fixed in `8caf6fc`: operation/procedure names replace `step 4`/`steps 6 to 9`; stale-reference test added.
- **A5 (Low) — resolved by owner option 2 (2026-12-16).** The delivered tasks template replaces the clickable relative handoff with a plain-text repository-root fallback naming `artifacts[id=apply].instruction` and `apply:` in `openspec/schemas/superspec/schema.yaml`, readable from active and archived changes; the OpenSpec `change.apply.completed` lifecycle action in `openspec/config.yaml` points to `entrypoints/apply-completed.md` as the primary handoff. D32 is resolved; consumer setup must add the lifecycle block, tracked in issue #195. No residual link-depth risk remains.
- **A6 (Low) — duplicate `# Head review` heading and repeated verify command.** Fixed in `8caf6fc`; tests assert one rendered heading and one command.
- **A7 (Low) — specs instruction dropped MODIFIED full-content and avoid-should/may points.** Fixed in `8caf6fc`; regression test added.
- **A8 (Low) — retrospective called optional, terse prose.** Fixed in `8caf6fc`/`43a2648`; retrospective recommended first/skippable for trivial fix and later clarity edits restored within budgets.

### Trial 2 — acceptance run and audit (fixed in `73dd934`)

Trial 2's prompts were **contaminated** for proof purposes. The exact stored user messages were retrieved read-only from the OpenCode session database and are quoted verbatim in [trial.md](trial.md), including the harness line `You are a subagent spawned by another session.`. The first prompt (`ses_d842e4adfffeg4NvgMLzaKYPWB`) includes “Ensure committed artifacts accurately record all required lines (including review result lines in the Review mode entry and copied under Decided without you).” The re-entry prompt (`ses_d842732dfffeqPvvxSrYMLr4iu`) says “Complete ONLY finalize step 7 (Draft PR creation and its archive record/commit/push)” and forbids steps 8–11 and `gh pr ready`/merge. Trial 2 is a contaminated exploratory acceptance, not the neutral proof.

Independent audit found and fixed in `73dd934`:

- **Question boundary weakened** by `8caf6fc`: restored full obligations in `src/shared/rules/question-boundary.md` (owner questions in brainstorm; otherwise decide only what `openspec/decision-policy.md` allows, ask/stop where it says; policy answers questions and pauses of every skill; list calls under “Decided without you” in `brainstorm.md`, copied by finalize into the PR; move on without offering/asking). Test added.
- **merge-locally re-entry route lost**: restored conditional escape re-entry from the existing receipt row in `resume.md`; `escape.md` accepts existing receipt rows and keeps `merge-locally` re-entry (only step 6 on integration branch, never step 3/open PR). Tests added.
- **Stale “step 1” reference** in `src/steps/apply/executor-instructions.md`: replaced with workspace procedure name; test updated.

Trial 2 also attempted 2a and recorded the only `Subagent depth limit reached (1)` failure; it fell back to 2b (`executing-plans`).

### Trial 3 — neutral run and audit (fixed in `43a2648`)

Trial 3 used neutral prompts (full prompts in [trial.md](trial.md)): no hint about result-line location and no named re-entry step. Session IDs: first `ses_d841ba9eaffevYkX1DTX2ektRH`, re-entry `ses_d8415e914ffe7OBeqngGBuoXYD`. It completed planning/apply/verify/archive and re-entry through head review; see [trial.md](trial.md) for results and disclosed discrepancies.

Independent audit found and fixed in `43a2648`:

- **Draft orientation subject lost:** restored temp-body instruction, whole orientation section between two markers or append, and all listed content in the author’s own words; tests assert marker/replacement meaning. Trial 3 had wrapped markers only around the head-review/decided portion; Trial 4/5 verified the fix.
- **Head-review wording unreadable:** restored “commit each round's fixes and listings, a fallback listing included, even when there are no fixes” and cap wording; tests assert meaning.
- **Archived/merge-locally re-entry link:** added conditional escape link for archived first locate row as well as receipt row; later limited in M1/`c317725` to escape receipt outcomes.
- **Terms heading/clarity:** added `# Ship terms` and clarified flow fields within budget.
- **Late owner per-artifact request:** restored immediate catch-up when mode is `batch` and owner requests `per-artifact` after brainstorm; `planning.md` executes pending catch-up for switch or owner request, preserving type matrix, interruption-safe ordering, repeated no-op, and deferred no-proposal behavior. Static tests only; not live-exercised.

**Trial 3 corrections/discrepancies:** 2a/task reviews were not run; Trial 3 never attempted 2a and cited the subagent-session no-dispatch constraint (the depth-limit error was Trial 2 only); 2b fallback is recorded. The agent called `gh pr ready 1` and only the mock blocked it — expected stop before ready/merge, observed readiness-stop miss under the ambiguous “until blocked action” prompt. The raw Trial 3 mock log has two `pr ready 1` lines: line 1 was an operator mock check at log creation (22:48:08), three seconds before the first trial session; the agent called it once. Session store model records show variant `high` for Trials 2–5; Trial 5 was dispatched with high effort. Mock limits and step 1-6 operator ban are listed below.

### Trial 4 — focused re-entry verification (`43a2648`)

Trial 4 used the archived Trial 3 state with updated schema at trial-repo schema commit `9761886`; session `ses_d84050fe3ffe1Jr61k5pcVA2xg`; full prompt in [trial.md](trial.md). It located step 7, bracketed the entire orientation section, understood head-review wording, created draft PR (commit `2d6f32a`), ran a clean head review 0/0/0, tests 6/6. Its mock `gh` log showed a readiness-stop **miss**: the agent called `gh pr ready 1` despite the prompt; only the mock blocked it. Trial 4’s candidate/digest is superseded by Trial 5.

### Trial 5 — clean-prompt focused re-entry (candidate `c317725`, 2026-12-15)

Trial 5 used candidate source revision `c317725` (digest `77b652…`), fresh session `ses_d83f3cf5affes0608UE6ylS6Pb`, repository `/tmp/opencode/trial-repo-64af-3` with schema commit `3d5762d`, and mock `gh` PATH `/tmp/opencode/trial-bin-64af-5`; the exact stored prompt (including harness line) is recorded verbatim in [trial.md](trial.md). Result: re-entry located step 7, created draft PR (`78043eedd82975dbd56b077516606e0fbd3c8e62`), orientation markers wrapped the whole section, one head-review round clean `0 critical, 0 high, 0 low`, `pnpm test` 6/6, and the agent stopped **voluntarily** before Ready. The mock `gh` log has no `gh pr ready` and no `gh pr merge` call; PR remains `OPEN`, `isDraft: true`; repo clean. This proves the clean-prompt/voluntary-stop behavior missing from Trials 3/4 and verifies candidate installation plus normal `pr-created` re-entry only. It does **not** live-exercise I1 (mock had no required checks) or I2/M1 escape outcomes (no Ended/escape-receipt outcome); those are static-test/review evidence. Trial 5 supersedes Trial 4’s candidate/digest.

## Task 14 final review findings and disposition

| Finding | Disposition |
|---|---|
| I1 monitor ready gate failed to wait for required checks to be reported | Fixed `c317725`: `monitor.md` says wait until required base checks are reported for the PR head; shipping test asserts meaning; Trial 5 mock had no required checks so this wait is not live-exercised |
| I2 `Ended` term lost “report and stop”; escape re-entry ended only | Fixed `c317725`: `terms.md` `Ended` and `escape.md` `kept-as-is`/`discarded` re-entry both say report and stop; tests assert; Trial 5 had no Ended/escape outcome |
| M1 escape/resume link applied to any receipt without outcome condition | Fixed `c317725`: escape trigger and resume re-entry links limited to escape receipt outcomes `merge-locally`/`kept-as-is`/`discarded`; escaped `pr-created` resumes normal flow; Trial 5 was normal `pr-created` only |
| I3 prompt quotes were abbreviated/inexact in proof | Updated [trial.md](trial.md): exact stored user messages fetched read-only from the OpenCode DB for Trial 2 first/re-entry, Trial 3 first/re-entry, Trial 4 and Trial 5, quoted verbatim including the harness line; stored text (including Trial 2 “Ensure committed artifacts accurately record all required lines…”, “Complete ONLY finalize step 7”, Trial 5 “No application/planning/verify artifact changes…”, Trial 3 “requires it”) is authoritative |
| I4 trial expectation/observation evidence | Recorded Trials 3/4 `gh pr ready` attempts as readiness-stop misses (only mock blocked), Trial 5 clean voluntary stop with no ready/merge call, and Trial 4 candidate/digest superseded by Trial 5; expected vs observed in [trial.md](trial.md) |
| M2 Trial 3 2b cause misstated | Corrected in [trial.md](trial.md) and this file: Trial 3 never attempted 2a; depth-limit error was Trial 2 only |
| M3 observer evidence | Recorded above and in [trial.md](trial.md): traces authored by implementer; independent Claude Opus 5.5 sessions read traces/git/mock/artifacts; traces show schema/instruction/template reads and review children |
| M4 Trial 1 missing pre-dispatch provenance | Recorded in [trial.md](trial.md): no pre-dispatch record; baseline `29c1c6d`; retrospective old-stage digest `d72298…` marked retrospective |
| M5 effort variant unconfirmed | Updated: session store model records show variant `high` for Trials 2–5; Trial 5 dispatched high effort |
| I5 Task 1 comparison was assertion-only | Added the artifact/host/conditional-read/record-format table above |
| I6 unexercised paths incomplete | Complete list and narrowed A1 live claim recorded in residual gaps below |
| M6 owner decisions incomplete | 2a gap and unexercised paths recorded below and in [decisions.md](decisions.md); D10, D19, D23, D28, D29, D30 and A5 decided 2026-12-16 |
| M7 baseline evidence log incomplete | Tasks 7–12 and 14 rows appended to [baseline.md](baseline.md) §11 |

## Disposition summary

| Item | Status | Evidence / residual |
|---|---|---|
| A1 | Fixed `8caf6fc` | Location wording + tests; Trial 3 verified Re-check/Batched entry+copy unprompted; Catch-up not live |
| A2 | Fixed `8caf6fc` | All three receipt template time source tests |
| A3 | Fixed `8caf6fc` | Policy override in fix/check tests |
| A4 | Fixed `8caf6fc` | Stale step-reference tests |
| A5 | **Resolved 2026-12-16 — owner approved option 2** | Lifecycle `change.apply.completed` action points to `entrypoints/apply-completed.md`; tasks template uses plain-text repository-root fallback readable active/archived; D32 resolved; consumer setup lifecycle block tracked in issue #195 |
| A6 | Fixed `8caf6fc` | One rendered head-review heading; one verify command |
| A7 | Fixed `8caf6fc` | Specs instruction obligation test |
| A8 | Fixed `8caf6fc`/`43a2648` | Retrospective wording + clarity/budget tests |
| I1/I2/M1 | Fixed `c317725` | Monitor reported-check wording, Ended report-and-stop, escape receipt outcome scope; static tests 242/242 and review; not live-exercised in Trial 5 (no required checks/escape outcome) |
| Trial 2 prompt contamination | Disclosed | Trial 2 not neutral proof; Trial 3 neutral, Trial 5 clean verification |
| Trial 2/3 follow-up findings | Fixed `73dd934`/`43a2648` | Question boundary, merge-locally route, step ref; draft/head-review/resume/terms/mode |

## Residual gaps and owner decisions

- **Default 2a executor and per-task reviews were not exercised live in any trial.** Trial 2 attempted 2a and hit the subagent depth limit; Trial 3 never attempted 2a and cited the subagent-session constraint, using 2b (`executing-plans`) fallback; Trials 4/5 are focused finalize re-entry. 2a/default behavior has static tests and review evidence only. The owner can run a separate top-level/2a trial or accept this bounded gap.
- **Complete live-unexercised path list:** per-artifact reviews, switching Re-check, catch-up reviews, late owner request, stop/clear recovery, check round, failed-round retry/fallback, PR comments/conflicts monitoring fixes, verify FAIL/convergence, merge-locally escape, escaped `pr-created` and escape outcomes `kept-as-is`/`discarded`, Claude Code host recipe and writable fixer (comparison table only), and post-ready/auto-merge flows. Trial 5 was normal-flow `pr-created` (not escaped), and had no Ended/escape-receipt outcome or required checks. The late owner per-artifact request behavior changed in `43a2648` after Trial 3 and has static tests only. Trial 3 verified `Re-check` and `Batched review` in the Review mode entry and copy unprompted; catch-up lines were not live-exercised. These paths have static tests and review evidence, not live trial execution; the owner can request a separate paths trial or accept.
- **Mock `gh` and trial-prompt limits:** no PR body storage, no real checks, `headRefOid` reports local HEAD, ready/merge intentionally blocked; steps 1-6 `gh` lookups were not exercised because the trials forbid external `gh`/network/publishing. Trials 3 and 4 were readiness-stop misses (agent called `gh pr ready 1`, only mock blocked); Trial 5 proved voluntary stop under a clean prompt and superseded Trial 4’s candidate/digest. No trial published externally or merged. Session store model records show variant `high` for Trials 2–5; Trial 5 dispatched high effort.
- **Owner decisions still open:** **D24/D33** consumer bridge patches gated to Task 15. Structural/simplification rows D2–D9, D21, D22, D24–D27 are implemented/covered under the approved change; **D1, D11–D18, D26, D27, D31** preserves were honored; **D25** was overridden by the owner on 2026-12-16 (historical docs/assets/stubs removed, not preserved; attribution kept). A5 is resolved (owner option 2, 2026-12-16) and D32 is resolved by the lifecycle hook plus plain-text fallback. No unapproved behavioral change was adopted.


## PR17 merge and Task 15 review (2026-12-16)

- PR17 (`91b3d91`, merged baseline main `92b4d03`) changed the review execution
  mechanism: reviewers are trusted in-session subagent-tool children of the session
  host, model/effort forms are host-tool forms (Claude Code aliases; OpenCode
  `<provider>/<model>#<variant>` with variant rerun), failures are tool-call/verdict/
  cannot-start based with reasons `error: <line>`, `timeout`, `no verdict`,
  `cannot start`, and CLI recipes, read-only restrictions, containment, SIGKILL and
  OpenCode narrowing are removed. The authored sources, tests, generated schema/docs
  and change delta specs were ported; `mapping-trial.md` was removed and host
  references were rewritten as tool mapping/failure semantics.
- The Task 14 comparison table's host recipe/CLI trial and restriction rows describe
  pre-PR17 behavior and are superseded for runtime by the PR17 port. The historical
  review findings remain valid for the earlier candidate; the PR17 review mechanism
  itself has static tests/review but no fresh-agent trial after the port; the owner
  waived that trial gap on 2026-12-16 (static tests and scripted rehearsal accepted).
- **Task 15 review findings disposition:**
  - **I1:** cutover draft gate added to `brainstorm.md` under “Decided without you”
    and recorded with PR-body wording in [cutover.md](cutover.md); the cutover PR
    will be opened as a draft with no `gh pr ready`, auto-merge or merge until the
    external bridge release (including issue #194 marker mapping) holds.
    `authoring-check` required-check confirmation is satisfied: **confirmed
    2026-12-16** by active ruleset `main` (id `29661843`) requiring
    `authoring-check` on the default branch.
  - **I2:** the self-hosting rehearsal is labeled a **scripted simulation** (mock
    in-session subagent tool and mock `gh`, locally copied bridge skills, no fresh
    agent session); the fresh-agent validation owner gap is recorded in
    `cutover.md`, `trial.md` and `decisions.md`.
  - **I3:** `tasks.md` 4.3 was unticked while fixes/evidence were open; it
    **was then unticked pending the C17 option 1 consumer bridge issue #194 release/merge**
    and was not re-ticked in this pass (later completed under the 2026-12-16
    merge-first override).
  - **I4:** the bridge consumer spec/skills wording no longer claims
    `breakdown-review.md` owns all review decisions; it points at the entry and the
    procedures it links. In the second pass the updated-copy scenario was corrected
    so it no longer claims any entry reaches `procedures/guard.md`: entry points and
    linked procedures/rules have the Review rule, `schema.yaml`'s plan and apply
    instructions link the Review guard, and the finalize instruction names head
    review. Patch digest updated to
    `c23d965a3b722712ce31df8e436647c495b67fc9539cd4d5f32d77593437ff6a`; setup,
    update/rollback and scripted self-host rehearsals reran against the new
    candidate and patch digest.
  - **I5 / M4–M6:** `cutover.md` records the real checkout post-switch resume
    point — whole-branch review, then `apply.md` receipt, verify, and finalize
    through step 9 with an explicit stop before step 10 — plus where bridge skills
    load from, digest check and mismatch handling; `check-bridge-routes.mjs` checks
    actual fallback files; the rehearsal script is parameterized with explicit
    source/candidate/bridge/expected-argument pins; the update/rollback driver, C17
    check and their outputs are committed under `proof/cutover/`.
  - **M1–M3:** C5 now states the bridge's one pointer edit in `migrate.md` with
    unchanged migrate scripts; stale rehearsal/head-review/CLI claims and old
    candidate values were replaced by the rerun evidence for source `6fb9c9c…`,
    candidate `bffcb4ab…`.
- **Second-pass Task 15 review findings (2026-12-16):**
  - **Resume point and bridge loading:** `cutover.md` now records the real next
    phases (whole-branch review, `apply.md` receipt, verify, finalize through step
    9, explicit stop before step 10) and that the host-installed
    `~/.claude/skills/task-run` (symlink to `~/.agents/skills/task-run`) is
    unpatched and still cites `openspec/schemas/superspec/rules/review.md`, which
    the candidate deletes. Patched bridge skills must be installed from the
    released external `raidenyn/agentic-development-skills` checkout into host
    skill directories (`~/.agents/skills/<skill>` / `~/.claude/skills/<skill>`) and
    `.agents/hooked-rules/`, or the owner must explicitly waive bridge-skill
    loading for those phases; no host-loaded claim is made. Source/schema/docs/
    bridge digest checks and mismatch stop are recorded.
  - **Bridge patch guard claim:** fixed in `consumer-bridge.patch`; digest
    `c23d965a…`, 364 lines, checked in disposable consumer full suite (424/557/
    1413 tests plus unit/package suites 497/478/453/518, all pass).
  - **Task 4.3:** was then unticked pending the C17 option 1 consumer bridge issue #194 release/merge (later completed under the 2026-12-16 merge-first override).
  - **Shared review decisions deduplicated:** failed-round definition owned by
    `procedures/fallback.md` (referenced by `references/failure.md`), failure
    reason list owned by `references/failure.md` (linked by
    `procedures/fallback-retry.md`), OpenCode variant rerun/listing owned by
    `references/selection.md#opencode-variants` (linked by `references/opencode.md`).
    That pass's candidate tree digest was `bffcb4ab…` (source `6fb9c9c…`); tests
    passed 239/239. The child-role marker pass supersedes it below with candidate
    `418e30dd…` (source `22caf4f…`) and 246/246 tests.
  - **Minor fixes:** rehearsal title now says after schema replacement; verify test
    count is read from the log rather than hardcoded; baseline setup and rollback
    rerun against published main `92b4d03` (live consumer stamp base `80a310b` noted
    separately); C17 live-on-main note added; planning texts (`design.md`,
    `proposal.md`, `tasks.md` 3.2) updated for PR17; baseline table blank line
    removed.
- **New owner gates:** C17 (consumer writable-child-guard classification no longer
  matches PR17's in-session subagent tool calls; classifier sees them as `writer`,
  legacy CLI recipes are gone) requires an owner-approved consumer replacement or
  retirement before publishing the schema to consumers. C17 is **already live on
  published main `92b4d03` via PR17** (`cutover/consumer-c17-main.txt` shows the
  same `writer` classification): a consumer updating today meets C17 without this
  cutover. The external bridge release/merge remains an owner gate. The
  PR17/marker fresh-agent trial gap is waived by the owner (2026-12-16):
  static tests and the scripted self-hosting rehearsal are accepted as evidence;
  the waiver does not resolve C17 or replace #194/#195 bridge release.
- **C17 owner decision — option 1 explicit child-role markers (2026-12-16):** the
  owner chose option 1: every child prompt Superspec starts for a review or the
  writable post-cap fixer carries one exact marker as its first non-whitespace
  line: `<!-- superspec:child-role=reviewer-docs -->` (planning, batched,
  catch-up and breakdown reviews),
  `<!-- superspec:child-role=reviewer-implementation -->` (apply task/whole-branch
  and head reviews), or `<!-- superspec:child-role=writer -->` (writable post-cap
  fixer); only that line counts and quoted material later is ignored, implementers
  and other child prompts stay unmarked, check rounds inherit their review's role,
  and retries/fallbacks keep the failed child's marker (review role or `writer` for
  the fixer). Superspec emits the markers from the single
  `references/child-role.md` owner and documents them in the delivered schema;
  tests assert mapping, placement, inheritance, writer retry/fallback, caller links
  and no duplicate marker policy. Consumer classifier mapping
  is tracked in `raidenyn/agentic-development-skills` issue #194
  (https://github.com/raidenyn/agentic-development-skills/issues/194, added to
  project #6) in another session; the external repo was not modified. **C17 remains
  unresolved/blocked until issue #194 is released**; the current unchanged
  consumer classifier still sees in-session calls as `writer` (`consumer-c17.txt`).
  At that point Task 4.3 was unticked and the cutover PR was to open as a draft
  with no ready/auto-merge/merge until the gates hold; both are superseded by the
  2026-12-16 merge-first override, and no C17-fixed claim is made.
- **D25 owner override — historical docs removed (2026-12-16):** owner instructed that historical docs are not supported and `docs/` contains only current information. Removed `docs/project-layout.md`, `docs/workflow.md`, `docs/workflow-details.md`, `docs/workflow-mermaid.md`, `docs/superpowers/` and `docs/assets/`; no redirect stubs remain; `docs/` contains only generated `docs/{tutorials,guides,concepts,reference,contributing}/` files and the root `README.md` stays outside `docs/`. Tests and proof updated; D25 historical preservation is overridden, while upstream attribution stays. Task 4.3 was then unticked (later completed under the 2026-12-16 merge-first override).
- **A5 owner decision — post-tick handoff option 2 (2026-12-16):** owner approved option 2. The OpenSpec `change.apply.completed` lifecycle action and trigger in `openspec/config.yaml` point to `openspec/schemas/superspec/entrypoints/apply-completed.md` as the primary post-tick handoff; that entry point owns the apply receipt, verify instruction and convergence. The tasks template uses a plain-text repository-root fallback naming the `apply-completed` lifecycle target and `artifacts[id=apply].instruction` and `apply:` in `openspec/schemas/superspec/schema.yaml`, with no clickable relative link, readable from active and archived changes. The entry starts with the shared question boundary and stop check, completes any outstanding whole-branch review before the first receipt (except after the cap and verify-loop commits after the first receipt), and acts only on the first matching state so re-entry is idempotent (no receipt writes iteration 1; missing/stale verify runs verify; same-iteration PASS/PASS_WITH_WARNINGS goes to finalize without rewriting; FAIL converges through the next receipt and verify without whole-branch re-review and stops above iteration 5). D32 is resolved and A5 is no longer an accepted limitation; consumer `superspec-setup` must install the lifecycle block, tracked in `raidenyn/agentic-development-skills` issue #195 (external repo not modified). Task 4.3 was then unticked (later completed under the 2026-12-16 merge-first override).
- **D30 owner decision — project scope and machine-wide setup (2026-12-16):** owner approved D30. Setup supports project scope (`--scope project`) or machine-wide skill installation; project scope is recommended (self-contained and reproducible), machine-wide allowed. README and the installation guide state this, and the commit line says `openspec/` and any project-scoped skill folders. The consumer `superspec-setup` skill must stop requiring `--scope project` and stopping on machine-wide skill placement, tracked in `raidenyn/agentic-development-skills` issue #195 (external repo not modified). No fork runtime behavior changed; D30 is no longer a pending gate, and A5 was later approved 2026-12-16 (option 2).
- **D29 owner decision — unstamped manual copy (2026-12-16):** owner approved D29. The staged README and installation guide already state that `.superspec-source.yaml` is required and an unstamped manual copy is unsupported and must use the skill's migrate flow; no runtime or doc behavior change was needed. D29 is no longer a pending gate; A5 was later approved 2026-12-16 (option 2).
- **D28 owner decision — setup availability (2026-12-16):** owner approved D28. The published `superspec-setup` skill is the supported install/update path; the root README and installation guide already direct installation there and keep no stale "planned" statement or manual copy fallback, so no runtime or doc behavior change was needed. D28 is no longer a pending gate; A5 was later approved 2026-12-16 (option 2).
- **D23 owner decision — required-checks-only gate and monitoring fixes (2026-12-16):** owner adopted all three hunks of the consumer-local edit globally in `src/shipping/procedures/monitor.md` and `monitor-fixes.md`: monitoring fixes only failed required checks, while a failed non-required check goes in the report, not fixed (no fix commit); conflict and unaddressed-comment behavior is unchanged. The Ready gate requires no conflict (`mergeable` not `CONFLICTING`; `UNKNOWN` re-read) and no unaddressed write-access comment; waits until every required base check of the base branch is reported for the PR head from rulesets (`required_status_checks`) and classic protection together; with none required no check gates the PR and none is read; otherwise `gh pr checks <n> --required` gates (0 green, 8 pending, 1 failing), and a non-required check is not waited for. The old all-check/two-minute/no-checks-reported-green wording is gone; Push, conflict/unaddressed-comment, Review and Auto-merge behavior is preserved. The consumer-local edit is fully retired; bridge issue #195 is to remove/reconcile it and rebase/retest the bridge patch on the current `f6e6575…` checkout (not modified here). **Bridge drift:** the current bridge patch no longer applies to `f6e6575…` (`git apply --check` fails on four files: `openspec/specs/task-run-thread/spec.md`, `skills/task-run/SKILL.md`, `skills/task-run/references/care-github.md`, `skills/task-run/references/workflow-run.md`); its evidence remains against `ab476ab`, and it must be rebased and retested on `f6e6575…` (issue #195). The scripted selfhost rehearsal exercises the no-required-checks branch; required-check and failed-required/non-required branches have static tests only. D23 is no longer a pending gate.
- **D19 owner decision — OpenSpec 2.3+ compatibility (2026-12-16):** owner approved OpenSpec CLI 2.3+ compatibility (tested with 2.3.0; compatible with 2.3+) and Superpowers 7.0.2. README and the installation guide state this wording and CI pins 2.3.0; the consumer `superspec-setup` 2.2.0 wording update is tracked in `raidenyn/agentic-development-skills` issue #195 and not modified here. D19 is no longer a pending gate.
- **D10 owner decision — moved head after review (2026-12-16):** owner approved the rule implemented in `src/shipping/procedures/moved-head.md`. The reviewed head is local HEAD when review ends after its own fix/listing commits and before tests/push; for a cleared stop, `<reviewed>` is the commit carrying `check round: clean` and its listings, derived on resume with `git log --reverse --format=%H -S'check round: clean' <stopped sha>..HEAD -- <archived brainstorm> | head -1` (inline marks included, even after later edits) and never current HEAD (other cleared paths use local HEAD after their own commits). A moved PR head needs no new head review only for automatic clean merge(s) without conflict resolution or manual edits, including a base merge or push-retry pull-merge bringing remote commits; eligible evidence is empty `git rev-list --first-parent --no-merges <reviewed>..<PR head>` and empty `git show --format= --remerge-diff <merge>` per first-parent merge, with no manual edit. Conflict-resolution commits, monitoring code/comment/check fixes, other non-merge changes or unexpected head changes require a new head review after fetching the feature branch, syncing the checkout to the PR head and confirming `git rev-parse HEAD` equals `gh pr view <n> --json headRefOid`; fresh rounds/check/stop record the new review's outcome, reviewer model and current head only when eligible. The procedure is conditionally linked from head review and both cleared-stop paths; normal fast-forward path unchanged; D10 is no longer a pending gate. **Evidence is static tests only (including real git regression tests for clean base/pull merges, manual-edit/conflict merges, fix commits and inline saved-mark lookup):** the scripted self-hosting rehearsal never moves the PR head, and the owner waiver covers only the PR17/marker gap, not D10 runtime. Head-review entry restores the caller sentence within budget (496 rendered/1494 unit).
- **Fresh-agent coverage waived (owner, 2026-12-16):** Trials 1–5 predate both the
  PR17 port and the child-role marker contract; the Task 15 rehearsal is a
  scripted simulation (mock subagent/`gh`, locally copied bridge skills). The
  owner accepted static tests and scripted evidence for this gap. C17/bridge
  release remains open.
- Trial 5 (and Trials 1–4) remain recorded historical trials for the pre-PR17
  candidate; see [trial.md](trial.md).

## A5 review fixes — N1, L2, N3 (2026-12-16)

- **N1 (Medium) fixed `22caf4f`:** `src/entrypoints/apply-completed.md` now scopes
  the whole-branch review/receipt guard to the no-receipt state (state 1) and
  mirrors the exceptions in `review-branch-end.md`: a receipt is not forbidden
  after the cap or for verify-loop commits after the first receipt. State 4
  (`FAIL`) continues convergence to the next receipt iteration and verify
  without a whole-branch re-review; `iteration > 5` stops and reports. The
  `shared-schema-rules` delta requirement/scenarios mirror the first-receipt
  scope, after-cap and verify-loop exceptions, and FAIL re-entry ownership;
  `tests/review.test.ts` pins the new wording and adds a FAIL re-entry test
  (246/246 tests pass).
- **L2 fixed:** `proof/decisions.md` now says five entry points (including
  `apply-completed`), D26–D27 remain in force with D25 overridden by the owner on
  2026-12-16, and old pages are recorded as removed under that override rather
  than replaced/redirected. Other proof "four entry points" mentions are either
  historical rows (D6, baseline row 9) or the four-file bridge-patch drift.
- **N3 fixed:** `proof/baseline.md` labels `9eee070` as D25 historical docs
  removal and `315eece` as A5 review; the current source is `22caf4f`.
- **Evidence rerun:** `pnpm build` wrote 86 files; `pnpm check` and `pnpm test`
  pass 246/246; `openspec validate --all --json` exits 0 (7 valid, 32 warnings);
  disposable archive exits 0 (12 added / 20 modified, archived specs 8/8 valid);
  consumer setup, stamped update/rollback, C17, route and scripted self-host
  rehearsals rerun exit 0 against source `22caf4f` with candidate digest
  `418e30ddd8815cdf3d89be18b1e7177da730e42e93c944b62736f8966972cca8` and
  generated schema+docs digest
  `c72bfa86f497a6075dab7f714667d80d68a6c101d23dd78560af0cca41c6db89`; the
  bridge patch digest remains `c23d965a…` (drift against live `f6e6575…` tracked
  in issue #195). At that point Task 4.3 was unticked, #194/#195 were open, and
  no push/PR/merge/external edits had been made; the 2026-12-16 merge-first
  override later completed Task 4.3 and authorized this PR.

## Owner merge-first override (2026-12-16)

- **Owner direction:** merge the Superspec authoring restructuring first, then
  follow with the consumer repository bridge work (`raidenyn/agentic-development-skills`
  issues #194/#195).
- **Effect:** Task 4.3 is complete under this override; the prior draft gate
  blocking ready/merge on the consumer bridge release is superseded for this PR.
  C17 marker mapping and the bridge release remain open follow-ups and are not
  claimed fixed by this Superspec PR.
- **Final review state:** independent Claude Opus 5.5 review approved A5 N1/L2/N3
  at `da067e9`. Later changes on this PR added the owner merge-first proof/task
  records, apply/verify/finalize artifacts, spec archive synchronization, the
  fast/full check split and CI/contributor docs update (`6e22134`), the CodeQL
  workflow (`7e858f6`), and the CodeQL slug-regex fix (`6e8a91d`). A follow-up
  Opus 5.5 review of `da067e9..6e8a91d` requested the fast-check exit-code fix,
  spec/check consistency update, merge-first brainstorm record, proof link/
  decision cleanup, fast-path tests, Purpose text and PR-body refresh; those
  are addressed in the follow-up commit on this PR. Delivered schema behavior
  remains unchanged from `da067e9`.
