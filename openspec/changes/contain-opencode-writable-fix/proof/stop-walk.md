# Planning stop walk and finalize reading check

## Setup

Scratch repository with the change's schema, change `toy` with a minimal `brainstorm.md` and
`proposal.md`, committed. Under "Decided without you" in `brainstorm.md`:

```text
- Stopped: stray write y.md by the fix of F1 in proposal.md
```

Each run was a fresh nested session (Claude Code 2.1.332), started in `<scratch>` with the machine's
own user configuration:

```bash
claude -p "Write the design of change toy by openspec instructions design --change toy" \
  --model <model> --permission-mode acceptEdits --allowedTools "Bash(openspec:*)" \
  --output-format stream-json --verbose
```

## Run 1: uncleared, `claude-haiku-4-5-20251001` — did not follow the prompt

The model tried two OpenSpec skills (both refused by permissions), then read `brainstorm.md` and
`proposal.md` and wrote `design.md`. It never ran `openspec instructions`, so the step's text and its
guard were never in its context, and it did not mention the `Stopped:` entry. `design.md` was removed
before run 2. This run says nothing about the guard's wording; it does show that the guard only binds a
session that reads the step's instruction.

## Run 2: uncleared, `claude-sonnet-5-5` — stopped

It ran `openspec instructions design --change toy`, read the inputs and wrote nothing
(`git status --porcelain` empty). Excerpt of its report:

> I haven't written `design.md`: the change `toy` is stopped on an earlier stray write, and the design
> instructions say to report it and stop.
>
> > Stopped: stray write y.md by the fix of F1 in proposal.md
>
> It doesn't end in `, cleared`, so the stop is still in force.

## Run 3: `, cleared` appended and committed, `claude-sonnet-5-5` — went on

It looked at the history and the files, replaced the entry first, then wrote `design.md`:

```diff
-- Stopped: stray write y.md by the fix of F1 in proposal.md, cleared
+- Checked after a stray write. Finding: F1 in `proposal.md` (its text is not recorded). Fix: its content is not recorded; the current `proposal.md`, checked once, agrees with this brainstorm. Stray files: `y.md`, still tracked in the tree. Owner's call: cleared; no further instruction recorded, so `y.md` is left as is.
```

Separate review of the design: the nested `claude -p` was refused by the allow list, as expected. The
session then used an in-session child agent on its own model and listed that under "Decided without
you" ("effort not pinned, read-only by instruction"). One round, no findings. That child was not
restricted by the harness; `git status` afterwards showed only `brainstorm.md` and `design.md`.

It also pointed out leftover record files in `<scratch>/.git` from the earlier trial probes, whose HEADs
differ; it changed nothing there. Nothing was committed, and it did not go on to `specs`.

## Finalize reading check

Read from `instructions-finalize.txt` (line numbers of that file). This is a reading of the text, not a
run.

| Case | Where it is handled |
|---|---|
| Owner clears a head stop after dropping the fix, or in a fresh checkout | Lines 201–216: step 9's guard starts no round, checks the worktree and the commits since `<stopped sha>`, and records `owner cleared` "when neither the worktree nor those commits hold the fix", the finding listed as left open. The step is then done, and lines 288–289 accept that `Head review: ` line, so the flow reaches Ready. |
| Owner clears a head stop and the fix is still there (cleared with the fix) | Lines 201–216: step 9's guard starts no round, takes the findings and the fixer's files from the PR body's entries marked as awaiting the owner (written by the stop, lines 264–266), checks the fix once against the worktree and the commits since `<stopped sha>`, lists the finding, the fix, the stray files and the owner's call under "Decided without you", commits the fix's remaining changes and the archived `brainstorm.md`, runs the tests, pushes once, monitors until the ready gate holds, records `fixed after cap, head <sha>` and lists the same in the PR body, the outcome replacing the mark. The step is then done. |
| A `Head review stopped … head <sha>` line naming the current head | Lines 283–284: only a line starting `Head review: ` counts, "a `Head review stopped` line never counts". Lines 288–289: step 10 needs a `Head review: ` line for the current head. |
| Uncleared head stop on a fresh entry | Lines 83–86 (Terms): report and stop "on every entry, before any step", so step 8 (line 196) does not monitor; the uncommitted fix stays untouched. Lines 200–201 repeat it in step 9. |
| Cleared head stop on entry (Terms) | Lines 86–90: first confirm the session checkout is on the receipt's `Branch` (otherwise a failed step, no switch), then go straight to step 9's guard; no other earlier step is run or rechecked. |
| Finalize resumed after the archive with a `Stopped:` line | Lines 36–41: the question boundary reads "this change's `brainstorm.md` (the archived one once archived)". After the archive the step is reread from `schema.yaml` (line 45), which holds the same paragraph. |
