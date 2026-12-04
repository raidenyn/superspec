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

### Requirement: A round without a verdict has failed
In each round the reviewer SHALL be asked to end its answer with the line
`Verdict: <n> critical, <n> high, <n> low` as plain text with the numbers filled in; the check
removes Markdown emphasis, backticks and colour codes from the line, and reads stdout and stderr together. A round SHALL count as failed
when the reviewer's command exits non-zero, when its last non-empty output line is not such a verdict,
or when the host cannot start a child agent on
the reviewer's instance, model and effort. A command killed by the calling tool's own timeout SHALL
NOT count as failed; it SHALL be rerun once with the host's longest timeout set explicitly, that
rerun SHALL be the round's retry, and if it is killed too the round has failed. A reviewer started without a command has no exit status and
only the verdict decides. A failed round SHALL give no findings, even if its output
contains some, SHALL NOT count toward the round cap or the head review's `<rounds>`, and SHALL NOT end the review as a round with no
critical or high finding. The rule SHALL be stated once, in the Review rule of
`openspec/schemas/superspec/rules/review.md`, which every planning review (per artifact, batched or
catch-up) and the head review (finalize step 9) follow; `schema.yaml` SHALL NOT repeat it.

#### Scenario: Provider error in the output
- **WHEN** the reviewer's command exits non-zero and prints `Error: ChatGPT usage limit reached`
- **THEN** the round has failed, its output is not read as findings and the round count does not grow

#### Scenario: Exit status zero but no verdict
- **WHEN** the reviewer's command exits 0 and its last non-empty output line is not a filled-in
  `Verdict:` line
- **THEN** the round has failed

#### Scenario: Extracted findings are empty
- **WHEN** a wrapper extracts no findings from a round whose command exited non-zero
- **THEN** the round is not taken as clean and the review does not end on it

#### Scenario: One statement of the rule
- **WHEN** the instructions of proposal, design, specs, tasks, plan, apply and the `apply:` block are
  searched for `Verdict: <n> critical, <n> high, <n> low`
- **THEN** none contains it, and `rules/review.md` does

### Requirement: An unavailable reviewer is retried once, then replaced by the session's model
After a failed round the same reviewer SHALL be started once more for that round. When the retry also
fails, the rest of that review SHALL run on a separate child agent on the session's own model and
effort where the host exposes it (else without an effort flag), started by the session host's own recipe whatever the cell's
instance, with completed rounds still counted, and the switch SHALL be
listed under "Decided without you", with the review's other listings, as
`Reviewer for <step>: <cell> failed (<reason>); used <session model>`, `<step>` being the artifact id,
`batched review` for the batched review, `catch-up review` for a catch-up review, or `head`, `<session model>` the session's model id, and `<reason>` `exit <code>: <line>` (`<line>`, colour codes removed, the first output line starting with
`Error`, else the first non-empty stdout line, else the first non-empty line), `timeout`,
`no verdict` or `cannot start`. Each review
SHALL start from the run mark's cell again. When a reviewer already on the session's own model (by
default, by the fallback, or because the cell names it) fails a round and that round's retry, the review SHALL stop and ask in the task thread (or, outside a conductor run, the session).

#### Scenario: Run mark's model out of quota
- **WHEN** a run mark names `opencode/openai/gpt-6.2-sol#medium` and both the round and its retry fail
- **THEN** the remaining rounds of that review run on a child on the session's own model, and
  "Decided without you" lists the cell, the reason line and the session model

#### Scenario: Next step tries the mark again
- **WHEN** the proposal review fell back and the design review starts
- **THEN** the design review's first round runs on the run mark's cell

#### Scenario: Retry succeeds
- **WHEN** a round fails and its retry returns a `Verdict:` line
- **THEN** the review goes on with the same reviewer and nothing is listed

#### Scenario: No run mark and the session's model fails
- **WHEN** there is no run mark and the round and its retry on the session's own model both fail
- **THEN** the review stops and asks in the task thread or the session

#### Scenario: Batched review fell back
- **WHEN** the batched review's reviewer on the run mark's cell fails a round and its retry
- **THEN** "Decided without you" lists `Reviewer for batched review: <cell> failed (<reason>); used <session model>`

### Requirement: The reviewer's fix is checked for stray writes
Before starting the writable fixer, the author SHALL name in its prompt the files or path scopes it may
change and SHALL record HEAD, the changed and untracked files and their content hashes, keeping the
record in the session or under `$(git rev-parse --git-dir)`, never in the worktree; after each attempt
of the fixer returns, failed ones included, it SHALL record them again and compare them with the
first record. A moved HEAD, or a file whose entry or hash changed and that the
prompt did not allow, SHALL be a stray write; gitignored files are out of scope. A stray write SHALL stop
the step whatever the decision policy says, and nothing SHALL be undone automatically.

#### Scenario: How the record is taken
- **WHEN** the record is taken
- **THEN** it holds `git rev-parse HEAD`, the entries of `git status --porcelain -z
  --untracked-files=all`, and the `git hash-object` of each file those entries list, `deleted` for a
  deleted one

#### Scenario: Allowed files
- **WHEN** the fix prompt is written
- **THEN** for the review of one planning artifact it allows the artifact under review (for `specs`, any
  file under `specs/`), `brainstorm.md` and any other artifact of the change a finding names, for a
  batched or catch-up review only the planning files under review (for the specs, any file under
  `specs/`) and `brainstorm.md`, and for the head
  review the files the findings name, the test directories the author names in the prompt, and the
  non-ignored files a test run creates, which the author names after running the tests once before the
  first record

#### Scenario: Fixer edits an extra file
- **WHEN** the fix prompt allows `design.md` and `brainstorm.md` and the fixer also changes
  `specs/x/spec.md`
- **THEN** the check reports `specs/x/spec.md` as a stray write and the step does not go on

#### Scenario: Failed attempt writes a stray file
- **WHEN** the fixer's first attempt changes a file the prompt did not allow and exits non-zero
- **THEN** the comparison after that attempt reports the stray write, the fix is not retried and the step does not go on

#### Scenario: Fix fails for good
- **WHEN** the fix, its retry and both attempts on the session's own model fail and no comparison finds a stray write
- **THEN** the step stops with `fix failed (<reason>)` in place of `stray write <files>` and waits for the owner's `, cleared`

#### Scenario: Fixer commits
- **WHEN** the fixer runs `git commit`, leaving `git status` clean
- **THEN** HEAD has moved, the check reports a stray write and the step does not go on

#### Scenario: Shared text
- **WHEN** `openspec/schemas/superspec/rules/review.md` and finalize step 9 are read
- **THEN** the Review rule holds the record-and-compare text once, the planning reviews take their slots
  from its Planning inputs section, and finalize step 9 gives only the head's slots: the question asked,
  the inputs, the allowed files, the stop's record and its side effects, and where the listing goes

#### Scenario: Batched fix edits a file outside the review
- **WHEN** the fix after the cap of a batched review changes a file of the change that is not a planning
  file under review and not `brainstorm.md`
- **THEN** the check reports it as a stray write and the step does not go on

### Requirement: A planning stop is recorded and cleared by the owner
When a planning fix stops on a stray write, the author SHALL write
`Stopped: stray write <files> by the fix of <finding> in <artifact>` under "Decided without you" in
`brainstorm.md`, report it to the owner in the task thread, and end the turn. `<artifact>` SHALL be the
artifact under review, or, for a batched or catch-up review, `batched review of <files>` or
`catch-up review of <files>` with the planning files the finding names, else the files the fixer reported
changing. The owner clears it by appending `, cleared` after dealing with the stray writes. The stop check,
stated once in `openspec/schemas/superspec/rules/stop-check.md` and named by a stub right after the question
boundary stub of every step after brainstorm, SHALL handle the line before anything else, the Review guard
included (a stop made in the session and cleared mid-step: at that point): without `, cleared`, report it
and stop; with `, cleared`, check the fix once, replace the line with the finding, the fix, the stray files
and the owner's call (without the fix if the owner reverted it), and go on. The stop check reads the
change's `brainstorm.md`, or the archived one once archived. The Planning inputs section of
`rules/review.md` SHALL say the same for a stop cleared within the same session.

#### Scenario: Planning stop is visible to a fresh session
- **WHEN** a fresh session enters any step after brainstorm and `brainstorm.md` holds a `Stopped:` line
  without `, cleared`
- **THEN** it reports the line and stops, writing no artifact

#### Scenario: Planning stop clears
- **WHEN** the `Stopped:` line ends in `, cleared`
- **THEN** the author checks the fix once, replaces the line with the finding, the fix, the stray files
  and the owner's call, and goes on
