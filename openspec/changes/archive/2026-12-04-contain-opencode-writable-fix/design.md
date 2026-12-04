## Context

The fork's v6 schema reviews proposal, design, specs, tasks, plan and the head with a separate reviewer.
After the round cap, an open critical or high finding is fixed once by that reviewer, started again
"writable", and the author "checks its fix once". `INTEGRATION.md` › Reviewer restriction gives each host's
recipe. The read-only round on OpenCode already uses `opencode run --standalone` (needed so the config
env is seen). The writable fix does not: `opencode run --agent build …` attaches to the shared OpenCode
service (`opencode serve --service`), and the session it creates belongs to that service.

Issue #130 (from run #108, OpenCode v2.4.3) showed the consequence: after the CLI returned, the service
resumed the fixer session with a stop hook's follow-up prompt; the session went on with the schema by
itself for seven minutes and overwrote files the task thread was editing, whose `str.replace` edits then
matched nothing and failed silently. The trial showed that on a normal return `opencode run` waits for its
background jobs; a session on the service writes after the CLI is gone through a follow-up sent after idle
or after the CLI is killed hard.

`opencode run --standalone` runs "with a private server instead of the background service": the server
lives in the CLI process.

## Goals / Non-Goals

**Goals:**
- When the writable fix returns, nothing it started can still write to the worktree, on OpenCode and on
  Claude Code, except that on Claude Code shell commands survive a hard kill (SIGKILL) of `claude -p`.
- A write by the fixer outside the files it was allowed to change stops the step instead of being lost.
- The recipes are proven by a trial recorded in the change folder, as the earlier change did.

**Non-Goals:**
- The stop hook's follow-up prompt (#129).
- Changing the read-only rounds or their recipes.
- Undoing stray writes automatically.

## Decisions

### Decision 1: The OpenCode fixer runs `--standalone` with a narrowed config agent

Recipe shape (JSON as settled by the trial; for a planning fix `"bash":"deny"`):

```bash
OPENCODE_CONFIG_CONTENT='{"agent":{"probe-fixer":{"mode":"primary","permission":{"*":"deny","read":"allow","glob":"allow","grep":"allow","edit":"allow","bash":{"*":"deny","<needed command> *":"allow"}}}}}' \
  opencode run --standalone --agent probe-fixer -m <provider/model>#<variant> "<fix prompt>"
```

- `--standalone` puts the session on a private server that exits with the CLI, so subagents, background
  shells and hook follow-ups end with it. It is also what makes `OPENCODE_CONFIG_CONTENT` apply, as for
  the reviewer.
- `"*":"deny"` comes first (the last matching rule wins), so the subagent tool (permission key `task`) is
  denied: a fix after the cap has no need to delegate. Denying only `task` and narrowing `bash` would leave
  the machine's other allowed tools open. A plugin-provided tool may stay listed despite the map.
- A config-defined agent instead of `build`: `build` takes the machine's config, which may allow any
  `bash`; the fixer gets `read`, `glob`, `grep`, `edit` and only the commands the fix needs, the counterpart of Claude Code's
  `--allowedTools "Bash(<needed commands>)"`. With no command needed, `"bash":"deny"`.
- Alternative: keep the shared service and, after return, wait for idle and `opencode session delete`.
  Rejected: a resume can land between the idle check and the delete; it narrows the race, it does not
  close it.
- Alternative: deny `bash` entirely (what #108 did after the incident). Rejected as the default: a head
  review fix may need to run the tests; the pattern map allows that and nothing else.

`INTEGRATION.md` states the reason in one sentence: a session on the shared service outlives the CLI and
can be resumed by a hook's follow-up or keep working after a hard-killed CLI; a standalone one ends with
the CLI.

### Decision 2: The Claude Code recipe is checked, changed only on evidence

`claude -p` runs the session in the CLI process. The trial checks whether a background Bash command or a
background subagent (the Agent tool's `run_in_background`) the fixer starts still writes after
`claude -p` returns. If it does, the trial tries the
settings that could stop it (an environment variable that disables background tasks, `--disallowedTools`
for the background route) and the recipe adds the first one that works; if none works, `INTEGRATION.md`
says so for Claude Code and that the write check (Decision 3) sees only writes made before it runs. If it
does not leak, the recipe stays and `INTEGRATION.md` cites the trial. The trial found a leak only after a
hard kill (SIGKILL), which no setting tried stops.

### Decision 3: "Check its fix once" records the worktree before and after

In each of the six "Separate review" paragraphs, the fix sentence becomes, in substance:

> If any is open, start the reviewer once more, writable, to fix them, naming in its prompt the files or
> path scopes it may change and asking it to list the files it changed (for the report only; the check
> relies on the records). Before starting it, record
> `git rev-parse HEAD`, the entries of `git status --porcelain -z --untracked-files=all` and the
> `git hash-object` of each listed file (`deleted` for a deleted one); after it returns, record them
> again. A moved HEAD, or a file whose entry or hash changed and that the prompt did not allow, is a
> stray write: do not build on the fix and do not go on (slot: where it is reported). Otherwise check its
> fix once, then go on.

- **Allowed files.** Planning: the artifact under review and `brainstorm.md`, plus any other artifact of
  the change a finding names. Head review: the files the findings name and, as a path scope, the
  test directories the author names in the fix prompt, chosen from where the repository keeps its tests
  and recorded in the listing, so a needed test edit does not stop the step.
  A test run's output that is not gitignored must be named too, or it counts as stray; gitignored files
  are out of scope.
- **HEAD.** A fixer that commits, resets or checks out can hide its writes from `git status`, so a moved
  HEAD is a stray write, and `INTEGRATION.md` says the fixer's allowed commands never include `git`
  commands that change the repository.
- **Where a stray write is reported (the slot), and how it clears.**
  - Planning (one shared text for the five planning copies): write a
    `Stopped: stray write <files> by the fix of <finding> in <artifact>` line under "Decided without you" in
    `brainstorm.md`, report it to the owner in the task thread (the schema's channel for the policy's
    ask and stop cases), and end the turn. The owner deals with the stray writes and appends
    `, cleared` to the line. The "Question boundary" paragraph that opens every step after brainstorm
    (proposal, design, specs, tasks, plan, apply, verify, finalize) gains one sentence: when
    `brainstorm.md` holds a `Stopped:` line without `, cleared`, report it and stop before anything
    else; with `, cleared`, check the fix once, replace the line with the finding, the fix, the stray
    files and the owner's call, and go on. That guard runs before a step writes anything, which the
    "Separate review" paragraph, run after the artifact is written, cannot do; the planning copies say
    the same for a stop cleared within the same session.
  - Head review: write no `Head review:` line; write
    `Head review stopped: <rounds> rounds, reviewer <model>, stray write <files>, head <stopped sha>` (the HEAD of the record taken before the fixer started; an older `Head review:` line is removed) into
    the PR body's orientation section, list each open finding and the files the fixer reported under
    "Decided without you" there, marked as awaiting the owner (same edit; a fresh session can name
    neither from the stopped line), leave the fixer's edits uncommitted, keep the PR a draft, report
    it to the owner in the task thread, and end the turn. The
    owner deals with the stray writes and appends `, cleared` to that line. Finalize checks on every entry, before any step (so step 8 does not monitor over stray writes), and
    step 9 before any round. With a cleared line,
    finalize first confirms the session checkout is on the feature branch (the receipt's `Branch`; if not,
    that is a failed step: it does not switch), then goes straight to step 9's guard: no other earlier step
    is run or rechecked. The guards:
    a stopped line without `, cleared` → report it again and stop, start no round; a stopped line with
    `, cleared` → take the findings and the fixer's files from that listing, check the fix once, commit
    the fix's remaining changes (the fixer's listed files and the files the findings name, less any stray
    file the owner's call does not keep) and the archived `brainstorm.md`, run the tests, push, monitor
    until the ready gate holds, and replace the stopped line with `Head review: <rounds> rounds, reviewer
    <model>, fixed after cap, head <current head>`, listing the finding, fix, stray files and owner's call
    in the archived `brainstorm.md` (committed with the fix) and in the PR body, where the outcome replaces
    the "awaiting the owner" mark. If the owner already committed the
    edits, check the fix against the worktree and the commits since `<stopped sha>` and skip the commit
    when nothing is left; if neither holds the fix (the owner dropped it, or a fresh checkout), record
    `Head review: <rounds> rounds, reviewer <model>, owner cleared, head <current head>` and list the
    finding as left open by the owner, so a cleared stop always reaches Ready. Only a line starting `Head review: ` counts for step 9's "Done when", step 10's "step 9
    done" and the resume scenarios; a `Head review stopped` line, cleared or not, never does, even when
    it names the current head. Step 7 keeps a `Head review
    stopped` line when it rewrites the orientation section, as it keeps a `Head review:` line. The
    `<outcome>` values gain `owner cleared` for a cleared stop whose fix was not kept; the others do not
    change.
  - The stop holds whatever the decision policy says: a stray write is never a call the agent makes.
    The owner's call is listed under "Decided without you" with the rest, so the PR shows it.
- **Where the records are kept.** In the session (shell variables or command output), or under
  `$(git rev-parse --git-dir)`, never in the worktree, where the record would itself be a stray file.
- **Mechanics.** `-z` keeps renames and unusual paths parseable; `--untracked-files=all` lists files
  inside an untracked change folder one by one, which a plain `git status` would collapse.
- **Stop rather than undo**: a file dirty before the fix has no stored earlier content, and a stopped run
  is visible where a guessed undo is not.
- **Identical copies.** The five planning copies stay identical; the head copy shares their
  record-and-compare text and differs only in its slots: the question asked, the inputs, the allowed
  files, the stop's record and its side effects, and where the listing goes. The earlier proof checks
  this: rerun the whitespace-collapsed diff of the earlier
  change (`openspec/changes/archive/2026-12-02-review-artifacts-and-head/plan.md` Task 5,
  `proof/copies-diff.txt`).

### Decision 4: Proof by trial in a scratch repository

As in `2026-12-02-review-artifacts-and-head`, every probe runs in a scratch git repo, never in this
checkout. Setup: the shared OpenCode service running (`opencode serve --service`), the same provider and
model for every OpenCode probe, the OpenCode and Claude Code versions recorded. The hook path of #129
(plugin and run mark) is not reproduced. Background work alone does not leak on a normal return, so the
trial uses a hard-killed CLI and a follow-up sent after idle by a scratch plugin.

- **Containment probe**, per recipe: the old OpenCode recipe (control), a probe fixer that is the new
  OpenCode recipe without its narrowing (`"bash":"allow"`, subagent tool allowed, so the only
  difference from the control is `--standalone`), and the Claude Code recipe with the background route allowed. The fixer writes
  `a.txt`, starts a background shell that writes `late.txt` after 60 s and a background subagent that
  writes `late-agent.txt` after 60 s, then stops. After the CLI returns, the worktree is watched for
  3 minutes and any process left from the run is listed. The control must leak, or the probe proves
  nothing and is redesigned.
- **Permission probe**, new OpenCode recipe with the pattern map: the fixer runs one allowed and one
  denied command; the denied one must be refused by the harness (its refusal text recorded), not skipped
  by the model.
- **Check probe**: a fixer told to edit `x.md` that also edits `y.md`, and one that commits (this probe
  allows `git commit`: it tests the check, not the recipe); the write check as written in the schema
  reports both.

The trial records what a fresh session would otherwise guess: the exact flags that allow the background
route in the Claude Code probe (for example `--allowedTools "Bash(*)" "Agent"`), the environment
variable that disables Claude Code background tasks as named by the recorded version's documentation or
`--help` (a candidate is `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS`), the OpenCode permission key of the
subagent tool (for example `task`), the rule order the `bash` pattern map honors, and whether a bare
command needs its own entry next to `"<command> *"`.

Results go to `writable-fix-trial.md`, trimmed of local paths.

## Risks / Trade-offs

- [The `bash` pattern map is not honored by a config agent in `--standalone`] → the trial shows it; if
  not, fall back to `"bash":"deny"` and say in `INTEGRATION.md` that the fix cannot run commands on
  OpenCode.
- [A standalone private server needs provider auth the shared service had] → the read-only rounds already
  run standalone and work; the trial uses the same provider.
- [A hook follow-up in a standalone run is cut off when the CLI exits, leaving a half-made edit] → the
  write check sees it if it touches an unnamed file; a half-made edit in a named file is caught by the
  author's existing check of the fix.
- [Longer paragraphs in six places] → kept identical, checked by the existing whitespace-collapsed diff.
- [A check right after return cannot see a later write] → that is what Decision 1 removes on OpenCode; the
  check is the backstop, not the fix. Exception: after a hard kill (SIGKILL) of `claude -p`, its shell
  commands can write after the check has run; no setting tried stops this, and `INTEGRATION.md` says so.

## Migration Plan

Docs and schema text only. A repository picks it up by updating its Superspec copy from the fork
(`superspec-setup`). Rollback: revert the commit. `version: 6` is unchanged.

## Open Questions

- The exact `bash` pattern syntax OpenCode 2.4.3 honors for a config agent (trial). Answered: `"*":"deny"` first, then `"<command> *":"allow"`, which also covers the bare command; redirection is not stopped.
- Whether `claude -p` leaves background shells running after it returns (trial). Answered: not on a normal return or SIGTERM; after SIGKILL they keep running and can write.
