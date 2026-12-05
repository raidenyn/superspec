## 1. Checked tree rule

- [x] 1.1 Write `openspec/schemas/superspec/rules/checked-tree.md`: what the checked tree is, the recipe of design D1 (temporary index under `$(git rev-parse --git-dir)`, removed before and after; `read-tree HEAD`, `add -A`, `rm -r -q --cached --ignore-unmatch` of the five excluded files, `write-tree`, chained so a failure prints no hash, `rc` not `status`, run by bash), per-run name, index and `.lock` removed before and after, run from the checkout's top level, and that it changes neither the index nor the working tree

## 2. Schema text

- [x] 2.1 `verify` instruction: before the skill is invoked, in the apply worktree, record `Checked head` and `Checked tree` by `rules/checked-tree.md` without committing (stop and report if the file is missing); the skill and all five checks run after the record (no earlier result counts); a different checked tree after the checks is FAIL with its own convergence-loop bullet (also in `apply:` step 4); check 1 failures go to the apply loop; check 5 also exempts `brainstorm.md`; the checkout holding `apply.md` stands in when the apply worktree is gone; check 1 runs at the apply worktree's top level; the post-verify commit also takes a changed `brainstorm.md` (design D3)
- [x] 2.2 `finalize` step 1 (Gate): inside the "while no `finalize.md` exists here or archived" condition, add the checked tree of the apply worktree equal to `verify.md`'s `Checked tree`, and, when the session checkout contains the worktree branch (`merge-base --is-ancestor`), its HEAD equal to the apply worktree's (the checkout holding `apply.md` stands in for a missing apply worktree in every clause); without an apply worktree, the checkout holding `apply.md` stands in for every clause, the clean clause included; the head clause is keyed on the session checkout containing the worktree branch; the clean clause also exempts `brainstorm.md`, which takes finalize's calls until step 4 is done and which step 4 commits in the apply worktree before its fast-forward (step 5 commits later calls in the session checkout); while no `finalize.md` exists and the checkouts differ, step 4 is not done until the heads are equal, and step 4 first checks the tree again (one checkout: checked tree; two: ahead test) before any test, merge or the `brainstorm.md` commit, failing with the Gate's report; missing or different is a failed step whose report names both values and says to verify again (design D4)
- [x] 2.3 `apply:` block step 3: drop "and an ISO timestamp"

## 3. Templates

- [x] 3.1 `templates/verify.md`: replace `Verified at` with `Checked head` and `Checked tree`; check 1's result is the run made in this step; header says the receipt's times are those of the commits that changed it (`git log --follow --format=%cI -- <file>`). `templates/apply.md` and `templates/finalize.md`: drop `Applied at` and `Finalized at`, and add the same header line

## 4. Documentation

- [x] 4.1 Schema `README.md` Verify and Rule files bullets, `docs/workflow-details.md` steps 8 and 9, and `docs/project-layout.md` (the `rules/` tree and table): verify records the checked tree before its checks, the tree finalize starts from must be that tree, and `rules/checked-tree.md` is the fourth rule file

## 5. Proof

- [x] 5.1 In a scratch git repository, run the recipe copied from `rules/checked-tree.md` for the spec's scenarios (excluded files and `tasks.md` committed: same hash, index and status untouched; code commit: different hash; uncommitted `retrospective.md`: same hash; a failing recipe, in a repository with no commit, prints no hash, exits non-zero and leaves no temporary index; a `git` wrapper failing `add` mid-chain does the same) and save the trimmed transcript as `proof/checked-tree-trial.txt`
- [x] 5.2 Grep proof (`schema.yaml` has no `GIT_INDEX_FILE`; templates and `schema.yaml` have no `Applied at`, `Verified at`, `Finalized at`, `HH:mm`, `timestamp`), `openspec schema validate superspec`, `openspec instructions verify` and `finalize` for this change showing the new text, `openspec validate --all`, and `uvx pre-commit run --all-files`; save trimmed outputs under `proof/`

After the last task: write the receipt and verify as the `apply:` block of `openspec/schemas/superspec/schema.yaml` says.
