# adaptive-work-decisions Specification

## Purpose

How Superspec decides design depth, planning depth and execution for a change, records each decision with its reason, and picks the apply executor from them.

## Requirements

### Requirement: Three work decisions are recorded with a reason
`brainstorm.md` SHALL hold a `## Work decisions` section with the lines `Design: inline | detailed — <reason>`, `Planning: tasks-only | detailed — <reason>` and `Execution: direct | delegated — <reason>`. Each line SHALL carry one sentence of reason, for a default as for an escalation. The delivered work decisions rule SHALL own the values, when each is due and the conditions below. The planning review decision SHALL stay in the Review mode entry. The agent SHALL decide each line by its rule and SHALL NOT choose among named profiles or combinations. A missing or malformed line SHALL mean pending: the step where it is due SHALL decide it, and the apply command SHALL decide any line still pending before dispatch. For a pending Planning line the apply command SHALL read the form of `plan.md` (its first line, or, when that is missing, micro-steps meaning `detailed` and their absence a tasks-only plan); it SHALL accept a tasks-only form only when the opt-in row is present and readable at that moment and the Planning condition holds, and SHALL otherwise record `detailed` and have `plan.md` rewritten as a revision before any executor starts. Raising Design or Planning after its artifact exists SHALL follow the revision rule of the review mode specification. Before any dispatch the apply command SHALL also reconcile the recorded Design and Planning values with their artifacts: a recorded `detailed` whose `design.md` is still inline or whose `plan.md` is still a tasks-only plan SHALL be an unfinished revision, completed by the revision procedure before an executor starts. Existing owner instructions and mandatory reviews SHALL apply whatever the lines say.

#### Scenario: Routine change
- **WHEN** a change reuses an established pattern, needs no ordering constraint, the opt-in is present and its tasks share one write scope
- **THEN** the section reads `Design: inline`, `Planning: tasks-only` and `Execution: direct`, each with a reason

#### Scenario: Recovered tasks-only plan without the opt-in
- **WHEN** the apply command finds no `Planning:` line, a `plan.md` without micro-steps and no opt-in row in the decision policy
- **THEN** it records `Planning: detailed` and `plan.md` is rewritten with `superpowers:writing-plans` and reviewed before any executor starts

#### Scenario: Recorded detailed, artifact still lower
- **WHEN** the session ended after `Planning: detailed` was recorded and before `plan.md` was rewritten, and the apply command starts
- **THEN** it finds the tasks-only `plan.md`, completes the revision and its review, and only then starts `superpowers:executing-plans` or the delegated executor

#### Scenario: Pending line at apply
- **WHEN** the apply command finds no `Execution:` line
- **THEN** it decides and records the line before starting an executor

### Requirement: Design depth
Design SHALL be decided at the end of brainstorm and again at `tasks` once the specs exist. It SHALL be `detailed` when two competent implementers could satisfy the text and still make materially incompatible decisions, and `inline` otherwise; it SHALL NOT be lowered. `design.md` SHALL always be written. In `inline` it SHALL keep the template headings, point to the approved decisions in `brainstorm.md` and name the applicable constraints, without repeating the approved design. In `detailed` it SHALL add the missing contract, interaction or trade-off.

#### Scenario: Inline design
- **WHEN** Design is `inline`
- **THEN** `design.md` exists, refers to `brainstorm.md` for the decisions and lists the constraints

#### Scenario: Recheck after specs
- **WHEN** the specs show two components need an interface that neither the specs nor `brainstorm.md` fixes
- **THEN** Design becomes `detailed` with that reason and `design.md` defines the interface

### Requirement: Planning depth and the opt-in
Planning SHALL be decided at `tasks` after `tasks.md` is written. It SHALL be `tasks-only` only when `openspec/decision-policy.md` has the opt-in row and correctness depends on no ordering constraint, intermediate state or hand-off that the checklist cannot express; otherwise it SHALL be `detailed`. The opt-in row SHALL be a row of the policy table whose Situation is `Planning depth of a change` and whose Action is `Tasks-only planning allowed`; the installation guide SHALL give it in that form. Without that row or without a readable policy, Planning SHALL be `detailed`. It SHALL NOT be lowered. No new configuration file SHALL carry the opt-in. `plan.md` SHALL always be written and SHALL begin with `Planning: tasks-only` or `Planning: detailed`. A tasks-only `plan.md` SHALL hold the goal, a pointer to `tasks.md` as the execution order, the applicable project checks and the recorded constraints, and SHALL be written without `superpowers:writing-plans`. A detailed `plan.md` SHALL be written with `superpowers:writing-plans` and SHALL explain dependencies and intermediate states. The planning review of the `plan` step SHALL run in both.

#### Scenario: Opt-in row present
- **WHEN** the decision policy holds the row `| Planning depth of a change | Tasks-only planning allowed |` and the checklist expresses the whole order of work
- **THEN** Planning is `tasks-only`

#### Scenario: No opt-in
- **WHEN** the decision policy has no row allowing tasks-only planning
- **THEN** Planning is `detailed` and `superpowers:writing-plans` writes `plan.md`

#### Scenario: A12 tasks-only run interrupted before the Batched review
- **WHEN** a tasks-only change in `batch` mode is interrupted after `plan.md` is written and before the Batched review
- **THEN** the review guard of the next session finds `plan.md`, runs the Batched review once and records it

#### Scenario: Ordering constraint
- **WHEN** the opt-in is present and a migration must run between two tasks in a fixed intermediate state
- **THEN** Planning is `detailed` with that reason

### Requirement: Execution and the delegation test
Execution SHALL be decided at the end of `plan` and recomputed by the apply command before every dispatch until the first receipt exists. It SHALL be `delegated` only when Planning is `detailed` and the proposed split passes the delegation test; in every other case it SHALL be `direct`. It MAY go from `delegated` to `direct` when the split no longer passes. A change of execution alone SHALL NOT ask the owner. No detailed plan SHALL be written only to enable delegation. The delivered delegation test SHALL require all of:
- the agent can name separate deliverables and their acceptance checks;
- each worker can start from a stable contract without waiting for another worker to decide it;
- write scopes are disjoint, or a designated integrator owns every shared edit;
- each worker can verify its own result and the integrator can name a final combined check;
- there is a concrete gain: the environment can run independent work concurrently, or workers need distinct bodies of context that would otherwise displace what the main session needs.

The split SHALL fit a short table of deliverable, inputs, write scope and check, recorded under the Execution line. The availability of child agents alone SHALL NOT justify delegation. Independent review SHALL be available in either mode.

#### Scenario: A7 two tasks share an unsettled interface
- **WHEN** two tasks depend on an interface that neither the design nor the specs fix
- **THEN** Execution is `direct` and its reason names the unsettled interface

#### Scenario: A8 independent adapters with contract tests
- **WHEN** Planning is `detailed`, two adapters implement an agreed interface in separate packages with their own tests, a shared contract test exists and the environment can run workers concurrently
- **THEN** Execution may be `delegated`, the split table is recorded, and it names who owns the combined contract check

#### Scenario: Tasks-only stays direct
- **WHEN** Planning is `tasks-only` and the work looks separable
- **THEN** Execution is `direct` and no detailed plan is written to delegate it

#### Scenario: Recorded split no longer passes
- **WHEN** the apply command finds `Execution: delegated` and the shared contract has changed since the plan
- **THEN** it records `Execution: direct` with the reason and asks the owner nothing

### Requirement: The executor follows the recorded decisions
The apply command SHALL pick the executor from Execution and Planning: `direct` with `tasks-only` runs the delivered direct executor, each task under `superpowers:test-driven-development` followed by the whole-branch review; `direct` with `detailed` runs `superpowers:executing-plans`; `delegated` runs `superpowers:subagent-driven-development`. The `apply.md` receipt SHALL record the executor as `direct`, `executing-plans` or `subagent-driven-development`. The command SHALL NOT choose by which environment runs the session. When `superpowers:subagent-driven-development` cannot run, Execution SHALL become `direct`; when `superpowers:executing-plans` cannot run, the direct executor SHALL run over `tasks.md`, reading `plan.md` for detail; when `superpowers:test-driven-development` cannot run, the session SHALL write the failing test first by hand. Each fallback SHALL be listed under "Decided without you".

#### Scenario: Direct executor
- **WHEN** Execution is `direct` and Planning is `tasks-only`
- **THEN** the session implements each task of `tasks.md` test-first, runs the whole-branch review and writes a receipt with `Executor: direct`

#### Scenario: Detailed plan without a passing split
- **WHEN** Planning is `detailed` and the split fails the delegation test
- **THEN** `superpowers:executing-plans` runs in the session

#### Scenario: Skill unavailable
- **WHEN** Execution is `direct`, Planning is `detailed` and `superpowers:executing-plans` is not installed
- **THEN** the direct executor runs over `tasks.md` and the fallback is listed
