# brainstorm-feasibility Specification

## Purpose

How brainstorm checks that a change is feasible, records its outcome and the choices left to the owner, and how later entries check that outcome.

## Requirements

### Requirement: Brainstorm follows the feasibility procedure
The `brainstorm` instruction SHALL invoke `superpowers:brainstorming` and SHALL override it with the delivered feasibility procedure, which the agent follows in this order:
1. Discover: read the applicable project guidance, `openspec/decision-policy.md`, the existing specifications and comparable implementations, and identify the components and operations the change is expected to touch.
2. Identify credible approaches, starting with the established project pattern. An alternative SHALL be considered only when a material trade-off exists; the procedure SHALL set no number of alternatives.
3. Test material assumptions. An assumption is material when a negative result would change the approach, scope, dependencies, acceptance criteria or essential ordering. Evidence for it SHALL be obtained before proceeding, from the cheapest sufficient source.
4. Resolve choices by the owner boundary.
5. Record the outcome in `brainstorm.md`.

An experiment SHALL be isolated, bounded and reversible and SHALL NOT add a production dependency. When an owner answer introduces another material assumption, the agent SHALL repeat the investigation for it. The `brainstorm.md` template SHALL NOT require a number of alternatives.

#### Scenario: A1 obvious permitted reuse
- **WHEN** one viable approach exists, it follows an established project pattern and the decision policy permits it
- **THEN** the agent asks the owner nothing, records no invented alternative and records the precedent as the authority

#### Scenario: A2 capability disproved by a probe
- **WHEN** an isolated probe shows the SDK does not support a capability the preferred approach relies on
- **THEN** the approach is rejected in brainstorm and appears in no later artifact as work to implement

#### Scenario: A4 owner chooses a new approach
- **WHEN** the owner answers a decision question with an approach that rests on an assumption not yet tested
- **THEN** the agent obtains evidence for that assumption before recording `ready`

#### Scenario: Template has no quota
- **WHEN** `templates/brainstorm.md` is read
- **THEN** it contains no instruction to cover 2-3 alternatives

### Requirement: The brainstorm record has fixed sections
`templates/brainstorm.md` SHALL hold these sections in this order: `Design Summary`, `Outcome`, `Approach and alternatives`, `Key Decisions`, `Work decisions`, `Review mode`, `Decided without you`, `Open Questions`. `Approach and alternatives` SHALL replace the earlier `Alternatives Considered` and `Agreed Approach` sections. The `brainstorm` instruction SHALL redirect the brainstorming skill's output to `brainstorm.md` and SHALL tell the agent to write no approach or design document elsewhere, `design.md` included: `design.md` is written by its own step.

#### Scenario: Section order
- **WHEN** `templates/brainstorm.md` is read
- **THEN** its `##` headings are the eight above, in that order

#### Scenario: Brainstorm does not pre-fill the design
- **WHEN** the `brainstorm` instruction is read
- **THEN** it does not tell the agent to write `design.md`

### Requirement: The owner hears from SuperSpec only for a consequential choice
The delivered owner boundary rule SHALL give the action for each situation during brainstorm:
- one viable approach, established and permitted: proceed without a prompt and record the policy basis;
- several viable approaches with equivalent owner-visible outcomes: the agent chooses by project conventions;
- a meaningful trade-off in behavior, cost, dependencies or architecture: ask one decision question with the consequences and a recommendation;
- only one technical approach, which needs a reserved permission: present the choice to authorize the change, narrow the scope or defer it, and exclude infeasible alternatives;
- an essential fact is missing: investigate first, and ask only when the owner is the unique source and the answer changes the outcome;
- no verified approach is available: record a research outcome or report the concrete blocker, and do not start implementation.

The override SHALL remove the brainstorming skill's approval prompt wherever the rule says to proceed. When the change's input is a record that `openspec/decision-policy.md` trusts as owner approval, it SHALL count as the approval for the scope it settles, and the agent SHALL ask nothing it settles.

#### Scenario: Equivalent approaches
- **WHEN** two approaches differ only in internal structure and the project has a convention for it
- **THEN** the agent picks by the convention and asks nothing

#### Scenario: Reserved permission
- **WHEN** the only feasible approach needs a new dependency that the decision policy reserves for the owner
- **THEN** the question offers authorizing the dependency, narrowing the scope or deferring, with a recommendation, and names no infeasible alternative

#### Scenario: Approved input
- **WHEN** the change's input is an accepted task description that the decision policy names as a trusted approval record
- **THEN** the agent does not ask for approval of what that description settles

### Requirement: Brainstorm records one outcome
`brainstorm.md` SHALL hold an `## Outcome` section whose `Outcome:` line reads `ready`, `awaiting-owner`, `research` or `blocked`. The delivered outcome rule SHALL give the allowed transition and the required evidence of each:
- `ready`: downstream artifacts may be written. It requires the authority basis, evidence for every material assumption of the chosen approach and the currently applicable constraints.
- `awaiting-owner`: brainstorm resumes after the decision. It requires the unresolved choice and its consequences.
- `research`: a bounded research task is started or linked. It requires the hypothesis, the decisive experiment, the exit criterion and the return point.
- `blocked`: brainstorm is retried when the prerequisite changes. It requires the specific missing prerequisite and the recovery action.

No planning artifact after `brainstorm.md` and no code SHALL be written unless the outcome is `ready`. The records that protect a recovery are excepted and, while no `finalize.md` exists, MAY be written while the outcome is not `ready`, each only when the revision procedure calls for it: the `Revision: pending` line in `brainstorm.md` when a reviewed planning artifact must be revised, and the `revision pending:` FAIL in `verify.md` only when `apply.md` also exists. The revision procedure writes them before, or together with, the return to `ready`; with no reviewed artifact to revise, neither is written. Once `finalize.md` exists neither record SHALL be written: "After the ship flow has started nothing is revised in place" applies instead. The authority basis SHALL be a cited precedent for routine reuse, or an owner decision linked to the agreed scope and recorded where the decision policy says approval records are trusted. Text the implementing agent wrote without an owner message of that session behind it SHALL NOT establish owner approval. Unless the decision policy names another place, the approval record of an owner decision SHALL be its entry in Key Decisions, written in the session in which the owner answered, with the date and the owner's words quoted; a later session SHALL accept such an entry and SHALL NOT ask again. Text without the owner's quoted words (an inference or a paraphrase) SHALL NOT be an approval record, and a session SHALL NOT add or alter an owner entry without an owner message in that session or a record the decision policy trusts. The rule SHALL require no state file, parser or executable validator.

#### Scenario: A3 probe needs an unavailable device
- **WHEN** the decisive experiment needs a device the agent cannot reach
- **THEN** the outcome is `research` with the hypothesis, the experiment, the exit criterion and the return point, and no downstream artifact is written

#### Scenario: Owner decision recorded during brainstorm, policy silent
- **WHEN** a resumed session finds in Key Decisions an owner entry with a date and the owner's quoted words, and the decision policy names no other approval record
- **THEN** the entry is the authority, the fuller check passes on it and the owner is not asked again

#### Scenario: A14 approval text edited by the agent
- **WHEN** the only approval for a reserved decision is text the implementing agent wrote with no owner message behind it, or an owner entry it altered later
- **THEN** the outcome cannot be `ready` on that basis and the work pauses until an approval record the project trusts exists

#### Scenario: Protective records before ready
- **WHEN** a receipt exists, no `finalize.md` exists, an assumption is invalidated and the outcome is no longer `ready`
- **THEN** the agent writes the `revision pending:` FAIL to `verify.md` and the `Revision: pending` line first, and rewrites no planning artifact until the outcome is `ready` again

#### Scenario: Protective record before any receipt
- **WHEN** the design has been reviewed, no `apply.md` exists and an assumption is invalidated
- **THEN** the agent writes the `Revision: pending` line and no `verify.md`

#### Scenario: Ready with precedent
- **WHEN** the approach reuses an existing provider under a project rule that permits it and a probe confirmed the one material assumption
- **THEN** the Outcome section reads `ready` and names the rule and the probe result

### Requirement: The outcome is checked at every entry after brainstorm
Every instruction after brainstorm (`proposal`, `design`, `specs`, `tasks`, `plan`, the `apply` artifact instruction, the apply command, `verify`, `finalize` and the apply-completed entry) SHALL run the delivered entry check through the shared step entry, directly after the stop check and before any review guard or ship step, reading `brainstorm.md` or its archived copy. The `ship-resume` and `head-review` entry points SHALL run the same check before their first action. The check SHALL have two parts. At every entry it SHALL let the step proceed only when the `Outcome:` line reads `ready` and the Review mode entry holds no pending line, as below. The fuller check SHALL run at the apply command, at the first entry of a session that resumes a change, and whenever the first part does not pass; it SHALL be delivered behind a conditional link, so that the required text of every step carries only the first part. The fuller check SHALL pass only when the Outcome section names its authority, its assumptions with evidence and its constraints, and its basis still holds: the agent SHALL re-read the cited approval record and rule sources and confirm that the authority has not been withdrawn, that nothing it now knows contradicts a recorded assumption and that the named constraints are still the applicable ones for the current scope; a probe SHALL be rerun only when something it depended on has changed. A complete record whose basis no longer holds SHALL NOT pass the fuller check. An uncleared `Stopped:` entry, or an uncleared `Head review stopped` line in the pull request body, SHALL take precedence: its own handling applies and no recovery, rewrite or review round of the entry check runs. The check SHALL also require that the Review mode entry holds no `Revision: pending` and no `Catch-up review: pending` line, and, while no `finalize.md` exists, SHALL run the review guard first when one exists. The order SHALL be: stops, then the outcome, then pending planning work; while the outcome is not `ready` nothing SHALL be rewritten and the guard SHALL NOT run. An outcome of `awaiting-owner`, `research` or `blocked` SHALL first be rechecked: when the decision, the return condition or the prerequisite is now present, the agent SHALL return to brainstorm for it and SHALL NOT stop again. Once `finalize.md` exists, here or archived, the check SHALL permit only completing the record in `brainstorm.md`; a finding that needs an owner decision or a rewritten planning artifact SHALL stop the ship flow as the review mode specification's rule for revisions after the ship flow says.

When the check does not pass, the outcome rule's recovery SHALL apply:
- evidence the agent can obtain (a precedent to cite, a probe to rerun, a rule to re-read, an incomplete record, a change whose `brainstorm.md` has no Outcome section): the agent SHALL complete the record itself and continue without asking;
- `awaiting-owner`, `research`, `blocked`, or `ready` whose authority needs an owner decision that is not recorded: the step SHALL stop and report to the owner the choice, the return condition or the prerequisite.

A changed decision, an invalidated assumption or a newly applicable rule SHALL invalidate only the downstream evidence it affects: the agent SHALL return to brainstorm for that decision, update the record and revise the affected artifacts by the revision procedure, or rewrite them as unreviewed artifacts where the review mode specification allows it, and SHALL preserve unrelated work.

#### Scenario: Apply with a research outcome
- **WHEN** a session starts the apply phase and `brainstorm.md` reads `Outcome: research`
- **THEN** the step stops before the review guard and before implementing, and reports the open research

#### Scenario: Resumed session at proposal
- **WHEN** a new session continues a change whose `brainstorm.md` reads `Outcome: awaiting-owner` and runs the proposal step
- **THEN** no `proposal.md` is written and the unresolved choice is reported to the owner

#### Scenario: Incomplete ready record the agent can complete
- **WHEN** `brainstorm.md` reads `Outcome: ready`, names no authority, and the approach reuses a pattern a project rule permits
- **THEN** the agent adds the rule as the authority and continues without asking

#### Scenario: Blocked outcome whose prerequisite has returned
- **WHEN** a session enters the proposal step, `brainstorm.md` reads `Outcome: blocked` and the named prerequisite is now available
- **THEN** the agent returns to brainstorm for that decision and does not stop to report the same block again

#### Scenario: Outcome before pending work
- **WHEN** `brainstorm.md` reads `Outcome: awaiting-owner` and the Review mode entry holds `Revision: pending specs (<reason>)`
- **THEN** the step stops for the owner's decision, and the guard rewrites nothing until the outcome is `ready`

#### Scenario: Stop comes first
- **WHEN** `brainstorm.md` holds an uncleared `Stopped:` entry and an `Outcome: blocked` line
- **THEN** the stop check stops the step and the outcome check does not run

#### Scenario: Re-entry after the last task
- **WHEN** the apply-completed entry runs for a change whose Outcome section was changed to `blocked` during implementation
- **THEN** it stops after the stop check and writes no receipt

#### Scenario: Approval withdrawn before shipping
- **WHEN** finalize resumes for an archived change whose archived `brainstorm.md` now reads `Outcome: awaiting-owner`
- **THEN** it stops after the stop check, before any ship step, withdraws an armed auto-merge request and returns an open pull request to draft as the review mode specification says, and reports the open choice

#### Scenario: Caller enters shipping directly
- **WHEN** a caller follows the `ship-resume` entry point for a change whose archived `brainstorm.md` reads `Outcome: blocked`
- **THEN** no push, fix or auto-merge happens and the prerequisite is reported to the owner

#### Scenario: Complete record, basis withdrawn
- **WHEN** a session resumes a change whose Outcome section is complete and reads `ready`, and the approval record it cites has since been withdrawn
- **THEN** the check does not pass and the step stops and reports to the owner

#### Scenario: Head stop comes first
- **WHEN** the pull request body holds an uncleared `Head review stopped` line and the Review mode entry reads `Catch-up review: pending`
- **THEN** the head stop's handling applies and no catch-up review round runs

#### Scenario: Assumption invalidated during planning
- **WHEN** writing the specs shows a recorded assumption is false
- **THEN** the agent returns to brainstorm for the affected decision and revises only the artifacts that depend on it
