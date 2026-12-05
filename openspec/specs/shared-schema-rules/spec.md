# shared-schema-rules Specification

## Purpose

Instruction text that several Superspec steps share lives in rule files in the schema folder, and each step names the file instead of copying it.

## Requirements

### Requirement: Shared instruction text lives in rule files
The schema folder SHALL contain `openspec/schemas/superspec/rules/question-boundary.md`, holding the
"Question boundary" paragraph of the step instructions verbatim,
`openspec/schemas/superspec/rules/stop-check.md`, holding the `Stopped:` check paragraph of the step
instructions verbatim plus the record of a cleared batched or catch-up review and the handling of the
check round and the `open after check` stop, and
`openspec/schemas/superspec/rules/review.md`, holding the sections Review mode, Recording, Review rule,
Apply reviews, Planning inputs, Batched review, Re-check and Review guard. The Review rule SHALL be an ordered list of
numbered steps — reviewer and cap, a round, a failed round, fixing a round's findings, end of the rounds,
fix after the cap, check round, stop for the owner, outcome — holding the rules of the former "Separate
review" paragraph of the planning instructions, with the check round added and its reviewer choice (owner's instruction, run mark's cell,
session's own model, and the host of a cell's instance) rewritten, except what differs per caller,
which the caller supplies: its opening, the inputs, the question, `<step>` in the fallback
listing, the files the writable fix may change, the stop record (which takes the stop reason
`stray write <files>`, `fix failed (<reason>)` or `open after check <findings>`) and what follows the
owner's `, cleared`, and the listing location. It SHALL define the outcome values `clean`, `capped`,
`fixed after cap` and `owner cleared`, `capped` and `fixed after cap` requiring a check round with no
critical or high finding, which finalize step 9 and the planning review lines use. Planning inputs SHALL
be the reviewed artifacts, the change's task file when there is one, `brainstorm.md` and every artifact
they depend on, directly or indirectly, with the question whether the change can be implemented correctly
from these files alone in a fresh session, the listing in the change's `brainstorm.md`, the files the
writable fix may change and the `Stopped:` record. Apply reviews SHALL hold how the apply phase's
executor reviews (see the `apply-reviews` capability). `schema.yaml` SHALL NOT contain a full copy of any
of these texts.

#### Scenario: One copy of the question boundary
- **WHEN** `schema.yaml` is searched, ignoring line breaks, for "This also answers the questions and
  pauses of every skill"
- **THEN** there is no match, and `rules/question-boundary.md` contains that sentence

#### Scenario: One copy of the review rule
- **WHEN** `schema.yaml` is searched, ignoring line breaks, for "Split the cell at the first `/`"
- **THEN** there is no match, and `rules/review.md` contains it and "from these files alone in a fresh
  session"

#### Scenario: One copy of the stop check
- **WHEN** `schema.yaml` is searched, ignoring line breaks, for "`, cleared` means check the fix it names
  once against its `<artifact>`"
- **THEN** there is no match, and `rules/stop-check.md` contains it

#### Scenario: Main's review rule is in the rule file
- **WHEN** the instructions of proposal, design, specs, tasks, plan, apply and the `apply:` block are
  searched for the `Verdict:` line, "Retry a failed round once on the same reviewer.", the
  `Reviewer for <step>:` listing, `fix failed (<reason>)`, `open after check` and the stray-write
  comparison
- **THEN** none contains them, and `rules/review.md` contains each

#### Scenario: Apply reviews in the rule file
- **WHEN** `rules/review.md` is read
- **THEN** it has an "Apply reviews" section after "Review rule" that contains "`whole-branch review`"
  and "is round 1", and `schema.yaml`, searched ignoring line breaks, contains neither "is round 1" nor
  "`Reviewer for <step>:`"

#### Scenario: The Review rule is numbered steps
- **WHEN** the Review rule section of `rules/review.md` is read
- **THEN** after its opening sentence it is one ordered list whose steps name, in order, the reviewer and
  cap, a round, a failed round, fixing, the end of the rounds, the fix after the cap, the check round, the
  stop for the owner and the outcome, and every rule of the former paragraph is in one of them

#### Scenario: The stop check holds the check round
- **WHEN** `rules/stop-check.md` is read
- **THEN** it contains `open after check`, says that a cleared stray-write or `fix failed` entry is
  followed by the check round, says that clearing an `open after check` entry runs no check round, and
  right after its searched sentence states that the sentence applies to a stray-write or `fix failed`
  entry and that the check round runs between the check of the fix and the replacement of the entry

#### Scenario: CLI accepts the folder
- **WHEN** `openspec schemas` and `openspec validate --all` run with the `rules/` folder in place
- **THEN** `superspec` is listed and validation reports no schema error

### Requirement: Steps name the rule file in a stub
Each step that uses a rule file SHALL carry a short stub that names the file by its full repository path,
names this step's role in it, and says "If that file is missing, stop and report it." The question
boundary stub SHALL replace the paragraph at the top of `proposal`, `design`, `specs`, `tasks`, `plan`,
`apply`, `verify`, `finalize` and the top-level `apply:` block, and the stop check stub, naming
`rules/stop-check.md`, SHALL follow it in each of these nine places, before any Review guard stub. The review stubs SHALL be in `brainstorm`
(deciding the mode, before its hand-off sentence), at the end of `proposal`, `design`, `specs` and
`tasks`, in `plan` as a guard before superpowers:writing-plans is invoked and before its hand-off
paragraph, as a guard in the `apply` artifact instruction and at
the start of pre-flight step 0 of the `apply:` block, in step 2 of the `apply:` block naming the Apply
reviews section for executors 2a and 2b (in place of "The skill reviews each task and then the whole
branch itself, so request no extra review."), and in finalize step 9.

#### Scenario: Every step names its rule
- **WHEN** `openspec instructions <artifact> --change <name>` is run for each of proposal, design, specs,
  tasks, plan, verify and finalize, and `openspec instructions apply --change <name>` while a task is
  unticked
- **THEN** each output names `openspec/schemas/superspec/rules/question-boundary.md` and
  `openspec/schemas/superspec/rules/stop-check.md` and contains "If that file is missing, stop and
  report it."

#### Scenario: The stop check comes before the Review guard
- **WHEN** the `plan` and `apply` instructions and the `apply:` block are read
- **THEN** each names `openspec/schemas/superspec/rules/stop-check.md` before its Review guard

#### Scenario: Brainstorm and the head review name the review rule
- **WHEN** `openspec instructions brainstorm --change <name>` is run and finalize step 9 of `schema.yaml`
  is read
- **THEN** each names `openspec/schemas/superspec/rules/review.md` and contains "If that file is
  missing, stop and report it."

#### Scenario: Plan runs the guard before writing the plan
- **WHEN** `openspec instructions plan --change <name>` is run
- **THEN** the output names the Review guard of `openspec/schemas/superspec/rules/review.md` before it
  names superpowers:writing-plans

#### Scenario: The apply artifact names both rules
- **WHEN** `artifacts[id=apply].instruction` and the `apply:` block of the parsed `schema.yaml` are read
- **THEN** each names `openspec/schemas/superspec/rules/question-boundary.md` and
  `openspec/schemas/superspec/rules/review.md`

#### Scenario: The executor's reviews name the rule
- **WHEN** the `apply:` block of `schema.yaml` is read
- **THEN** step 2 names the Apply reviews section of `openspec/schemas/superspec/rules/review.md` for 2a
  and for 2b, contains "If that file is missing, stop and report it.", and no longer contains "so
  request no extra review"

#### Scenario: Review stubs name the default mode
- **WHEN** a review stub of proposal, design, specs, tasks or plan is read
- **THEN** it says a missing or invalid Review mode entry is `per-artifact`

#### Scenario: Missing rule file
- **WHEN** an agent runs a step whose stub names a rule file that does not exist in the repository
- **THEN** the agent stops and reports the missing file instead of going on

### Requirement: Docs describe the rule files
`docs/project-layout.md` SHALL show the `rules/` folder and its four files, and describe `review.md` as
also holding the apply reviews. Docs that say the rules are in
`schema.yaml` SHALL say they are in `schema.yaml` and `rules/`. The schema README's "Fork" section SHALL
have a "Rule files" entry, its "Question boundary" entry SHALL name `rules/question-boundary.md`, and its
"Templates" entry SHALL name the Review mode section of `brainstorm.md`.
`docs/workflow-details.md` and `INTEGRATION.md` SHALL say planning artifacts are reviewed by the review
mode, and the brainstorm sections of `docs/workflow.md` and `docs/workflow-details.md` SHALL say
brainstorm decides the review mode.

#### Scenario: Layout shows rules
- **WHEN** `docs/project-layout.md` is read
- **THEN** its tree and table list `rules/question-boundary.md`, `rules/review.md`,
  `rules/stop-check.md` and `rules/checked-tree.md`

#### Scenario: Layout describes apply reviews
- **WHEN** `docs/project-layout.md` is read
- **THEN** its description of `rules/review.md` names the apply reviews

#### Scenario: No doc promises a review per artifact
- **WHEN** `docs/` and the schema folder's `.md` files are searched for "reviews it once it is written"
- **THEN** no match remains that does not name the review mode

#### Scenario: No doc says the rules are only in schema.yaml
- **WHEN** `README.md`, `docs/workflow.md`, `docs/workflow-details.md`, `docs/workflow-mermaid.md`,
  `openspec/schemas/superspec/README.md` and `openspec/schemas/superspec/INTEGRATION.md` are read
- **THEN** every sentence that says where the rules live names `rules/` as well as `schema.yaml`, and
  none says "and only there"
