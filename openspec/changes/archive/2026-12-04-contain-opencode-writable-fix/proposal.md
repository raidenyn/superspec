## Why

Issue [raidenyn/agentic-development-skills#130](https://github.com/raidenyn/agentic-development-skills/issues/130): the writable fix after the review cap runs on OpenCode without `--standalone`, so its session lives on the
shared OpenCode service and can be resumed after the CLI returns (a hook's follow-up).
In run #108 it kept writing to the task's worktree for seven minutes, overwrote the task thread's spec and
wrote `tasks.md` and `plan.md` ahead of it; the task thread's edits were lost silently. Nothing in the
schema notices such a write. Every unattended run that reaches a fix after the cap on OpenCode is exposed.

## What Changes

**OpenCode writable fix recipe** (`openspec/schemas/superspec/INTEGRATION.md` › Reviewer restriction)
- From: `opencode run --agent build -m <provider/model>#<variant> "<fix prompt>"`, without `--standalone`.
- To: `opencode run --standalone` with a fixer agent defined through `OPENCODE_CONFIG_CONTENT` that denies
  everything except `read`, `glob`, `grep`, `edit` and the `bash` commands the fix needs (so the subagent
  tool is denied); the section says why: a session on the
  shared service outlives the CLI, a standalone one ends with it.
- Reason: nothing the fix started may write after it returns.
  A planning fix gets no command (`"bash":"deny"`); a head-review fix gets the test commands it needs.
  If the trial shows the pattern map is not honored under `--standalone`, `bash` is denied entirely.
- Impact: non-breaking for the schema; all of the fixer's tools are narrowed on purpose from whatever the
  machine allows, `bash` to a named list.

**Claude Code writable fix recipe**
- Checked by the same trial (background shell and background subagent); changed only if `claude -p`
  lets background work write after it returns. Then the trial tries an environment variable that
  disables background tasks and `--disallowedTools` for the leaking route, and the recipe adds the first
  that works; if none does, `INTEGRATION.md` records the leak for Claude Code and that the write check
  sees only writes made before it runs.

**"Check its fix once" in the six "Separate review" paragraphs** (`schema.yaml`: proposal, design, specs,
tasks, plan, finalize step 9 Head review)
- From: "start the reviewer once more, writable, to fix them, and check its fix once."
- To: the fix prompt names the files or path scopes the fixer may change; HEAD, the entries of
  `git status --porcelain -z --untracked-files=all` and each listed file's `git hash-object` are recorded
  before and after; a moved HEAD or a change to any other file is a stray write (gitignored files are out
  of scope). The step then does not go on, unlike "then go on" today: planning writes a `Stopped:` line
  in `brainstorm.md`, tells the owner in the task thread and ends the turn, and the "Question boundary"
  paragraph of every later step stops while that line lacks `, cleared`; the head review writes no
  `Head review` line, keeps the PR a draft, writes a `Head review stopped` line in the PR body, and a
  resumed flow stops there until the owner marks it `, cleared`. Once the owner has dealt with the stray writes,
  the step goes on and the finding, fix, stray files and owner's call are listed under "Decided without
  you" as today.
- Reason: a recipe that still leaks, or a fixer that overreaches, must not go unnoticed.
- Impact: non-breaking; one more check per fix after the cap, which is rare.

**Trial record**: `writable-fix-trial.md` in this change folder, as the earlier change recorded its
reviewer restriction trial. The control needs the shared service (`opencode serve --service`). `opencode run`
waits for its background jobs on a normal return, so the control leaks through a follow-up sent after
idle (a scratch plugin standing in for the hook of #129, which is not reproduced) or a hard-killed CLI.

Schema name, folder and `version: 6` are unchanged.

## Capabilities

### New Capabilities
- None.

### Modified Capabilities
- `artifact-and-head-review`:
  - Added "The writable fix leaves nothing running after it returns" and "The OpenCode fixer is
    narrowed": per-host recipe in `INTEGRATION.md`, backed by a trial.
  - Added "The reviewer's fix is checked for stray writes" and "A planning stop is recorded and cleared
    by the owner".
  - Added "A stopped head review blocks ready until the owner clears it".
  - Modified "The reviewer fixes once after the cap": the step goes on only when the check finds no stray
    write.
  - Modified "The head review is recorded and resumable": only a `Head review: ` line counts as done, and
    `<outcome>` gains `owner cleared`.

## Impact

- `openspec/schemas/superspec/INTEGRATION.md`: OpenCode (and, if the trial says so, Claude Code)
  writable fix recipe and its reason.
- `openspec/schemas/superspec/schema.yaml`: the six "Separate review" paragraphs, the "Question
  boundary" paragraph of every step after brainstorm, and finalize steps 7, 9 and 10.
- `openspec/specs/artifact-and-head-review/spec.md` via this change's delta.
- No code, CLI or dependency changes. Runs in progress keep whatever copy of the schema they started
  with.
