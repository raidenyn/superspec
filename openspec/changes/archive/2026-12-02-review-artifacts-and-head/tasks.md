## 1. Scratch repository and baseline

- [x] 1.1 Create a scratch repository outside this checkout (`git init`, `openspec init --tools claude,opencode --profile custom --no-animation`), copy the fork's `openspec/schemas/superspec/` in, set `schema: superspec`, add a minimal `openspec/decision-policy.md`, and record the baseline `openspec schema validate superspec` and `openspec instructions <step>` outputs for proposal, design, specs, tasks, plan and finalize

## 2. Planning review in the schema

- [x] 2.1 Write the "Separate review" paragraph (design Decision 1, exact text in plan.md Task 1): reviewer and cap from the run mark (cell split rule) or defaults, the recipe pointer to `INTEGRATION.md`, rounds with critical / high / low classes, what counts as open, the reviewer's writable fix after the cap, the author's single check, the listing under "Decided without you" and in the pull request, read-only restriction or trust
- [x] 2.2 Add the paragraph to the `proposal`, `design`, `specs` and `tasks` instructions, after the step's own guidance
- [x] 2.3 Add the paragraph to the `plan` instruction before "Then go on to apply; in a conductor-started run, follow `task-run`'s phase report"

## 3. Head review in the ship flow

- [x] 3.1 Insert step 9 "Head review" in `finalize` (design Decision 3): review of `git diff origin/<base>...HEAD` after a fetch, by the paragraph with the head's own question, each round's fixes and the after-cap listing committed, pushed once at the end, with the ready gate held again, the `Head review:` line in the PR body's orientation section, after-cap listing in the archived `brainstorm.md` and the PR body, and its "Done when"
- [x] 3.2 Renumber Ready to 10 and Monitor to merge to 11; update "Run steps 3 to 10", "Rules for steps 7 to 10", the escape hatch's "then steps 7 to 10" and any other step reference; step 10 requires step 9 done
- [x] 3.3 Add the `Head review` line to step 7's orientation section contents so the body has a place for it

## 4. Reviewer restriction trial

- [x] 4.1 Claude Code, with the session allowed Write/Edit and `Bash(echo:*)` (never `bypassPermissions`), each probe trying a Write-tool and a Bash write against a control child: the Agent tool with `Explore`/`Plan` and a `model`; a nested `claude -p --model <id> --effort <effort> --permission-mode plan` (read-only) and `acceptEdits` (fixer), each with a nested control under the same allow list; startup-only `--agents` definitions; how model and effort are pinned; which routes work in a running session
- [x] 4.2 OpenCode, the same way: a control subagent; the built-in `plan` and `explore` subagents; a nested `opencode run --agent plan -m <provider/model>#<effort>` (read-only) and `--agent build` (fixer); a startup-only `probe-reviewer` via `OPENCODE_CONFIG_CONTENT`; which routes work in a running session
- [x] 4.3 Write the trial notes (commands, outcomes, per host: read-only restriction or "none, trusted", how to start a read-only and a writable child on a given model and effort, no files left) and whether each works from inside a running session, to `reviewer-restriction-trial.md` in the change folder, trimmed of local paths and tool lists

## 5. Documentation

- [x] 5.1 `INTEGRATION.md`: add a "Reviewer restriction" section with the per-host in-session recipe from 4.3 (or "none, trusted" / "cannot pin, decide by the policy") and note the reviews in the DAG section
- [x] 5.2 Schema `README.md` "Fork": add a "Reviews" bullet (planning artifacts and the head, separate reviewer, cap from the run mark or 5, fix after the cap, listing), and reword the "Executors" bullet so it no longer says the executors' reviews are the only ones
- [x] 5.3 `docs/workflow-details.md` (planning steps and the finalize list), `docs/workflow.md` and `docs/workflow-mermaid.md`: mention the reviews and the head review before ready

## 6. Proof

- [x] 6.1 Confirm the six review paragraphs are identical apart from the four slots of plan.md Task 2 Step 2 (diff after collapsing whitespace)
- [x] 6.2 In the scratch repository with the new schema: `openspec schema validate superspec` and `openspec instructions <step>` for proposal, design, specs, tasks, plan and finalize; save the outputs for the PR
- [x] 6.3 Run a toy change through one reviewed step with a run mark holding `reviewRounds: 2` and a `reviewModel` cell, and once without a mark; with edits allowed for the session; commit trimmed excerpts only and confirm the cap of 2 on the mark's model versus the cap of 5 on the session's model
- [x] 6.4 Run the fork's pre-commit hooks on all files (`uvx pre-commit run --all-files`) and `openspec validate --all` in this repository

After the last task: write the receipt and verify as the `apply:` block of `openspec/schemas/superspec/schema.yaml` says.
