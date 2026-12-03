## 1. Trial: how a failed reviewer shows

- [x] 1.1 On Claude Code, run the read-only recipe from `INTEGRATION.md` with an invalid model id (`claude -p "Say hi, then end with: Verdict: 0 critical, 0 high, 0 low" --model claude-no-such-model --effort low --permission-mode plan`) and with a valid one; record the exit status and the first non-empty line of stdout and of stderr separately for each, and for the valid model also the last non-empty line of stdout and stderr combined (`2>&1`) and whether it matches the verdict, in `reviewer-failure-trial.md` in the change folder, trimmed of local paths
- [x] 1.1b Run one real read-only round with the session's model on this change's `proposal.md` using the block's review wording, and record whether its last non-empty line is the verdict; if not, strengthen the block's request before task 2
- [x] 1.2 On OpenCode, the same with the `probe-reviewer` recipe and `-m <provider>/no-such-model#low`, and with a valid model; when `opencode` or a provider is not available on this machine, record "cannot confirm" for that host
- [x] 1.3 If the trial differs from what design Context, design Decisions 2 and 8, and the spec expect, change them, and every other place the rule is stated (proposal, tasks 2.1, plan.md Global Constraints and Task 2 block), to match the trial before task 2 (for example, a host that writes to stderr after a good answer makes the verdict "the last non-empty stdout line")

## 2. Schema: the review paragraph

- [x] 2.1 Write the new text once (design Decisions 1–6; exact text in plan.md Task 2 Step 3), and insert the same text in each copy, re-indenting only: the clause "; when the host cannot start a child agent on that instance, model and effort, decide by the policy" becomes a period; the round sentence asks for the final line `Verdict: <n> critical, <n> high, <n> low` as plain text (the check ignores surrounding Markdown emphasis, backticks and colour codes and reads stdout and stderr together); then the failed round, one retry per failed round on its current reviewer, the fallback to a child on the session's own model id, at the session's effort where the host exposes it, by the session host's own recipe whatever the cell's instance, the listing `Reviewer for <step>: <cell> failed (<reason>); used <session model>` with this review's other listings (`<step>` the artifact id or `head`; `<reason>` `exit <code>: <line>` (colour codes removed: first line starting with `Error`, else first non-empty stdout line, else first non-empty), `timeout`, `no verdict` or `cannot start`), each review starting from the cell again, a command killed by the calling tool's timeout rerun once with the host's longest timeout set explicitly and failed (`timeout`) only if killed again, the stop-and-ask when a reviewer already on the session's model fails a round and that round's retry, and the writable fix, run on the reviewer of the last completed round, with its failure (non-zero exit or cannot start) with the same retry, fallback, listing and stop
- [x] 2.2 Apply it to the `proposal`, `design`, `specs`, `tasks` and `plan` instructions and to finalize step 9 in `openspec/schemas/superspec/schema.yaml`, keeping each copy's existing four slots
- [x] 2.3 In finalize step 9, change the `Head review:` line's description: `<model>` is the reviewer of the last completed round, written `<session model> (fallback from <cell>)` after a fallback, and `<rounds>` counts completed rounds only

## 3. Documentation

- [x] 3.1 `openspec/schemas/superspec/INTEGRATION.md` › Reviewer restriction: add a "Failed round" note from the trial (exit status and output per host, or "cannot confirm"; check the reviewer command's own exit status (`set -o pipefail` or `${PIPESTATUS[0]}`), never a wrapper's extracted findings; the verdict is read from the full output; a fix run is judged by exit status; run reviewer commands in the background with the longest timeout set explicitly (Claude Code: `timeout: 7200000`), since a tool timeout is not a model failure; the fallback uses the session host's own recipe), keeping the narrowed closing sentence where it is and inserting the new heading after it, before `## Borrowed logic`, and narrow the closing "cannot pin … decide by the policy" sentence and the OpenCode effort note: an effort that cannot be confirmed is passed as `#<effort>` and the run goes on without asking
- [x] 3.2 `openspec/schemas/superspec/README.md` "Fork" › Reviews: add the failed-round and fallback clause
- [x] 3.3 `docs/workflow-details.md`: after each of the five "A separate reviewer reviews it once it is written, for a capped number of rounds." sentences and in finalize list item 7, add the retry-and-fallback clause

## 4. Proof

- [x] 4.1 Confirm the six review paragraphs are identical apart from the four slots (diff after collapsing whitespace, as the last change's `proof/copies-diff.txt`); save the output to `proof/copies-diff.txt` in the change folder
- [x] 4.2 `openspec schema validate superspec` in a scratch repository with the new schema copied in, and `openspec instructions <step>` for proposal, design, specs, tasks, plan and finalize contain, after collapsing whitespace, `Verdict: <n> critical`, `A round has failed when` and `fallback`, and finalize also `(fallback from <cell>)`; save them as `proof/instructions-<step>.txt` and `proof/schema-validate.txt`
- [x] 4.3 `uvx pre-commit run --all-files` and `openspec validate --all` in this repository

## 5. Follow-ups

- [x] 5.1 File issues in `raidenyn/agentic-development-skills` for the decision-policy row for an unavailable reviewer (pointing to the schema rule) and for the conductor refreshing the `reviewModel` of a run still in planning (issue #133 fix idea 3); link them from `brainstorm.md` "Open Questions"; the PR refers to #133 and does not close it

After the last task: write the receipt and verify as the `apply:` block of `openspec/schemas/superspec/schema.yaml` says.
