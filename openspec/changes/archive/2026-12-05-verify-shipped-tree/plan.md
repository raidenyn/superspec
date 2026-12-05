# Verify the Shipped Tree Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `verify.md` records the tree its checks ran on, finalize's Gate refuses to start from any other tree, and no receipt carries a typed time.

**Architecture:** A new shared rule file, `rules/checked-tree.md`, defines one hash (the working tree as `git add -A` sees it, less this change's four receipts and its decision log, built in a temporary index). The `verify` instruction records it in the apply worktree before invoking `openspec-verify-change` and again after the checks; finalize step 1 compares it with the apply worktree and compares the session checkout's head when it contains the worktree branch. Templates drop their `… at` fields.

**Tech Stack:** OpenSpec schema YAML and Markdown templates; git plumbing (`read-tree`, `add`, `rm --cached`, `write-tree` with `GIT_INDEX_FILE`); `openspec` CLI; `pre-commit`.

**Spec:** `openspec/changes/verify-shipped-tree/specs/verify-receipt/spec.md` and `specs/shared-schema-rules/spec.md`, with `design.md` (D1–D5) and `brainstorm.md` in the same folder.

## Global Constraints

- Schema name `SuperSpec`, folder `openspec/schemas/superspec/` and `version: 6` stay unchanged.
- `schema.yaml` SHALL NOT contain `GIT_INDEX_FILE`: the recipe lives only in `rules/checked-tree.md`.
- Excluded from the hash, exactly: `openspec/changes/<change-name>/apply.md`, `verify.md`, `finalize.md`, `retrospective.md`, `brainstorm.md`. `tasks.md` is included.
- Field names, exactly: `Checked head`, `Checked tree`.
- No `Applied at`, `Verified at`, `Finalized at`, `HH:mm` or `timestamp` in `schema.yaml` or `templates/`.
- Keep the surrounding instruction text as is; YAML block scalars keep their indentation (6 spaces inside artifact instructions, 9 inside finalize's numbered steps, 4 in the `apply:` block).
- This change edits the schema it is verified with: run verify and finalize for it with `openspec instructions` from the apply worktree, which holds the new schema, so `verify.md` gets `Checked tree` and the Gate finds it.

## Review Focus

- A verifier who already ran `openspec validate` or the skill earlier in the session: the verify text must say plainly that such a result does not count, and the record must come before the skill (Task 2; Task 5 step 3 reads the instruction output).
- Uncommitted `tasks.md` ticks and a `brainstorm.md` listing at verify time, committed afterwards: hash must not change (Task 5 trial, scenario 1).
- An uncommitted `retrospective.md` at the Gate: excluded, so the clause holds (Task 5 trial, scenario 3).
- Finalize re-entered after `finalize.md` exists (step 5 onward, archived folder): the tree and head clauses must not apply, or the archive move fails the Gate (Task 2 wording "while no `finalize.md` exists").
- A session checkout ahead of the worktree branch after step 4: the head clause must catch it (Task 2 step 2).

---

### Task 1: Checked tree rule file

**Files:**
- Create: `openspec/schemas/superspec/rules/checked-tree.md`

**Interfaces:**
- Produces: the term "checked tree" and the path `openspec/schemas/superspec/rules/checked-tree.md`, named by Task 2's verify and finalize text.

- [ ] **Step 1: Write the file** with this content (exact recipe; prose may be tightened):

````markdown
# Checked tree

Verify records it and finalize's Gate compares it. It names the tree the verify checks ran on, without
this change's receipts and decision log, so committing those after `verify.md` is written does not
change it, and any other change does.

The checked tree of a checkout for `<change-name>` is the hash this prints, run by bash (from another
shell, feed it to `bash` through a quoted heredoc) at the checkout's top level
(`git rev-parse --show-toplevel`). It builds a temporary index, so the checkout's
own index and working tree do not change; gitignored files are not included. A non-zero exit gives no
checked tree.

```bash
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

Left out: this change's receipts (`apply.md`, `verify.md`, `finalize.md`, `retrospective.md`) and its
decision log (`brainstorm.md`, where steps note their calls while they run). `tasks.md` stays in: its
ticks are in the working tree when verify runs, so committing them does not change the hash, and new
tasks need a new verify.
````

- [ ] **Step 2: Run the recipe once in this checkout** with `<change-name>` = `verify-shipped-tree`; expected: a 40-hex hash, exit 0, and `git status --porcelain` identical before and after.

- [ ] **Step 3: Commit**

```bash
git add openspec/schemas/superspec/rules/checked-tree.md
git commit -m "feat(schema): define the checked tree in a shared rule file"
```

### Task 2: Schema text (verify, finalize Gate, apply step 3)

**Files:**
- Modify: `openspec/schemas/superspec/schema.yaml` — `verify` instruction (≈ lines 304–386), `finalize` step 1 (≈ lines 454–462), `apply:` block step 3 (≈ line 851)

**Interfaces:**
- Consumes: `rules/checked-tree.md` (Task 1).
- Produces: `verify.md` fields `Checked head`, `Checked tree` (Task 3 template).

- [ ] **Step 1: Verify instruction, the record.** Insert, after the Stop check stub and before "Use the Skill tool to invoke **openspec-verify-change**", at 6-space indent:

```
Checked tree: before anything below, in the apply worktree
(`apply.md`'s `Worktree`, or the checkout holding `apply.md` when it
no longer exists), record `git rev-parse HEAD` as
`Checked head` and the checked tree of
`openspec/schemas/superspec/rules/checked-tree.md` as `Checked tree`.
If that file is missing, stop and report it. Commit nothing first:
uncommitted code is a check 5 FAIL, never committed here. Invoke the
skill and run the five checks below in the apply worktree only after
this record, each from a command you run or a file you read now: a
result from an earlier step, iteration or session does not count, the
skill's report included, even when nothing seems to have changed. After
the checks, compute the checked tree again; if it differs, the checks
did not run on one tree and the Overall Decision is FAIL.
```

- [ ] **Step 2: Verify instruction, the rest.**
  - In the FAIL bullet of the Overall Decision rules, change "uncommitted code (check 5) → FAIL." to "uncommitted code (check 5) or a checked tree that changed during the checks → FAIL."
  - Check 1: "in the repository root" → "at the apply worktree's top level"; after "confirm every item returns `"valid": true`." add "Record the summary of this run."; "If any item fails, record the issues and return to fix the underlying artifact before proceeding." → "If any item fails, record the issues: the Overall Decision is FAIL and the apply loop fixes them."
  - Check 5: "This change's `apply.md`, `verify.md` and `tasks.md` are exempt" → "This change's `apply.md`, `verify.md`, `tasks.md` and `brainstorm.md` are exempt".
  - Both convergence loops (the verify instruction's and the `apply:` block step 4's): add after the artifact-level bullet "- FAIL because the checked tree changed during the checks → find and commit or revert what changed it, write the receipt (next iteration), verify again."
  - The commit paragraph: "commit `verify.md`, `apply.md` and `tasks.md` in the worktree." → "commit `verify.md`, `apply.md`, `tasks.md` and, when it changed, `brainstorm.md` in the worktree."
  - The manual fallback paragraph: "fall back to running the 5 checks manually" → "fall back to running the 5 checks manually after the record".

- [ ] **Step 3: Finalize step 1.** Replace the clause "except an uncommitted `openspec/changes/<change-name>/retrospective.md`." with (9-space indent, same paragraph, so the "while no `finalize.md` exists" condition covers all of it):

```
except an uncommitted
`openspec/changes/<change-name>/retrospective.md` or
`openspec/changes/<change-name>/brainstorm.md`; the checked tree of
`openspec/schemas/superspec/rules/checked-tree.md`, computed in the
apply worktree (in the checkout holding `apply.md` when there is none),
equals `verify.md`'s `Checked tree`; and, when the session checkout is
not the apply worktree and
`git -C <session checkout> merge-base --is-ancestor <worktree branch> HEAD`
succeeds, `git -C <session checkout> rev-parse HEAD` equals
`git -C <apply worktree> rev-parse HEAD`. In every clause of this
step, the checkout holding `apply.md` stands in for a missing apply
worktree; name each file the clean-worktree clause finds. The checked
tree is defined in `openspec/schemas/superspec/rules/checked-tree.md`.
If that file is missing, stop and report it. A missing or different
`Checked tree`, or a different head, means the tree being shipped is
not the one verify checked: the report gives both values and says to
write the receipt (next iteration) and run verify again, after bringing
the session checkout's commits, and any uncommitted notes in its
`brainstorm.md`, into the apply worktree for a different head.
```

 In the existing clean-worktree clause, "(when the apply worktree exists)" is dropped, since the stand-in always exists.
  Step 4's "Done when" becomes: "`finalize.md` exists here or archived, or `git -C <session checkout> merge-base --is-ancestor <worktree branch> HEAD` succeeds and, when the session checkout is not the apply worktree, `git -C <session checkout> rev-parse HEAD` equals `git rev-parse <worktree branch>`, and, when it is the apply worktree, its checked tree equals `Checked tree`."  (The ahead case is reported by step 4's opening check below.)
  Step 4 opens, while no `finalize.md` exists, in this order, before any test or merge: "First check the tree again, since step 3 may have switched or pulled. When the session checkout is the apply worktree, its checked tree must still equal `Checked tree`; otherwise, when `git -C <session checkout> merge-base --is-ancestor <worktree branch> HEAD` succeeds and the two heads differ, the session checkout is ahead. Either is a failed step, reported as the Gate reports a mismatch. Then commit a changed `openspec/changes/<change-name>/brainstorm.md` in the apply worktree (`docs(openspec): note finalize calls for <change-name>`); it is outside the checked tree." The rest of step 4 (tests, `git merge --ff-only`, tests) follows unchanged.
  Next to the preamble line "Run steps 3 to 11 in the session checkout", add: "Until step 4 is done, note calls under "Decided without you" in the apply worktree's `brainstorm.md`, steps 1 to 3 included; later calls go into the session checkout's copy, which step 5 commits."
  Step 5's commit: "`git add openspec/changes/<change-name>/finalize.md` (and `retrospective.md` if written)" → "(and `retrospective.md` if written, and `brainstorm.md` if changed)".

  The following sentence ("From step 5 on, the flow's own uncommitted files … are not checked. Otherwise this is a failed step.") and "Done when: all hold. Recheck on every entry." stay.

- [ ] **Step 4: Apply step 3.** Change "executor identity, and an ISO timestamp." to "and executor identity."

- [ ] **Step 5: Check**

Run: `grep -n "GIT_INDEX_FILE\|timestamp\|Verified at" openspec/schemas/superspec/schema.yaml; grep -c "rules/checked-tree.md" openspec/schemas/superspec/schema.yaml; openspec schema validate superspec`
Expected: no lines from the first grep, count `3` (verify 1, Gate 2), schema valid.

- [ ] **Step 6: Commit**

```bash
git add openspec/schemas/superspec/schema.yaml
git commit -m "feat(schema): verify records the checked tree and the Gate compares it"
```

### Task 3: Templates

**Files:**
- Modify: `openspec/schemas/superspec/templates/verify.md:8`, `templates/apply.md:9`, `templates/finalize.md:8`

**Interfaces:**
- Consumes: field names from Task 2.

- [ ] **Step 1: `verify.md`.** Replace `**Verified at**: \`YYYY-MM-DD HH:mm\`` with:

```
**Checked head**: `<git rev-parse HEAD in the apply worktree at the record>`
**Checked tree**: `<checked tree (rules/checked-tree.md) at the record>`
```

  Add to the header blockquote: `> Its times are those of the commits that changed it (\`git log --follow --format=%cI -- <file>\`).` In section 1, change the result placeholder to `<summary of the openspec validate --all run made after the record>`. In section 5, add `brainstorm.md` to the exempt list and a checkbox `- [ ] Checked tree computed again after the checks equals the recorded one`. Overall Decision: the PASS and PASS_WITH_WARNINGS lines add "or changed checked tree" to the FAIL causes they exclude, and the FAIL line becomes "CRITICAL issue, failed `openspec validate`, uncommitted code or a checked tree that changed during the checks: `<which>`"; the convergence reminder gains "FAIL, checked tree changed → commit or revert what changed it, then the receipt (next iteration) and verify again."

- [ ] **Step 2: `apply.md` and `finalize.md`.** Delete the `**Applied at**` and `**Finalized at**` lines; add the same "Its times are …" line to each header blockquote.

- [ ] **Step 3: Check**

Run: `grep -rn "Applied at\|Verified at\|Finalized at\|HH:mm\|timestamp" openspec/schemas/superspec/templates openspec/schemas/superspec/schema.yaml; grep -c "git log --follow --format=%cI" openspec/schemas/superspec/templates/{apply,verify,finalize}.md`
Expected: no lines from the first grep; `1` for each template.

- [ ] **Step 4: Commit**

```bash
git add openspec/schemas/superspec/templates
git commit -m "feat(schema): receipts drop typed times; verify.md carries the checked tree"
```

### Task 4: Documentation

**Files:**
- Modify: `openspec/schemas/superspec/README.md:67,71`, `docs/workflow-details.md:110` and the finalize list item 1 (≈ line 133), `docs/project-layout.md:14-15,37`

- [ ] **Step 1:** Schema README Verify bullet: add "verify records the checked tree (`rules/checked-tree.md`) in the apply worktree before it runs any check, and a tree that changes during the checks is a FAIL; finalize's Gate refuses to start (steps 1–4) from another tree; receipts carry no typed times." Rule files bullet: unchanged wording is fine if it does not count the files; otherwise name four.
- [ ] **Step 2:** `docs/workflow-details.md` step 8: add one sentence that the checks run after `verify.md`'s record of the tree they check; step 9 item 1 becomes "Check that verification passed on the tree being shipped and every task is done."
- [ ] **Step 3:** `docs/project-layout.md`: add `checked-tree.md` under `rules/` in the tree, and to the table row: "`checked-tree.md` (the tree hash verify records and finalize's Gate compares)".
- [ ] **Step 4: Check** — `grep -n "checked-tree.md" docs/project-layout.md` prints two lines.
- [ ] **Step 5: Commit**

```bash
git add openspec/schemas/superspec/README.md docs/workflow-details.md docs/project-layout.md
git commit -m "docs: verify records the checked tree"
```

### Task 5: Proof

**Files:**
- Create: `openspec/changes/verify-shipped-tree/proof/checked-tree-trial.txt`, `proof/grep.txt`, `proof/schema-validate.txt`, `proof/instructions-verify.txt`, `proof/instructions-finalize.txt`

- [ ] **Step 1: Trial.** In a scratch repository outside this checkout (`git init`, one code file, `openspec/changes/c/{tasks.md,apply.md,brainstorm.md}`, initial commit), copy the recipe from `rules/checked-tree.md` verbatim into a bash script with `<change-name>` = `c`, and record:
  1. `apply.md` and `brainstorm.md` edited, `verify.md` new, `tasks.md` edited, all uncommitted → hash A; `git status --porcelain` before and after identical. Commit them → hash B. Expected: A = B.
  2. Edit and commit the code file → hash C ≠ B.
  3. Add uncommitted `retrospective.md` → hash = C.
  4. In a second scratch repository with no commit, run the recipe: `git read-tree HEAD` fails → stdout empty, exit non-zero, no `superspec-checked-tree.*` file left under the git dir.
  5. Mid-chain failure: in the first repository, run the recipe with a `git` wrapper first on `PATH` (a script outside both repositories) that exits 1 for `add` and runs the real `git` otherwise → stdout empty, exit non-zero, no `superspec-checked-tree.*` file left.
  Save the commands and outputs, local paths trimmed, to `proof/checked-tree-trial.txt`.
- [ ] **Step 2: Grep proof** — Task 2 step 5, Task 3 step 3 and Task 4 step 4 commands, output to `proof/grep.txt`.
- [ ] **Step 3:** `openspec schema validate superspec > proof/schema-validate.txt`; `openspec instructions verify --change verify-shipped-tree` and `… finalize …` trimmed to the Checked tree paragraph (showing it precedes "Use the Skill tool to invoke **openspec-verify-change**") and the Gate step, to `proof/instructions-verify.txt` and `proof/instructions-finalize.txt`.
- [ ] **Step 4:** `openspec validate --all` (every item valid) and `uvx pre-commit run --all-files` (all hooks pass).
- [ ] **Step 5: Commit**

```bash
git add openspec/changes/verify-shipped-tree/proof
git commit -m "test(schema): prove the checked tree recipe"
```
