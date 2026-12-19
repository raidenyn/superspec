# harness-neutrality Specification

## Purpose

Superspec sources and the installed schema stay independent of any particular agent harness or host.

## Requirements

### Requirement: Sources name no harness or host
No authored source under `src/` and no built output SHALL name an agent harness, a host product or an orchestration skill, and no instruction SHALL detect one, read a file one writes, or branch on which one runs the session. The terms `Claude Code`, `OpenCode`, `Cursor`, `conductor`, `task-run`, `run mark`, `task thread`, `agent-harness`, `phase report`, `reviewModel`, `rfc-breakdown`, `milestone-breakdown`, `superspec-reminder`, `repo-superspec-finalize` and `care-github` SHALL NOT appear. The installer skill named in the installation guide is not a harness reference. Instructions SHALL address reports and questions to the owner and SHALL call an external user of an entry point "the caller". The OpenSpec CLI, the named Superpowers skills, git and the forge CLI used by the ship flow are workflow dependencies and are not harness references. The child role marker lines SHALL stay: they are a fixed label a harness may observe, and no instruction depends on anything observing them.

#### Scenario: Static check on the sources
- **WHEN** the repository's tests run
- **THEN** a test fails if any file under `src/` contains one of the listed terms

#### Scenario: A13 with and without automated guidance
- **WHEN** the same request runs in a plain checkout and in a repository whose harness delivers project rules and check results automatically
- **THEN** both runs read the same SuperSpec instructions, write the same artifacts and apply the same decision and completion criteria

### Requirement: The installed schema adds no runtime
The built `openspec/schemas/superspec/` folder SHALL contain only Markdown files and `schema.yaml`. Installing, running or recovering a change SHALL NOT require any SuperSpec executable, script, service or hook in the consumer repository: no delivered instruction SHALL tell the agent to run a file that SuperSpec ships, and every recovery path (the stop check, the entry check, the review guard, the revision procedure, apply completion and ship resume) SHALL be carried out from the Markdown instructions and the change's own files alone. Build and test tooling SHALL stay in the source repository. A project MAY require its own tools; a mandatory project check SHALL stay mandatory though SuperSpec does not depend on the tool.

#### Scenario: A15 inspect the installed package
- **WHEN** the built schema folder is listed
- **THEN** every file is a `.md` file or `schema.yaml`, and a test asserts it

#### Scenario: A15 a standalone change through recovery
- **WHEN** a change is interrupted and resumed at each of planning, apply, verify and finalize in a repository that holds only the installed schema folder
- **THEN** every recovery step is an instruction the agent follows with git, the OpenSpec CLI and the forge CLI, and none runs a SuperSpec-provided executable, script, hook or service; a static test asserts that no delivered unit names a file of the schema folder as something to execute

#### Scenario: A16 repository-mandated script fails
- **WHEN** a repository requires a custom verification script and it fails for the change
- **THEN** the same schema applies unchanged and the change stays open until that check passes
