# shared-schema-rules Specification

## Purpose

Instruction text that several Superspec steps share lives in rule files in the schema folder, and each step names the file instead of copying it.

## Requirements

### Requirement: Shared instruction text lives in rule files
Each shared decision SHALL have one authored owner. The installed schema SHALL deliver the question boundary, stop check, review mode, recording, review rounds, apply reviews, planning inputs, batch, re-check, recovery, guard, entry check, brainstorm outcome, owner boundary, work decisions, revision, project guidance and verification evidence through reachable units. Callers SHALL supply only context-specific inputs, question, step, writable scope, stop record, clearance continuation and listing destination. Generated repetitions SHALL come from composition.

#### Scenario: One copy of the question boundary
- **WHEN** tracing question policy from each post-brainstorm step
- **THEN** all use one source covering invoked skills' pauses and questions
- **AND** decide only as `openspec/decision-policy.md` allows, ask or stop as directed, list specified calls under “Decided without you” in brainstorm for finalize to copy into the PR, and advance without asking whether to continue

#### Scenario: One copy of the review rule
- **WHEN** tracing planning and head reviewer selection
- **THEN** both reach the same routing and precedence decisions

#### Scenario: One copy of the stop check
- **WHEN** a planning stop is cleared
- **THEN** every resuming step invokes the same recovery decision

#### Scenario: Main's review rule is in the rule file
- **WHEN** inspecting the sources of planning and apply instructions
- **THEN** verdict, retry, reviewer listing, stop reasons and stray-write comparisons each originate in their respective shared owners

#### Scenario: Apply reviews in the rule file
- **WHEN** the direct executor, `superpowers:executing-plans` or `superpowers:subagent-driven-development` runs
- **THEN** one apply procedure defines whole-branch review and which round counts as round one

#### Scenario: The Review rule is numbered steps
- **WHEN** planning and head review invoke the shared review procedure
- **THEN** both resolve reviewer selection and cap, round, failure, fixes, convergence, post-cap fix, check, owner stop and outcome in operational order
- **AND** outcomes remain `clean`, `capped`, `fixed after cap` and `owner cleared`; capped and fixed-after-cap require a check without open critical or high findings

#### Scenario: The stop check holds the check round
- **WHEN** a listed stray-write or fix failure is cleared
- **THEN** check the fix, run the check round and only then replace the entry on success; clearing `open after check` runs no further round

#### Scenario: CLI accepts the folder
- **WHEN** running `openspec schemas` and `openspec validate --all` in a valid fixture
- **THEN** Superspec is listed and accepted

#### Scenario: Planning inputs
- **WHEN** a planning review begins
- **THEN** it checks whether a fresh session can implement correctly from the reviewed artifacts, all dependencies, any input task file and brainstorm; listings and stops go in the change's brainstorm

### Requirement: Steps name the rule file in a stub
Delivered instructions SHALL make each applicable rule and caller role explicit through inclusion or a resolved read. After brainstorm, every artifact and the implementation command SHALL apply the question boundary, run the stop check and then run the entry check before other work, including any review guard. The `ship-resume` and `head-review` entry points SHALL run the entry check before their first action. Missing required content SHALL stop the step and identify the missing file.

#### Scenario: Every step names its rule
- **WHEN** inspecting each post-brainstorm output
- **THEN** the question boundary, the stop check and the entry check are all actionable, in that order

#### Scenario: The stop check comes before the Review guard
- **WHEN** a pending stop and interrupted review coexist
- **THEN** handle the stop first

#### Scenario: Brainstorm and the head review name the review rule
- **WHEN** entering brainstorm or head review
- **THEN** the caller resolves mode selection or head review respectively

#### Scenario: Plan runs the guard before writing the plan
- **WHEN** plan starts
- **THEN** resolve interrupted reviews before writing the plan, whether the plan is tasks-only or detailed

#### Scenario: Review stubs name the default mode
- **WHEN** inspecting delivered instructions
- **THEN** brainstorm selects the mode before handoff; proposal, design, specs and tasks apply it after writing; plan guards before planning and reviews before handoff
- **AND** missing or invalid mode defaults to `per-artifact`

#### Scenario: The apply artifact names both rules
- **WHEN** the receipt instruction or implementation preflight starts
- **THEN** the guard follows the stop check; the implementation command resolves review duties for every executor and finalize resolves head review

#### Scenario: The executor's reviews name the rule
- **WHEN** the direct executor, `superpowers:executing-plans` or `superpowers:subagent-driven-development` is selected
- **THEN** resolve its apply reviews before dispatch, stopping if required content is missing

#### Scenario: Missing rule file
- **WHEN** an obligatory rule cannot be loaded
- **THEN** name the missing file and stop before dependent work

#### Scenario: Entry check follows the stop check
- **WHEN** a pending stop and an outcome that is not `ready` coexist
- **THEN** the stop is handled first and the entry check does not run its recovery

#### Scenario: Shipping entry points check first
- **WHEN** a caller follows the `ship-resume` or `head-review` entry point
- **THEN** the entry check runs before any ship step or review round

### Requirement: Docs describe the rule files
Human documentation SHALL distinguish authored owners from generated files, explain installation layout, and direct readers to the current decision sources without duplicating policy.

#### Scenario: Layout shows rules
- **WHEN** following the README to the guides
- **THEN** a reader can locate the question boundary, stops, review responsibilities including apply, brainstorm mode selection, and checked-tree recipe without accessing historical documents

#### Scenario: Layout describes apply reviews
- **WHEN** locating executor responsibilities
- **THEN** the layout directs readers to apply review guidance

#### Scenario: No doc promises a review per artifact
- **WHEN** documentation explains planning review timing
- **THEN** it accounts for both modes

#### Scenario: No doc says the rules are only in schema.yaml
- **WHEN** describing where to maintain rules
- **THEN** identify authored sources rather than directing edits to the generated manifest

#### Scenario: Layout shows the adaptive rules
- **WHEN** following the README to the guides
- **THEN** a reader can locate the feasibility procedure, the owner boundary, the outcome rule, the entry check, the work decisions rule, the delegation test, the project guidance and evidence rules and the revision procedure

#### Scenario: Docs name no harness
- **WHEN** the published docs are read
- **THEN** they name no agent harness, host product or orchestration skill

### Requirement: Post-tick apply completion has a lifecycle hook and plain-text fallback
The `change.apply.completed` lifecycle action and trigger in `openspec/config.yaml` SHALL be the primary post-tick handoff, pointing to `openspec/schemas/superspec/entrypoints/apply-completed.md`. The tasks template SHALL keep a plain-text repository-root fallback naming `artifacts[id=apply].instruction` and `apply:` in `openspec/schemas/superspec/schema.yaml`, with no clickable relative link, readable active or archived. That entry point SHALL own the apply receipt, verify and convergence.

#### Scenario: Lifecycle hook after the last task
- **WHEN** every task is ticked and the consumer has the lifecycle action configured
- **THEN** `openspec instructions apply` returns `lifecycle.completed` naming the action that points to `openspec/schemas/superspec/entrypoints/apply-completed.md`

#### Scenario: Plain-text fallback active or archived
- **WHEN** `tasks.md` is copied into an active or archived change and no lifecycle action is configured
- **THEN** its closing line remains plain text naming the repository-root manifest, the receipt key and the apply command key

#### Scenario: Apply completion entry point
- **WHEN** the fallback or lifecycle action is followed
- **THEN** the agent writes `apply.md` by the receipt procedure and follows the verify instruction and convergence loop

### Requirement: Apply completion entry is safe on re-entry
The apply-completed entry SHALL begin with the shared question boundary, stop check and entry check and act only on the first matching state. Only while no receipt exists, it SHALL require any outstanding whole-branch review and forbid a receipt for an unreviewed commit, except after the cap and verify-loop commits after the first receipt. FAIL SHALL continue convergence to the next receipt and verify without a new whole-branch review; iteration > 5 stops. A same-iteration FAIL SHALL be the continuation of the convergence already owed for it, not a new pass: a committed fix SHALL NOT be repeated and the next receipt SHALL be written exactly once. A same-iteration FAIL whose `verify.md` holds a `Missing prerequisite:` line SHALL be excepted: the entry SHALL recheck the prerequisite first, SHALL stop without a fix or a new receipt while it is unavailable, and SHALL run verify again on the existing receipt once it is available, ordinary convergence following only if that run shows an actionable failure. A same-iteration FAIL with the reason `revision pending: <artifacts>` SHALL be converged by finishing that revision and its catch-up review, making the remaining code changes, writing the next receipt and verifying. When the same report holds both a `Missing prerequisite:` line and a `revision pending:` reason, the revision state SHALL apply and the same-receipt verify SHALL NOT run: the prerequisite is rechecked by the verify of the next receipt.

#### Scenario: Shared obligations and whole-branch review precede the first receipt
- **WHEN** the lifecycle action or tasks fallback runs after the last task and no `apply.md` receipt exists
- **THEN** the entry starts with the question boundary, stop check and entry check, completes any outstanding whole-branch review before writing the receipt, and keeps the after-cap and verify-loop exceptions

#### Scenario: No receipt yet
- **WHEN** `apply.md` does not exist and the whole-branch review is complete (or excepted after the cap)
- **THEN** the entry writes iteration 1 by the receipt procedure before verify

#### Scenario: Re-entry after passing verify
- **WHEN** the entry runs with `apply.md` and a same-iteration `verify.md` whose Overall Decision is `PASS` or `PASS_WITH_WARNINGS`
- **THEN** it rewrites no receipt and goes to finalize and ship resume

#### Scenario: Missing or stale verify
- **WHEN** `apply.md` exists but `verify.md` is missing or its `Iteration` differs from `apply.md`
- **THEN** it produces verify by the verify instruction and convergence without rewriting the receipt first

#### Scenario: Failing verify continues convergence without re-review
- **WHEN** `verify.md` has the same iteration and Overall Decision `FAIL`, including after convergence adds tasks and the lifecycle action fires again
- **THEN** convergence fixes code or artifacts or adds tasks, commits, writes the next receipt iteration and verifies again without a new whole-branch review, stopping and reporting at iteration > 5

#### Scenario: Failing verify waits for a prerequisite
- **WHEN** `verify.md` has the same iteration, Overall Decision `FAIL` and a `Missing prerequisite:` line, and the prerequisite is still unavailable
- **THEN** the entry stops and reports, makes no fix and writes no receipt

#### Scenario: Prerequisite available again
- **WHEN** the same state is found and the prerequisite is available
- **THEN** the entry runs verify again in the same iteration before any fix

#### Scenario: Completion action fires during convergence
- **WHEN** convergence re-ticks the last task and the completion action runs before the next receipt is written
- **THEN** one receipt of the next iteration is written and no fix is made twice

#### Scenario: Missing prerequisite and revision pending together
- **WHEN** `verify.md` holds a `Missing prerequisite:` line and the reason `revision pending: specs (<reason>)`
- **THEN** the entry finishes the revision, the code and the next receipt, does not verify the existing receipt again, and the next verify checks the prerequisite

#### Scenario: Revision pending after a PASS
- **WHEN** a planning artifact is being revised after a PASS and `verify.md` reads `FAIL` with `revision pending: specs`
- **THEN** the entry does not go to finalize; it finishes the revision and its review, the code, the next receipt and verify

### Requirement: Each acceptance rule has a static test on its delivered unit
The repository's tests SHALL hold, for each RFC acceptance test A1 to A16, at least one test named with that id that asserts the rule in the delivered text of the unit that owns it, and a test that every id has one. These tests SHALL need no agent and no network. Behavior under an agent SHALL NOT be tested in this repository.

#### Scenario: An acceptance id without a test
- **WHEN** the map of acceptance ids holds A7 and no test title starts with A7
- **THEN** the test suite fails

#### Scenario: Rule removed from its unit
- **WHEN** the sentence that carries the A5 rule is removed from its owning unit
- **THEN** the A5 test fails
