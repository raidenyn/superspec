# Adaptive SuperSpec Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the SuperSpec schema sources in line with the Adaptive SuperSpec RFC: feasibility before commitment, work chosen by evidence, project-owned checks, no harness or host assumptions.

**Architecture:** The schema is typed Markdown under `src/`, built by `pnpm build` into `openspec/schemas/superspec/` and `docs/`. Each rule the change adds gets one owning source unit, reached by a `"required"` or `"conditional"` link, and one static test that asserts the delivered text. Nothing executable is added to the installed schema.

**Tech Stack:** Markdown sources, Node.js 26, TypeScript, `node:test`, pnpm, OpenSpec CLI.

**Spec:** `openspec/changes/adaptive-superspec/` — `design.md` (D1–D11) says how, `specs/*/spec.md` say what, `tasks.md` is the checklist this plan expands. Read the design section a task names before starting it.

## Global Constraints

- Schema and documentation text is edited only under `src/`; the files under `tests/` and `tools/`, `package.json` and `README.md` are edited where a task names them. `openspec/schemas/superspec/` and `docs/{tutorials,guides,concepts,reference,contributing}/` are build outputs: run `pnpm build`, never edit them by hand.
- Every source has exactly two frontmatter fields, `id` and `type` (`instruction | procedure | rule | reference | template | doc`).
- Allowed dependencies: instruction → procedure, rule, reference; procedure → procedure, rule, reference; rule → rule, reference; reference → reference; template → none.
- Runtime links are inline and titled `"required"` or `"conditional"`. A conditional link starts a new budget.
- Budgets: a body ≤ 500 words and < 500 lines; instruction plus template ≤ 800 words; a unit with its required tree ≤ 1,500 words and ≤ 2 required hops. Design D11 holds the measured figures, the estimate per unit and the lever to pull when a unit is over; read it before Task 2. Measure with `pnpm stats` before each commit. Every new unit except `entry-check` is linked `"conditional"`, and later tasks add text to the conditional units (`entry-recovery`, `convergence-exceptions`, `apply-executor-choice`, `revision`), never to `entry-check`, `convergence` or the apply command beyond what D11 lists. Bodies at their 500-word limit (`records`, `clear`, `ship-head-review-clear`, `verify.md`, the fork doc, the `head-review` entry): cut inside the unit before adding.
- The same sentence must not be authored twice (the check rejects duplicate prose): reuse through `{{include:<id>}}` or a link.
- Artifact graph and `version: 6` in `src/workflow.yaml` do not change.
- These terms must not remain anywhere under `src/` by the end of Task 2: `Claude Code`, `OpenCode`, `Cursor`, `conductor`, `task-run`, `run mark`, `task thread`, `agent-harness`, `phase report`, `reviewModel`, `rfc-breakdown`, `milestone-breakdown`, `superspec-reminder`, `repo-superspec-finalize`, `care-github`. The installer skill named in the installation guide stays.
- Each plan task implements the `tasks.md` group of the same number. `pnpm build && pnpm check` passes after every `tasks.md` checkbox: run it at the end of every implementing step, not only the last; write a new unit together with its incoming link (the graph rejects orphans; a rule may link only to rules and references) and keep every unit within budget as it grows. `pnpm test` passes at the end of every task, with the existing tests that asserted the old behaviour updated in that task; `pnpm check:full` at the end of Task 9. There are no suppressions.
- `tests/adaptive.test.ts` is not a fast test: `FAST_TESTS` in `tools/check-fast.ts` and `test:fast` in `package.json` stay as they are, so a test written first fails under `pnpm test` only.
- Commit after every task with the repository's convention, for example `feat(schema): add brainstorm feasibility and entry check`.

## Review Focus

Conditions the specs imply that no acceptance test A1–A16 exercises. Each has its test in the task named.

1. A session resumes at `verify` or `finalize`, not at apply, with an outcome that is no longer `ready`: it must stop. Test in Task 3 (`entry check is reached from every instruction after brainstorm`).
2. An uncleared `Head review stopped` line and a pending catch-up review coexist: the stop wins. Test in Task 3 (`entry check yields to both kinds of stop`).
3. A revision is interrupted between its records: the old PASS must not survive. Test in Task 5 (`revision establishes the FAIL before the pending line`).
4. A `plan.md` without a `Planning:` line and no opt-in row: it must not run as tasks-only. Test in Task 7 (`recovered tasks-only plan needs the opt-in`).
5. Auto-merge is already armed when the flow pushes a fix: it must be withdrawn first. Test in Task 8 (`auto-merge is withdrawn before a head change`).

---

## File Structure

| File | Action | Responsibility |
|---|---|---|
| `tests/adaptive.test.ts` | create | Helper, A1–A16 map, acceptance and Review Focus tests |
| `src/steps/brainstorm/feasibility.md` | create | Procedure `brainstorm-feasibility` |
| `src/shared/rules/owner-boundary.md` | create | Rule `owner-boundary` |
| `src/shared/rules/outcome.md` | create | Rule `brainstorm-outcome`, with recovery |
| `src/shared/procedures/entry-check.md` | create | Procedure `entry-check` |
| `src/shared/rules/project-guidance.md` | create | Rule `project-guidance` |
| `src/verification/rules/evidence.md` | create | Rule `verification-evidence` |
| `src/shipping/procedures/project-checks.md` | create | Procedure `ship-project-checks` |
| `src/shared/rules/work-decisions.md` | create | Rule `work-decisions` |
| `src/review/procedures/revision.md` | create | Procedure `revision` |
| `src/steps/plan/detailed.md`, `tasks-only.md` | create | Procedures `plan-detailed`, `plan-tasks-only` |
| `src/steps/apply/delegation-test.md` | create | Reference `delegation-test` |
| `src/steps/apply/executor-direct.md` | create | Procedure `apply-executor-direct` |
| `src/shared/procedures/entry-recovery.md` | create | Procedure `entry-recovery` |
| `src/steps/apply/executor-choice.md` | create | Procedure `apply-executor-choice` |
| `src/verification/procedures/convergence-exceptions.md` | create | Procedure `convergence-exceptions` |
| `src/review/references/claude-code.md`, `opencode.md` | delete | — |
| Existing sources | modify | As each task lists |

## Shared test helper

Task 1 creates it; every later task uses it.

```ts
// tests/adaptive.test.ts
/** Delivered body of a unit, links rebased and includes expanded, as the build renders it. */
function body(id: string): string
/** RFC acceptance test id → ids of the units that own its rules. */
export const ACCEPTANCE: Record<string, string[]>
```

`body` renders the real sources once in a `before` hook, the way `tests/review.test.ts` does: `render(analyze(load(ROOT))).bodies.get(id)` with `ROOT` the repository root (`load` reads `<root>/src`), built by `pnpm build` beforehand,, failing the test when the id is unknown. Tests assert with `assert.match(body(id), /…/)`. Where a row says a unit "reads" another, use the rendered `reads` of the delivered unit as the `readTo` helper of `tests/review.test.ts` does: it attributes links that arrive through an include to the delivered unit, which `graph.edges` does not. The regular expressions below are the contract between test and source: write the source sentence so that it matches.

---

### Task 1: Acceptance scaffolding

**Files:**
- Create: `tests/adaptive.test.ts`

**Interfaces:**
- Produces: `body(id)`, `ACCEPTANCE` with these values: A1 `owner-boundary`, A2 `brainstorm-feasibility`, A3 `brainstorm-outcome`, A4 `brainstorm-feasibility`, A5 `project-guidance`, A6 `project-guidance`, A7 `work-decisions`, A8 `delegation-test`, A9 `apply-executor-instructions` and `verify-checks`, A10 `ship-monitor` and `verification-evidence`, A11 `ship-project-checks` (two scenarios, two tests), A12 `plan-tasks-only`, A13 `reviewer`, A14 `brainstorm-outcome`, A15 `(built folder)` (two tests), A16 `verify-checks` and `verify-fallback`. Each value is a list.

- [ ] **Step 1:** Write `body` and `ACCEPTANCE`, and two tests. `A15 installed schema holds only Markdown and the manifest`: list `openspec/schemas/superspec/` recursively and assert every file ends in `.md` or is `schema.yaml`. `A15 no delivered unit runs a file of the schema folder`: no delivered body matches `/(?:run|execute|node|bash|sh)\s+`?openspec\/schemas\/superspec\//`.
- [ ] **Step 2:** Run `node --test tests/adaptive.test.ts`. Expected: 2 tests, pass.
- [ ] **Step 3:** Run `pnpm check` and `pnpm test`. Expected: both pass; `test:fast` and `FAST_TESTS` are unchanged.
- [ ] **Step 4:** Commit.

### Task 2: Harness neutrality

Design D9. Specs `harness-neutrality`, `artifact-and-head-review` (reviewer, failed reviewer, stops), `apply-reviews`.

**Files:**
- Delete: `src/review/references/claude-code.md`, `src/review/references/opencode.md`
- Modify: `src/review/rules/reviewer.md`, `src/review/references/selection.md`, `failure.md`, `records.md`, `planning-inputs.md`, `mode-criteria.md`; `src/review/procedures/round.md`, `fix.md`, `fallback.md`, `fallback-retry.md`, `check.md`, `check-resume.md`, `apply.md`, `batch.md`, `catch-up.md`, `recovery.md`, `clear.md`, `clear-result.md`; `src/steps/apply/review-prompt.md`, `review-failures.md`, `command.md` (host sentence), `executor-2a.md`, `executor-2b.md`; `src/steps/plan/instruction.md`, `src/steps/brainstorm/instruction.md`; `src/docs/reference/fork.md`, `layout.md` (its list of the deleted host references); `src/entrypoints/*.md`; `src/shipping/procedures/head-review.md`, `head-review-stop.md`; `tests/fixtures/**` and the tests that name removed terms

**Interfaces:**
- Produces: listing `Review cap: <n> for <scope> (owner instruction: "<words>")` and its withdrawal `Review cap: default for <scope> (owner instruction: "<words>")`; failed-round listing `Reviewer for <step>: <reviewer> failed (<reason>); used <session model>`.

- [ ] **Step 1: Write the failing tests**

| Test | Unit | Must match |
|---|---|---|
| `sources name no harness or host` | every file under `src/` | none of the banned terms of Global Constraints, case-sensitive |
| `A13 the reviewer comes from the owner or the session` | `reviewer` | two numbered items only; `/owner's instruction/`, `/session's own model/` |
| `the cap is an owner instruction` | `reviewer` | `/Review cap: <n> for <scope>/` and `/else 5/` |
| `a stop list names the cap in use` | `records` | `/cap in use/` and `/replacement/` |
| `a replacement stop list keeps the cap` | `clear` | `/cap in use/` |
| `fork lists the reviewer order without the mark` | `fork` | `/owner's instruction/` and `/session's model/`; not `/run mark|reviewModel/` |
| `owner values keep their parsing` | `selection` | `/all three parts/` and `/first `\/`/` and `/last `#`/`; no host name |
| `a cleared review keeps its cap` | `clear-result` | `/stop list/` before `/Review cap:/` before `/5/` |
| `the reviewer is a separate child agent` | `round`, `fix`, `fallback` | `/separate child agent/`; none matches `/subagent tool/` |
| `entry points name the caller` | `reviewer-selection`, `breakdown-review`, `ship-resume-entry` | `/the caller/`; `head-review-entry` names no caller at all |

- [ ] **Step 2:** Run the file. Expected: every new test fails.
- [ ] **Step 3:** Rewrite `reviewer.md` and `selection.md` (design D9); delete the two host references and every link to them.
- [ ] **Step 4:** Replace the host-tool wording in the review procedures and references; remove the host sentence of `command.md` and the host names of `executor-2a.md` and `executor-2b.md`; add the cap to the stop list, to the replacement list of `clear.md` and the three-step source order to `clear-result.md`.
- [ ] **Step 5:** Remove the remaining banned terms: reports go "to the owner", callers become "the caller", the head-review entry drops its sentence naming callers, the brainstorm instruction loses its `task thread` phrase, `fork.md` gives the reviewer order without the run mark. Run the banned-terms test until it passes for the whole list of Global Constraints.
- [ ] **Step 6:** Update fixtures and the assertions in `tests/review.test.ts`, `tests/routing.test.ts`, `tests/shipping.test.ts`, `tests/verification.test.ts`, `tests/fixture.test.ts`, `tests/docs.test.ts`.
- [ ] **Step 7:** `pnpm build && pnpm check`, then `pnpm test`. Expected: pass; no orphan output for the deleted units.
- [ ] **Step 8:** Commit.

### Task 3: Brainstorm feasibility, owner boundary, outcome, entry check

Design D1–D3, D11. Spec `brainstorm-feasibility`.

**Files:**
- Create: `src/steps/brainstorm/feasibility.md`, `src/shared/rules/owner-boundary.md`, `src/shared/rules/outcome.md`, `src/shared/procedures/entry-check.md`, `src/shared/procedures/entry-recovery.md`, `src/steps/plan/detailed.md`, `src/steps/apply/executor-choice.md`
- Modify: `src/steps/brainstorm/instruction.md`, `src/steps/brainstorm/template.md`, `src/steps/plan/instruction.md`, `src/shared/procedures/step-entry.md`, `src/entrypoints/ship-resume.md`, `src/entrypoints/head-review.md`, `src/steps/finalize/instruction.md`, `src/steps/finalize/template.md`, `src/shipping/procedures/resume.md`
- Test: `tests/adaptive.test.ts`; update `tests/planning.test.ts` where it pins the removed brainstorm sentences and headings, the `writing-plans` block and the step-entry text

**Interfaces:**
- Produces: the `## Outcome` section with the lines `Outcome: ready | awaiting-owner | research | blocked`, `Authority:`, `Assumptions:`, `Constraints:`; template sections in the order `Design Summary`, `Outcome`, `Approach and alternatives`, `Key Decisions`, `Work decisions`, `Review mode`, `Decided without you`, `Open Questions`. The `Review mode` comment keeps its five criterion lines until Task 5.

- [ ] **Step 1: Write the failing tests**

| Test | Unit | Must match |
|---|---|---|
| `A1 obvious permitted reuse proceeds silently` | `owner-boundary` | `/[Pp]roceed without a prompt/` and `/record the policy basis/` |
| `A1 no alternatives quota` | `brainstorm.md` | does not match `/2-3 alternatives/`; `brainstorm-feasibility` matches `/only when a material trade-off exists/` |
| `A2 disproved assumption is settled in brainstorm` | `brainstorm-feasibility` | `/before proceeding/` and `/approach, scope, dependencies, acceptance criteria or essential ordering/` |
| `A3 research outcome names its return point` | `brainstorm-outcome` | `/hypothesis, the decisive experiment, the exit criterion and the return point/` |
| `A4 an owner answer reopens investigation` | `brainstorm-feasibility` | `/owner answer introduces another material assumption/` |
| `A14 agent-written text is not approval` | `brainstorm-outcome` | `/written by the implementing agent cannot establish owner approval/` |
| `owner boundary lists six situations` | `owner-boundary` | six table rows; `/one decision question/`, `/unique source/` |
| `entry check is reached from every instruction after brainstorm` | each of `proposal-instruction`, `design-instruction`, `specs-instruction`, `tasks-instruction`, `plan-instruction`, `apply-instruction`, `apply-command`, `verify-instruction`, `finalize-instruction`, `apply-completed`, `ship-resume-entry`, `head-review-entry` | the delivered unit reads `entry-check` as `required` (rendered `reads`, not `graph.edges`) |
| `entry check yields to both kinds of stop` | `entry-check` | `/Stopped:/` and `/Head review stopped/` both before the first occurrence of `/Outcome/` |
| `entry check carries only the triggers` | `entry-check` | at most 60 words; a `conditional` edge to `entry-recovery`; `/apply/` and `/resum/` |
| `the fuller check requires a basis that still holds` | `entry-recovery` | `/still holds/` and `/re-read/`; `conditional` edges to `brainstorm-outcome`, `review-guard` and the head-stopped procedure |
| `outcome comes before pending work` | `entry-recovery` | `/Outcome/` before `/Revision: pending/`; `/nothing is rewritten/` |
| `a non-ready outcome is rechecked first` | `entry-recovery` | `/now present/` and `/return to brainstorm/` |
| `an owner entry with quoted words is the approval record` | `brainstorm-outcome` | `/Key Decisions/`, `/quoted/` and `/without an owner message/` |
| `entry check sends pending work to the guard` | `entry-check` | `/Revision: pending/` and `/Catch-up review: pending/` |
| `writing-plans moved to the detailed procedure` | `plan-detailed` | `/superpowers:writing-plans/`; `plan-instruction` body does not match it and has a `conditional` edge to `plan-detailed` |

- [ ] **Step 2:** Run `node --test tests/adaptive.test.ts`. Expected: every new test fails with an unknown unit id or a missing match.
- [ ] **Step 3 (3.2):** Write `feasibility.md`, `owner-boundary.md` and `outcome.md` from design D2–D3 and the spec requirements, and in the same edit rewrite the brainstorm instruction so it links all three `"conditional"` (design D2). Keep the instruction's Review mode paragraph and its closing sentence. The outcome rule holds its recovery text and the default approval record itself; it links no procedure.
- [ ] **Step 4 (3.3):** Rewrite the brainstorm template (design D2); update the heading assertions in `tests/planning.test.ts`.
- [ ] **Step 5 (3.4):** Make room (design D11). Move the `superpowers:writing-plans` block of the plan instruction, unchanged, to `detailed.md` (`plan-detailed`) and link it `"conditional"` from where the block stood; move the matching assertions of `tests/planning.test.ts`. Delete the "Borrowing" paragraph of the finalize instruction (the fork doc already records the commit) and update the assertions of `tests/shipping.test.ts` about it; merge the identical `pr-created` and `pr-updated` "Next step" lines of `finalize.md`, tighten its header note. Change the `ship-draft` link in `src/shipping/procedures/resume.md` step 7 to `"conditional"` and update the assertion about the required draft link. Pay for the apply command too: move its executor step, unchanged, to `src/steps/apply/executor-choice.md` (`apply-executor-choice`), followed from the command by one `"conditional"` link, and shorten the command's "Review guard:" sentence to about 15 words; update the tests that pin the moved text.
- [ ] **Step 6 (3.5):** Write `entry-check.md` (the triggers only, design D3 "Two units") and `entry-recovery.md` (the rest of D3), the first linking the second `"conditional"`, and in the same edit add to `step-entry.md`, after the stop check sentence, one sentence that follows `entry-check` `"required"`, and the same link sentence to both entry points; in `head-review.md` it takes the place of the sentence that named callers, removed in Task 2. `entry-recovery` links `"conditional"` to `outcome.md`, `review/procedures/guard.md` and `shipping/procedures/head-stopped.md`.
- [ ] **Step 7:** Run `pnpm build && pnpm check`, then `pnpm test`. Expected: pass; budgets for `finalize`, `head-review-entry`, `plan`, `verify`, `apply-command` within limits.
- [ ] **Step 8:** Commit.

### Task 4: Project guidance

Design D1, D6. Spec `project-guidance` (first two requirements).

**Files:**
- Create: `src/shared/rules/project-guidance.md`
- Modify: `src/steps/brainstorm/feasibility.md`, `src/steps/design/instruction.md`, `src/steps/tasks/instruction.md`, `src/steps/tasks/template.md`, `src/steps/plan/instruction.md`, `src/steps/apply/command.md`, `src/review/references/planning-inputs.md`
- Test: `tests/adaptive.test.ts`; update `tests/planning.test.ts` where it pins the tasks instruction

- [ ] **Step 1: Write the failing tests**

| Test | Unit | Must match |
|---|---|---|
| `A5 constraints cover files that do not exist yet` | `project-guidance` | `/files that do not exist yet/` |
| `A6 expanded scope is reassessed before the edit` | `project-guidance` | `/scope expands/` and `/before any affected edit/` |
| `A6 implementation stops for a grown scope` | `apply-command` | an edge to `project-guidance`; `/scope/` and `/return to brainstorm/` |
| `planning review asks about feasibility and constraints` | `planning-inputs` | `/feasible on the evidence recorded/` and `/respect the constraints recorded/` |
| `a design-determining task is rejected` | `planning-inputs` | `/determine the design/` and `/critical/` |
| `tasks state a verifiable outcome` | `tasks-instruction` | `/independently verifiable outcome/` |

- [ ] **Step 2:** Run the file. Expected: the six tests fail.
- [ ] **Step 3:** Write `project-guidance` as a six-row table (brainstorm, design and planning, implementation, task completion, change completion, finalization), each row from the requirements of the `project-guidance` spec and design D8. In the same edit link it `"conditional"` from the feasibility procedure, the three instructions and the apply command, whose sentence says: when the scope grows during implementation, stop the task and return to brainstorm for that decision before any affected edit.
- [ ] **Step 4:** Extend the Inputs question in `planning-inputs.md` by at most 25 words net; add the outcome sentence to the tasks instruction and a verifiable-outcome hint to the template comments.
- [ ] **Step 5:** `pnpm build && pnpm check`, then `pnpm test`. Expected: pass.
- [ ] **Step 6:** Commit.

### Task 5: Decision records, review mode, revision

Design D4, D5. Specs `adaptive-work-decisions` (first requirement), `review-mode-selection`.

**Files:**
- Create: `src/shared/rules/work-decisions.md`, `src/review/procedures/revision.md`, `src/steps/apply/delegation-test.md`
- Modify: `src/review/references/mode-criteria.md`, `src/review/rules/mode.md`, `src/review/procedures/recheck.md`, `src/review/procedures/guard.md`, `src/review/procedures/planning.md`, `src/review/references/records.md`, `src/steps/brainstorm/template.md`, `src/steps/brainstorm/instruction.md`, `src/steps/tasks/instruction.md`, `src/steps/plan/instruction.md`, `src/shared/rules/outcome.md`, `src/shipping/procedures/resume.md`, `src/shared/procedures/entry-recovery.md`
- Test: `tests/adaptive.test.ts`; update `tests/review.test.ts`, `tests/planning.test.ts`, `tests/routing.test.ts`, `tests/shipping.test.ts`

**Interfaces:**
- Produces: the lines `Design: inline | detailed — <reason>`, `Planning: tasks-only | detailed — <reason>`, `Execution: direct | delegated — <reason>`; criterion names `Downstream cost`, `Reversible`, `No staged review required`; `Source: owner (input)`; the lines `Revision: pending <artifacts> (<reason>)` and `Revision: <artifacts> after <review> (<reason>)`, ending with `, receipt iteration <n>` when a receipt exists.

- [ ] **Step 1: Write the failing tests**

| Test | Unit | Must match |
|---|---|---|
| `three work decisions carry a reason` | `work-decisions` | the three lines above, literally |
| `an unset decision is pending` | `work-decisions` | `/missing or malformed line is pending/` |
| `tasks-only planning needs the opt-in row` | `work-decisions` | `/Planning depth of a change/` and `/Tasks-only planning allowed/` and `/Without the row/` |
| `each decision has its caller` | graph and bodies | `conditional` edges to `work-decisions` from `brainstorm-instruction`, `tasks-instruction` and `plan-instruction`; `work-decisions` matches `/Design is decided at the end of brainstorm/`; `tasks-instruction` matches `/Design/` and `/Planning/` after its checklist sentence; `plan-instruction` matches `/Execution/` |
| `A7 an unsettled interface stays direct` | `work-decisions` | `/in every other case `direct`/`; `delegation-test` matches `/stable contract/` |
| `A8 delegation needs all five conditions` | `delegation-test` | five list items; `/designated integrator/`, `/final combined check/`, `/concrete gain/` |
| `availability alone does not delegate` | `delegation-test` | `/alone/` |
| `the plan step reaches the delegation test` | graph | a `conditional` edge from `work-decisions` to `delegation-test` |
| `review mode has three criteria` | `mode-criteria` | `/Downstream cost/`, `/Reversible/`, `/No staged review required/`; not `/8 or fewer/`, not `/2 or fewer capabilities/` |
| `batch entry is valid with three holds` | `mode` | `/all three criterion lines read `holds`/` and `/Revision: pending/` |
| `owner source is the change input` | `mode-criteria` | `/owner \(input\)/`, not `/task file/` |
| `re-check runs once more before apply` | `review-guard` and `recheck` | the guard matches `/no task is ticked/`; `recheck` matches `/holds \(apply\)/` |
| `a revision before the first receipt keeps the ticks` | `revision` | `/keeps the existing ticks/`, `/unticked/` and `/no receipt/` |
| `the tasks step can start a revision` | graph | a `conditional` edge from `tasks-instruction` to `revision`; `revision` to the catch-up procedure is `conditional` |
| `guard finishes a revision first` | `review-guard` | the item containing `/Revision: pending/` precedes the item containing `/Finish an interrupted switch/` |
| `revision establishes the FAIL before the pending line` | `revision` | index of `/revision pending: <artifacts> \(<reason>\)/` is lower than index of `/Revision: pending <artifacts> \(<reason>\)/` |
| `revision enters no step` | `revision` | `/no step entry, review guard or planning review/` |
| `a listed revision is not reopened` | `revision` | `/Revision: <artifacts> after <review> \(<reason>\)/`, `/, receipt iteration <n>/` and `/same reason and the receipt's current iteration/` |
| `an escalation is a revision only after a review` | `revision` | `/whose review has a result/` |
| `an unreviewed artifact is rewritten only under a review still owed` | `entry-recovery` | `/no review result/`, `/Outcome/`, `/Key Decisions/` and `/Work decisions/`; `/Batched review not yet recorded/`; `/no `Revision: pending` line/` |
| `no review is dispatched during a revision` | `planning-review` | `/Revision: pending/` |
| `ship gate needs no pending planning work` | `ship-resume` | step 1 matches `/no pending/` |
| `after finalize nothing is revised in place` | `entry-recovery` | `/finalize\.md/` and `/returns? the pull request to draft/`; `/follow-up/` |

- [ ] **Step 2:** Run the file. Expected: every new test fails.
- [ ] **Step 3 (5.2):** Write `work-decisions.md` (design D4, all five paragraphs) and in the same edit link it `"conditional"` from its callers, each with its decision stated in the rule: the brainstorm instruction decides Design at the end of brainstorm, the tasks instruction reassesses Design and decides Planning after the checklist is written, the plan instruction decides Execution at its end. Write `delegation-test.md` (the five conditions, the split table of deliverable, inputs, write scope, check) in the same edit, linked `"conditional"` from the rule.
- [ ] **Step 4:** Replace the criteria and rename the owner source; update `mode.md`, `recheck.md`, `records.md` and the template's Review mode comment to three lines.
- [ ] **Step 5 (5.4–5.6):** Write `revision.md` (design D5: "Revision after a review" and "After the first receipt, before the ship flow"; the step 3 listing carries the receipt iteration; raising Design or Planning is a revision only for artifacts whose review has a result) and in the same edit link it `"conditional"` from the guard's new one-line first item, from `entry-recovery` and from the tasks instruction (a rule cannot link to a procedure, so the outcome and work-decisions rules only state the decision); `revision` links the catch-up procedure `"conditional"`. It also holds the case after a task is ticked and before `apply.md` exists (ticks kept, affected tasks unticked, new work unticked, no receipt before every box is ticked). Add to `entry-recovery` and the outcome rule's recovery the rule for an affected artifact with no review result: no `Revision: pending` line, no catch-up review, rewritten by its step's writing part once the outcome is `ready` again and before any further artifact or review; the rule applies only when a named review will still cover the artifact (the Batched review not yet recorded, a `Catch-up review: pending`, the own review of the step now running), and every other case is a revision; on resume `entry-recovery` compares each existing artifact without a review result with the Outcome section, the Key Decisions and the Work decisions lines and has a contradicting one rewritten before any other planning work. `entry-check` does not grow. Update the guard's Re-check item (once more at the start of apply, before the first task, recorded as `Re-check: holds (apply)` or as a switch) and `planning.md`; the guard grows by about 25 words in all. The guard keeps its other items and their order.
- [ ] **Step 6:** Add the Gate condition to `resume.md` step 1 at net zero words, and the "after the ship flow has started" rule, with the `awaiting-owner` record it writes and the owner entry that returns the outcome to `ready`, to `entry-recovery.md`.
- [ ] **Step 7:** Update the existing tests that assert the five criteria, the four guard items, the old Gate and `owner (task file)`.
- [ ] **Step 8:** Pay for the guard's growth in `plan` (design D11): shorten the plan instruction's guard sentence to about 15 words and trim its hand-off paragraph; update the tests that pin them. `pnpm build && pnpm check`, then `pnpm test`. Expected: pass; `plan` and `apply-command` ≤ 1,500 words.
- [ ] **Step 9:** Commit.

### Task 6: Inline design and tasks-only plan

Design D6, D11. Spec `adaptive-work-decisions` (Design depth, Planning depth).

**Files:**
- Create: `src/steps/plan/tasks-only.md`
- Modify: `src/steps/design/instruction.md`, `src/steps/plan/instruction.md`, `src/steps/plan/template.md`, `src/workflow.yaml`
- Test: `tests/adaptive.test.ts`; update `tests/planning.test.ts` where it pins the plan template, the design instruction and the workflow descriptions

**Interfaces:**
- Consumes: the Work decisions lines and their callers of Task 5; `plan-detailed` of Task 3.
- Produces: `plan.md` first line `Planning: tasks-only` or `Planning: detailed`.

- [ ] **Step 1: Write the failing tests**

| Test | Unit | Must match |
|---|---|---|
| `A12 a tasks-only plan still exists for the guard` | `plan-tasks-only` | `/Planning: tasks-only/` and `/tasks\.md/` and not `/writing-plans/` |
| `the plan step reviews in both depths` | `plan-instruction` | links to `plan-detailed` and `plan-tasks-only` are `conditional`; the planning review link stays `required` |
| `design branches on the Design line` | `design-instruction` | `/inline/` and `/detailed/` and `/brainstorm\.md/` |
| `a detailed plan explains dependencies and intermediate states` | `plan-detailed` | `/dependenc/` and `/intermediate state/` |
| `the plan template opens with the depth` | `plan.md` | first line matches `/^Planning: tasks-only \| detailed/`; no executor skill named |
| `workflow keeps graph and version` | `src/workflow.yaml` | `version: 6`; the `plan` description does not match `/Micro-task/` |

- [ ] **Step 2:** Run the file. Expected: the six tests fail.
- [ ] **Step 3:** Add to `plan-detailed` the obligation that a detailed plan explains the dependencies between tasks and every intermediate state. Write `tasks-only.md` (design D6) and in the same edit make the plan instruction branch on the `Planning:` line between it and `plan-detailed`, both `"conditional"`; keep the guard, the planning review, the Execution decision and the hand-off sentence.
- [ ] **Step 4:** Update the design instruction (a pending `Design:` line is decided there by the work-decisions rule before it branches), the plan template (first line, no executor named) and the two descriptions in `workflow.yaml`.
- [ ] **Step 5:** `pnpm build && pnpm check`, then `pnpm test`. Expected: pass; `plan` ≤ 1,500 words.
- [ ] **Step 6:** Commit.

### Task 7: Direct execution and the delegation test

Design D4, D7. Specs `adaptive-work-decisions` (Execution, executor), `apply-reviews`.

**Files:**
- Create: `src/steps/apply/executor-direct.md`
- Modify: `src/steps/apply/executor-choice.md`
- Modify: `src/steps/apply/command.md`, `src/steps/apply/executor-2b.md`, `src/steps/apply/review-branch.md`, `src/steps/apply/review-failures.md`, `src/steps/apply/template.md`, `src/review/procedures/apply.md`
- Test: `tests/adaptive.test.ts`; update `tests/routing.test.ts` and `tests/review.test.ts` where they pin the executor choice

**Interfaces:**
- Produces: receipt field `**Executor**: `direct` | `executing-plans` | `subagent-driven-development``.

- [ ] **Step 1: Write the failing tests**

| Test | Unit | Must match |
|---|---|---|
| `the command follows the executor choice` | graph | a `conditional` edge from `apply-command` to `apply-executor-choice`, and from that to `delegation-test`; the command body names no executor skill |
| `the command picks from the recorded decisions` | `apply-executor-choice` | links to `apply-executor-direct`, `apply-executor-2a`, `apply-executor-2b` are `conditional`; body does not match `/always use 2a/` |
| `recovered tasks-only plan needs the opt-in` | `apply-executor-choice` | `/opt-in/` and a `conditional` edge to `revision` |
| `recorded depth is reconciled with its artifact` | `apply-executor-choice` | `/reconcile/` and `/unfinished revision/` |
| `execution is recomputed before dispatch` | `apply-executor-choice` | `/until the first receipt/` |
| `direct executor is test-first and reviewed` | `apply-executor-direct` | `/superpowers:test-driven-development/`, a `required` edge to `apply-review` and a `required` edge to `apply-executor-instructions` |
| `unavailable skill falls back and is listed` | `apply-executor-choice` | `/Decided without you/` |
| `a failed apply review stops every executor` | `apply-review-failures` | `/direct/`; not `/both executors/` |
| `receipt records the direct executor` | `apply.md` | `/`direct` \| `executing-plans` \| `subagent-driven-development`/` |

- [ ] **Step 2:** Run the file. Expected: every new test fails.
- [ ] **Step 3 (7.2):** Write `executor-direct.md`, which reads `apply-executor-instructions` by a `"required"` link as 2a and 2b do, and in the same edit rewrite `executor-choice.md` (created in Task 3 with the old executor step) as design D7's table, with the Execution recompute, the pending-line rule, the reconciliation of recorded depth and the unavailable-skill fallbacks, which replace the manual fallback. The choice links the three executors, the delegation test of Task 5 and `revision`, all `"conditional"`.
- [ ] **Step 4 (7.3):** Name the direct executor wherever 2b is the model: `review-branch.md`, `review-failures.md`, `apply.md` (procedure), `executor-2b.md`; add `direct` to the receipt template.
- [ ] **Step 5:** Update the executor assertions of the existing tests, those of `tests/verification.test.ts` about executor selection and the manual fallback included.
- [ ] **Step 6:** `pnpm build && pnpm check`, then `pnpm test`. Expected: pass; `apply-command` ≤ 1,500 words.
- [ ] **Step 7:** Commit.

### Task 8: Verification evidence

Design D8, D11. Specs `project-guidance` (last two requirements), `verify-receipt`, `artifact-and-head-review` (ready gate, monitoring, auto-merge), `shared-schema-rules` (apply completion).

**Files:**
- Create: `src/verification/rules/evidence.md`, `src/shipping/procedures/project-checks.md`, `src/verification/procedures/convergence-exceptions.md`
- Modify: `src/steps/apply/executor-instructions.md`, `src/verification/procedures/checks.md`, `src/verification/procedures/convergence.md`, `src/steps/verify/instruction.md`, `src/steps/verify/template.md`, `src/entrypoints/apply-completed.md`, `src/verification/procedures/verify-fallback.md`, `src/steps/apply/command.md`, `src/steps/apply/executor-direct.md`, `src/shipping/procedures/monitor.md`, `monitor-fixes.md`, `moved-head.md`, `resume.md`, `README.md` and the doc sources that say "five checks"
- Test: `tests/adaptive.test.ts`; update `tests/verification.test.ts`, `tests/shipping.test.ts` and `tests/docs.test.ts` where they pin "five checks", the freshness rule, the Ready gate, the auto-merge step and "reported, not fixed"

**Interfaces:**
- Produces: the tick reference `(evidence: <check or test> at <short commit>)`; the verify line `Missing prerequisite: <what> — <recovery action>`; the verify reason `revision pending: <artifacts> (<reason>)` (written by the revision procedure of Task 5); the listings `Project check: <name> passed at <head sha>` and `Auto-merge not armed: <check> is not enforced by the base branch`.

- [ ] **Step 1: Write the failing tests**

| Test | Unit | Must match |
|---|---|---|
| `A9 a box is ticked only with evidence` | `apply-executor-instructions` | `/\(evidence: <check or test> at <short commit>\)/` and `/leaves? the box open/` |
| `A9 check 2 requires the reference` | `verify-checks` | `/carries its evidence reference/` |
| `A16 verify runs the project's required checks` | `verify-checks` | `/6\. \*\*Project checks\*\*/` and `/failed, is absent or was produced for another tree/` |
| `verify has six checks` | `verify-instruction` | `/all six checks/`, not `/five/` |
| `A16 the manual fallback runs six checks` | `verify-fallback` | `/six/`, `/Project checks/`, not `/five/` |
| `checks 1 to 5 are fresh, check 6 may cite` | `verify-instruction` | `/[Cc]hecks 1 to 5/` and `/after that record/`; `/[Cc]heck 6/` and `/before the record/` |
| `the evidence rule has its callers` | graph | `conditional` edges to `verification-evidence` from `verify-checks`, `apply-command` and `apply-executor-direct` |
| `an unverified required check is not a warning` | `verify-instruction` | `/PASS_WITH_WARNINGS/` followed in the same sentence by `/not required/` |
| `missing prerequisite waits` | `convergence-exceptions` | `/Missing prerequisite:/` and `/no new receipt/`; `convergence` has a `conditional` edge to it |
| `an artifact-level fix follows the revision procedure` | graph | a `conditional` edge from `convergence-exceptions` to `revision`; `convergence` no longer matches `/fix the artifact/` without that route |
| `apply-completed keeps one receipt per failed verify` | `apply-completed` | `/exactly once/` and `/Missing prerequisite:/` and `/revision pending:/` |
| `verify leaves a revision FAIL alone` | `verify-instruction` | `/revision pending:/` and `/overwrites? nothing/` |
| `the verify template agrees with the decision rules` | `verify.md` | `/required/` near `/FAIL/`; `/Missing prerequisite:/`; not a rule that lets an unverified required check pass with warnings |
| `a revision outranks a missing prerequisite` | `apply-completed` | `/both/` and `/revision state applies/` |
| `check 6 may cite a result for the same tree` | `verify-checks` | `/current, trustworthy result for (?:that|the) same tree/` |
| `A10 a non-required failure is listed, not raised` | `ship-monitor` | `/listed/`, not `/reported, not fixed/`; `verification-evidence` matches `/not sent to the owner as warnings/` |
| `A11 the ready gate is keyed by the head commit` | `ship-project-checks` | `/head commit/` and `/result for another commit does not count/` and `/read again/` |
| `gate listings are not committed` | `ship-project-checks` | `/pull request body/` and `/no commit/` |
| `auto-merge needs every required check enforced` | `ship-project-checks` | `/Auto-merge not armed: <check> is not enforced by the base branch/` |
| `auto-merge is withdrawn before a head change` | `ship-project-checks` | `/--disable-auto/` and `/gh pr ready <n> --undo/` |
| `auto-merge is not armed unconditionally` | `ship-resume` | the auto-merge step matches `/enforces every/` and `/Auto-merge not armed:/` |
| `every head change withdraws auto-merge first` | `ship-monitor`, `ship-monitor-fixes`, `moved-head` | each matches `/withdraw/` before its first `/push/` or has an edge to `ship-project-checks` |
| `A11 a changed head needs the checks again` | `ship-project-checks` | `/new head/` and `/earlier pass does not count/` |

- [ ] **Step 2:** Run the file. Expected: every new test fails.
- [ ] **Step 3:** Write `evidence.md` from the spec requirement "Progress needs evidence, not silence" and in the same edit link it from `checks.md`, the apply command and `executor-direct.md`. `executor-instructions.md` is a reference and cannot link to a rule: its text is written in place.
- [ ] **Step 4:** Update the executor instructions, the checks procedure (check 2, new check 6), the manual fallback `verify-fallback.md` (six checks), the verify instruction (six checks; results read after the record for checks 1 to 5; for check 6 a current, trustworthy result for the same tree, one produced before the record included) and the template, whose Overall Decision rules and convergence reminder are brought in line (a failed or unverified required project check is FAIL; the reminder carries the `Missing prerequisite:` and `revision pending:` exceptions or points to convergence); change "five checks" in the README and the doc sources. In the template add section `## 6. Project Checks` with a table `Check | Required by | Result | Source`, and shorten sections 1–5 so the body stays ≤ 500 words and the pair ≤ 800. In the executor instructions also reword the lines that assume a detailed plan so they cover the direct executor working from `tasks.md`. Pay for the verify instruction's additions by cutting its sentence that begins "The loop is in the top-level apply command".
- [ ] **Step 5:** Write `convergence-exceptions.md` (missing prerequisite, pending revision, the revision state winning when both lines are present, the artifact-level fix of a reviewed artifact following `revision` by a `"conditional"` link) and in the same edit link it `"conditional"` from `convergence.md`, which itself gains only that link, the untick rule for a traced failure and one receipt per failed verify. Update `apply-completed.md` state 4.
- [ ] **Step 6:** Write `project-checks.md` (design D8 "Ready gate", all five bullets). In `monitor.md` replace words in the Ready gate and Auto-merge rules with one `"conditional"` link to it and reword the non-required failure clause, net zero words; reword `monitor-fixes.md` the same way. Then make every place that arms auto-merge or changes the flow head follow D8: the auto-merge step of `resume.md` arms it only when the base branch enforces every documented required check and otherwise lists `Auto-merge not armed:`, also when the base branch enforces nothing; `monitor.md`, `monitor-fixes.md` and `moved-head.md` withdraw it before a fix, a base merge or a push.
- [ ] **Step 7:** Update the existing assertions listed under Test. `pnpm build && pnpm check`, then `pnpm test`. Expected: pass; `finalize` and `apply-command` ≤ 1,500 words, `finalize` ≤ 2 hops.
- [ ] **Step 8:** Commit.

### Task 9: Docs

**Files:**
- Modify: `src/docs/concepts/workflow.md`, `src/docs/concepts/flow.md`, `src/docs/reference/fork.md`, `src/docs/reference/layout.md`, `src/docs/guides/installation.md`, `src/docs/tutorials/first-change.md`, `README.md`
- Test: `tests/docs.test.ts`, `tests/adaptive.test.ts`

- [ ] **Step 1: Write the failing tests**

| Test | Unit | Must match |
|---|---|---|
| `every acceptance id has a test` | `tests/adaptive.test.ts` source | for each key of `ACCEPTANCE`, a test title starting with that id followed by a space (`A1` must not match `A10`) |
| `layout locates the adaptive units` | `layout` | the file names `entry-check.md`, `entry-recovery.md`, `outcome.md`, `feasibility.md`, `owner-boundary.md`, `project-guidance.md`, `evidence.md`, `work-decisions.md`, `revision.md`, `project-checks.md`, `delegation-test.md`, `executor-choice.md`, `convergence-exceptions.md` |
| `workflow describes the outcome and the decisions` | `workflow` | `/ready/`, `/six checks/`, `/tasks-only/`; not `/five checks/` |
| `installation names the opt-in row and branch protection` | `installation` | `/\| Planning depth of a change \| Tasks-only planning allowed \|/` and `/branch protection/` |

- [ ] **Step 2:** Run both files. Expected: the three doc tests fail; `every acceptance id has a test` passes at once, since Tasks 1–8 wrote the tests, and stays as a guard.
- [ ] **Step 3:** Update the six doc sources within 500 words each (`workflow` and `fork` are at the limit: cut before adding; `fork` already holds the reviewer order and the borrowed commit from earlier tasks) and the README's Workflow section.
- [ ] **Step 4:** Run `pnpm build && pnpm check:full`. Expected: pass, including the full test suite and OpenSpec CLI validation.
- [ ] **Step 5:** Commit.
