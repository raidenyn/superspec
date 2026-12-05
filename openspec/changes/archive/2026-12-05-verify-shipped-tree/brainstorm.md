## Design Summary

Input: issue [raidenyn/superspec#10](https://github.com/raidenyn/superspec/issues/10) ("Verify: run the
checks on the tree being shipped, and remove typed timestamps"), a bug found by the run of
raidenyn/agentic-development-skills#108. The issue states the problem, the evidence and the expected
behavior; it is the design input, and the open choices are decided below and listed under "Decided
without you".

**Problem.** `verify.md` is filled in from memory. In #108 it was written 5 seconds after
`openspec-verify-change` loaded, and its "Structural Validation ✓" came from an `openspec validate --all`
run 22 minutes earlier, before the final review's fixes. Five hand-started sessions wrote `verify.md`
within 8–35 seconds of loading the skill and did not run four of the five checks again. Nothing ties the
receipt to the tree it vouches for, and finalize's Gate reads only the Overall Decision. The receipts'
typed times (`Applied at`, `Verified at`, `Finalized at`, apply's "ISO timestamp") are guesses: in #108
`verify.md` says 13:52 for a file written at 13:49:32, and `finalize.md` says 13:56.

**Expected.** The verify step runs its checks after the last code commit and records the tree they ran
on; finalize's Gate fails when that tree is not the one being shipped, receipts excluded; the templates
lose the typed times, and a receipt's time is the time of the commit that holds it.

**Design.**

- **Checked tree.** A new shared rule file, `openspec/schemas/superspec/rules/checked-tree.md`, defines
  one hash, the *checked tree*: the tree `git add -A` would commit from the checkout's working tree,
  less this change's receipts (`apply.md`, `verify.md`, `finalize.md`, `retrospective.md` in the change
  folder) and its decision log (`brainstorm.md`). It is computed with a temporary index under `$(git rev-parse --git-dir)`, never the real
  index:
  `read-tree HEAD`, `add -A`, `rm -r --cached --ignore-unmatch` of the receipts, `write-tree`, delete
  the temporary index. Committing the receipts, or `tasks.md` ticks already in the working tree, does
  not change it; any change to code, specs, other change files or `tasks.md` content does. Verify and
  finalize both name the file, so the two sides cannot drift apart.
- **Verify runs its checks on the recorded tree.** The verify instruction gains an order, all in the
  apply worktree and before `openspec-verify-change` is invoked: record `git rev-parse HEAD` and the
  checked tree, committing nothing; then invoke the skill and run all five checks, each from a command or
  read done after that record (no result from an earlier step or iteration counts); then compute the
  checked tree again. If it changed, the Overall Decision is FAIL and the apply loop takes over.
  Uncommitted code stays a check 5 FAIL. `verify.md` records `Checked head` and `Checked tree` in place
  of `Verified at`.
- **Finalize Gate checks the tree.** Step 1 gains a clause, under the same "while no `finalize.md`
  exists here or archived" condition as its clean-worktree clause: the checked tree computed in the
  checkout holding `apply.md` (the apply worktree, or the session checkout when it is its own worktree)
  equals `verify.md`'s `Checked tree`, and the session checkout's HEAD equals the apply worktree's when it
  contains the worktree branch (step 4's fast-forward is a no-op when the session checkout is ahead). A missing or
  different value is a failed step; the report names both values and says to verify again.
- **No typed times.** `templates/apply.md`, `templates/verify.md` and `templates/finalize.md` lose
  `Applied at`, `Verified at` and `Finalized at`; the apply block's step 3 loses "and an ISO timestamp".
  Each template's header says its times are those of the commits that changed it
  (`git log --follow --format=%cI -- <file>`).

## Alternatives Considered

### Alternative A: Record the HEAD commit only
- **Approach**: Verify records `git rev-parse HEAD`; the Gate checks that the apply worktree's HEAD is
  that commit or a descendant whose diff from it touches only receipts.
- **Pros**: No temporary index; a commit sha is easy to read.
- **Cons**: The receipts and `tasks.md` are committed after `verify.md` is written, so the shipped HEAD
  is never the recorded one; the Gate must diff and filter paths, a second recipe that can disagree with
  verify's; uncommitted `tasks.md` ticks at check time are not covered.
- **Why not chosen**: The issue asks for a tree hash, receipts excluded; a hash comparison is one string
  equality with no path filtering at the Gate.

### Alternative B: Checked tree from a shared rule file (chosen)
- **Approach**: One recipe in `rules/checked-tree.md`, used by verify to record and by the Gate to
  compare; verify runs its checks between two computations of it.
- **Pros**: Same hash before and after the receipts are committed; one string comparison; the recipe
  lives once, like the other shared rule files; the real index is never touched.
- **Cons**: A few git plumbing commands each run; a hash is opaque to a reader (verify also records the
  head for that).
- **Why not chosen**: Chosen.

### Alternative C: Re-run the checks inside finalize instead of gating
- **Approach**: Finalize's Gate runs the five verify checks itself on the tree it ships.
- **Pros**: Cannot ship an unchecked tree even with a stale `verify.md`.
- **Cons**: Duplicates verify inside finalize; `verify.md` stays a receipt from memory; a FAIL at the
  Gate has no convergence loop to go to.
- **Why not chosen**: The issue keeps verify as the place the checks run; the Gate only needs to prove
  that `verify.md` speaks for the shipped tree.

## Agreed Approach

Alternative B: the checked tree, defined once in `rules/checked-tree.md`, ties `verify.md` to the tree its
checks ran on, and the Gate refuses any other tree. Typed times are removed; commit times stand in for
them.

## Key Decisions

- The issue is the design input; there is no RFC task file and no `openspec/decision-policy.md` in this
  repository, so the calls below are listed under "Decided without you".
- Excluded from the checked tree: `apply.md`, `verify.md`, `finalize.md`, `retrospective.md` and
  `brainstorm.md` of this change; `brainstorm.md` because verify and finalize append policy calls to it
  while they run. `tasks.md` stays in: its content is planning, and its ticks are
  in the working tree when the checks run, so committing them does not change the hash.
- The hash covers the working tree as `git add -A` sees it (gitignored files out), so it is the same
  before and after the receipts' commit; verify's check 5 already fails on uncommitted code.
- The Gate's tree clause applies while no `finalize.md` exists here or archived, like its
  clean-worktree clause. From step 5 on, the flow's own commits (archive, head-review and monitoring
  fixes) change the tree on purpose and have their own tests and review.
- A mismatch is a failed step (as the issue says), not an automatic return to verify; the report says
  to verify again.
- `verify.md` records `Checked head` too, for a reader; the Gate compares only `Checked tree`.
- A `verify.md` written by an older schema copy has no `Checked tree` and fails the Gate; runs in
  progress keep the schema copy they started with.
- Out of scope: `finalize.md` stating `Outcome: pr-created` before the PR exists (step 5 writes the
  Outcome it is about to create, with PR URL `pending`, by design); the content of
  `openspec-verify-change` itself.
- Schema name, folder and `version: 6` stay unchanged.

## Review mode

Mode: batch
Source: criteria
- Scope (2 or fewer capabilities): holds — `verify-receipt` (new) and `shared-schema-rules` (its docs requirement names the new rule file)
- No breaking spec change: holds — no requirement removed or renamed; the Gate's new clause only refuses a receipt that does not name the shipped tree
- No migration: holds — no data or install migration; a run on an older schema copy keeps it
- Small work (8 or fewer checkboxes): holds — 8 checkboxes in `tasks.md`
- No sensitive area: holds — schema instruction text and templates; no security, permissions, money or irreversible action, and no decision policy in the repository
Re-check: holds
Batched review: 5 rounds, capped

## Decided without you

- Review mode: `batch` (criteria).
- Re-check: holds
- Batched review: 5 rounds, capped
- Scope: the checked tree recorded by verify and compared by the Gate (Alternative B); finalize does not
  re-run the checks (Alternative C) and the head commit alone is not the key (Alternative A).
- The recipe lives in a new shared rule file, `rules/checked-tree.md`, named by verify and finalize.
- Excluded from the hash: `apply.md`, `verify.md`, `finalize.md`, `retrospective.md` and the decision
  log `brainstorm.md`; `tasks.md` is included.
- The Gate's tree clause holds only until `finalize.md` exists, like its clean-worktree clause.
- A Gate mismatch, or a `verify.md` without `Checked tree`, is a failed step whose report says to
  verify again.
- `Applied at`, `Verified at` and `Finalized at` and apply's "ISO timestamp" are removed; a receipt's
  time is its commit time.
- `finalize.md`'s Outcome written before the PR exists is left as is (by design).
- Batched review: verify commits nothing before its record, and a tree that changes during the checks
  is a FAIL for the apply loop, not a restart inside verify.
- Batched review: all of verify's record and checks run in the apply worktree, before the skill is
  invoked; the Gate also compares the session checkout's HEAD with the apply worktree's (keyed on
  ancestry since round 3).
- Batched review: with no apply worktree, verify and the Gate use the checkout holding `apply.md`, which
  must be clean except the excluded files; step 4 fails when the session checkout is ahead of the
  worktree branch, so step 5 cannot follow in the same pass.
- Batched review: a tree that changed during the checks gets its own convergence-loop bullet; a failed
  check 1 goes to the apply loop; check 5 also exempts `brainstorm.md`; the temporary index has a
  per-run name and its `.lock` is removed too.
- Batched review: the Gate's head clause is keyed on the session checkout containing the worktree
  branch, so it fires on re-entry; the Gate's clean clause also exempts `brainstorm.md`, which step 5
  commits when changed; the recipe runs by bash with `rc`.
- Batched review: rejected (low): seeding the temporary index from the real one to spare rehashing; the
  repositories are small and a copied index brings its extensions along.
- Batched review: step 4 commits calls noted in the apply worktree's `brainstorm.md` before its
  fast-forward, so they reach the pull request; the stand-in for a missing apply worktree covers every
  Gate clause.
- Batched review: step 4's head condition holds only while no `finalize.md` exists, so the receipt
  commit does not undo it; until step 4 is done finalize notes its calls in the apply worktree's
  `brainstorm.md`; the stand-in for a missing apply worktree uses the same clean clause.
- Fable review (owner-requested, 1 round, 0 critical, 1 high, 7 low, all fixed): step 4 checks the
  tree again before any test, merge or commit (one checkout: checked tree; two: ahead test), so step 3
  cannot change it unseen; the call-noting rule moves next to "Run steps 3 to 11"; the head-mismatch
  recovery carries uncommitted `brainstorm.md` notes; the stubs use the exact "If that file is missing"
  sentence; an uncommitted `finalize.md` lapsing the Gate is listed as a non-goal; a mid-chain failure
  joins the trial.
- Batched review: `shared-schema-rules` is modified so its docs requirement names the fourth rule file.
- Batched review: the Gate's guarantee covers the tree finalize starts from (steps 1–4), not the
  flow's own commits from step 5 on or the escape hatch's merge-locally.

- Apply: commits use `Shadow <shadow@nagaev.me>`, set per command, on the owner's answer (no git
  identity is configured).
- Apply: the plan expected `rules/checked-tree.md` twice in `schema.yaml`; it is there 3 times (verify 1,
  Gate 2) after the Fable review's added sentence.
- Apply: an implementer's fix round ran the proof trial inside the apply worktree and made three stray
  commits; the never-pushed branch was reset to the last good commit and the trial re-run in a scratch
  directory.
- Apply: pre-commit's trailing-whitespace fix to this change's `plan.md` was committed.
- Final review (Fable, 0 critical, 1 important, 6 minor): the important one, step 4's "Done when" always
  true in one checkout, is fixed (it now also needs the checked tree to equal `Checked tree`); the recipe
  starts with `cd` to the top level and says to substitute `<change-name>`; step 4 says "here or
  archived"; a docs sentence and the plan's count are corrected. Left as is (minor): notes in the apply
  worktree's `brainstorm.md` are not committed when step 4 is already done on entry with two checkouts.
- Final review: the spec's one-checkout step 4 condition was reworded as its own clause after the
  re-review.
- Verify: PASS_WITH_WARNINGS (behaviour scenarios read and reviewed, not run; one proof excerpt
  predates the last fix; one cosmetic line wrap).
- Finalize: tests are `openspec validate --all` and `uvx pre-commit run --all-files`.
- Head review (1 round, reviewer claude-opus-5-5, clean: 0 critical, 0 high, 7 low). Fixed after the round,
  not re-reviewed: the rule file no longer says a subdirectory gives a wrong hash (the recipe changes to
  the top level), and the change name is set once in the recipe (`c=`); verify.md's PASS and
  PASS_WITH_WARNINGS lines no longer repeat the changed-tree cause; step 4's "Done when" compares heads
  with `git -C <apply worktree> rev-parse HEAD`, as the Gate does; the proof's finalize excerpt is
  recaptured from `schema.yaml` and the trial re-run on the final recipe. Left for a follow-up: a call
  noted in step 4 after its `brainstorm.md` commit, and uncommitted session-checkout notes that make a
  pull or fast-forward refuse; splitting the long `verify-receipt` requirements.

## Open Questions

- None.
