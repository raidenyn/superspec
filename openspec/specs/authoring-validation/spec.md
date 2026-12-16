# authoring-validation Specification

## Purpose

Define how Superspec validates authored sources, generated outputs, word budgets, structural integrity and copy-only OpenSpec delivery.

## Requirements

### Requirement: Static acceptance
Pre-commit and agent turn verification SHALL use the fast static `pnpm check`; required CI and final gates SHALL use `pnpm check:full`. Both SHALL report sources and violations, exit nonzero on any failure, permit no suppressions, require no live agents and leave tracked output untouched. `pnpm check` SHALL cover type-checking, fast unit tests, output comparison, static copy checks and budgets; `pnpm check:full` SHALL add all tests and OpenSpec CLI copy-only validation. `pnpm stats` SHALL report total reachable context without gating it.

#### Scenario: Stale distribution
- **WHEN** committed output differs from a clean build, including obsolete generated files
- **THEN** checking fails without repairing the checkout

#### Scenario: Copied schema rejection
- **WHEN** OpenSpec rejects the copied schema
- **THEN** `pnpm check:full` fails without repairing the checkout

### Requirement: Body and context budgets
Each authored and rendered body including human prose SHALL contain at most 500 whitespace-separated words and fewer than 500 lines. Exclude source frontmatter. Measure manifest instructions separately. An instruction plus its template SHALL fit 800 words. Each step, external entry and conditional target SHALL fit 1,500 words including any template and distinct required bodies, with at most two successive required hops after expansion.

#### Scenario: Boundaries
- **WHEN** a body has 501 words or 500 lines, a pair has 801 words or a unit has 1,501 words
- **THEN** report the measured excess even when other budgets pass

#### Scenario: Diamond and inline copies
- **WHEN** two required files link to the same third body and both include the same fragment
- **THEN** count the linked body once and the two rendered copies twice

#### Scenario: Conditional boundary
- **WHEN** a third required edge follows two required hops
- **THEN** fail even for tiny files; a conditional edge instead starts a new unit at hop zero with its own full budget

### Requirement: Structural integrity
Validation SHALL reject unresolved references, orphaned units, cycles across includes and either execution link type, and identical prose paragraphs across authored rules and procedures after trimming and collapsing whitespace. Generated copies and template syntax SHALL be excluded from duplicate checks. Workflow transfers and human navigation SHALL resolve but not count as content edges.

#### Scenario: Conditional cycle
- **WHEN** A includes B and B conditionally reads A
- **THEN** validation fails with the cycle, even though a conditional read resets depth

#### Scenario: Resume after task completion
- **WHEN** all tasks are ticked and the CLI omits the implementation command
- **THEN** the copied task and verify handoffs still point to the manifest's top-level `apply` and a missing destination fails validation
