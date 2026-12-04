## Design Summary

Input: issue [raidenyn/agentic-development-skills#130](https://github.com/raidenyn/agentic-development-skills/issues/130)
("Keep the OpenCode writable fix from writing after it returns"), a bug found by the run of #108. The
issue states the problem, a reproduction, the expected behavior and three fix ideas; it is the design
input, and the open choices are decided below and listed under "Decided without you".

**Problem.** `INTEGRATION.md` › Reviewer restriction › OpenCode starts the writable fix after the review
cap with `opencode run --agent build …`, without `--standalone`. That session lives on the shared
OpenCode service, not in the CLI process. When the CLI returns, the service can resume the session (a
hook's follow-up prompt), and it keeps writing to
the task's worktree while the task thread, believing the fix is done, edits the same files. In #108 it
rewrote a spec, wrote `tasks.md` and `plan.md` ahead of the task thread, and the task thread's edits were
lost silently.

**Expected.** When the writable fix returns, nothing it started can still write to the worktree, and a
write outside what the fix was allowed to touch is noticed.

**Design.**

- **OpenCode recipe.** The writable fix runs `--standalone`, like the read-only rounds, with a fixer agent
  defined through `OPENCODE_CONFIG_CONTENT`: everything denied except `read`, `glob`, `grep`, `edit` and
  the `bash` commands the fix needs (the counterpart of Claude Code's `--allowedTools "Bash(<needed commands>)"`). A standalone run
  has a private server that ends with the CLI process, so its subagents, shells and hook follow-ups end
  with it. `INTEGRATION.md` says why: a session on the shared service outlives the CLI.
- **Proof by trial.** Before the recipe is written down, a trial in a scratch repository shows, for both
  hosts' writable recipes, that a fixer which starts background work (a delayed write by a background
  shell, and on OpenCode a background subagent) leaves no write after the CLI returns, and that the old
  OpenCode recipe can write after the CLI is gone (the control: a follow-up sent after idle, or a killed
  CLI; on a normal return it waits for its background jobs). The Claude Code recipe (`claude -p`) is checked the same way; if it
  also leaks, its recipe gets the same treatment.
- **Schema check of the fix.** "Check its fix once" in the six "Separate review" paragraphs (proposal,
  design, specs, tasks, plan, head review) gains a host-independent guard: before starting the writable
  fixer, name in its prompt the files it may change and record the state of the worktree (path and
  content hash of every changed or untracked file); after it returns, record it again. A change to any
  other file is a stray write: stop the step and report it, without building on it. This catches a host
  whose recipe still leaks, and a fixer that overreaches while it runs.

## Alternatives Considered

### Alternative A: Recipe only
- **Approach**: Change the OpenCode writable fix to `--standalone` with a narrowed fixer agent, explain
  why in `INTEGRATION.md`, prove it by trial. No schema change.
- **Pros**: Smallest change; removes the cause on the host where it happened.
- **Cons**: Nothing notices a write outside the allowed files, on either host, or a future host whose
  recipe leaks; the #108 loss was silent and found only by chance.
- **Why not chosen**: Fixes the cause but leaves the failure silent the next time a recipe leaks.

### Alternative B: Recipe plus a write check in the schema (chosen)
- **Approach**: Alternative A, plus the "check its fix once" step records the worktree state before and
  after the fix and stops on a change outside the files the fix prompt allowed.
- **Pros**: Removes the cause and makes any recurrence loud; host-independent; covers the head review's
  fixer too.
- **Cons**: Six identical paragraphs grow by a few lines; a check right after return cannot see a write
  that comes later, so it does not replace the standalone recipe.
- **Why not chosen**: Chosen.

### Alternative C: Keep the shared service, then wait for idle and delete the session
- **Approach**: After the CLI returns, poll the session until it is idle with no background work, then
  `opencode session delete <id>`.
- **Pros**: Keeps the machine's own `build` agent and config.
- **Cons**: A race by design: a hook's follow-up can resume the session between the idle check
  and the delete; depends on session ids and service commands the task thread must parse; OpenCode only.
- **Why not chosen**: Narrows the window instead of closing it; standalone closes it.

## Agreed Approach

Alternative B: the standalone recipe removes the cause (nothing started by the fix survives its CLI), and
the write check makes a stray write stop the step instead of being lost. The trial decides the exact
OpenCode fixer config and whether the Claude Code recipe needs a change too.

## Key Decisions

- The issue is the design input; there is no RFC task file and no `openspec/decision-policy.md` in this
  repository, so the calls below are listed under "Decided without you".
- Fixer agent for OpenCode: a config-defined primary agent (working name `probe-fixer`, alongside
  `probe-reviewer`) with `"*": "deny"` first, then `read`, `glob`, `grep` and `edit` allowed and `bash` as
  a pattern map, `"*": "deny"` plus the commands the fix needs, defined in the same `OPENCODE_CONFIG_CONTENT` form as the reviewer. The trial confirms the
  pattern map is honored in `--standalone`.
- The write check records `git rev-parse HEAD`, the entries of `git status --porcelain -z
  --untracked-files=all` and the `git hash-object` of each listed file (a deleted file as `deleted`)
  before and after; allowed = the files or path scopes the fix prompt names. Planning: the artifact under
  review and `brainstorm.md`, plus any other change artifact a finding names. Head review: the files the
  findings name and the test directories the author names in the fix prompt. A moved HEAD is a stray write; the fixer's allowed
  commands never include `git` commands that change the repository. Gitignored files are out of scope.
- On a stray write the step stops and reports; it does not try to undo it (the earlier content of a
  dirty file is not kept, and guessing is worse than stopping). Planning: a `Stopped:` line goes under
  "Decided without you" in `brainstorm.md`, the owner is told in the task thread and the turn ends; the
  "Question boundary" paragraph of every later step refuses to go on while the line lacks `, cleared`. Head review: no `Head review` line is written, the PR stays a draft, and
  the report goes into the PR body's orientation section as a `Head review stopped` line, which blocks the
  rounds and the ready step until the owner marks it `, cleared`. Once cleared, the fix is checked once and the
  finding, fix, stray files and owner's call are listed under "Decided without you".
- The six "Separate review" paragraphs stay identical apart from their slots, as in the change that
  added them.
- Schema name, folder and `version: 6` stay unchanged.
- Out of scope: the stop hook's follow-up prompt itself (#129).

## Decided without you

- Scope: recipe change plus the write check in the schema (Alternative B); the "wait for idle and delete
  the session" idea (Alternative C) is not taken.
- The OpenCode fixer denies `bash` except the commands the fix needs, instead of denying it entirely,
  so a head-review fix can still run the tests it needs.
- A stray write stops the step and is reported; nothing is undone automatically. For the head review the
  PR stays a draft with the report in its body; a stop the owner clears without keeping the fix is
  recorded with a new outcome, `owner cleared`, so the flow still reaches Ready.
- The write check also treats a moved HEAD as a stray write, and ignores gitignored files; a test run's
  non-ignored output must be named in the fix prompt or it counts as stray.
- The trial's containment probe allows `bash` and subagents in the new OpenCode fixer, so the only
  difference from the control is `--standalone`; the `bash` pattern map is proven by a separate probe.
- The Claude Code writable recipe changes only if the trial shows it can write after `claude -p`
  returns.
- After the trial: the reason for `--standalone` is a follow-up sent after idle or a hard-killed CLI;
  background results were not seen to resume a session, as `opencode run` waits for them on a normal return.
- After the trial: the OpenCode fixer map denies everything first and allows `read`, `glob`, `grep`,
  `edit` and the needed commands; a plugin-provided tool that stays available despite it is recorded as a
  limit, not worked around.
- After the trial: the Claude Code recipe is unchanged; its shells surviving a hard kill (SIGKILL) of
  `claude -p` is recorded as a limit that neither a setting tried nor the stray-write check covers.
- Apply: a cleared head-review stop confirms the feature branch and goes straight to step 9's guard; no
  other finalize step runs first, so none can commit or merge over the fixer's edits.
- Apply: the record hashes "each file those entries list", not "each listed file", so it cannot be read as
  the fixer's own list.
- Apply: a stopped head review also lists the open findings and the fixer's files in the PR body, and the
  cleared guard commits the fixer's listed files and the findings' files, less stray files the owner drops.
- Apply: left as is, rare or cosmetic: a fixer switching branches at the same commit is not detected; one
  planning stop line names one finding; `openspec instructions` prints `<artifact>` HTML-escaped.

- Head review: a cleared head-review stop now fails on a checkout that does not hold the stopped head,
  because the earlier rounds' commits may be unpushed; the stop pushes nothing.
- Head review: a planning fix for `specs` may change any file under `specs/`, and the cleared guard also
  commits the stray files the owner keeps. A planning stop still names one finding (left as is).

## Open Questions

- Whether an OpenCode `bash` permission pattern map is honored by a config-defined agent in
  `--standalone` (trial, task 1). Answered: yes, with `"*":"deny"` first; redirection is not stopped.
- Whether `claude -p` leaves background shells running after it returns (trial, task 1). Answered: not on a normal return or SIGTERM; after SIGKILL they keep running and can write.
