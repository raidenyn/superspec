# project-guidance Specification

## Purpose

How Superspec finds the project's own constraints, carries them into planning, and requires evidence for progress and completed tasks.

## Requirements

### Requirement: Brainstorm identifies the applicable project constraints
During brainstorm the agent SHALL identify the project constraints that apply to the intended behavior and to the components the change is likely to touch, including files that do not exist yet, whether or not the working tree has changes. A material conflict between a constraint and an approach SHALL be resolved before the approach is recommended. The applicable constraints SHALL be recorded in the Outcome section with where each is written. When a necessary rule is unclear, the agent SHALL investigate before committing to the affected decision. No integration API, configuration file or lifecycle event SHALL be required to find the constraints.

#### Scenario: A5 new test file in a clean working tree
- **WHEN** the project requires virtual time in retry tests and the change will add a retry test file that does not exist yet
- **THEN** the Outcome section names that rule, and the plan uses virtual time before any code exists

#### Scenario: Conflict before recommendation
- **WHEN** the preferred approach needs a dependency a project rule forbids
- **THEN** the conflict is resolved in brainstorm, by another approach or an owner decision, before `ready` is recorded

### Requirement: Planning carries the constraints and is reviewed for feasibility
The `design`, `tasks` and `plan` artifacts SHALL respect the recorded constraints and SHALL include the guidance that would change an implementer's choices. When the scope expands to a component not covered by the record, the agent SHALL reassess the applicable rules before any affected edit and update the record; evidence gathered for the earlier scope SHALL NOT count for the new component. The planning review question SHALL also ask whether the chosen approach is feasible on the recorded evidence and whether the artifacts respect the recorded constraints. Each task in `tasks.md` SHALL state an independently verifiable outcome. A task whose result would determine the design SHALL be a critical finding and SHALL send the change back to brainstorm; a task that tests the behavior of the implementation SHALL be valid.

#### Scenario: A6 scope expands to another module
- **WHEN** implementation needs an edit in a module the Outcome section does not cover
- **THEN** the agent reads the rules for that module and updates the record before editing it, and an earlier check result that did not cover the module is not accepted for it

#### Scenario: Deferred design research is rejected
- **WHEN** `tasks.md` starts with "determine whether the SDK supports cancellation" and the design relies on cancellation
- **THEN** the planning review reports it as critical and the change returns to brainstorm

#### Scenario: Implementation test is accepted
- **WHEN** a task reads "test that cancellation releases resources in our implementation"
- **THEN** the planning review does not reject it

### Requirement: Progress needs evidence, not silence
The delivered evidence rule SHALL say: the agent follows the documented project requirements and may run extra diagnostics; it may rely on a current, trustworthy result that already exists; silence, an unchecked assumption or an outdated result SHALL NOT establish success. During implementation the agent SHALL use available fast feedback, and an expected failing test under TDD SHALL be compatible with work in progress. A failed mandatory check SHALL keep the task or change open, including after a restart. When required evidence is unavailable, the work SHALL be preserved and the missing prerequisite recorded; the absence of an optional automation tool SHALL NOT block by itself. Advisory findings SHALL be handled by the implementer and reviewer and SHALL NOT be sent to the owner as warnings; a finding that shows a violated requirement SHALL block completion whatever its label. The owner SHALL be involved again only for a consequential choice reserved for the owner. Revisiting a decision the agent can settle itself, such as an invalidated assumption with a permitted alternative or a newly applicable rule, SHALL return to brainstorm for that decision without involving the owner.

#### Scenario: A10 advisory finding only
- **WHEN** a non-required check reports a finding and every required check passes
- **THEN** the finding is available to the agents in the listing and no warning or question is sent to the owner

#### Scenario: Advisory label on a violated requirement
- **WHEN** a finding labelled advisory shows that a spec requirement is not met
- **THEN** completion is blocked until it is fixed

#### Scenario: Agent revisits a decision without the owner
- **WHEN** a recorded assumption proves false and a permitted alternative with equivalent owner-visible outcome exists
- **THEN** the agent returns to brainstorm for that decision, updates the record and asks the owner nothing

#### Scenario: Optional tool absent
- **WHEN** an optional lint tool is not installed and no project rule requires it
- **THEN** the work proceeds

### Requirement: A task is complete only with evidence
A task box SHALL be ticked only when the task's stated outcome and the applicable project checks hold, and the tick SHALL carry a reference on the same line in the form `(evidence: <check or test> at <short commit>)`. A check that fails SHALL leave the box open. When a failure found later is traced to a ticked task, the box SHALL be unticked and its reference removed until the task holds again. The executor instructions SHALL say so to every executor.

#### Scenario: A9 tick fails, then the session restarts
- **WHEN** the check for task 2.1 fails, the session ends and a new session resumes
- **THEN** task 2.1 is still open, verify check 2 does not pass and finalize cannot proceed

#### Scenario: Tick with a reference
- **WHEN** task 1.2 is done and its test passes at commit `abc1234`
- **THEN** its line reads `- [x] 1.2 <task> (evidence: <test> at abc1234)`

#### Scenario: Later failure unticks
- **WHEN** verify finds a required check failing because of the work of task 1.2
- **THEN** convergence unticks 1.2 and removes its reference before the fix
