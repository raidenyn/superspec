## Design Summary

Input: bug [raidenyn/agentic-development-skills#133](https://github.com/raidenyn/agentic-development-skills/issues/133)
("Define what a run does when its review model cannot run"), found when the review model in #108's run
ran out of quota (`Error: ChatGPT usage limit reached`). The owner approved this design in the
brainstorm conversation (2026-12-03).

Today the "Separate review" paragraph says only "when the host cannot start a child agent on that
instance, model and effort, decide by the policy". No decision policy has a row for that case, so
"No row fits → Ask" applies. In #108 the agent switched models on its own instead. Also, a failed
round looks like an empty one: the error is printed into the output, a wrapper that extracts the
findings sections finds none, and the round reads as clean.

The fork's v6 schema gains one rule for an unavailable reviewer. It goes into every copy of the
"Separate review" paragraph (proposal, design, specs, tasks, plan and the head review in finalize
step 9):

- **Verdict line.** The review prompt asks the reviewer to end its answer with the line
  `Verdict: <n> critical, <n> high, <n> low`.
- **Failed round.** A round has failed when the reviewer's command exits non-zero or the last
  non-empty line of its output is not a filled-in `Verdict:` line. Its output is not read as findings, and it does not count toward the cap.
  A host that cannot start a child on the cell's instance, model and effort counts the same as a
  failed round.
- **Retry, then fall back.** Retry the same reviewer once. If the retry also fails, the rest of this
  review runs on a separate child agent on the session's own model, started by the session host's
  own recipe in `INTEGRATION.md`, whatever the cell's instance. Every review starts again from the run mark's cell, so the next step picks up
  a quota that has come back.
- **Nothing left to fall back to.** When the reviewer that failed was already on the session's own
  model (no run mark, a cell naming the session's model, or the fallback itself) and fails a round and
  its retry, the review cannot run: stop and ask
  in the task thread (or, outside a conductor run, the session).
- **Visible in the PR.** The switch is listed under "Decided without you" as
  `Reviewer for <step>: <cell> failed (<reason>); used <session model>`. The head review's
  record names the reviewer of its last round, with `(fallback from <cell>)` when it fell back.
- **Docs.** `INTEGRATION.md` says, per host, how a failed round shows (exit status, the provider
  error printed in the output) and that only the exit status and the `Verdict:` line decide it, never
  findings extracted from the output. The schema README's "Fork" list and the workflow docs mention
  the rule. The `artifact-and-head-review` spec gains the requirements.

Not in this change, because they live in `raidenyn/agentic-development-skills`: a decision-policy row
for an unavailable reviewer, and the conductor refreshing the `reviewModel` cell of a run still in
planning when the board's `model.review` changes (fix idea 3 of the issue). The schema reads only the
run mark and cannot see the board.

## Alternatives Considered

### Alternative A: Fixed rule in the schema, fall back to the session's model
- **Approach**: The schema defines the failed round, one retry and the fallback to a child on the
  session's own model, listed in the PR; it asks only when even the session's model fails.
- **Pros**: Every run in every repository behaves the same; a provider outage never blocks a run;
  the switch is visible in the PR.
- **Cons**: The review may run on a weaker or different model than the board asked for.
- **Why not chosen**: Chosen.

### Alternative B: Retry once, then ask in the task thread
- **Approach**: Same detection and retry, then the owner picks the reviewer.
- **Pros**: The owner controls which model reviews.
- **Cons**: An unattended run waits on the owner for an outage the owner usually cannot fix quickly.
- **Why not chosen**: The owner chose the fallback in the brainstorm conversation.

### Alternative C: Fallback by default, a repository's policy row can override
- **Approach**: Alternative A as the default, with a decision-policy row taking precedence.
- **Pros**: A repository can choose Ask.
- **Cons**: Runs again differ by repository, which the issue asks to avoid; two places to read.
- **Why not chosen**: The owner chose the fixed fallback.

### Alternative D: Remember the fallback for the rest of the run
- **Approach**: After one fallback, all later reviews in the run use the session's model.
- **Pros**: Saves the failed attempts of later steps.
- **Cons**: A fresh session cannot carry the memory reliably; a quota that comes back is not picked
  up. A failed attempt is cheap.
- **Why not chosen**: Each review starting from the cell is simpler and recovers by itself.

## Agreed Approach

Alternative A, added as the same text to each of the six "Separate review" paragraphs, as the last
change did, so `openspec instructions <step>` shows the whole rule for its step.

## Key Decisions

- A failed round is detected only by the command's exit status and a filled-in `Verdict:` line as
  the last non-empty output line; a command killed by the calling tool's own timeout is rerun once
  as the round's retry, and fails as `timeout` only if killed again; the reviewer is asked to write that line so its absence can be detected.
- A failed round does not count toward the cap and its output is not read as findings.
- One retry on the same reviewer, then the session's own model for the rest of that review.
- Each review starts from the run mark's cell again.
- "The host cannot start a child on that instance, model and effort" is treated as a failed round,
  replacing "decide by the policy" for that case. An effort that cannot be confirmed (OpenCode's
  `#<effort>`) is passed as given and the run goes on without asking, replacing "decide by the
  policy" there too (design Decision 8).
- When the failing reviewer is already the session's own model, the review stops and asks.
- The writable fix after the cap fails only on a non-zero exit and gets the same retry and fallback
  (from the proposal and design reviews).
- The fallback is listed under "Decided without you" and named in the `Head review:` line.
- The schema version stays 6; the schema name and folder do not change.
- The policy row and the conductor refresh are follow-ups in `raidenyn/agentic-development-skills`.

## Decided without you

- Change name `review-model-unavailable`; the requirements go into the existing capability
  `artifact-and-head-review`.
- Verdict line format `Verdict: <n> critical, <n> high, <n> low`.
- Listing format `Reviewer for <step>: <cell> failed (<reason>); used <session model>`, and
  `reviewer <model> (fallback from <cell>)` in the `Head review:` line.

- The proposal-to-plan reviews and the owner-requested whole-change review (Opus, high effort) added:
  the writable fix's failure rule, a tool timeout rerun once then `timeout`, the fallback started by the
  session host's own recipe, and OpenCode's unconfirmable effort passed as `#<effort>` without asking
  (replacing "decide by the policy" in `INTEGRATION.md`, since no policy has a row for it).
- Apply: the trial refined the reason line: colour codes removed; the first line starting with
  `Error`, else the first non-empty stdout line, else the first non-empty line. The verdict check
  ignores colour codes too.
- Apply: Claude Code's background Bash default is 30 minutes, not the 10 the plan stated.
- Apply: task and final reviews ran on Opus, as the owner asked for the plan reviews.
- Apply: the controller filed the follow-ups (#135, #136) itself, and fixed one non-bash wording
  defect after the final fix wave.
- Apply: the git identity is not configured on this machine; commits use the identity of earlier
  agent commits (`Shadow`), passed per command.

## Open Questions

- None that block the change. Follow-ups filed in `raidenyn/agentic-development-skills`:
  - [#135](https://github.com/raidenyn/agentic-development-skills/issues/135): decision-policy row for the unavailable-reviewer case.
  - [#136](https://github.com/raidenyn/agentic-development-skills/issues/136): the conductor refreshes the `reviewModel` of a run still in planning.
