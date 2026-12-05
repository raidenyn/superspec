## MODIFIED Requirements

### Requirement: Reviewer and round cap come from the run mark or defaults
The review rule SHALL choose the reviewer of every review, first that applies: (1) a reviewer model the
owner named for reviews in the task thread (outside a conductor run, the session), as a cell
`<instance>/<model id>#<effort>` (only with all three parts) or a model id, alias or family name with
an optional effort, a two-part value (split at the first `/`) being routed as a cell at the session's
effort by the same instance order as a cell (`claudeAgent`, `opencode`, then the any-instance order), holding for
every later review of the change until the owner changes it unless the owner limited it, an alias or
family being passed as the alias its host accepts or resolved to the newest model id of that family the
host lists, a Claude model going to Claude Code, and any other bare model id to OpenCode's provider lookup when
`opencode` is installed, else to the session host, the effort being passed as is to the host that runs
it; (2) the `reviewModel` cell of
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
back to its default and be listed under "Decided without you". A cell SHALL apply on every session host:
its instance names the host whose CLI recipe starts the child (`claudeAgent` Claude Code, `opencode`
OpenCode, where a model id without `/` is a model of OpenCode's own `opencode` provider); any other instance, on any session host, goes to OpenCode as the provider when `opencode models`
lists it, else to Claude Code with the instance dropped for a Claude model id (one starting with `claude-`, or a Claude Code alias `opus`, `sonnet`, `haiku`, `fable`), else to the one OpenCode
provider listing the model id; and when the instance's CLI is not installed or not allowed, or no mapping
starts a child on that model, the round SHALL count as failed with reason `cannot start`; the cell SHALL
NOT be treated as not applying. On OpenCode, a run that exits non-zero with
`Variant unavailable for <model>: <effort>` SHALL be rerun at once on the same model without `#<effort>`,
that rerun SHALL NOT be the round's retry, and it SHALL be listed as
`Reviewer for <step>: <model> has no variant <effort>; ran without it`. How each host starts that child, read-only for rounds and writable for
the fix, SHALL be read from the fork's `INTEGRATION.md`, and it SHALL leave no file in the worktree.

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
- **THEN** the reviews run on `claude-opus-5-5`, the cap stays the run mark's `reviewRounds`, and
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
- **WHEN** the owner wrote "run the reviews on Claude Opus" in an OpenCode session
- **THEN** the reviewer is started by Claude Code's recipe with `--model opus`, and the `Reviewer:` line
  records `opus` and the owner's words

#### Scenario: OpenCode cell from a Claude Code session
- **WHEN** a Claude Code session reads the cell `opencode/openai/gpt-6.2-sol#medium`
- **THEN** the reviewer is started by OpenCode's recipe with `-m openai/gpt-6.2-sol#medium`, not by
  `claude -p`

#### Scenario: OpenCode model without the effort variant
- **WHEN** the cell is `opencode/big-pickle#low` and OpenCode exits 1 with
  `Error: Variant unavailable for opencode/big-pickle: low`
- **THEN** the round is rerun at once with `-m opencode/big-pickle`, the rerun is not the round's retry,
  and "Decided without you" lists `Reviewer for <step>: opencode/big-pickle has no variant low; ran without it`

#### Scenario: OpenCode provider as instance
- **WHEN** a Claude Code or OpenCode session reads the cell `ollama-cloud/<model>#low` and
  `opencode models` lists the provider `ollama-cloud`
- **THEN** the reviewer runs on OpenCode with `-m ollama-cloud/<model>#low`, not as `claude -p`

#### Scenario: Resumed session reads the record
- **WHEN** a new session starts the apply phase and `brainstorm.md` lists
  `Reviewer: claude-opus-5-5 for all reviews (owner instruction: "<words>")`
- **THEN** its reviews run on `claude-opus-5-5`

#### Scenario: Routing file names another reviewer
- **WHEN** the run mark names `claudeAgent/claude-opus-5-5#medium`, the session runs on OpenCode and the
  machine's `AGENTS.md` routes reviews to an OpenCode `reviewer` agent on `openai/gpt-6.2-sol`
- **THEN** the reviewer is started by Claude Code's recipe on `claude-opus-5-5` at effort `medium`, not
  by the routing file

#### Scenario: Cell's host cannot start it
- **WHEN** the run mark's cell names `claudeAgent/...` and `claude` is not installed or not allowed
- **THEN** the round fails with reason `cannot start`, and the retry and the fallback follow

### Requirement: An unavailable reviewer is retried once, then replaced by the session's model
After a failed round the same reviewer SHALL be started once more for that round. When the retry also
fails, the rest of that review SHALL run on a separate child agent on the session's own model and
effort where the host exposes it (else without an effort flag), started by the session host's own recipe
whatever the chosen reviewer's instance, with completed rounds still counted, and the switch SHALL be
listed under "Decided without you", with the review's other listings, as
`Reviewer for <step>: <cell> failed (<reason>); used <session model>`, `<cell>` being the run mark's cell
or, for an owner's instruction, the reviewer as used (the cell, model id or host alias, e.g. `opus`), `<step>` being the artifact id, `batched review` for the batched review,
`catch-up review` for a catch-up review, `task <N>` for a task review of the apply phase (the plan's task
number), `whole-branch review` for the apply phase's whole-branch review and its re-reviews, or `head`,
`<session model>` the session's model id, and `<reason>` `exit <code>: <line>` (`<line>`, colour codes
removed, the first output line starting with `Error`, else the first non-empty stdout line, else the
first non-empty line), `timeout`, `no verdict` or `cannot start`. Each review SHALL start from the chosen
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

### Requirement: Review rounds run read-only where the host allows
Review rounds SHALL run the reviewer with the host's read-only restriction for a child agent where the
host offers one, and otherwise trust it. The fork's `INTEGRATION.md` SHALL record, for Claude Code and
OpenCode, which restriction was found by trial, or "none, trusted", and SHALL say how a failed round
shows on that host (exit status and where the error is printed, by trial or "cannot confirm"), that
only the reviewer command's exit status and the `Verdict:` line, read from the full output, decide
whether a round ran, and that a child that cannot start on the model is a failed round while an effort
that cannot be confirmed is passed as the host's effort setting and the run goes on without asking. It
SHALL name, for each cell instance it knows (`claudeAgent` for Claude Code, `opencode` for OpenCode), the
host whose CLI recipe starts the child, how the model id and effort map to that recipe, and, for OpenCode,
how an instance no host is named for is mapped to a provider, each as found by a dated trial with the
host versions seen, or "cannot confirm"; it SHALL NOT say the mapping was not exercised.

#### Scenario: Restriction recorded per host
- **WHEN** `openspec/schemas/superspec/INTEGRATION.md` is read
- **THEN** it has a "Reviewer restriction" section naming, for Claude Code and OpenCode, the restriction
  found or "none, trusted", and how to start a read-only and a writable child on a given model

#### Scenario: Failed round documented
- **WHEN** the "Reviewer restriction" section is read
- **THEN** it says, per host, the exit status and the stream (stdout or stderr) of a provider error, as
  found by trial or "cannot confirm", and that findings extracted from the output never make a failed
  round clean

#### Scenario: Instance-to-host mapping recorded
- **WHEN** the "Reviewer restriction" section is read
- **THEN** it names Claude Code for `claudeAgent` and OpenCode for `opencode`, gives the flags each cell
  part maps to, says how OpenCode maps an unknown instance or that it cannot start it, and records the
  date and host versions of the trial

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
catch-up), every apply review (Apply reviews) and the head review (finalize step 9) follow; `schema.yaml`
SHALL NOT repeat it.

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
- **WHEN** the instructions of proposal, design, specs, tasks, plan, apply and the `apply:` block,
  including its step 2 stub for the executor's reviews, are searched for
  `Verdict: <n> critical, <n> high, <n> low`
- **THEN** none contains it, and `rules/review.md` does

### Requirement: The fork lists the reviews as a difference from upstream
The schema README's "Fork" section SHALL list the planning and head reviews as a difference from
upstream, including the review mode (batched or per-artifact review of planning artifacts), the reviewer
order (owner's instruction, run mark's cell, session's model), the apply reviews and that the rule lives
in `rules/review.md`; its "Executors" entry SHALL no longer call the executors' reviews the only ones nor
say apply requests no extra review, and the schema's name, folder and `version: 6` SHALL stay unchanged.

#### Scenario: Fork section lists the reviews
- **WHEN** the schema README's "Fork" section is read
- **THEN** it has an entry for the reviews by a separate reviewer that names the review mode, and the
  Executors entry does not say "the only ones"

#### Scenario: Fork section names the reviewer order and apply reviews
- **WHEN** the schema README's "Fork" section is read
- **THEN** its Reviews entry names the owner's instruction, the run mark's cell and the session's model
  in that order and the apply reviews, and its Executors entry does not contain "requests no extra
  review"

### Requirement: Rounds end on no open critical or high finding
In each round of a planning review or the head review the reviewer SHALL return findings classed critical, high or low (Superpowers' code
reviewer's Critical, Important and Minor), and the author SHALL fix the findings it accepts or record why
it rejects a critical or high one; the next round SHALL judge the fixes and rejections. The review SHALL
end after a round with no critical or high finding, or when the cap is reached. Apply reviews follow
the `apply-reviews` capability instead.

#### Scenario: Clean round ends the review
- **WHEN** a round returns only low findings
- **THEN** the review ends and the step goes on

#### Scenario: Rejected finding
- **WHEN** the author rejects a critical finding with a reason
- **THEN** the next round judges it, and the review does not end on the round that raised it

### Requirement: The reviewer fixes once after the cap
After the last round of a planning review or the head review (not an apply review, see
`apply-reviews`), every critical or high finding of that round the author did not fix, rejected ones
included, SHALL count as open. When one is open, the reviewer of the last completed round SHALL be started once more, allowed to
write, to fix it, by the host's writable recipe, and its fix SHALL be checked for stray writes. When the
check finds none, the author SHALL check the fix once; the step SHALL then go on and list each such
finding and its fix under "Decided without you": in the change's `brainstorm.md` for planning, from which
finalize copies it into the pull request, and in the archived `brainstorm.md` and the PR body for the
head. When the check finds a stray write, the step SHALL NOT go on until the owner has cleared it. The fix SHALL count as failed only when its command exits
non-zero or cannot start, and a failed fix SHALL get the same one retry, fallback to the session's own model, listing
and stop as a failed round. The stray-write record SHALL be taken once before the fix's first attempt
and compared after every attempt, failed ones included; a stray write SHALL stop the step with no further
attempt, and the fix's fallback listing SHALL be written only after its last comparison. A fix that fails
for good with no stray write SHALL stop the step as a stray write does, with `fix failed (<reason>)` in
place of `stray write <files>` in the `Stopped:` or `Head review stopped` line, and SHALL be cleared the
same way.

#### Scenario: High finding open after the cap
- **WHEN** the cap is reached and a high finding is still open
- **THEN** the reviewer makes one fix, the fix is checked for stray writes and finds none, the author
  checks it once, the step goes on, and the finding and fix are listed under "Decided without you"

#### Scenario: Stray write after the cap
- **WHEN** the reviewer's fix after the cap changes a file its prompt did not allow
- **THEN** the step does not go on and the stop is recorded for the owner

#### Scenario: Fix run fails
- **WHEN** the writable fix on the run mark's model exits non-zero twice
- **THEN** the fix runs on a child on the session's own model, and the switch is listed
