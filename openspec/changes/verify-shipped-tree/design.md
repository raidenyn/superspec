## Context

The Superspec schema (`openspec/schemas/superspec/schema.yaml`) has verify write `verify.md` after each
apply iteration and finalize's step 1 (Gate) read its Overall Decision before shipping. Verify's five
checks (structural validation, task completion, delta spec sync, design/specs coherence, uncommitted
code) are instruction text; nothing records which tree they ran on, and nothing stops an agent from
reusing an earlier result. In #108 and five other runs, `verify.md` was written seconds after the skill
loaded, from results taken before later fixes. `apply.md`, `verify.md` and `finalize.md` each carry a
typed time (`Applied at`, `Verified at`, `Finalized at`) that the agent guesses.

Order today: apply commits code in the apply worktree and writes `apply.md` (uncommitted); verify invokes
`openspec-verify-change`, writes `verify.md`, then commits `verify.md`, `apply.md` and `tasks.md`
together; finalize's Gate checks the apply worktree is clean (except `retrospective.md`); step 3 may pull
the remote feature branch into the session checkout; step 4 fast-forwards the session checkout to the
worktree branch (a no-op when the session checkout is already ahead); step 5 writes `finalize.md`; step
6 archives (moves the change folder, syncs specs). Every step may note policy calls under "Decided
without you" in `brainstorm.md`.

## Goals / Non-Goals

**Goals:**
- Verify runs all its checks, the skill's included, after recording the tree, and `verify.md` names
  the tree they ran on.
- Finalize's steps 1–4 refuse to go on from a tree other than the one verify checked, ignoring receipts
  and the decision log.
- No receipt template asks for a typed time.

**Non-Goals:**
- Changing `openspec-verify-change` or the five checks' content.
- Gating the flow's own commits from step 5 on (archive, head-review, base merges and monitoring
  fixes), which have their own tests and review, and the escape hatch's merge-locally result.
- `finalize.md`'s Outcome being written before the PR exists (by design of step 5).
- A `finalize.md` written but not yet committed when step 5 is interrupted: the Gate's clauses lapse on
  the file's existence, like the existing clean-worktree clause, and step 5 commits it on the next entry
  before anything else changes the tree.

## Decisions

**D1. The checked tree, defined once in `rules/checked-tree.md`.** The hash is computed at the top level
of a given checkout as:

```
cd "$(git rev-parse --show-toplevel)" || exit 1
idx="$(git rev-parse --git-dir)/superspec-checked-tree.$$.idx"
rm -f "$idx" "$idx.lock"
GIT_INDEX_FILE="$idx" git read-tree HEAD &&
GIT_INDEX_FILE="$idx" git add -A &&
GIT_INDEX_FILE="$idx" git rm -r -q --cached --ignore-unmatch -- \
  "openspec/changes/<change-name>/apply.md" "openspec/changes/<change-name>/verify.md" \
  "openspec/changes/<change-name>/finalize.md" "openspec/changes/<change-name>/retrospective.md" \
  "openspec/changes/<change-name>/brainstorm.md" &&
GIT_INDEX_FILE="$idx" git write-tree
rc=$?
rm -f "$idx" "$idx.lock"
test "$rc" -eq 0
```

It runs by bash (`rc`, not zsh's read-only `status`). The real index and the worktree are untouched; `git add` and `write-tree` add blob and tree objects to the object store, which is harmless. A non-zero exit
gives no checked tree (the `&&` chain keeps a failed `add` from printing a hash of a half-filled index).
Because it reads the working tree, the hash is the same before and after the excluded files and
`tasks.md` are committed, so verify can record it before its commit and the Gate finds the same value
after. A scratch trial confirmed this: committing changed receipts and `tasks.md` kept the hash; a code
commit changed it. Rejected: HEAD's commit sha (never the shipped one, since receipts are committed
after) and `HEAD^{tree}` (changes when the receipts are committed); a diff with path filters at the Gate
(a second recipe that can disagree with verify's). Seeding the temporary index from the real one to
spare rehashing is not done: the repositories are small, and a copied index brings its extensions along. The rule file follows the shared rule file pattern
(`rules/question-boundary.md`, `stop-check.md`, `review.md`): one copy, named by each step. That pattern
is a capability of its own, `shared-schema-rules`, whose "Docs describe the rule files" requirement
names the files; it is modified to name four.

**D2. Excluded: `apply.md`, `verify.md`, `finalize.md`, `retrospective.md` and `brainstorm.md`.**
`verify.md` cannot contain its own hash; `apply.md` is rewritten each iteration; `finalize.md` and
`retrospective.md` come after verify. `brainstorm.md` is the decision log: the question boundary has
verify and finalize append policy calls under "Decided without you" while they run, which must not
change the tree. `tasks.md` is kept in: its ticks are in the working tree when the checks run, and a
later change to its content (new tasks) should need a new verify.

**D3. Verify's order, all in the apply worktree.** The apply worktree is `apply.md`'s `Worktree`; when
it no longer exists, the checkout holding `apply.md` stands in for it, here and in every clause of the
Gate (the head clause then compares a checkout with itself). A new
paragraph, placed before the instruction invokes `openspec-verify-change`, says: in the apply worktree,
record `git rev-parse HEAD` as `Checked head` and the checked tree as `Checked tree`, committing
nothing first; then invoke the skill and run all five checks there, each from a command run or a file
read after the record (a result from an earlier step, iteration or session does not count, the skill's
report included, and the manual fallback the same); then compute the checked tree again. If it differs,
the checks did not run on one tree: the Overall Decision is FAIL, which goes back through the apply loop
(find and commit or revert what changed it, write the receipt for the next iteration, verify again);
both convergence loops (verify instruction, `apply:` step 4) get that bullet. Uncommitted code stays a
check 5 FAIL; verify never commits code, and a failed check 1 is recorded for the apply loop instead of
being fixed inside verify. Check 5 exempts `brainstorm.md` along with `apply.md`, `verify.md` and
`tasks.md`. Check 1 runs at the apply worktree's top level, not "the repository root". After writing
`verify.md`, the existing commit of `verify.md`, `apply.md` and `tasks.md` also takes `brainstorm.md`
when it changed. The template's PASS and FAIL lines name the tree-change cause.

**D4. The Gate's tree clause.** Step 1's clean-worktree clause exempts `brainstorm.md` as well as
`retrospective.md`, for the apply worktree or its stand-in alike. Until step 4 is done, finalize notes its calls in the
apply worktree's `brainstorm.md` (steps 1–4 read the change files there; step 3 runs in the session
checkout but notes them there too, so step 4's fast-forward is not refused); step 4, before its
fast-forward, commits a changed `brainstorm.md` in the apply worktree, and makes the same commit when the
session checkout is the apply worktree (the file is out of the checked tree, so no new verify is
needed). Calls noted after the fast-forward go into the session checkout's copy, which step 5's receipt
commit takes (calls noted from step 5 on, too). Step 1 gains, inside its existing "while
no `finalize.md` exists here or archived" condition, which covers every new sentence, two clauses: (a) the checked tree computed in the apply worktree equals
`verify.md`'s `Checked tree`; when there is none, the checkout holding `apply.md` stands in for it in
every clause, the clean-worktree clause included, which names any file it finds (untracked files, such
as a nested `.worktrees/`, are reported by name, not as a hash mismatch); (b) when the session
checkout is not the apply worktree and it contains the worktree branch
(`git -C <session checkout> merge-base --is-ancestor <worktree branch> HEAD` succeeds),
`git -C <session checkout> rev-parse HEAD` equals `git -C <apply worktree> rev-parse HEAD`. Keyed on
ancestry, not on "step 4 is done", the clause fires on re-entry before any test runs. (b) closes
the case where the session checkout is ahead of the worktree branch (a fix committed there after a
failed step 4 test, or commits pulled in step 3): step 4's fast-forward is then a no-op and its "Done
when" passes, yet the tree shipped differs. Because step 5 follows step 4 in the same pass without a
new step 1, step 4's "Done when" also requires, while no `finalize.md` exists and the two are different
checkouts, the session checkout's HEAD to equal the worktree branch's head, and a session checkout ahead
of it is a failed step with the Gate's report. When the session checkout is the apply worktree, step 3
can still switch or pull in it after the Gate; so step 4 opens, while no `finalize.md` exists and before
any test, merge or commit, with the tree checked again: in one checkout, its checked tree against
`Checked tree`; in two, the ahead test. Step 4's "Done when" in one checkout also requires the checked tree to equal `Checked tree`, so a resumed run cannot skip the recheck. Only then does it commit the apply worktree's `brainstorm.md`,
so that commit cannot make the two checkouts diverge. Finalize notes its calls in the apply worktree's
`brainstorm.md` until step 4 is done; the instruction says so next to "Run steps 3 to 11 in the session
checkout", where steps 1 to 3 read it. Once `finalize.md` exists, step 5's own commit puts the
session checkout ahead, and step 4 stays done. The hash is not computed in the session checkout: its
working tree is not checked for cleanliness and may hold untracked files such as a nested `.worktrees/`.
A missing `Checked tree` or a mismatch is a failed step; the report gives both values and says to write
the receipt (next iteration) and verify again, after bringing the session checkout's commits, and any uncommitted
notes in its `brainstorm.md`, into the apply worktree for a head mismatch. The clauses lapse once `finalize.md` exists, like
the clean-worktree clause, because steps 5 onward change the tree on purpose. A mismatch is not turned
into an automatic return to verify: the issue asks the Gate to fail, and a stop is visible.

**D5. Typed times removed.** `templates/apply.md`, `verify.md` and `finalize.md` lose their `… at`
line; the `apply:` block's step 3 loses "and an ISO timestamp". Each template's header blockquote gains
one line: its times are those of the commits that changed it (`git log --follow --format=%cI -- <file>`;
`--follow` keeps the history across the archive move). The verify template gains `Checked head` and
`Checked tree` lines where `Verified at` was.

## Risks / Trade-offs

- [A `verify.md` from an older schema copy has no `Checked tree` and fails the Gate] → runs keep the
  schema copy they started with; the report says to verify again, which writes the field. This change
  itself is verified and finalized from the apply worktree, which holds the new schema.
- [An agent writes a hash without running the checks] → the Gate still catches a stale tree, which is
  the failure in #108; the "run after the record" ordering is instruction text and cannot be enforced
  beyond that.
- [A tree change during the checks costs a full apply iteration] → it means the checks did not run on
  one tree; the iteration cap (5) still bounds the loop.
- [The recipe misbehaves where `git add -A` differs (sparse checkout, submodules)] → submodules are
  recorded as gitlinks consistently on both sides; sparse checkouts are not used by the schema.
- [A temporary index or its lock left behind after an interruption, or two runs sharing a git dir] →
  the name carries the shell's process id, both the index and its `.lock` are removed before and after,
  and nothing else reads them.

## Migration Plan

None: schema text and templates only. Installed copies pick it up through the superspec-setup update.

## Open Questions

None.
