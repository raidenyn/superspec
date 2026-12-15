## MODIFIED Requirements

### Requirement: Reviewer and round cap come from the run mark or defaults
The review rule SHALL choose the reviewer of every review, first that applies: (1) a reviewer model the
owner named for reviews in the task thread (outside a conductor run, the session), as a cell
`<instance>/<model id>#<effort>` (only with all three parts) or a model id, alias or family name with
an optional effort, a two-part value (split at the first `/`) being routed as a cell at the session's
effort, holding for
every later review of the change until the owner changes it unless the owner limited it, the chosen
model and effort being passed in the form the session host's in-session subagent tool takes (see below);
(2) the `reviewModel` cell of
`<git dir>/agent-harness/conductor-run.json`, read only, with `<git dir>` from
`git -C <Session checkout> rev-parse --git-dir` once the change's `apply.md` records a `Session checkout`,
else from `git rev-parse --git-dir`,
split at the first `/` and the last `#` into provider instance, model id and effort; (3) a separate child
agent on the session's own model. Host routing files and agent definitions (`AGENTS.md`, `CLAUDE.md`, a
host's reviewer agent, a skill's model advice such as Superpowers' Model Selection) SHALL NOT count as the
owner's instruction and SHALL NOT change the reviewer. The owner's instruction SHALL be listed once under
"Decided without you" as `Reviewer: <used> for <scope> (owner instruction: "<words>")`, `<scope>` being `all reviews` or the reviews it
was limited to (`planning reviews`, `apply reviews`, `head review`, an artifact id, or `this review`), a
changed instruction adding a new line; a withdrawal SHALL be listed as
`Reviewer: default for <scope> (owner instruction: "<words>")` and means no owner instruction for that
scope; an instruction naming no model or family SHALL be listed as
`Reviewer instruction not used: "<words>"` and not used; when the thread is not visible the newest line
whose scope covers the current review SHALL be taken as the owner's instruction, a `this review` line
covering no later review.
The cap SHALL be the run mark's `reviewRounds`, else 5, for every review except the apply phase's task
reviews, which keep the executor's fix loop and cap (see `apply-reviews`); the owner's model instruction
SHALL NOT change it. An owner-named model given without an effort SHALL run at the session's effort where
the host exposes it, else without an effort flag. The choice SHALL hold except as "An unavailable reviewer is retried once, then replaced by the
session's model" says. A missing or invalid field, or a cell without three non-empty parts, SHALL fall
back to its default and be listed under "Decided without you". A cell SHALL apply on every session host
and SHALL NOT be treated as not applying. The session host's in-session subagent tool SHALL start the
reviewer, read-only for rounds and allowed to edit for the fix, and the reviewer SHALL be trusted: the
tool is used as it is even where it cannot pin a model id or restrict writes. The chosen model and
effort SHALL be passed in the form that tool takes: on Claude Code only the family aliases `opus`,
`sonnet`, `haiku` and `fable` with an optional effort, so a Claude model id (starting with `claude-`)
runs under its family's alias and another model cannot be started; on OpenCode a model id goes as
`<provider>/<model>#<variant>`, the cell's instance being the provider when the model id has no `/`,
and a call the tool rejects for a missing variant SHALL be rerun at once on the same model without
`#<effort>`, that rerun SHALL NOT be the round's retry, and it SHALL be listed as
`Reviewer for <step>: <model> has no variant <effort>; ran without it`. When the tool cannot start a
child on the chosen model and effort, the round SHALL count as failed with reason `cannot start`.

#### Scenario: Run mark with two rounds
- **WHEN** the run mark holds `reviewRounds: 2` and a `reviewModel` cell, and the owner named no reviewer
- **THEN** the agent runs at most 2 review rounds with a reviewer on that cell's model

#### Scenario: No run mark
- **WHEN** no run mark exists and the owner named no reviewer
- **THEN** the agent runs at most 5 review rounds with a separate child agent on the session's own model

#### Scenario: Partial run mark
- **WHEN** the run mark exists but `reviewRounds` is missing or not a number
- **THEN** the cap is 5 and the fallback is listed under "Decided without you"

#### Scenario: Owner names the reviewer in the thread
- **WHEN** the run mark names `opencode/openai/gpt-6.2-sol#medium` and the owner wrote in the task thread
  to run reviews on `claude-opus-5-5`
- **THEN** the reviews run on the owner's model (the family alias `opus` where the host's tool takes
  only aliases), the cap stays the run mark's `reviewRounds`, and
  "Decided without you" lists `Reviewer: claude-opus-5-5 for all reviews (owner instruction: "<words>")`
  once

#### Scenario: Owner limits the instruction to one review
- **WHEN** the owner asked for one review of the planning artifacts on Fable, and `brainstorm.md` lists
  `Reviewer: claude-fable-5-2 for this review (owner instruction: "Review with Fable")`
- **THEN** a later apply or head review does not run on Fable because of that line

#### Scenario: Owner withdraws the instruction
- **WHEN** `brainstorm.md` lists `Reviewer: claude-opus-5-5 for all reviews (owner instruction: "...")`
  and, later, `Reviewer: default for all reviews (owner instruction: "go back to the default")`
- **THEN** the next review runs on the run mark's cell, else the session's own model

#### Scenario: Owner names a family
- **WHEN** the owner wrote "run the reviews on Claude Opus" in a Claude Code session
- **THEN** the reviewer is started with the session host's in-session subagent tool on the alias `opus`
  at the session's effort, and the `Reviewer:` line records `opus` and the owner's words

#### Scenario: OpenCode cell from a Claude Code session
- **WHEN** a Claude Code session reads the cell `opencode/openai/gpt-6.2-sol#medium`
- **THEN** the round fails with reason `cannot start`, and the retry and fallback follow

#### Scenario: OpenCode model without the effort variant
- **WHEN** the cell is `opencode/big-pickle#low` and OpenCode's subagent tool rejects the variant
- **THEN** the round is rerun at once on `opencode/big-pickle`, the rerun is not the round's retry,
  and "Decided without you" lists `Reviewer for <step>: opencode/big-pickle has no variant low; ran without it`

#### Scenario: OpenCode provider as instance
- **WHEN** an OpenCode session reads the cell `ollama-cloud/<model>#low`
- **THEN** the reviewer runs with the host's in-session subagent tool on `ollama-cloud/<model>#low`

#### Scenario: Resumed session reads the record
- **WHEN** a new session starts the apply phase and `brainstorm.md` lists
  `Reviewer: claude-opus-5-5 for all reviews (owner instruction: "<words>")`
- **THEN** its reviews run on the recorded model (the family alias `opus` where the host's tool takes only
  aliases)

#### Scenario: Routing file names another reviewer
- **WHEN** the run mark names `claudeAgent/claude-opus-5-5#medium`, the session runs on Claude Code and
  the machine's `AGENTS.md` routes reviews to an OpenCode `reviewer` agent on `openai/gpt-6.2-sol`
- **THEN** the reviewer is started with the session host's in-session subagent tool on the model's
  family alias `opus` at effort `medium`, not by the routing file

#### Scenario: Cell's host cannot start it
- **WHEN** the run mark's cell names a model and effort the session host's in-session subagent tool
  cannot start
- **THEN** the round fails with reason `cannot start`, and the retry and the fallback follow

### Requirement: The reviewer fixes once after the cap
After the last round of a planning review or the head review (not an apply review, see
`apply-reviews`), every critical or high finding of that round the author did not fix, rejected ones
included, SHALL count as open. When one is open, the reviewer of the last completed round SHALL be started once more, allowed to
write, to fix it, with the session host's in-session subagent tool (trusted), and its fix SHALL be
checked for stray writes. When the
check finds none, the author SHALL check the fix once and the check round SHALL then run; the step SHALL
go on only when the check round finds no critical or high finding, or once the owner has cleared the
`open after check` stop, and SHALL list each such finding and
its fix under "Decided without you": in the change's `brainstorm.md` for planning, from which
finalize copies it into the pull request, and in the archived `brainstorm.md` and the PR body for the
head. When the check finds a stray write, the step SHALL NOT go on until the owner has cleared it. The fix SHALL count as failed only when its call fails
or cannot start, and a failed fix SHALL get the same one retry, fallback to the session's own model, listing
and stop as a failed round. The stray-write record SHALL be taken once before the fix's first attempt
and compared after every attempt, failed ones included; a stray write SHALL stop the step with no further
attempt, and the fix's fallback listing SHALL be written only after its last comparison. A fix that fails
for good with no stray write SHALL stop the step as a stray write does, with `fix failed (<reason>)` in
place of `stray write <files>` in the `Stopped:` or `Head review stopped` line, and SHALL be cleared the
same way.

#### Scenario: High finding open after the cap
- **WHEN** the cap is reached and a high finding is still open
- **THEN** the reviewer makes one fix, the fix is checked for stray writes and finds none, the author
  checks it once, the check round runs and finds no critical or high finding, the step goes on, and the
  finding and fix are listed under "Decided without you"

#### Scenario: Stray write after the cap
- **WHEN** the reviewer's fix after the cap changes a file its prompt did not allow
- **THEN** the step does not go on and the stop is recorded for the owner

#### Scenario: Fix run fails
- **WHEN** the writable fix on the run mark's model fails twice
- **THEN** the fix runs on a child on the session's own model, and the switch is listed

### Requirement: An unavailable reviewer is retried once, then replaced by the session's model
After a failed round the same reviewer SHALL be started once more for that round. When the retry also
fails, the rest of that review SHALL run on a separate child agent on the session's own model and
effort where the host exposes it (else without an effort flag), started with the session host's in-session
subagent tool whatever the chosen reviewer's model, with completed rounds still counted, and the switch SHALL be
listed under "Decided without you", with the review's other listings, as
`Reviewer for <step>: <cell> failed (<reason>); used <session model>`, `<cell>` being the run mark's cell
or, for an owner's instruction, the reviewer as used (the cell, model id or host alias, e.g. `opus`), `<step>` being the artifact id, `batched review` for the batched review,
`catch-up review` for a catch-up review, `task <N>` for a task review of the apply phase (the plan's task
number), `whole-branch review` for the apply phase's whole-branch review and its re-reviews, or `head`,
`<session model>` the session's model id, and `<reason>` `error: <line>` (`<line>`, colour codes
removed, the first line of the tool error or of the output starting with `Error`, else the first
non-empty line), `timeout`, `no verdict` or `cannot start`. Each review SHALL start from the chosen
reviewer (the owner's model, else the run mark's cell) again. When a reviewer already on the session's own
model (by default, by the fallback, or because the owner's model or the cell names it) fails a round and
that round's retry, the review SHALL stop and ask in the task thread (or, outside a conductor run, the
session).

#### Scenario: Run mark's model out of quota
- **WHEN** a run mark names `opencode/openai/gpt-6.2-sol#medium` and both the round and its retry fail
- **THEN** the remaining rounds of that review run on a child on the session's own model, and
  "Decided without you" lists the cell, the reason line and the session model

#### Scenario: Next step tries the mark again
- **WHEN** the proposal review fell back and the design review starts
- **THEN** the design review's first round runs on the run mark's cell

#### Scenario: Owner's model falls back
- **WHEN** the owner named `claudeAgent/claude-fable-5-2#high` for reviews, the session runs on another
  model, and a round and its retry fail
- **THEN** the rest of that review runs on the session's own model, "Decided without you" lists
  `Reviewer for <step>: claudeAgent/claude-fable-5-2#high failed (<reason>); used <session model>`, and
  the next review starts on the owner's model again

#### Scenario: Retry succeeds
- **WHEN** a round fails and its retry returns a `Verdict:` line
- **THEN** the review goes on with the same reviewer and nothing is listed

#### Scenario: No run mark and the session's model fails
- **WHEN** there is no run mark, the owner named no reviewer, and the round and its retry on the
  session's own model both fail
- **THEN** the review stops and asks in the task thread or the session

#### Scenario: Batched review fell back
- **WHEN** the batched review's reviewer on the run mark's cell fails a round and its retry
- **THEN** "Decided without you" lists `Reviewer for batched review: <cell> failed (<reason>); used <session model>`

## REMOVED Requirements

### Requirement: A round without a verdict has failed

**Reason**: the reviewer is now a subagent tool call, not a CLI command with an exit status.

**Migration**: replaced by the ADDED requirement "A round without a verdict fails".

### Requirement: Review rounds run read-only where the host allows

**Reason**: reviewers are now started with the host's in-session subagent tool and trusted; the CLI recipe and restriction requirements are removed.

**Migration**: none; the rule and the fork's docs no longer claim a read-only restriction.

### Requirement: The writable fix leaves nothing running after it returns

**Reason**: reviewers are now started with the host's in-session subagent tool and trusted; the CLI recipe requirement is removed.

**Migration**: none; the stray-write check on the fix after the cap still applies.

### Requirement: The OpenCode fixer is narrowed

**Reason**: reviewers are now started with the host's in-session subagent tool and trusted; the CLI permission-map requirement is removed.

**Migration**: none; the fixer's allowed files are still named in its prompt and stray writes stop the step.

## ADDED Requirements

### Requirement: A round without a verdict fails
In each round the reviewer SHALL be asked to end its answer with the line
`Verdict: <n> critical, <n> high, <n> low` as plain text with the numbers filled in; the check
removes Markdown emphasis, backticks and colour codes from the line. A round SHALL count as failed
when the reviewer call fails, when its last non-empty output line is not such a verdict, or when the
session host's in-session subagent tool cannot start a child on the reviewer's model and effort. A call
killed by the host's time limit SHALL NOT count as failed; it SHALL be rerun once, that rerun SHALL be
the round's retry, and if it is killed too the round has failed. A failed round SHALL give no findings, even if its output
contains some, SHALL NOT count toward the round cap or the head review's `<rounds>`, and SHALL NOT end the review as a round with no
critical or high finding. The rule SHALL be stated once, in the Review rule of
`openspec/schemas/superspec/rules/review.md`, which every planning review (per artifact, batched or
catch-up), every apply review (Apply reviews) and the head review (finalize step 9) follow; `schema.yaml`
SHALL NOT repeat it.

#### Scenario: Provider error in the output
- **WHEN** the reviewer call fails with an error naming `ChatGPT usage limit reached`
- **THEN** the round has failed, its output is not read as findings and the round count does not grow

#### Scenario: Call returns but there is no verdict
- **WHEN** the reviewer call returns and its last non-empty output line is not a filled-in
  `Verdict:` line
- **THEN** the round has failed

#### Scenario: Extracted findings are empty
- **WHEN** a wrapper extracts no findings from a round whose reviewer call failed
- **THEN** the round is not taken as clean and the review does not end on it

#### Scenario: One statement of the rule
- **WHEN** the instructions of proposal, design, specs, tasks, plan, apply and the `apply:` block,
  including its step 2 stub for the executor's reviews, are searched for
  `Verdict: <n> critical, <n> high, <n> low`
- **THEN** none contains it, and `rules/review.md` does
