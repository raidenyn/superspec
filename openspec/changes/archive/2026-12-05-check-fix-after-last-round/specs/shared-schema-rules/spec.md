## MODIFIED Requirements

### Requirement: Shared instruction text lives in rule files
The schema folder SHALL contain `openspec/schemas/superspec/rules/question-boundary.md`, holding the
"Question boundary" paragraph of the step instructions verbatim,
`openspec/schemas/superspec/rules/stop-check.md`, holding the `Stopped:` check paragraph of the step
instructions verbatim plus the record of a cleared batched or catch-up review and the handling of the
check round and the `open after check` stop, and
`openspec/schemas/superspec/rules/review.md`, holding the sections Review mode, Recording, Review rule,
Planning inputs, Batched review, Re-check and Review guard. The Review rule SHALL be an ordered list of
numbered steps — reviewer and cap, a round, a failed round, fixing a round's findings, end of the rounds,
fix after the cap, check round, stop for the owner, outcome — holding the rules of the former "Separate
review" paragraph of the planning instructions, with the check round added, except what differs per
caller, which the caller supplies: its opening, the inputs, the question, `<step>` in the fallback
listing, the files the writable fix may change, the stop record (which takes the stop reason
`stray write <files>`, `fix failed (<reason>)` or `open after check <findings>`) and what follows the
owner's `, cleared`, and the listing location. It SHALL define the outcome values `clean`, `capped`,
`fixed after cap` and `owner cleared`, `capped` and `fixed after cap` requiring a check round with no
critical or high finding, which finalize step 9 and the planning review lines use. Planning inputs SHALL
be the reviewed artifacts, the change's task file when there is one, `brainstorm.md` and every artifact
they depend on, directly or indirectly, with the question whether the change can be implemented correctly
from these files alone in a fresh session, the listing in the change's `brainstorm.md`, the files the
writable fix may change and the `Stopped:` record. `schema.yaml` SHALL NOT contain a full copy of any of
these texts.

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
