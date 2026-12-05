## Why

The Review rule covers only planning reviews and the head review. Task reviews and the whole-branch
review in apply follow Superpowers' own Model Selection, so a run mark's cell was read as not applying
on OpenCode and every apply review ran on a model a host routing file chose (raidenyn/superspec#9).
The rule also has no place for the owner's reviewer instruction in the thread, the OpenCode mapping
from a cell's instance to a provider was never tried, and a fix after the whole-branch re-review
reached verify unreviewed.

## What Changes

**Reviewer choice**
- From: the run mark's `reviewModel` cell, else the session's own model; nothing about the owner or
  host routing files; a cell for another host's instance was read as not applying.
- To: the owner's reviewer instruction in the thread, then the run mark's cell, then the session's own
  model. Host routing files (`AGENTS.md`, `CLAUDE.md`, agent definitions) never override it. A cell
  applies on every session host: its instance names the host whose CLI starts the reviewer
  (`claudeAgent` is Claude Code's `claude -p`, `opencode` is `opencode run --standalone`), from any
  session host; any other instance goes, from any session host, to OpenCode as the provider when
  `opencode models` lists it, else to Claude Code with the instance dropped for a Claude model id, else
  to the one OpenCode provider listing the model id. An owner-named model id with `/` is passed to
  OpenCode as `-m <model id>`. An owner's alias or family name ("Opus") is passed as the alias its host
  accepts or resolved to the newest model id of that family, a Claude model (id, alias or family)
  going to Claude Code and any other bare model id to OpenCode's provider lookup when `opencode` is
  installed, else to the session host; without an effort, the
  session's effort where the host exposes it. An OpenCode
  model without the effort's variant is rerun at once without `#<effort>` and listed (the apply-time
  trial found that OpenCode checks variants). When the instance's CLI is missing or not allowed, or no
  mapping starts the model, the round has failed (`cannot start`), followed by the retry and the fallback, which still uses the session host's recipe. An owner-named reviewer is listed once and falls back like a cell.
- Reason: three different models reviewed the same kind of run depending on host files and thread
  requests.
- Impact: non-breaking; makes the default order explicit.

**Apply reviews**
- From: `subagent-driven-development` (2a) and `executing-plans` (2b) start their reviewers with the
  in-session subagent tool on a model their own Model Selection picks (or, in 2b without a subagent tool,
  review themselves); their prompts ask for no `Verdict:` line, and failed review rounds have no rule.
  The `apply:` block says "The skill reviews each task and then the whole branch itself, so request no
  extra review."
- To: a new "Apply reviews" section in `rules/review.md`, named by a stub in the `apply:` block for 2a
  and 2b, replacing that sentence. Every review the executor runs (2a: each task review and scoped
  re-review, the whole-branch review and its re-reviews; 2b: the whole-branch review and its re-reviews,
  never a self-review) uses the Review rule's reviewer choice, started by the host's read-only
  command-line recipe in `INTEGRATION.md` (the in-session subagent tool cannot pin a model id on Claude Code and cannot run read-only on OpenCode; the CLI
  needs no subagent tool). The executor's own prompt template and review package are passed to that
  child as the prompt body only (the template's model line and Model Selection advice dropped), with the
  Review rule's `Verdict:` request added: Critical, Important and Minor map to critical, high and low; a
  spec-compliance ❌ counts as at least high; in a re-review a NOT ADDRESSED finding keeps its original
  class and new breakage counts by its own severity. "⚠️ Cannot verify" items are graded by the
  controller as the executor already does; a confirmed gap is handled like a high finding. Failed rounds get the Review rule's
  retry, fallback (`<step>` `task <N>` or `whole-branch review`), listing and stop; a host that cannot
  start the child is a failed round (`cannot start`). That stop is added to the things that stop a
  running plan in both executors (`subagent-driven-development`'s and `executing-plans`' "only these"
  lists), stated in the Apply reviews section, which the 2a and 2b stub tells the executor to follow; the executor does not rule it away. The Review rule's
  writable reviewer fix after the cap, its stray-write check, its stop record and its outcome values are
  not used in apply. The executor keeps its task fix loop and its cap;
  implementers keep its Model Selection.
- Reason: the run mark's cell was ignored and a host routing file picked every apply reviewer.
- Impact: non-breaking for specs; apply reviews may run on a different model, and more slowly, than
  before, and 2b on a host that can start no reviewer child now stops and asks instead of reviewing
  itself.

**Listing and record**
- Apply reviews list under "Decided without you" in the change's `brainstorm.md` (in the worktree), as
  the question boundary says for apply; finalize copies it into the pull request.
- The owner's reviewer instruction is recorded there once as
  `Reviewer: <used> for <scope> (owner instruction: "<words>")`, `<scope>` being `all reviews` or the reviews it was limited to (`this review`
  for a single review the owner asked for); a later change adds a new line, a withdrawal is recorded as
  `Reviewer: default for <scope> (...)`, and an instruction naming no model or family is listed as
  `Reviewer instruction not used: "<words>"`. A later step or a resumed session that never saw the
  thread message takes the reviewer from the newest line whose scope covers its review. An
  instruction first given at finalize is recorded with the head review's listings, in the archived
  `brainstorm.md` and the pull request body.

**Whole-branch re-review**
- From: `subagent-driven-development`'s `final-review.md` allows one fix wave and exactly one scoped
  re-review ("There is no second fix wave"), and `executing-plans` says "Do not dispatch a re-review"
  and "There is no second fix pass";
  in the run of raidenyn/agentic-development-skills#108 the controller then fixed a Critical left open and
  went on to verify unreviewed.
- To: a whole-branch loop that overrides those limits in both executors and replaces their single fix
  wave. It starts at the whole-branch review (round 1); when a round has a critical or high finding,
  one fix subagent (2a) or the session (2b) fixes that round's critical and high findings under
  test-driven development (under 2a in round 1 every finding, as its fix wave does), and the next round is a scoped re-review of the range from the head the last round saw
  to `HEAD` (under 2a the executor's own scoped re-review is round 2; under 2b its prompt is
  `subagent-driven-development`'s `re-review-prompt.md`). Rounds go on, on the same reviewer choice,
  until one has no critical or high finding or the Review rule's cap (run mark's `reviewRounds`, else 5)
  is reached. Any other change to the branch after the whole-branch review is re-reviewed the same way
  before the receipt; the controller does not commit an unreviewed fix, and does not re-grade downward, park or
  decline a critical or high finding before the cap (the executors' downward re-grade and rulings apply to low
  findings and to findings left after the cap). Low findings follow the executor's own handling (2a fixes
  them in its fix wave, 2b defers them); a fix of a low finding after the last round is a change to the
  branch and is re-reviewed like any other. After the cap the controller changes no code and only lists
  the open findings; a fix of a low finding that would need a round beyond the cap is not made, and the
  finding is listed or deferred as the executor does (a cap of 1 still gives one re-review of round 1's fix when round 1 has a critical or high
  finding). Code fixed for a verify FAIL after the receipt is not
  re-reviewed by this loop: verify runs again and the head review covers it. Findings still critical or high at the cap are listed under "Decided without you", and
  the run goes on to the receipt and verify.
- Reason: a Critical left open at 13:43 in raidenyn/agentic-development-skills#108.
- Impact: non-breaking; more review rounds in apply when the whole-branch review finds problems.

**Instance-to-host mapping**
- From: `INTEGRATION.md` says the mapping from a cell's instance name to an OpenCode provider was not
  exercised ("cannot confirm"), and names no host per instance.
- To: trialled with the OpenCode found on the host at apply time (v2.4.3 when planned), the date and
  the version actually seen recorded, including a `claudeAgent` cell started with `claude -p` from an
  OpenCode session and an `opencode` cell started from Claude Code, and written down as an
  instance-to-host table;
  what the trial does not settle keeps "cannot confirm". The spec states only the rule: an instance the
  host cannot map is a failed round with reason `cannot start`.
- Impact: documentation of host behaviour.

## Capabilities

### New Capabilities
- `apply-reviews`: task reviews, scoped re-reviews, the whole-branch review and its re-reviews in the
  apply phase follow the Review rule's reviewer choice and failed-round handling, and a change after the
  whole-branch review is re-reviewed before the receipt.

### Modified Capabilities
- `artifact-and-head-review`:
  - "Reviewer and round cap come from the run mark or defaults": the owner's instruction, the order, host
    routing files not overriding it, a cell applying on every host, the `Reviewer:` record.
  - "An unavailable reviewer is retried once, then replaced by the session's model": an owner-named
    reviewer falls back like a cell; `<step>` gains `task <N>` and `whole-branch review`; an instance the
    host cannot map is `cannot start`.
  - "Review rounds run read-only where the host allows": `INTEGRATION.md` records the instance-to-host
    table and the OpenCode mapping of an unknown instance by trial.
  - "A round without a verdict has failed": apply reviews follow it too, and the `apply:` block's stub
    does not repeat it.
  - "Rounds end on no open critical or high finding" and "The reviewer fixes once after the cap": limited
    to planning and head reviews; apply reviews follow `apply-reviews`.
  - "The fork lists the reviews as a difference from upstream": the README's Reviews entry names the
    reviewer order and the apply reviews; the Executors entry no longer says apply requests no extra
    review.
- `shared-schema-rules`:
  - "Shared instruction text lives in rule files": `rules/review.md` gains the Apply reviews section, and
    the Review rule's reviewer choice is no longer the old "Separate review" paragraph word for word.
  - "Steps name the rule file in a stub": the `apply:` block's 2a and 2b name it.
  - "Docs describe the rule files": `docs/project-layout.md` describes `review.md` as also holding the
    apply reviews.
    The `docs/workflow-details.md` update is a doc change with no spec of its own.

## Impact

- `openspec/schemas/superspec/rules/review.md`: Review rule (reviewer choice), new "Apply reviews"
  section.
- `openspec/schemas/superspec/schema.yaml`: `apply:` block steps 2a and 2b name the Apply reviews
  section; the "request no extra review" sentence of 2a is replaced.
- `openspec/schemas/superspec/INTEGRATION.md`: touch points for the executors' reviews; OpenCode run
  mark cell mapping from the trial.
- `openspec/schemas/superspec/README.md`, `docs/workflow-details.md`, `docs/project-layout.md`: describe
  the change.
- Repositories that copy the schema get the new behaviour on their next update; no migration.
