## MODIFIED Requirements

### Requirement: Planning artifacts are reviewed by a separate reviewer
The `proposal`, `design`, `specs`, `tasks` and `plan` artifacts SHALL be reviewed by a separate reviewer
by the Review rule of `openspec/schemas/superspec/rules/review.md`, according to the change's review
mode: in `per-artifact` mode each in its own step once written, in `batch` mode together in the `plan`
step. Each of these steps' instructions SHALL carry the review stub naming that file and the step's role.
The Review rule SHALL name the round cap, the reviewer's fix after the cap and the listing under "Decided
without you". The `brainstorm` instruction SHALL NOT add a review; deciding the review mode is not a
review.

#### Scenario: Each planning step names the review
- **WHEN** `openspec instructions <artifact> --change <name>` is run for each of proposal, design,
  specs, tasks and plan in a repository using the schema
- **THEN** each output names `openspec/schemas/superspec/rules/review.md` and its role in the review, and
  that file contains the Review rule naming the round cap, the fix by the reviewer after the cap, and the
  listing under "Decided without you"

#### Scenario: Plan is reviewed before the hand-off
- **WHEN** the `plan` instruction is read
- **THEN** its review stub, for either mode, comes before the instruction to go on to apply or send
  `task-run`'s phase report

### Requirement: The head is reviewed before the pull request is marked ready
The `finalize` ship flow SHALL contain a step "Head review" after the draft is monitored until the ready
gate holds and before the step that marks the pull request ready, in every review mode. It SHALL review
`git diff origin/<base>...HEAD` after fetching the base, with the archived change folder, by the Review
rule of `openspec/schemas/superspec/rules/review.md`, asking whether the head implements the change
correctly and completely and is ready to merge.

#### Scenario: The head review reads the remote base
- **WHEN** the head review starts
- **THEN** it fetches `origin/<base>` and reviews `git diff origin/<base>...HEAD`, not the local base branch

#### Scenario: Head review in batch mode
- **WHEN** a change reviewed in `batch` mode reaches finalize
- **THEN** the head review runs as for any other change

### Requirement: The fork lists the reviews as a difference from upstream
The schema README's "Fork" section SHALL list the planning and head reviews as a difference from
upstream, including the review mode (batched or per-artifact review of planning artifacts) and that the
rule lives in `rules/review.md`; its "Executors" entry SHALL no longer call the executors' reviews the
only ones, and the schema's name, folder and `version: 6` SHALL stay unchanged.

#### Scenario: Fork section lists the reviews
- **WHEN** the schema README's "Fork" section is read
- **THEN** it has an entry for the reviews by a separate reviewer that names the review mode, and the
  Executors entry does not say "the only ones"
