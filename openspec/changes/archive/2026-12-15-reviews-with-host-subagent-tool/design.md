# Design: reviews with the host's in-session subagent tool

## Context
`rules/review.md` and `INTEGRATION.md` currently start reviewers and the writable fix through nested
CLI commands (`claude -p`, `opencode run --standalone`) and forbid the in-session subagent tool. The
owner asked to drop that prohibition and the CLI recipes/instance-to-host table and accepts the
limitations of the built-in subagent tools.

## Goals / Non-Goals
**Goals:**
- Reviewers and the writable fix after the cap are started with the session host's in-session subagent tool.
- Reviewer choice order (owner instruction, run mark cell, session model), verdict, retry, fallback,
  caps, check round and stray-write check stay.
- Remove from the schema and specs: the prohibition, per-host CLI recipes, the instance-to-host table,
  read-only restriction requirement, writable-fix containment requirement, narrowed OpenCode fixer
  requirement and CLI failed-round notes.

**Non-Goals:**
- No change to review modes, caps, stop entries, outcome values or the finalize ship flow.
- No change to Superpowers skills or OpenCode/Claude Code themselves.

## Decisions

1. **In-session subagent tool starts every review child.** The Review rule and Apply reviews say the
   child is started with the session host's in-session subagent tool; it is trusted (the tool is used
   as it is even where it cannot pin a model id or restrict writes). The writable fix uses the same tool,
   allowed to edit; the stray-write check remains.

2. **Model and effort form.** Pass what the tool accepts:
   - Claude Code agent tool: family aliases `opus`, `sonnet`, `haiku`, `fable` plus effort. A Claude
     model id (starting `claude-`) runs under its family alias; another model cannot be started.
   - OpenCode subagent tool: `<provider>/<model>#<variant>`; the cell's instance is the provider when
     the model id has no `/`. A call rejected for a missing variant is rerun at once without
     `#<effort>`, not as the round's retry, listed once as before.
   - A chosen model the session host's tool cannot start fails the round with reason `cannot start`,
     then retry and fallback to the session's model follow.

3. **Failed round wording.** A round fails when the child call fails, when the last non-empty output
   line is not a filled `Verdict:` line, or when the tool cannot start on the chosen model/effort. A
   call killed by the host's time limit is rerun once. Failure reason changes from `exit <code>:
   <line>` to `error: <line>`.

4. **INTEGRATION.md.** Remove "Reviewer restriction", "Instance to host" and the CLI trial "Failed
   round" section; fix the DAG bullet that pointed at the next section.

5. **Specs.** Delta specs modify the affected requirements in `apply-reviews` and
   `artifact-and-head-review` and remove the three now-unwanted requirements. Sync them to
   `openspec/specs/` with the OpenSpec sync command.

## Risks / Trade-offs
- Claude Code cannot pin an exact model id: a chosen `claude-fable-5-2#high` runs under alias `fable`
  at high effort. Accepted by the owner.
- OpenCode's subagent tool cannot restrict writes: review rounds are trusted; a reviewer that edits
  is not blocked. Accepted by the owner; the fix after the cap is still stray-write checked.
- A chosen model not accepted by the session host fails the round and falls back to the session model.
