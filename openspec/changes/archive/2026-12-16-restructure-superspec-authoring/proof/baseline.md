# Baseline inventory — Superspec authoring restructuring

Baseline for [plan.md](../plan.md) Task 1 (1.1). It records the revisions, the measured
cost of the current distribution, and a complete logical inventory of every existing
capability requirement, schema instruction, rule, template, host restriction, trial and
document, each mapped to its proposed authored owner. Nothing here changes behavior: the
[decision log](decisions.md) holds every proposed simplification or conflict resolution and
none is approved yet. [Consumer contracts](consumers.md) holds the external dependencies.

Append evidence to this file as each migration task (7–12) lands; do not rewrite the
baseline.

## 1. Recorded revisions and environment

| Item | Value |
|---|---|
| Checkout | this worktree, branch `docs/review-skill-format` |
| `git rev-parse HEAD` | `5f3b39567a8e3d0dda613fd9848b069a88f178c0` (`docs(openspec): scaffold restructure-superspec-authoring change`) |
| `openspec --version` | `2.3.0` |
| Schema | `name: SuperSpec`, `version: 6`, folder `openspec/schemas/superspec/` |
| `openspec list --specs` | `apply-reviews` 5 requirements, `artifact-and-head-review` 16, `review-mode-selection` 7, `shared-schema-rules` 3, `verify-receipt` 4 (35 total) |
| `openspec list` | one change: `restructure-superspec-authoring`, 0/15 tasks at baseline |
| Consumer checkout | `/home/dev/repos/agentic-development-skills` (read-only for this task) |
| Consumer revision | `ab476ab686308dccf6e4a3cd86de64bcab4f25f6` — `feat(project-conductor): run the board from the tick (#193)`, 2026-12-15 16:25:25 +0700 |
| Consumer install stamp | `openspec/schemas/superspec/.superspec-source.yaml`: `source: https://github.com/raidenyn/superspec`, `ref: main`, `commit: 80a310b4d1df3e68cf3d3daa8e852de1a24ea928`, `installed: 2026-12-05` |
| Consumer update reports | `openspec/superspec-updates/2026-12-02-1469308.md`, `2026-12-03-d8c3247.md`, `2026-12-04-749ba1c.md`, `2026-12-05-80a310b.md` |
| Consumer machine | OpenSpec CLI 2.3.0, git, `gh`; the repository runs `superspec-setup` with the hooked-rules handler |

The consumer copy at stamp commit `80a310b…` differs from this checkout's schema folder in
exactly one file and one way: a **local edit to `schema.yaml`** that gates only on required
checks (`gh pr checks --required`, "with none required, no check gates the PR"), carried by
`19b38300` (`fix(task-run): wait for subagents and the pull request by ending the turn (#154)`).
Apart from `.superspec-source.yaml` and that edit, the consumer copy is byte-identical to
`openspec/schemas/superspec/` at this baseline (`diff -r`). See
[consumers.md §5](consumers.md#5-consumer-local-edits-that-a-schema-update-must-reconcile).

Tooling the migration will add (Tasks 2 and 13) is absent at baseline: no `package.json`,
`pnpm-lock.yaml`, `tsconfig.json`, `tools/`, `tests/`, `src/` or `.github/workflows/`. The
only existing hook configuration is `.pre-commit-config.yaml` with the generic
pre-commit-hooks repository and no Superspec hook.

## 2. Measured cost of the current distribution

Whitespace-separated words and physical lines, source including frontmatter (none of these
files has frontmatter at baseline). This measures the problem the change removes: the two
files the proposal names, `finalize` and `rules/review.md`, and no pass/fail limit on any
body.

| Distribution file | Words | Lines |
|---|---:|---:|
| `schema.yaml` (whole) | 7,524 | 1,008 |
| — `brainstorm` instruction | 223 | — |
| — `proposal` instruction | 259 | — |
| — `design` instruction | 273 | — |
| — `specs` instruction | 286 | — |
| — `tasks` instruction | 288 | — |
| — `plan` instruction | 258 | — |
| — `apply` artifact instruction | 134 | — |
| — `verify` instruction | 725 | — |
| — `finalize` instruction | **4,079** | — |
| — top-level `apply:` block instruction | 917 | — |
| `rules/review.md` | **5,579** | 420 |
| `rules/stop-check.md` | 942 | 67 |
| `rules/question-boundary.md` | 105 | 12 |
| `rules/checked-tree.md` | 243 | 32 |
| `README.md` (schema) | 1,331 | 81 |
| `INTEGRATION.md` (schema) | 2,323 | 138 |
| `templates/apply.md` | 150 | 39 |
| `templates/brainstorm.md` | 238 | 57 |
| `templates/design.md` | 49 | 19 |
| `templates/finalize.md` | 253 | 49 |
| `templates/plan.md` | 57 | 17 |
| `templates/proposal.md` | 251 | 50 |
| `templates/spec.md` | 342 | 74 |
| `templates/tasks.md` | 62 | 11 |
| `templates/verify.md` | 496 | 96 |
| Repository `README.md` | 1,072 | 157 |
| `docs/workflow.md` | — | 70 |
| `docs/workflow-details.md` | 1,921 | 178 |
| `docs/workflow-mermaid.md` | — | 64 |
| `docs/project-layout.md` | — | 48 |

Only `finalize` and `rules/review.md` exceed the target body budget of 500 words by an order
of magnitude; the `verify` instruction (725 words), the `apply:` block (917) and
`rules/stop-check.md` (942) exceed it too. Every one of these must be split by domain, not
copied into one smaller file.

## 3. Requirement inventory: 35 requirements, proposed owners

`Delta` is what `openspec/changes/restructure-superspec-authoring/specs/` does to the
requirement: **MOD** = rewritten by the change, **same** = text unchanged, only its owned
location moves. Owned locations are the target sources from [design.md](../design.md); the
migration tasks that create them are named in [plan.md](../plan.md). Stable entry points are
named by operation in [§7](#7-stable-entry-paths-by-operation).

### 3.1 `shared-schema-rules` (3)

| ID | Requirement | Delta | Proposed owner | Trigger and inputs | Outcome | Stop and recovery |
|---|---|---|---|---|---|---|
| SH-1 | Shared instruction text lives in rule files | MOD | `src/shared/rules/question-boundary.md`; `src/review/rules/{mode,reviewer,outcomes}.md`; `src/review/procedures/{planning,guard,round,fix,check,recovery,apply}.md`; `src/review/references/{records,claude-code,opencode}.md`; `src/shared/procedures/step-entry.md`; callers in `src/steps/*` and `src/entrypoints/*` | A caller names a shared unit; inputs are the caller's slots: question, step id, writable scope, stop record, clearance continuation, listing destination | One delivered copy of each decision; generated repetitions only from composition | A named unit is missing → stop and report the file (`step-entry`). Build time: ownership, cycle and duplicate-prose checks |
| SH-2 | Steps name the rule file in a stub | MOD | `src/shared/procedures/step-entry.md` (order and stub shape) plus every `src/steps/<step>/instruction.md` and `src/entrypoints/*.md` | Each step after brainstorm; brainstorm's review-mode call; plan and apply guards | Question boundary, then stop check, then any review guard, then the step's work; review calls at their defined position | Missing or invalid Review mode entry → `per-artifact`; missing shared unit → stop naming it; a resuming step runs the stop check before the guard |
| SH-3 | Docs describe the rule files | MOD | `src/docs/reference/layout.md`, `src/docs/concepts/workflow.md`, `src/docs/reference/fork.md`, `src/docs/contributing/authoring.md`; hand-authored root `README.md` | A maintainer or reader looks for where a decision lives | Readers locate question boundary, stops, review responsibilities (apply included), mode selection and checked tree without historical documents | Stale guide → `pnpm check` fails; rebuild removes only reserved doc trees |

### 3.2 `review-mode-selection` (7)

| ID | Requirement | Delta | Proposed owner | Trigger and inputs | Outcome | Stop and recovery |
|---|---|---|---|---|---|---|
| RM-1 | Brainstorm decides the review mode by criteria | MOD | `src/review/rules/mode.md` (criteria, no owner question); `src/steps/brainstorm/instruction.md` (call site) | Approach agreed at the end of brainstorm; inputs: capability count, spec-change class, expected task count, decision policy rows | `## Review mode` entry with `Mode:` and `Source: criteria` plus five criterion lines; `batch` only when all hold | A failed or unsure criterion → `per-artifact`; missing or unreadable policy → only the named sensitive areas apply |
| RM-2 | The owner can override the review mode | same | `src/review/rules/mode.md` | Owner names `batch`/`per-artifact` in the task file or unprompted in brainstorm; later per-artifact request | `Source: owner (task file)` or `Source: owner (brainstorm)`, winning either way; later switch keeps `Source` and adds `Catch-up review: pending` | Re-check never changes an owner source; the agent never sets an override |
| RM-3 | The Review mode entry | same | `src/steps/brainstorm/template.md` (section shape); `src/review/rules/mode.md` (validity); `src/review/references/records.md` (later lines) | A step reads `brainstorm.md` before reviewing | Valid entry definition; mode listed under "Decided without you"; finalize copies it into the PR | No valid entry, or a `Re-check: switched`/`Catch-up review:` line → `per-artifact` whatever `Mode:` says |
| RM-4 | Batch mode reviews all planning artifacts once in plan | same | `src/review/procedures/planning.md` (Batched review); `src/steps/plan/instruction.md` (placement before hand-off) | `batch` mode and `plan.md` written; inputs: proposal, design, specs, tasks, plan | One review with all five artifacts and the agreement question; ends before the hand-off and before `task-run`'s phase report | Planning review stop → stop check; guard runs a missing re-check first |
| RM-5 | Batch mode is re-checked at tasks | same | `src/review/procedures/planning.md` (Re-check); `src/steps/tasks/instruction.md` | `tasks.md` written, `batch`, `Source: criteria` | `Re-check: holds`, or one edit replacing the section with `per-artifact`, the failing criterion, `Re-check: switched` and `Catch-up review: pending`, then one catch-up review | One edit not possible → write pending first, then `Mode`; a switch at apply is finished by the guard |
| RM-6 | Batched and catch-up reviews are recorded | MOD | `src/review/references/records.md`; `src/review/rules/mode.md`; `src/review/procedures/recovery.md` (result line after a cleared stop); `src/review/procedures/guard.md` | A batched or catch-up review ends, or a stop for it is cleared | `Batched review:`/`Catch-up review:` lines with the four outcome values; copies under "Decided without you" replaced, never added | A stopped review writes no result line; a stop with no stop list is cleared by the pre-rule path; a stopped check writes none |
| RM-7 | A review guard resumes interrupted reviews | MOD | `src/review/procedures/guard.md`; call sites in `src/steps/plan/instruction.md`, `src/steps/apply/instruction.md`, `src/steps/apply/command.md` (pre-flight) | Entry to plan before `superpowers:writing-plans`; start of apply; after the stop check | Four ordered steps (finish a switch, run the re-check, run a pending catch-up, run the batched review); apply implements only after it | An uncleared `Stopped:` entry wins and stops before the guard; an interrupted per-artifact plan review is deliberately not resumed |

### 3.3 `artifact-and-head-review` (16)

| ID | Requirement | Delta | Proposed owner | Trigger and inputs | Outcome | Stop and recovery |
|---|---|---|---|---|---|---|
| AR-1 | Planning artifacts are reviewed by a separate reviewer | MOD | `src/review/procedures/planning.md`; review calls in `src/steps/{proposal,design,specs,tasks,plan}/instruction.md` | Each planning artifact written; the change's mode from `brainstorm.md` | Per-artifact: reviewed in its step; batch: reviewed once in plan; each call names its role | Missing mode → `per-artifact`; a review stop → stop check and `Stopped:` record |
| AR-2 | The head is reviewed before the pull request is marked ready | MOD | `src/shipping/procedures/head-review.md` (review); `src/shipping/procedures/monitor.md` (ready-gate ordering); `src/steps/finalize/instruction.md` (step order) | Draft monitored until the ready gate holds, in every mode | Head review of `git diff origin/<base>...HEAD` with the archived folder, then Ready | Not ready while the gate fails; stopped head review keeps the PR a draft |
| AR-3 | The head review is recorded and resumable | MOD | `src/shipping/procedures/head-review.md`; `src/review/references/records.md` (line grammar); `src/shipping/procedures/draft.md` (orientation section) | Each head-review round, fix, push and gate re-wait | `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` in the orientation section; ordering preserved whatever the numbering | Only a `Head review:` line for the current head counts; `Head review stopped` never does; merged/closed/ready PRs are done |
| AR-4 | Reviewer and round cap come from the run mark or defaults | MOD | `src/review/rules/reviewer.md`; `src/review/references/records.md` (listing forms); `src/review/references/{claude-code,opencode}.md` (cell→host mapping) | Every review; inputs: owner's thread instruction, `<git dir>/agent-harness/conductor-run.json` (`reviewModel`, `reviewRounds`), session model | Reviewer order owner → run mark cell → session model; cap `reviewRounds` else 5; listings for fallbacks and withdrawals | Missing/invalid field or a cell without three parts → default plus listing; a routing file never chooses the reviewer; `cannot start` fails the round |
| AR-5 | Rounds end on no open critical or high finding | same | `src/review/procedures/round.md` | A round's findings | `clean` when a round has no critical or high finding, even with low fixes; otherwise at the cap every unfixed critical/high is open | Open findings at the cap → fix-after-cap path (AR-6), not an outcome line |
| AR-6 | The reviewer fixes once after the cap | same | `src/review/procedures/fix.md` | Cap reached with an open critical/high finding; inputs: allowed files from the caller | One writable reviewer run fixing the open findings, files listed; then one check of the fix | Stray write or `fix failed` → AR-14 stop record with `stray write <files>` / `fix failed (<reason>)` |
| AR-7 | Review rounds run read-only where the host allows | MOD | `src/review/references/claude-code.md`, `src/review/references/opencode.md`; `src/review/procedures/round.md` (exit status and verdict rule) | A round or a fix starts on a host | Per-host read-only restriction ("none, trusted" included), failure visibility, exit-status/`Verdict:` rule, instance-to-host mapping with dated trials | Host cannot start a child → failed round with `cannot start`; unconfirmed effort → pass it and go on |
| AR-8 | The fork lists the reviews as a difference from upstream | MOD | `src/docs/reference/fork.md` | The published fork guide is read | Entries for reviews, reviewer order, apply reviews; Executors entry no longer exclusive; schema name, folder and `version: 6` unchanged | Not applicable; guide content is checked by the docs test (Task 12) |
| AR-9 | A round without a verdict has failed | MOD | `src/review/procedures/round.md` (single statement; `schema.yaml` must not repeat it) | A reviewer command returns | Failed round definition: non-zero exit, last non-empty line not a `Verdict:`, or cannot start; timeout kill is not failure but a retry | One retry on the same reviewer, then fallback (AR-10); killed again → failed |
| AR-10 | An unavailable reviewer is retried once, then replaced by the session's model | same | `src/review/procedures/round.md` | A failed round and its retry | Rest of that review on the session's model, completed rounds kept, one listing per review | Reviewer already on the session model and failing twice → stop and ask in the thread |
| AR-11 | The writable fix leaves nothing running after it returns | MOD | `src/review/references/claude-code.md`, `src/review/references/opencode.md`; trial provenance retained in those references | A writable fix is started and returns, normally or killed | Documented containment per host, including the Claude Code SIGKILL exception and what the stray-write check cannot see | Where no containment exists, the recipe says so; the stray-write check remains the guard for earlier writes |
| AR-12 | The OpenCode fixer is narrowed | MOD | `src/review/references/opencode.md` | The OpenCode writable fix runs | Deny-all map with `read`, `glob`, `grep`, `edit` and only needed `bash`; subagents denied; `--standalone`; plugin-tool and redirection limits stated | A refused command ends the attempt; a host trial that ignores command patterns is documented and tests run by the author |
| AR-13 | The reviewer's fix is checked for stray writes | MOD | `src/review/procedures/fix.md` (record, compare, allowed files); `src/review/procedures/planning.md` and `src/shipping/procedures/head-review.md` (caller slots) | A writable fix is about to start and after each attempt returns | Record of HEAD, porcelain entries and hashes, compared with the pre-attempt record; gitignored files out of scope | Moved HEAD or a disallowed change → stray write, stop whatever the policy says, undo nothing; a failed fix with no stray write → `fix failed (<reason>)` |
| AR-14 | A planning stop is recorded and cleared by the owner | MOD | `src/review/procedures/recovery.md` (record, clear, check-round handling); `src/review/procedures/planning.md` (stop-list and record slots); `src/review/references/records.md`; `src/shared/procedures/step-entry.md` (stop check invoked first) | A review stops after the cap; a later step reads `brainstorm.md` | Stop list before a `Stopped:` line, owner's `, cleared`, check round for a stray-write/`fix failed` entry, no check round for `open after check`, pre-rule entries cleared as before | Uncleared entry wins and stops; a stopped check leaves the entry for resume; a resolved entry is replaced in one edit |
| AR-15 | A stopped head review blocks ready until the owner clears it | MOD | `src/shipping/procedures/head-review.md` (guard, ancestry check, clear paths); `src/shipping/procedures/draft.md` (line survives rewrites); `src/review/references/records.md` | Every finalize entry; an uncleared or cleared `Head review stopped` line | No `Head review:` line and no readiness until cleared; ancestry confirmed; on clear commit only the named files, check round, tests, one push, gate, then the record line | Not on the receipt's branch → failed step, no switch; `<stopped sha>` not an ancestor → failed step, nothing changed; check round fails for good → line stays |
| AR-16 | Any fix after the cap gets one check round | same | `src/review/procedures/check.md` | Cap reached with a critical/high finding; inputs: caller's inputs, last round's findings with state, owner's call after a clear | One read-only round over the fixes; clean → review ends with the outcome; critical/high → `open after check <findings>` stop | A failed check for good → stop and ask; after a cleared stop the check runs again on resume |

### 3.4 `apply-reviews` (5)

| ID | Requirement | Delta | Proposed owner | Trigger and inputs | Outcome | Stop and recovery |
|---|---|---|---|---|---|---|
| AP-1 | Apply reviews follow the Review rule's reviewer choice | MOD | `src/review/procedures/apply.md`; call sites in `src/steps/apply/instruction.md` and `src/steps/apply/command.md` (pre-flight and executor step) | Either executor runs, or apply falls back to manual implementation; inputs: run mark from the session checkout's git dir, apply worktree, host recipes | Task reviews and their scoped re-reviews (2a), the whole-branch review and re-reviews (2a/2b), each on the Review rule's reviewer by the host's CLI recipe | No CLI recipe for the session host → session model through the in-session subagent tool, listed once per change; a chosen reviewer on another model with no installed CLI → `cannot start` |
| AP-2 | Apply reviewers are asked for the verdict and classes | same | `src/review/procedures/apply.md` | A round starts | Executor prompt body without its model line, plus the `Verdict:` request and the Critical/Important/Minor → critical/high/low mapping; controller count decides the loop | The `Verdict:` line decides only whether the round ran; a failed round is not clean |
| AP-3 | Failed apply reviews are retried, replaced and listed | same | `src/review/procedures/apply.md`; `src/review/procedures/round.md` | A failed round and its retry | Rest of that review on the session model with `task <N>`, `task <N>-<M>` or `whole-branch review`; next task starts from the chosen reviewer again | Session model fails twice → apply stops and asks; the stop is added to both executors' "only these" stop lists |
| AP-4 | Changes after the whole-branch review are re-reviewed before the receipt | same | `src/review/procedures/apply.md` | Any branch change after the whole-branch review | Whole-branch review is round 1, each re-review a round, fix before the next round; ledger line `Final: round <R>/<cap>, head <sha7>, …`; receipt waits for reviewed commits | Cap reached → list remaining critical/high and go to receipt and verify; the head review sees the branch again |
| AP-5 | Apply reviews use no writable reviewer fix | same | `src/review/procedures/apply.md` | Any apply review | No Review-rule steps 6–9: fixes by implementers, fix subagent or (2b) the session; no `Reviewer fix`, no outcome line; verify FAIL code is not re-reviewed here | Task reviews keep the executor's cap and breaker; only the whole-branch loop counts against the Review rule's cap |

### 3.5 `verify-receipt` (4)

| ID | Requirement | Delta | Proposed owner | Trigger and inputs | Outcome | Stop and recovery |
|---|---|---|---|---|---|---|
| VR-1 | The checked tree is defined once | MOD | `src/verification/references/checked-tree.md`; named by `src/steps/verify/instruction.md` and `src/shipping/procedures/gate.md`/`merge.md` | Verify records it; finalize's Gate and merge back compare it | One bash recipe (temporary index under the git dir, `read-tree`, `add -A`, `rm --cached` of the five excluded files, `write-tree`) with no copy in `schema.yaml` | A failed chained command prints no hash and exits non-zero; a changed tree is a Gate failure or a FAIL decision |
| VR-2 | Verify runs its checks on the recorded tree | MOD | `src/steps/verify/{instruction,template}.md`; `src/verification/procedures/convergence.md` (loop owner) | Verify starts in the apply worktree; inputs: apply receipt, tasks, specs, design | `Checked head` and `Checked tree` recorded before the skill, five checks run after it, tree recomputed; PASS/PASS_WITH_WARNINGS/FAIL decision | A tree that changed → FAIL, both loops send it back through apply; iteration > 5 → stop and report; no commit of code by verify |
| VR-3 | The finalize Gate ships only the checked tree | MOD | `src/shipping/procedures/{gate,merge}.md`; escape-hatch paths in `src/shipping/procedures/resume.md` | Finalize entry before `finalize.md` exists, here or archived | Gate compares the checked tree and, in two checkouts, the heads; merge back re-checks before any test, merge or commit; clean-worktree exemption names each file found | Missing or different `Checked tree`/head → failed step naming both values and saying to write the receipt and verify again; session checkout ahead → failed step before receipt |
| VR-4 | Receipts carry no typed times | same | `src/steps/{apply,finalize,verify}/template.md` | A receipt is written or updated | No typed timestamp fields; times come from `git log --follow --format=%cI` | Not applicable, but the harness reads `apply.md`'s `**Iteration**` (see [consumers.md](consumers.md)) |

## 4. Schema instruction inventory: 9 artifacts plus the implementation command

| Artifact id | `generates` | Words | Proposed owner | Trigger | Inputs | Outcome | Stop and recovery |
|---|---|---|---:|---|---|---|---|
| `brainstorm` | `brainstorm.md` | 223 | `src/steps/brainstorm/instruction.md` | `openspec-new-change`, `openspec-ff-change` | Idea, task file from an RFC, decision policy, review-mode criteria | `brainstorm.md` with the agreed design and the Review mode entry | Missing review rule → stop and report; no mode question to the owner |
| `proposal` | `proposal.md` | 259 | `src/steps/proposal/instruction.md` | `openspec-continue-change` | `brainstorm.md` | `proposal.md` with Why, What Changes, Capabilities, Impact | Stop check first; per-artifact review or deferral to plan |
| `design` | `design.md` | 273 | `src/steps/design/instruction.md` | continue-change | `brainstorm.md`, existing `design.md` | `design.md` (always written) | Same as proposal; a missing rule file stops the step |
| `specs` | `specs/**/*.md` | 286 | `src/steps/specs/instruction.md` + `src/steps/specs/template.md` | continue-change | proposal capabilities, existing `openspec/specs/` | delta spec files with ADDED/MODIFIED/REMOVED/RENAMED | Same; malformed scenarios are an OpenSpec validation failure |
| `tasks` | `tasks.md` | 288 | `src/steps/tasks/instruction.md` + template | continue-change | specs, design | checkbox task list plus the closing line pointing at the `apply:` block | Re-check may switch mode; review stops handled by the stop check |
| `plan` | `plan.md` | 258 | `src/steps/plan/instruction.md` + template | continue-change | tasks, design | micro-task plan; batched review when in batch mode | Guard before writing; stop check before the guard; review before hand-off |
| `apply` (artifact) | `apply.md` | 134 | `src/steps/apply/instruction.md` | `openspec-apply-change` | plan, tasks | the `apply.md` receipt; the implementation command lives in the top-level block | Guard before implementing; a lost top-level block is the post-tick hazard (see [decisions.md](decisions.md)) |
| `verify` | `verify.md` | 725 | `src/steps/verify/instruction.md` + template; `src/verification/procedures/convergence.md` | continue-change or a re-run after apply | apply receipt, tasks, specs, design, checked tree | `verify.md` with `Checked head`, `Checked tree` and the Overall Decision | Any FAIL path sends the work back through apply; skill unavailable → the five checks run manually after the record |
| `finalize` | `finalize.md` | 4,079 | `src/steps/finalize/instruction.md` + template; procedures under `src/shipping/procedures/`; recovery under `src/review/procedures/`; tree under `src/verification/` | continue-change; every re-entry | apply and verify receipts, tasks, branch and PR state, archived folder | receipt, archive, draft PR, monitored head, record, ready, merge | Failed step stops and names the step; uncleared head stop blocks ready; missing rule or tree file stops and reports |
| `apply:` block (implementation command) | — (`tracks: tasks.md`) | 917 | `src/steps/apply/command.md`; session-checkout and receipt steps in `src/steps/apply/instruction.md` and template; executor reviews in `src/review/procedures/apply.md`; convergence in `src/verification/procedures/convergence.md` | `openspec instructions apply` while a task is unticked; the `tasks.md` closing line and the `verify` instruction after the last tick | plan, tasks, decision policy, run mark | isolated worktree, executor run, receipt, verify loop | Guard before implementing; a failing test baseline goes to the policy; iteration > 5 stops; **the command must stay reachable after the last tick** (task closing line and verify point at `schema.yaml`'s top-level `apply` key) |

Manifest fields (`name`, `version`, `description`, artifact `id`/`generates`/`requires`/
`description`, `apply.requires`/`tracks`) have one owner: `src/workflow.yaml`. The DAG at
baseline is `brainstorm → proposal → specs → tasks → plan → apply → verify → finalize`, with
`design` requiring `brainstorm` and `tasks` requiring both `specs` and `design`; `proposal`
requires `brainstorm` alone and `specs` requires `proposal` alone ([schema.yaml](../../../../schemas/superspec/schema.yaml)
89–90, 135–136, 179–180, 223–225). `requires` values must be preserved exactly (the
[verify-receipt spec](../../../../specs/verify-receipt/spec.md) and CLI both depend on
file-existence semantics).

### 4.1 Operation-level inventory: recovery and selection branches

The per-artifact rows above name the owners; these subordinate tables name every branch inside
them that a migration could drop. Each is currently text in `schema.yaml` or `rules/review.md`
and belongs to the owner in its first column.

**A. Finalize: locate, steps, escape hatch.** Owner: `src/steps/finalize/instruction.md`
(order), `src/shipping/procedures/{resume,gate,merge,archive,draft,monitor}.md`,
`src/verification/references/checked-tree.md`.

| Branch | Trigger and inputs | Outcome | Stop and recovery |
|---|---|---|---|
| Locate the change files | Every entry; `git worktree list --porcelain`, `apply.md`, `finalize.md`, archive folder | The **first matching row** decides the stage: archive reached; escape-hatch receipt with a PR URL; steps 1–4 in the apply worktree; steps 5–6 in the session checkout | Nothing found → step 1 fails; name the checkout before step 1 |
| Terms | Every entry | `apply.md` is the copy in the checkout whose HEAD contains the other copies' HEADs (its `Session checkout`, `Worktree` and `Range` are the flow's); worktree branch, integration branch, open PR, tests, receipt, ended, head-review-stopped | An absent or ambiguous term is resolved by the stated command, never guessed |
| Gate (step 1) | Before any test, merge or commit; verify decision, tasks, worktree status, checked tree, heads | All clauses hold; the checkout holding `apply.md` stands in for a missing worktree; each found file named | Missing/different `Checked tree` or head → failed step names both values and says write the receipt and verify again; from step 5 the flow's own files are exempt |
| Worktree (step 2) | Every entry | Apply worktree and branch confirmed | Not found → escape hatch; done when confirmed or a receipt exists |
| Feature branch (step 3) | Every entry; integration branch, remote heads | Session checkout on the feature branch, created/switched, ff-only pull | Detached HEAD → escape hatch; refused pull → failed step; after a receipt the branch is its `Branch`, no switch or pull |
| Merge back (step 4) | After step 3; checked tree or head comparison, tests both sides | Tree re-checked before any test/merge/commit, changed `brainstorm.md` committed, ff-only merge, tests in both checkouts | Mismatch reports as the Gate does; refused fast-forward or failing test → failed step; a session checkout ahead is a failed step before the receipt |
| Receipt (step 5) | Worktree confirmed; optional retrospective; tests baseline | `finalize.md` with Outcome, Branch, base, Final state, PR URL, Archive `pending`, Worktree, Orientation, Next step; committed | A failing test run here is a failed step |
| Archive (step 6) | Receipt exists | `openspec-archive-change` with fixed answers, validate, commit | Incomplete artifacts/tasks, sync blocker, failed sync, existing archive target → failed step, never "proceed" |
| Draft PR (step 7) | Archived | Orientation section rewritten between the markers, PR created/updated, URL/state/archive recorded, committed and pushed | "Already exists" → reuse; missing URL, unpushed record or dirty receipt → not done |
| Monitor (step 8) | Draft | Draft monitored by the ready gate; done when the PR is merged, closed or no longer a draft | Failing checks, conflict, unaddressed write-access comment → keep monitoring/fixing |
| Head review (step 9) | Monitored draft | See table B | See table B |
| Ready (step 10) | Gate holds and step 9 done | `gh pr ready`, `isDraft` false, review requested, auto-merge armed | Merged, closed or ready PR ends the step |
| Monitor to merge (step 11) | Ready | Review and Auto-merge rules applied | Merged or closed ends |
| Push rule | Any push in steps 7–11 | `git push -u origin <branch>`, never forced | Rejected because the remote moved → `git pull --no-rebase`, tests, push again |
| Ready gate | Steps 8–11 | Every required base check reported for the head; then `gh pr checks` green (`no checks reported` counts as green), no conflict, no unaddressed write-access comment | `UNKNOWN` mergeable is re-read; with none required, wait two minutes after the last push — historical baseline; D23 owner approved 2026-12-16: required-only gate adopted globally in the fork monitor and consumer-local edit retired |
| Review rule | Whenever the ready gate holds (step 11; step 10 also asks for a review) | GitHub's own code-owner request covers it; only when `reviewRequests` and `reviews` are both empty is the repository owner added as reviewer | A failed `--add-reviewer` is reported and not requested again in this context |
| Auto-merge rule | Gate holds | Method chosen, `gh pr merge --auto --<method> --match-head-commit <sha>`, armed once per head | Never `--admin`, never `--delete-branch`; cannot arm → report and retry only for a new head |
| Environment ownership | Every step | No worktree removal, no branch deletion, no checkout/pull/merge into the local integration branch | The escape hatch's merge-locally is the only exception, on the owner's answer |
| Escape hatch: `pr-created` | No worktree or detached HEAD; PR pushed/created | Receipt with that checkout as Worktree, archive, steps 7–11 | Second entry resumes at the first step not done |
| Escape hatch: `merge-locally` | No worktree or detached HEAD; owner answers | Receipt on the integration branch, archive, stop | Re-entry runs step 6 only; never step 3 or a PR |
| Escape hatch: `kept-as-is` / `discarded` | Owner's request | Receipt only, stop | Ended; the change directory may be discarded when discarded |
| Borrowed logic | Maintainers | Attribution and the upstream commit stay at the end of the instruction | Port meaningfully changed upstream behavior and update the hash |
| Step numbering vs operations | Readers | Order is positional; the consumer routes by step number (C11, D24) | Renaming steps needs the consumer patch before release |

**B. Head review and its recovery branches.** Owner: `src/shipping/procedures/head-review.md`
(guard, ancestry, commits and record), `src/review/procedures/{fix,check,recovery,round}.md`
(shared machinery), `src/review/references/records.md` (line grammar),
`src/shipping/procedures/draft.md` (the line survives a rewrite).

| Branch | Trigger and inputs | Outcome | Stop and recovery |
|---|---|---|---|
| Every entry: uncleared stop | PR body holds `Head review stopped` without `, cleared` | Report it and stop: no review round, no test, no commit, PR stays a draft | Cleared only by the owner's `, cleared` |
| Cleared stop: branch and ancestry | Cleared line; receipt `Branch`; `<stopped sha>` from the last `, head ` | Session checkout confirmed on the feature branch, then straight to the head-review guard: no earlier step is run or rechecked, and the guard itself commits, pushes and monitors; `<stopped sha>` an ancestor of HEAD | Not the receipt branch → failed step, no switch; not an ancestor, unknown commit included → failed step, nothing changed, report |
| Cleared stray-write / `fix failed` with a stop list | Stop list in the PR body (entries awaiting the owner name the reviewer in use); findings from `open`/`fixed by the reviewer`, fixer's files | Check the fix once; commit only the fixer's listed files, the files the findings name and kept stray files, plus the archived `brainstorm.md`; run the check round on the recorded reviewer; on clean commit listings, tests, one push, wait for the gate, then `fixed after cap` or `owner cleared` | Check round finds critical/high → one `gh pr edit` writes the new stopped line, resolves the marks, adds the new list, commits/pushes nothing more; check fails for good → leave the line, re-run on resume |
| Already-committed clean check | Archived `brainstorm.md` committed since `<stopped sha>` already has `check round: clean` in place of the marks | No check round again: tests, push, gate, record; `<model>` the reviewer of a committed `Reviewer for head:` listing of that check round, else the stop list's | A stale or missing committed listing falls back to the stop list |
| Cleared without the fix | Stray-write stop cleared, fix absent from worktree and commits since `<stopped sha>` | Check round over the author's fixes; clean → `owner cleared`, finding listed as left open by the owner | Same check-round stop paths as above |
| Cleared `open after check` | Stop list of the check round's findings | No check round; list findings, the owner's changes and every other uncommitted non-ignored file (left uncommitted) under "Decided without you"; commit the uncommitted changes to the files named by the check round's critical/high findings and the stop list's `open` entries and the files the owner names, with the archived `brainstorm.md`, and no other file (the owner's own commits since `<stopped sha>` stay); tests, push, gate, record `owner cleared` | Leave every other uncommitted non-ignored file outside the permitted commit set uncommitted and list it. Preserve the owner's existing commits. No additional named-file comparison is required. |
| Stop without a stop list (pre-rule) | Cleared stray-write/`fix failed` line whose list does not name the reviewer | Clear as before the rule: check the fix once, no check round; record `fixed after cap` or `owner cleared`; list `Cleared stop without a stop list: no check round` | The older behavior is kept deliberately (RM-6, AR-14) |
| Review ends without a stop | A round with no critical/high, or a clean check round | Tests, one push (Push rule), monitor until the gate holds, then the `Head review:` line with `<sha>` the PR head | Push/Monitoring can move the head before the record: the line then attributes the review to a head with unreviewed commits (D10) |
| Head moves after the record | A later monitor fix, merge or push | The line no longer names the current head; the ready gate and step 9's done condition demand another review | Fail-safe but after attribution (D10) |
| Ended | PR merged, closed, or no longer draft | The head review counts as done | A `Head review stopped` line never counts |

**C. Whole-branch (apply) review branches.** Owner: `src/review/procedures/apply.md`;
shared round machinery in `src/review/procedures/round.md`.

| Branch | Trigger and inputs | Outcome | Stop and recovery |
|---|---|---|---|
| Round 1 and re-reviews | Whole-branch review starts | Whole-branch review is round 1; every later re-review is a round; range from the head the last round saw to `HEAD` | Under 2a round 1's fix wave gets every round-1 finding |
| Cap of one, round 1 critical/high | Cap = 1 and round 1 has a critical/high finding | One re-review of round 1's fix is mandatory: 2 rounds, effective cap 2 | The effective cap, not the configured one, is written to the ledger |
| Round 1 only low findings | No critical/high in round 1 | Loop ends at round 1; under 2a the low-finding fix wave runs only if the effective cap leaves a re-review round, else ledgered | — |
| Any change after the review | A commit after the whole-branch review | Re-reviewed the same way; `requesting-code-review/code-reviewer.md` for a change that fixes no finding | Exemption: a commit touching only **this change's folder** under `openspec/changes/` (ticks, listings) is not re-reviewed; a commit touching another change's folder is re-reviewed |
| Ledger and resume | Every round | `Final: round <R>/<cap>, head <sha7>, <n> critical, <n> high, <n> low` in `progress.md`; a resumed session continues from the last such line | No recovery is specified for a missing or unreadable ledger; inventing one (e.g. "restart at round 1") would be a separate unapproved proposal |
| Cap reached | An open critical/high after the cap | Change no code; list each as `Apply, whole-branch review: open <class>: <finding>`; go to receipt and verify | The head review sees the branch again before ready |
| Receipt readiness | Before the receipt | No receipt while a commit after the whole-branch review is unreviewed | Except after the cap, and except verify-loop commits after the first receipt |
| Fix ownership | Any round fix | Implementers, the fix subagent or (2b) the session; no writable reviewer fix, no outcome line | Task reviews keep the executor's cap and breaker |
| Failed rounds | A failed round and its retry | Retry once, then the session's model with `task <N>`/`task <N>-<M>`/`whole-branch review`; next task starts from the chosen reviewer | Session model failing twice stops apply and asks; added to both executors' stop lists |
| Workspace cleanup | Executor finishing | The plan's SDD workspace outlives the loop | The executor waits for the loop to end before deleting it |

**D. Verify, convergence and apply branches.** Owner: `src/steps/verify/{instruction,template}.md`,
`src/verification/procedures/convergence.md`, `src/steps/apply/{command,instruction}.md`.

| Branch | Trigger and inputs | Outcome | Stop and recovery |
|---|---|---|---|
| Record | Verify starts in the apply worktree (receipt's `Worktree`, else the checkout holding `apply.md`) | `Checked head` and `Checked tree` recorded before the skill, nothing committed first | Missing checked-tree file → stop and report |
| Five checks | After the record | Checks 1–5 each from a command or read after the record; earlier results never count | Any CRITICAL, failing validate, uncommitted code or changed tree → FAIL |
| Tree re-check | After the checks | Recompute; a different hash → FAIL | Both loops send the FAIL back through apply |
| Decision | Checks done | PASS, PASS_WITH_WARNINGS (record warnings) or FAIL | FAIL is never recorded as pass |
| Receipts | After writing `verify.md` | Commit `verify.md`, `apply.md`, `tasks.md` and a changed `brainstorm.md`; verify records no code commit | Failing commit → failed step |
| Convergence | Each verify outcome | PASS/PASS_WITH_WARNINGS → finalize; FAIL code-fixable → fix, receipt iteration N+1, verify; FAIL artifact-level → fix artifact then code, receipt, verify; FAIL tree changed → commit/revert, receipt, verify | Iteration > 5 → stop and report; the same owner is used by the `apply:` block's step 4 |
| Skill unavailable | `openspec-verify-change` absent | Run the five checks manually after the record | Record the fallback |
| Apply branches | Implementation starts | Session checkout and branch captured; worktree at `.worktrees/<name>`; 2a or 2b; receipt written; manual fallback when no executor | Failing test baseline goes to the decision policy; guard before implementing |

## 5. Rules inventory: current sections, one by one

`rules/review.md` (420 lines) has eight sections. No section may be dropped; each is owned
once and reached from the callers in §4.

| Current section (lines) | Content | Proposed owner |
|---|---|---|
| Review mode (6–54) | Criteria, owner override, entry shape and validity, listing | `src/review/rules/mode.md`; entry shape in `src/steps/brainstorm/template.md` |
| Recording (56–76) | `Re-check:`, `Batched review:`, `Catch-up review:` lines, the two outcome values after a cleared stop, copies under "Decided without you" | `src/review/references/records.md` |
| Review rule (78–240) | Step 1 reviewer and cap; step 2 a round; step 3 a failed round; step 4 fixing findings; step 5 end of rounds; step 6 fix after the cap; step 7 check round; step 8 stop for the owner; step 9 outcome | `src/review/rules/reviewer.md` (1), `src/review/procedures/round.md` (2–3), `src/review/procedures/fix.md` (4, 6), `src/review/procedures/check.md` (5, 7), `src/review/procedures/recovery.md` (8), `src/review/rules/outcomes.md` (9) |
| Apply reviews (242–342) | Scope, reviewer, prompt and classes, failed rounds, task caps, whole-branch loop and ledger, exclusions, listing | `src/review/procedures/apply.md` |
| Planning inputs (344–367) | Reviewed set, question, listing location, writable scope, stop record | `src/review/procedures/planning.md` |
| Batched review (369–375) | Batch-mode single review and its placement | `src/review/procedures/planning.md` |
| Re-check (377–392) | Re-check at tasks and the switch | `src/review/procedures/planning.md` |
| Review guard (394–420) | Four ordered resume steps | `src/review/procedures/guard.md` |

| Current rule file | Proposed owner | Notes |
|---|---|---|
| `rules/stop-check.md` (67 lines) | `src/review/procedures/recovery.md`; invoked through `src/shared/procedures/step-entry.md` | Holds the cleared-stop/check-round rules now; the Review rule's step 7/8 stay separate owners and the stop check refers to them by operation |
| `rules/question-boundary.md` (12 lines) | `src/shared/rules/question-boundary.md` | One paragraph; no change in wording unless the owner approves |
| `rules/checked-tree.md` (32 lines) | `src/verification/references/checked-tree.md` | The bash recipe, the five excluded files, the `tasks.md` note (ticks stay in) |

## 6. Templates inventory and their machine consumers

| Template | Words | Proposed owner | Machine consumers of its shape |
|---|---:|---|---|
| `templates/apply.md` | 150 | `src/steps/apply/template.md` | Consumer harness reads `**Iteration**` and the file's presence; finalize reads `Session checkout`, `Worktree`, `Range`, `Branch` |
| `templates/brainstorm.md` | 238 | `src/steps/brainstorm/template.md` | Every later step reads `## Review mode`; finalize copies `## Decided without you` into the PR |
| `templates/design.md` | 49 | `src/steps/design/template.md` | Verify check 4 reads the Decisions section |
| `templates/finalize.md` | 253 | `src/steps/finalize/template.md` | Finalize reads `Outcome`, `Branch`, `Base branch`, `PR URL`, `Archive`, `Orientation`, `Worktree`; the consumer harness reads only its presence |
| `templates/plan.md` | 57 | `src/steps/plan/template.md` | Executors read the task/step shape |
| `templates/proposal.md` | 251 | `src/steps/proposal/template.md` | Specs reads the Capabilities section; OpenSpec validates the Why length |
| `templates/spec.md` | 342 | `src/steps/specs/template.md` | OpenSpec validates requirement/scenario shape; verify reads deltas |
| `templates/tasks.md` | 62 | `src/steps/tasks/template.md` | OpenSpec parses `- [ ]`; the closing line points at the `apply:` block |
| `templates/verify.md` | 496 | `src/steps/verify/template.md` | The consumer harness reads `**Iteration**` and the Overall Decision glyph lines (`- [x] ✅ PASS`, `- [x] ⚠️ PASS WITH WARNINGS`, `- [x] ❌ FAIL`); verify writes `**Checked head**` and `**Checked tree**`, and finalize's Gate compares `**Checked tree**` plus, in two checkouts, the live HEADs — it never compares `**Checked head**` |

Every template keeps its current emitted filename: `specs` continues to use `spec.md`
(design: "Map templates to existing names").

## 7. Stable entry paths by operation

The design leaves open "which external operations need entry points; derive them from the
consumer inventory." The inventory ([consumers.md](consumers.md)) yields three operations
that a consumer reaches outside `openspec instructions`, plus one in-schema operation that
consumers name directly instead of relying on a step number. Paths below are emitted under
`openspec/schemas/superspec/entrypoints/`; they are named by operation, never by step number
or section number.

| Entry path | Operation | Who reaches it | Baseline equivalent it replaces |
|---|---|---|---|
| `entrypoints/reviewer-selection.md` | Choose the reviewer and cap for one review | `task-run`: its Reviewer rule cites "the Review rule, step 1", reads the thread and writes the mark; `project-conductor` only emits the `Review model:`/`Review rounds:` fields and the `Use <cell> for review.` sentence | `rules/review.md` step 1 |
| `entrypoints/breakdown-review.md` | Independent review of a task list or milestone plan, with rounds and critical/high/low classes | `rfc-breakdown`, `milestone-breakdown` | `rules/review.md` (whole file) cited by the two breakdown skills |
| `entrypoints/head-review.md` | Review a pull request's head, record it, resume a stopped or cleared head review, and hold readiness | `finalize` step 9; `task-run` care; the `head-review` hook's recovery text | `rules/review.md` steps 1–9 plus finalize step 9 |
| `entrypoints/ship-resume.md` | Locate the change, resume the ship flow at its first unfinished step, and run the post-archive monitoring, push, ready-gate, review and auto-merge rules | `superspec-reminder`, `task-run` apply and care, `repo-superspec-finalize`, `care-github.md` | `finalize` instruction "steps 8 to 11" and "Rules for steps 7 to 11" in `schema.yaml` |

The `apply:` block and the `finalize` instruction themselves stay in `schema.yaml` because
the OpenSpec CLI delivers them by artifact id, and because `openspec instructions apply`
stops showing the block once every task is ticked while `tasks.md`'s closing line and the
`verify` instruction still send readers to `schema.yaml`'s top-level `apply` key. No entry
point may become the only home of the implementation command.

**Consumer reviewer ownership.** The run mark is not written by the conductor. `task-run` is
its only writer (`skills/task-run/references/run-mark.md`: "Only this skill writes it"),
from the instruction's `Review model` and `Review rounds` fields, and its refresh command
changes `reviewModel` only. The conductor emits those fields and the sentence; it resolves
nothing. The schema's reviewer rule reads `<git dir>/agent-harness/conductor-run.json` (the
session checkout's git dir once `apply.md` records one) for `reviewModel`/`reviewRounds`.
Precedence, from `skills/task-run/SKILL.md`: the owner's instruction in the thread wins;
next the instruction's `Use <cell> for review.` sentence, treated as the owner's instruction
for that phase's reviews (`planning reviews` for the start instruction, `apply reviews, head
review` for the apply instruction, the breakdown's independent review for the planning
instruction); then the run mark's cell; then the session's model. A newer conductor sentence
for the same phase replaces an older one, and the refresh is limited to phase `plan` before
the plan report. A withdrawal is the owner's "go back to the default", listed as
`Reviewer: default for <scope>`; `Review model: none` lists
`Reviewer: default for planning reviews (owner instruction: "Review model: none")`. A schema
whose Review rule has no owner's-instruction step lets the sentence stand alone.

## 8. Host restrictions and trial evidence

| Item | Baseline location | Proposed owner | Trial evidence |
|---|---|---|---|
| Claude Code restriction and recipes; SIGKILL exception; model/effort mapping; needs | `INTEGRATION.md` § Claude Code (54–61) | `src/review/references/claude-code.md` | `openspec/changes/archive/2026-12-02-review-artifacts-and-head/reviewer-restriction-trial.md`; `…/2026-12-04-contain-opencode-writable-fix/writable-fix-trial.md` |
| OpenCode read-only hard block, writable fixer map, `--standalone`, variant fallback, plugins, needs | `INTEGRATION.md` § OpenCode (63–75) | `src/review/references/opencode.md` | `…/2026-12-04-contain-opencode-writable-fix/writable-fix-trial.md`; `…/2026-12-05-apply-reviews-under-review-rule/host-mapping-trial.md` |
| Instance-to-host table with the dated trial (2026-12-05, Linux, Claude Code 2.1.332, OpenCode v2.4.3) | `INTEGRATION.md` § Instance to host (79–93) | `src/review/references/{claude-code,opencode}.md` (a row per host where it belongs) and `src/review/rules/reviewer.md` (the order) | same host-mapping trial |
| Failed-round visibility per host (2026-12-03) and the capture snippet with `PIPESTATUS`, timeouts and fallback | `INTEGRATION.md` § Failed round (95–126) | `src/review/references/{claude-code,opencode}.md`; the rule that reads them in `src/review/procedures/round.md` | `…/2026-12-03-review-model-unavailable/reviewer-failure-trial.md` |
| Post-cap writable-fix containment; OpenCode narrowing; "cannot confirm" items | `INTEGRATION.md`; `rules/review.md` step 1 and step 6 | `src/review/references/{claude-code,opencode}.md`; `src/review/procedures/fix.md` | `…/2026-12-04-contain-opencode-writable-fix/writable-fix-trial.md` |

The `artifact-and-head-review` requirements bind these to dated trials and to "cannot
confirm" where a value was not exercised. The migration must keep, per host, the restriction
found, the failure visibility, the model/effort mapping, the trial date and versions, and
the "cannot confirm" wording. `INTEGRATION.md` keeps only the human rationale and points at
the runtime owners (pending owner approval, [decisions.md D3](decisions.md)).

## 9. Documentation inventory

| Baseline file | Proposed owner | Notes |
|---|---|---|
| `README.md` (root) | hand-authored, shortened (`src/docs` does not generate it) | Must keep the project description, install pointer, quick start, further reading and credits; see [decisions.md](decisions.md) for the version and setup-skill contradictions |
| `docs/workflow.md` (70 lines) | `src/docs/concepts/workflow.md` | Phase table and mental model; both review modes stated |
| `docs/workflow-details.md` (178 lines) | split across `src/docs/concepts/workflow.md`, `src/docs/reference/layout.md`, `src/docs/reference/fork.md` | The ten-step narrative exceeds budgets; the per-step obligations belong to the runtime owners, the page keeps the narrative |
| `docs/workflow-mermaid.md` (64 lines) | `src/docs/concepts/workflow.md` (or a `concepts/flow.md` if budgets require) | Flowchart only |
| `docs/project-layout.md` (48 lines) | `src/docs/reference/layout.md` | Must list the emitted layout, not `src/` |
| `openspec/schemas/superspec/README.md` (1,331 words) | `src/docs/reference/fork.md` (purpose and fork differences) and `src/docs/reference/layout.md` (usage) | Requirement AR-8 names "the published fork guide"; the emitted schema folder stops holding it (pending owner approval, [decisions.md D4](decisions.md)) |
| `openspec/schemas/superspec/INTEGRATION.md` (2,323 words) | `src/docs/reference/fork.md` (integration rationale, touch points, borrowed logic) and the two host references (restrictions) | Its "the rules win" claim conflicts with `rules/review.md` deferring to it for recipes; see D3 |
| `docs/superpowers/plans/*`, `docs/superpowers/specs/*` (6 files) | removed 2026-12-16 | Owner override of D25: historical docs are not supported or preserved; `docs/` holds only current generated docs |
| `docs/assets/*` (9 images) | removed 2026-12-16 | Owner override of D25: unreferenced brand assets removed; not preserved |
| `src/docs/tutorials/first-change.md`, `src/docs/guides/installation.md`, `src/docs/contributing/authoring.md` | new | First change, installation/update pointer, authoring targets for maintainers |

## 10. Completeness checks performed

- `openspec list --specs` reports 5 specs, 35 requirements; §3 maps 35 rows (5+16+7+3+4).
  Every requirement has an owner; every delta in
  `openspec/changes/restructure-superspec-authoring/specs/` maps to at least one owner in
  §3 or §4–§7 (the two new `authoring-*` capabilities are the build itself and belong to
  Tasks 2–6 and 12–13, not to this inventory).
- Every file under `openspec/schemas/superspec/` at baseline is mapped: `schema.yaml` (§4
  and §5), the four `rules/*.md` (§5), the nine `templates/*.md` (§6), `README.md` and
  `INTEGRATION.md` (§9).
- `git grep -nE 'superspec/|reviewModel|reviewRounds'` in the consumer checkout returns 801
  hits in 208 files: 564 in `openspec/changes/**` history and 237 outside it. Of the 237, 104
  are in 39 live skill/source/test files outside `openspec/` (C1–C17), 48 in the consumer's
  own schema copy, 32 in consumer specs, 36 in past update reports and 17 in the design
  archive. Archived consumer changes and `openspec/design/archive` are history and must not
  be patched. The grep misses dependencies that name no path (the PR-body marker, the
  `Head review:` grammar, the receipt fields and check glyphs, the step numbers, the
  `Use <cell> for review.` sentence, the host-recipe classification); three files that hold
  them — `stops.mts`, `head-review.mts`, `children.mts` — return zero hits. They were found
  by reading the live files and are listed in [consumers.md §3](consumers.md).
- The consumer copy of the schema folder is byte-identical to this checkout's folder apart
  from its stamp and one local edit to `schema.yaml` ([consumers.md §5](consumers.md)).
- `openspec instructions apply --change sample` was run in a disposable fixture
  (`/tmp/opencode/ticktest`, baseline schema copied, one change): with a task unticked the
  output is 170 lines and contains the `Question boundary` stub and the `apply:` block; with
  every task ticked it is 23 lines ending `All tracked tasks are complete.` and contains no
  block. This is the post-tick hazard of D14 and the C7 contradiction.
- Nothing in this inventory requires an uncommitted file, a network call, a live agent or
  a device.

## 11. Migration evidence log

Append one row per migration task (7–12) and per review/trial task (14) when it lands. Do not
edit earlier rows.

| Task | Date | Revision | What was migrated | Expected vs observed | Evidence |
|---|---|---|---|---|---|
| 1 | 2026-12-15 | `5f3b395` | baseline, decisions and consumer inventory | recorded above | this file, [decisions.md](decisions.md), [consumers.md](consumers.md) |
| 1 (review fixes) | 2026-12-15 | `5f3b395` | exact head-review ordering, operation-level recovery branches, reviewer ownership, hook predicates, executable consumer contracts, post-tick conflict, counts/DAG, split decisions | findings 1–8 answered in this file, [decisions.md](decisions.md) and [consumers.md](consumers.md) | same files; see the Task 1 report |
| 7 | 2026-12-15 | `fff8b74` (fixes `6a1e35d`, `0f8b7a3`) | planning/shared entry sources: six planning roles, `step-entry`, question boundary, stop-check wiring, mode/planning/recheck/guard callers | expected shared source obligations and budgets; observed stage tests/budgets pass and Trials 1-3 exercised planning workflow and records | [trial.md](trial.md), [review.md](review.md), [decisions.md](decisions.md), tests `planning.test.ts` |
| 8 | 2026-12-15 | `172481f` (fix `23a5e03`) | reviewer selection rule, host Claude Code/OpenCode recipes, selection/failure/mapping references, reviewer-selection entry | expected baseline reviewer order, caps, host restrictions, failure/capture and listings; observed static/routing tests pass, OpenCode read-only reviewer children ran in Trials 2-5; Claude Code recipe not live-run | [review.md](review.md), tests `routing.test.ts` |
| 9 | 2026-12-15 | `158d866` (fixes through `9631572`) | review mode/outcomes/round/fix/check/recovery/records/batch/recheck/catch-up/guard and four entry points | expected reachable review decisions and recovery; observed neutral Trial 3 wrote Re-check/Batched in entry+copy; catch-up/per-artifact/stop-clear/check paths remain static/review evidence | [trial.md](trial.md), [review.md](review.md), tests `review.test.ts` |
| 10 | 2026-12-15 | `b6e4819` (fixes `533940d`, `676d6e5`) | apply artifact/command, preflight/workspace/executors/receipt, verify instruction/templates/checks/convergence/checked-tree and apply review procedures | expected receipt-before-verify, fresh checks, checked tree and convergence; observed Trials 2/3 verify records/checked trees and PASS; 2a and verify FAIL live paths not exercised | [trial.md](trial.md), [review.md](review.md), tests `verification.test.ts` |
| 11 | 2026-12-15 | `baac7ca` (fixes through `b8881ee`) | finalize instruction/template, ship resume/terms/gate/merge/archive/draft/monitor/head-review/escape procedures | expected finalize steps, gate, receipt/archive, draft PR, monitoring and head review; observed Trials 2-5; Trials 3/4 ready-stop misses, Trial 5 clean voluntary stop; mock `gh` limits | [trial.md](trial.md), [review.md](review.md), tests `shipping.test.ts` |
| 12 | 2026-12-15 | `01fbe1c` (fixes `bc92361`, `f6df8af`) | authored concepts/guides/reference/contributing/tutorial docs, staged README, docs-migration record and pending wording | expected docs tests and staged README match; observed docs tests pass and no live docs change before Task 15; D19/D22/D28-D30 remain owner-pending | [decisions.md](decisions.md), `docs-migration.md`, tests `docs.test.ts` |
| 14 | 2026-12-15 | `c317725` (fixes `8caf6fc`, `73dd934`, `43a2648`) | independent audits and Trials 1-5 for acceptance evidence; I1/I2/M1 source fixes; review.md and decisions final status | expected clean prompt/voluntary stop and corrected findings; observed Trial 5 clean voluntary stop with no ready/merge call, tests 242/242, budgets pass; A5 controller-accepted awaiting owner confirmation, 2a and listed paths live-unexercised | [trial.md](trial.md), [review.md](review.md), [decisions.md](decisions.md), tests `shipping.test.ts` etc. |
| 15 / PR17 port, review fixes, C17 markers, D19/D23/A5 decisions, A5 review N1/L2/N3 | 2026-12-16 | `91b3d91` (published main `92b4d03`; source `22caf4f`, after A5 review `315eece`, D25 historical docs removal `9eee070`, A5 `9ffa774`, D30 docs `c58c101`, tutorial docs fix `ac59021`, D23 review fixes `11c26d4`, D23 gate `67480a3`, D19 docs `eae7ef0`, D10 inline lookup `bd65ab0`, port `077da77` and fixes `6fb9c9c`) | merged PR17 living specs reconciled; PR17 review execution semantics ported; Task 15 review fixes applied; C17 owner option 1 child-role markers added from one reference and emitted by callers; D10 moved-head re-review rule approved and implemented in a conditional procedure; D19 OpenSpec 2.3+ compatibility wording added; D23 required-checks-only Ready gate and failed-required-check fix adopted globally in the fork monitor and monitor-fixes; A5 option 2 lifecycle hook plus plain-text fallback added, resolving D32; A5 review N1/L2/N3 fixes scoped the receipt guard to the first receipt, kept verify-loop FAIL convergence without re-review, and corrected proof labels; cutover evidence rerun on candidate `418e30dd…` and generated docs digest `c72bfa86…` | expected no CLI recipe/restriction text, single owners and clean archive; observed candidate digest `418e30dd…`, 246 tests pass, archive rehearsal clean (12 added/20 modified), scripted rehearsal with frozen digest checks, lifecycle hook delivered on all_done instructions and no-required-checks Ready gate branch; Task 4.3 unticked pending C17 option 1 consumer bridge issue #194 release, consumer lifecycle setup block issue #195, fresh-agent PR17/marker trial gap recorded | [cutover.md](cutover.md), [review.md](review.md), [decisions.md](decisions.md), [trial.md](trial.md), `proof/cutover/` |

## PR17 update note (2026-12-16)

PR17 merged as `91b3d91` (baseline main `92b4d03`) supersedes the baseline §8
host-restriction/dated-trial description for the delivered runtime: the session
host's in-session subagent tool starts reviewers, trusted as it is, with no CLI
recipes, read-only restrictions, containment, SIGKILL or narrowing. The baseline
sections above remain the historical Task 1 inventory; the current candidate is
digest `418e30dd…` from source `22caf4f…` (after A5 review `315eece…`, D25 historical docs removal `9eee070…`, A5
`9ffa774…`, D30 docs `c58c101…`, tutorial docs fix `ac59021…`, D23 review fixes
`11c26d4…`, D23 gate `67480a3…`, D19 docs `eae7ef0…`, D10 inline lookup
`bd65ab0…`, PR17 port `077da77…` and review fixes `6fb9c9c…`), generated docs
digest `c72bfa86…`, with the C17 option 1 child-role marker contract, the D10
moved-head re-review rule, the D19 OpenSpec 2.3+ compatibility wording
(2.3.0 tested; CI pins 2.3.0) and the D23 required-checks-only Ready gate plus
failed-required-check monitoring fix, and A5 option 2 (lifecycle primary plus
plain-text task fallback, D32 resolved) implemented and consumer mapping/local-edit
and lifecycle-block installation pending `raidenyn/agentic-development-skills`
issue #194/#195; historical `docs/superpowers/`, `docs/assets/` and obsolete
pages/stubs were removed by the 2026-12-16 owner instruction, leaving `docs/`
with current generated docs only;
Task 4.3 was then unticked (C17 already live on published main `92b4d03` via PR17;
completed under the 2026-12-16 merge-first override) and the fresh-agent
review-mechanism/marker trial gap is recorded in [cutover.md](cutover.md).
