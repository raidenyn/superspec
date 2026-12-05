## Context

The Superspec schema (`openspec/schemas/superspec/`) has one Review rule in `rules/review.md`. The planning
reviews (per artifact, batched, catch-up) and the head review (finalize step 9) follow it: reviewer and
cap from the run mark (`<git dir>/agent-harness/conductor-run.json`, `reviewModel` and `reviewRounds`), else
the session's own model and 5 rounds; a `Verdict:` line per round; a failed round retried once, then the
rest of the review on the session's own model, listed as `Reviewer for <step>: <cell> failed (<reason>);
used <session model>`; a stop and ask when the session's own model fails.

The apply phase (the `apply:` block, steps 2a and 2b) runs `superpowers:subagent-driven-development`
(2a) or `superpowers:executing-plans` (2b, no subagent support) and says "The skill reviews each task and
then the whole branch itself, so request no extra review." In Superpowers 7.0.2:

- 2a dispatches a task reviewer after each task (`task-reviewer-prompt.md`, a review package from
  `scripts/review-package`), runs a fix loop with scoped re-reviews (`references/fix-loop.md`), then one
  whole-branch review (`references/final-review.md`, `requesting-code-review/code-reviewer.md`), one fix
  wave and exactly one scoped re-review; residual findings are adjudicated by the controller. Its "Model
  Selection" picks every subagent's model, reviewers included ("the most capable available model" for
  the whole-branch review).
- 2b has no task reviewer; it ends with one whole-branch review by a fresh reviewer when a subagent tool
  exists, else a self-review.

Nothing in the schema tells either executor which model reviews, what counts as a failed review, or what
happens to a fix made after the whole-branch re-review. Issue raidenyn/superspec#9 records the result: a
run mark cell `claudeAgent/claude-opus-5-5#medium` read as not applying on OpenCode, every apply review on
a model a routing file chose, owner requests in the thread with no place in the rule, and a controller fix
that went to verify unreviewed.

`INTEGRATION.md` › OpenCode › Run mark cell says the mapping from a cell's instance name to an OpenCode
provider was not exercised. OpenCode v2.4.3 and Claude Code are installed on this machine.

## Goals / Non-Goals

**Goals:**
- One reviewer choice, stated once in the Review rule, for every review: owner's instruction in the
  thread, then the run mark's cell, then the session's own model; host routing files never override it.
- Apply's task reviews, scoped re-reviews, whole-branch review and whole-branch re-reviews use that
  choice and the Review rule's failed-round handling.
- A change to the branch after the whole-branch review is re-reviewed before the receipt.
- The OpenCode mapping from a cell's instance to a provider is trialled and written down.

**Non-Goals:**
- The executor's task fix loop, its cap and breaker, its ledger and its implementer fixes stay as they are.
- Implementers keep the executor's Model Selection.
- No writable reviewer fix or stray-write check in apply: fixes stay with the executor's implementers.
- No repository review launcher (raidenyn/agentic-development-skills#145).
- No change to review mode, planning review recording, head review recording or the DAG.

## Decisions

### 1. Reviewer choice in the Review rule

Replace the opening "Reviewer and round cap" sentences of the Review rule with:

- **Reviewer**, first that applies:
  1. *Owner's instruction*: a reviewer model the owner named for reviews in the task thread (outside a
     conductor run, the session), as a cell (`<instance>/<model id>#<effort>`, only when all three parts
     are present) or a model id with an optional effort (a two-part value, such as `claudeAgent/claude-opus-5-5` or
     `openai/gpt-6.2-sol`, is routed by the same instance order as a cell, at the session's effort:
     `claudeAgent`, `opencode`, then the any-instance order; `openai` is a listed OpenCode provider, so
     `openai/gpt-6.2-sol` still runs as `-m openai/gpt-6.2-sol`). It holds for every later review of the change until
     the owner changes it, unless the owner limited it (e.g. "for the head review"). Record it once under
     "Decided without you" as `Reviewer: <used> for <scope> (owner instruction: "<words>")`, `<scope>` being `all reviews` or
     the reviews it was limited to (`planning reviews`, `apply reviews`, `head review`, an artifact id, or
     `this review` for one review the owner asked for); a changed instruction adds a new line. A
     withdrawal ("go back to the default") is recorded as
     `Reviewer: default for <scope> (owner instruction: "<words>")` and means no owner instruction for that
     scope. When the thread is not visible (a resumed or compacted session, a new session for apply), the
     newest line whose scope covers the current review is the owner's instruction; a `this review` line
     covers no later review. A model id without an instance goes to the host of its family (a Claude model
     to Claude Code; any other to OpenCode's provider lookup when `opencode` is installed, else the
     session host); without an effort, at the session's effort where
     the host exposes it. A family or alias name ("Opus", "Claude Opus", "Sonnet") is passed as the
     alias its host accepts (Claude Code: `opus`, `sonnet`, `haiku`, `fable`), else resolved to the newest
     model id of that family the host lists; the `Reviewer:` line records the owner's words and what was
     used. A message that names no model or family
     ("use a strong model") is not a reviewer instruction; list it once as
     `Reviewer instruction not used: "<words>"`.
  2. *Run mark's cell*: `reviewModel`, split at the first `/` and the last `#`, as today.
  3. *Session's own model*, as today.
- Host routing files and agent definitions (`AGENTS.md`, `CLAUDE.md`, an OpenCode `reviewer` agent, a
  skill's model advice such as Superpowers' Model Selection) are not the owner's instruction and never
  change the reviewer.
- **Round cap**: unchanged (run mark's `reviewRounds`, else 5). The owner's model instruction does not
  change it.
- **Fallback**: the owner's reviewer is treated like a cell: `<cell>` in the fallback listing is the
  reviewer as used (cell, model id or host alias); a failed round and its retry move the rest of that review to the session's own
  model; the next review starts from the chosen reviewer (owner's model, else cell) again, replacing
  "each review starts from the cell again". If the chosen reviewer is the session's own model (the owner's
  model or the cell naming the session's model id, the default, or the fallback), a failed round and
  retry stop and ask, as today.
- **`<step>` values**: the Review rule's list gains `task <N>` (the plan's task number) and
  `whole-branch review`, used by the Apply reviews section.
- **Run mark path**: the Review rule reads the run mark from
  `$(git -C <Session checkout> rev-parse --git-dir)` once the change's `apply.md` records a `Session
  checkout`, else from `git rev-parse --git-dir`, for every review (Decision 2 relies on it).
- **Any host**: a cell applies on every session host. Its instance names the host whose CLI recipe in
  `INTEGRATION.md` starts the child: `claudeAgent` is Claude Code (`claude -p --model <model id>
  --effort <effort>`), `opencode` is OpenCode (`opencode run --standalone -m <model id>#<effort>`: a model
  id with a `/` is `<provider>/<model>`; one without is a model of OpenCode's own `opencode` provider,
  `-m opencode/<model id>#<effort>`). Any other instance, on any session host, first that applies: an
  instance `opencode models` lists as a provider goes to OpenCode (`-m <instance>/<model id>#<effort>`);
  a Claude model id (one starting with `claude-`, or a Claude Code alias `opus`, `sonnet`, `haiku`, `fable`) goes to Claude Code with the instance dropped
  (`--model <model id>`); else the one
  provider whose `opencode models` lines list `<model id>` (OpenCode); none or several is
  `cannot start`. So `ollama-cloud/<model>#low` or `openai/gpt-6.2-sol#medium` run on OpenCode from a
  Claude Code session too, not as `claude -p`.
  On OpenCode `#<effort>` is a model variant that OpenCode checks (`host-mapping-trial.md`, cases B, A2):
  a run that exits non-zero with `Variant unavailable for <model>: <effort>` is rerun at once on the same
  model without `#<effort>`; that rerun is not the round's retry, and it is listed as
  `Reviewer for <step>: <model> has no variant <effort>; ran without it`. When the instance's CLI is not installed or not allowed, or no
  mapping starts a child on that model, the round has failed with reason `cannot start`, and the retry
  and fallback follow. Reading the cell as "not applying" is not allowed. The fallback child is still
  started by the session host's own recipe.

Why: one statement keeps every review consistent (Alternative A of brainstorm rejected); the owner's word
in the thread is the most specific instruction a session gets, the run mark is the conductor's default,
the session model is the last resort. Routing files are machine-wide and do not know the change. Starting
a `claudeAgent` cell with `claude -p` from an OpenCode session is what makes the issue's case run on the
cell's model instead of ending in the fallback.

### 2. "Apply reviews" section in `rules/review.md`

Add a section after "Review rule" (before "Planning inputs"). Content:

- **Scope**: every review the apply phase's executor runs: under 2a each task review and each scoped
  re-review of the task fix loop, the whole-branch review and every whole-branch re-review; under 2b the
  whole-branch review and its re-reviews. 2b has no task reviews.
- **Run mark**: read from the session checkout recorded in pre-flight step 0a
  (`$(git -C <Session checkout> rev-parse --git-dir)/agent-harness/conductor-run.json`), not from the
  apply worktree's own git dir: a worktree created in step 1 has its own git dir without the mark. The
  Review rule says the same for every review once `apply.md` records a `Session checkout` (verify and the
  head review in finalize included); before that, `git rev-parse --git-dir` of the current checkout.
- **Reviewer**: chosen by the Review rule's reviewer choice; started as a separate child by the CLI
  read-only recipe in `INTEGRATION.md` (Decision 1, Any host), with the apply worktree as its working
  directory and the host's longest timeout as the Review rule says. The executor's Model Selection, a
  host routing file or a host's reviewer agent does not choose it. The in-session subagent tool is not
  used for reviewers: on Claude Code it cannot pin a model id, and on OpenCode it cannot restrict writes.
  Exception: when `INTEGRATION.md` has no CLI recipe for the session host (e.g. Cursor), a reviewer on the
  session's own model (the chosen reviewer when it is that model, and the fallback) is started with the
  host's in-session subagent tool on that model, trusted, and listed once per change under "Decided
  without you" as `Reviewer for apply: <host> has no CLI recipe; used its subagent tool on <session model>`;
  a chosen reviewer on another model still goes by its instance's CLI when installed, else `cannot start`,
  the retry and this fallback. Under 2b this child replaces `executing-plans`' self-review
  (`Final review: self-review (no subagent tool)`); a host that cannot start any child has a failed round
  (`cannot start`), and after the retry and the fallback the run stops and asks, as the Review rule says.
- **Prompt**: the executor's own reviewer prompt body (task reviewer, re-review or code reviewer template
  with its review package and inputs), without the template's model line and Model Selection advice, plus the Review rule's request for the final `Verdict:` line and the class
  mapping below. The review package path is always given, and the reviewer reads the diff from it: an
  OpenCode read-only child has no shell for `git diff`. The controller counts the classes from the
  reported findings by this mapping; when its count differs from the reviewer's `Verdict:` line, the
  controller's count decides the loop (the verdict line still decides only whether the round ran). Classes:
  Critical, Important and Minor are critical, high and low; a task reviewer's spec-compliance ❌ counts as
  at least one high; in a re-review a NOT ADDRESSED finding keeps its original class and new breakage
  counts by its own severity; "⚠️ Cannot verify" items are graded by the controller as the executor does,
  a confirmed gap counting as high.
- **Failed rounds**: as the Review rule: a failed review gives no findings and is retried once on the same
  reviewer; after a failed retry the rest of that review (that task's reviews, or the whole-branch review
  and its re-reviews) runs on the session's own model, listed as
  `Reviewer for <step>: <cell> failed (<reason>); used <session model>` with `<step>` `task <N>` or
  `whole-branch review`; the session's own model failing a review and its retry stops and asks. This
  stop is added to the things that stop a running plan in both executors (`subagent-driven-development/SKILL.md`'s
  and `executing-plans/SKILL.md`'s "only these" lists); the executor does not rule it away. The next task's review
  starts from the chosen reviewer again.
- **Task fix loop**: the executor's own, with its cap and breaker; fixes are made by its implementers.
- **Whole-branch re-review**: overrides `final-review.md`'s "exactly one scoped re-review" and "There is
  no second fix wave", and `executing-plans`' "Do not dispatch a re-review". After the whole-branch review
  and before the receipt, any change to the branch (the executor's fix wave or any later commit, except a
  commit that touches only files of this change's folder under `openspec/changes/`, such as `tasks.md`
  ticks and listings) gets a
  scoped re-review of that change's range on the same reviewer choice. The whole-branch review is round 1
  and each re-review a round. When a round has a critical or high finding, one fix subagent (2a) or the
  session (2b) fixes that round's critical and high findings under test-driven development (low ones
  follow the executor's own handling), and the next round re-reviews that fix with
  `subagent-driven-development/re-review-prompt.md` and `scripts/review-package` over the fix range,
  under 2a and 2b: `[BRIEF_FILE]` is `plan.md`, `[REPORT_FILE]` a fix summary the fixer writes into the plan's
  SDD workspace (the folder `subagent-driven-development/scripts/sdd-workspace plan.md` prints, in the
  worktree and ignored by git, where Superpowers keeps reports and review packages; `.git/` is a
  protected path for subagents and may be unreadable to the reviewer child), `[FINDINGS]` every finding
  the fixer was given. Under 2a round 1's fixer gets every finding of the whole-branch review, as
  `final-review.md`'s fix wave does; later fixers get that round's critical and high findings. A change that fixes no review finding is reviewed with `requesting-code-review/code-reviewer.md`
  over its range. The controller (the 2a controller or the 2b session) does
  not commit an unreviewed fix, and before the cap does not re-grade downward, park, decline or rule
  away a critical or high finding; the executors' re-grading and rulings apply to low findings and to
  findings left after the cap. Low findings follow the executor's own handling (2a fixes them in its fix
  wave, 2b defers them); a fix of a low finding after the last round is re-reviewed like any change.
  After the cap the controller changes no code and only lists the open findings. The executor's
  "delete this plan's workspace" step waits until the whole-branch loop ends. Each round is written to
  the executor's ledger (`progress.md` in the plan's SDD workspace) as
  `Final: round <R>/<cap>, head <sha7>, <n> critical, <n> high, <n> low`; a resumed session continues the
  loop from the last such line. Under 2a, low findings of rounds after round 1 are ledgered as the
  executor's fix loop does, not fixed in the loop. The loop ends after a round with no critical or high
  finding, or at the Review rule's cap, but never before one re-review of round 1's fix when round 1 has a
  critical or high finding: with a cap of 1 the loop then still has 2 rounds, as upstream's one fix wave
  and one re-review (the ledger writes `<cap>` as that effective cap, 2). When round 1 has only low
  findings, the loop ends at round 1; under 2a its fix wave of those low findings is made only if the
  effective cap leaves a round to re-review it, else they are ledgered. Critical or high findings of
  the last round are listed, not fixed. A finding still critical or high after the cap is listed under
  "Decided without you" as `Apply, whole-branch review: open <class>: <finding>`, and the run goes on to
  the receipt and verify; the head review sees the branch again before ready.
- **Batched tasks**: when the executor reviews several tasks as one unit (`references/batching.md`),
  `<step>` is `task <N>-<M>`, the first and last task numbers of the unit.
- **Manual fallback**: when no executor skill is available and apply falls back to manual
  implementation (the `apply:` block's last line), there are no task reviews; the whole-branch review and
  its loop run as under 2b. If the Superpowers templates and scripts are missing too, the prompt is the
  head review's question applied to the branch, with `git diff <merge base>...HEAD` (or the fix range)
  given inline in the prompt, and the round lines go under "Decided without you" in place of a ledger.
- **Not used in apply**: the Review rule's writable reviewer fix after the cap, its stray-write check, its
  stop record and its outcome values. Apply records no `Reviewer fix` and no outcome line.
- **Verify loop**: code fixed for a verify FAIL (apply step 4) is not re-reviewed here; verify runs again
  and the head review covers it.
- **Listing**: in this change's `brainstorm.md` under "Decided without you" (in the apply worktree), as
  the question boundary says for apply; finalize copies it into the pull request. An owner's reviewer
  instruction first given at finalize is recorded with the head review's listings, in the archived
  `brainstorm.md` and the pull request body.

### 3. Apply instruction names the section

In the `apply:` block, replace "The skill reviews each task and then the whole branch itself, so request
no extra review." with a stub that only names the section: the executor's reviews follow the Apply reviews section of
`openspec/schemas/superspec/rules/review.md`; tell the executor so; if that file is missing, stop and
report it. It does not summarise the section. 2b's "with the first three points above" also names the
stub. The stub carries no rule text of its own (no `Verdict:` line, no `Reviewer for <step>:` listing, no
retry sentence), so the rule stays stated once.

### 4. Host mapping by trial

The apply session (the controller) runs the trial itself, before it invokes the executor: it is apply
task 1, marked to be done by the controller, not handed to an implementer: `plan.md` keeps it out of
the executor's task list, and the controller ticks it in `tasks.md` when done. On a Claude Code session it
runs the steps below from Bash; on an OpenCode session, from its bash tool, the same commands. The step
that starts `claude -p` from inside OpenCode uses a probe agent whose bash allows only `claude *`
(`OPENCODE_CONFIG_CONTENT='{"agent":{"probe-cross":{"mode":"primary","permission":{"*":"deny","read":"allow","bash":{"*":"deny","claude *":"allow"}}}}}' opencode run --standalone --agent probe-cross -m <oc-model> "<run claude -p ... and print its last line>"`).
With the apply worktree as the working directory, each
with a short prompt asking only for the verdict line, recording command, exit status, first lines and
whether the last non-empty line is the verdict:
- `opencode models`, to list providers and model ids, and pick `<oc-model>`, one that runs (the earlier
  trial used `ollama-cloud/<model>`);
- cell `opencode/<oc-model>#low` started by OpenCode's read-only recipe from Claude Code;
- the alias `opus` by Claude Code's recipe (`--model opus`), for the owner-family case;
- cell `foo/claude-opus-5-5#low`, a Claude model id under an instance no host is named for, by Claude
  Code's recipe with the instance dropped;
- cell `opencode/<a model of the opencode provider>#low` (e.g. `opencode/big-pickle#low`), a model id
  without `/`, passed as `-m opencode/<model>#low`;
- cell `<provider of oc-model>/<model of oc-model>#low` (e.g. `ollama-cloud/<model>#low`), an instance
  that is an OpenCode provider, passed to OpenCode as `-m <instance>/<model>#low`;
- cell `claudeAgent/claude-opus-5-5#low` started by Claude Code's recipe (`claude -p ... --model
  claude-opus-5-5 --effort low --permission-mode plan`), also from inside an `opencode run` session's
  bash when OpenCode allows it, else recorded "cannot confirm";
- cell `claudeAgent/claude-opus-5-5#low` passed to OpenCode as `-m claudeAgent/claude-opus-5-5#low`, to
  record that OpenCode itself cannot start it;
- an unknown instance, `foo/<model part of oc-model>#low`, mapped on OpenCode by the provider whose
  `opencode models` lines list that model: none or several is `cannot start`.

Record the results with date and versions in
`openspec/changes/apply-reviews-under-review-rule/host-mapping-trial.md` and replace the "did not exercise
the mapping" clause in `INTEGRATION.md` › OpenCode › Run mark cell; rewrite the Claude Code › Run mark
cell bullet (an `opencode` instance goes to OpenCode's recipe; `claudeAgent` drops the instance; any
other instance follows the any-host order of Decision 1); add the instance-to-host table to "Reviewer restriction". What the trial does not settle keeps "cannot confirm". If the trial contradicts
Decision 1, change the design, specs and plan before the rule text is written.

### 5. Docs

- `INTEGRATION.md` touch points: `subagent-driven-development`, `executing-plans` and
  `requesting-code-review` rows say the reviews follow the Apply reviews section; the reviews bullet under
  the DAG names apply reviews; both hosts' Run mark cell bullets, the instance-to-host table and the
  trial result.
- Schema `README.md` › Fork: Executors entry drops "apply requests no extra review"; Reviews entry gets the
  reviewer order and apply reviews.
- `docs/workflow-details.md` apply section: reviews follow the rule, whole-branch re-review.
- `docs/project-layout.md`: `review.md` description includes apply reviews.

### 6. Spec impact

- `artifact-and-head-review`: modify "Reviewer and round cap come from the run mark or defaults" (order,
  owner's instruction and its record, routing files, any host); "An unavailable reviewer is retried once,
  then replaced by the session's model" (owner's model as `<cell>`, new `<step>` values, start from the
  chosen reviewer again instead of the cell); "A round without a verdict has failed" (also apply reviews,
  and the `apply:` block does not repeat the verdict line); "Review rounds run read-only where the host
  allows" (instance-to-host mapping by trial in `INTEGRATION.md`).
- `shared-schema-rules`: modify "Shared instruction text lives in rule files" (section list gains Apply
  reviews), "Steps name the rule file in a stub" (the `apply:` block's 2a and 2b stub) and "Docs describe
  the rule files".
- `artifact-and-head-review`: also "The fork lists the reviews as a difference from upstream" (README
  Reviews and Executors entries), "Rounds end on no open critical or high finding" and "The reviewer
  fixes once after the cap" (both limited to planning and head reviews).
- `shared-schema-rules`: in "Shared instruction text lives in rule files" the Review rule is no longer the
  old "Separate review" paragraph word for word in its reviewer choice; the clause gains that exception.
- New `apply-reviews`: scope, reviewer and recipe, prompt and classes, failed rounds, whole-branch
  re-review, no writable fix in apply, listing.

## Risks / Trade-offs

- [Nested CLI per task review is slower than the Agent tool] → accepted; the Agent tool cannot pin a model
  id (`INTEGRATION.md`), which is the bug being fixed.
- [The executor's skill text says to pick the reviewer model itself] → the apply stub tells the executor
  the override explicitly; the Question boundary already overrides skill choices.
- [OpenCode lookup may find a model under several providers] → several means `cannot start`, then the
  retry and the fallback, listed; no guessing.
- [Starting another host's CLI from the session needs it installed and allowed] → otherwise `cannot
  start`, retry, fallback, listed; the issue's case stops being silent.
- [2b on a host that can start no child now stops instead of self-reviewing] → accepted: a self-review
  is not a separate reviewer; such hosts are rare and the owner decides.
- [The owner's instruction is free text in a thread] → an instruction naming a model id, alias or family
  for reviews counts and is resolved as Decision 1 says; one naming none ("use a strong model") is not
  used and is listed as `Reviewer instruction not used: "<words>"`; a withdrawal is a
  `Reviewer: default` line.
- [Whole-branch re-review loop adds rounds] → bounded by the Review rule's cap; residuals are listed.

## Migration Plan

None: repositories take the new schema folder on their next update. Rollback is reverting the commit.

## Open Questions

- Naming a repository review launcher when one exists (raidenyn/agentic-development-skills#145): out of
  scope.
