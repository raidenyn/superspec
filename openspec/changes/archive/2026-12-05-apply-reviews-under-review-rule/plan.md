# Apply Reviews Under the Review Rule — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox
> (`- [ ]`) syntax for tracking. Every task follows superpowers:test-driven-development. Here the
> "test" is a check command with its expected output: run it before the edit (it fails) and after (it
> passes).

**Goal:** Every review in a Superspec run (planning, apply task and whole-branch, head) chooses its
reviewer in one stated order — owner's instruction, run mark's cell, session's own model — on the host the
cell's instance names, and a change after the whole-branch review is re-reviewed before the receipt.

**Architecture:** The reviewer choice is rewritten once in the Review rule of
`openspec/schemas/superspec/rules/review.md`; a new "Apply reviews" section after it brings the
executors' reviews under that choice and adds the whole-branch loop; the `apply:` block of
`schema.yaml` names that section in a stub. `INTEGRATION.md` gets the instance-to-host mapping from a
trial the controller runs first. Docs follow.

**Tech Stack:** Markdown rule text, YAML schema text, OpenSpec CLI, Claude Code and OpenCode CLIs (trial),
pre-commit (`uvx pre-commit`).

**Spec:** `openspec/changes/apply-reviews-under-review-rule/specs/` (`apply-reviews`,
`artifact-and-head-review`, `shared-schema-rules`), with `design.md`, `tasks.md`, `proposal.md` and
`brainstorm.md` in the same folder. Input: https://github.com/raidenyn/superspec/issues/9

## Controller pre-step (tasks.md 1.1 and 1.2) — not an executor task

The apply session runs this itself, after apply step 1 (workspace) and before step 2 (executor); it is not
in the task list below and is never handed to an implementer. Follow design Decision 4 exactly; write
`openspec/changes/apply-reviews-under-review-rule/host-mapping-trial.md` with a table
`| Cell | Started as | Session host | Exit | Last non-empty line | Verdict? | Note |`, the date, `claude
--version` and `opencode --version`, and commit it in the apply worktree. Then tick 1.1. If any row contradicts design Decision 1 (e.g.
`claude -p` cannot be started from OpenCode's bash, or a provider instance listed by `opencode models`
does not run), apply tasks.md 1.2
before Task 1 below and record it under "Decided without you"; then tick 1.2. Commit:
`docs(openspec): record host mapping trial for apply-reviews-under-review-rule`.

This change's own apply follows the schema as checked out when apply starts (the pre-change `apply:`
block and Review rule); the edited rule takes effect for later changes, not mid-run.

## Global Constraints

- Schema `name: SuperSpec`, folder `openspec/schemas/superspec/` and `version: 6` stay unchanged.
- Reviewer order, exactly in this order: owner's instruction in the task thread (outside a conductor
  run, the session); run mark's `reviewModel` cell; session's own model. Host routing files never
  override it.
- Owner record, exactly: `Reviewer: <used> for <scope> (owner instruction: "<words>")` (`<scope>`: `all reviews`, `planning reviews`,
  `apply reviews`, `head review`, an artifact id or `this review`); withdrawal:
  `Reviewer: default for <scope> (owner instruction: "<words>")`; not used:
  `Reviewer instruction not used: "<words>"`.
- Whole-branch ledger line, exactly: `Final: round <R>/<cap>, head <sha7>, <n> critical, <n> high, <n> low`.
- Fallback listing, exactly: `Reviewer for <step>: <cell> failed (<reason>); used <session model>`;
  `<step>` adds `task <N>` and `whole-branch review`.
- Open after the whole-branch cap, exactly: `Apply, whole-branch review: open <class>: <finding>`.
- Instances: `claudeAgent` → Claude Code (`claude -p --model <model id> --effort <effort>`);
  `opencode` → OpenCode (`-m <model id>#<effort>`; a model id without `/` → `-m opencode/<model id>#<effort>`).
  OpenCode variant: a run failing with `Variant unavailable for <model>: <effort>` is rerun at once
  without `#<effort>`, not as the retry, listed `Reviewer for <step>: <model> has no variant <effort>; ran without it`.
  Other instances, from any session host: a provider `opencode models` lists → OpenCode; else a Claude
  model id → Claude Code, instance dropped; else the one OpenCode provider listing the model id; else
  `cannot start`.
- Apply run mark path: `$(git -C <Session checkout> rev-parse --git-dir)/agent-harness/conductor-run.json`.
- The `apply:` stub carries no rule text: no `Verdict:` line, no `Reviewer for <step>:`, no "is round 1".
- Every stub names its file by full path and contains "If that file is missing, stop and report it."
- Not in scope: a repository review launcher (raidenyn/agentic-development-skills#145), the decision
  policy (this repository has none), Superpowers itself.

## Review Focus

1. A `claudeAgent` cell read on an OpenCode session ends in the fallback instead of `claude -p` — the
   issue's own failure. Pinned by Task 1's check for `claudeAgent` in the Review rule and Task 3's check
   for the instance table header in `INTEGRATION.md` (the date and versions above it are checked by
   reading).
2. A worktree created at apply step 1 reads its own git dir and misses the run mark. Pinned by Task 1's
   check for `git -C <Session checkout> rev-parse --git-dir` in `rules/review.md`.
3. The executor rules away a stop or re-grades a high finding before the cap ("only these" stop lists).
   Pinned by Task 1's check for "only these" and "re-grade" in the Apply reviews section.
4. The stub in `schema.yaml` repeats rule text and the two copies drift. Pinned by Task 2's negative
   search and Task 4's search.
5. Rewriting the Review rule's opening drops "Split the cell at the first `/`" or the existing fallback
   wording the planning and head reviews rely on. Pinned by Task 1's check and Task 4's search.

---

### Task 1: Review rule reviewer choice and the Apply reviews section (tasks.md 2.1, 2.2)

**Files:**
- Modify: `openspec/schemas/superspec/rules/review.md` (Review rule opening and fallback sentences;
  new `## Apply reviews` between `## Review rule` and `## Planning inputs`)

**Interfaces:**
- Consumes: `host-mapping-trial.md` (controller pre-step).
- Produces: the section heading `## Apply reviews`, which Task 2's stub names, and the strings in
  Global Constraints, which Tasks 3 and 4 search for.

- [ ] **Step 1: Write the check** (save as a shell one-liner in the task report):

  ```bash
  f=openspec/schemas/superspec/rules/review.md; for p in "## Apply reviews" "owner's instruction" "Reviewer instruction not used:" "claudeAgent" "opencode models" "task <N>" "whole-branch review" "\`whole-branch review\`" "is round 1" "only these" "re-grade downward" "git -C <Session checkout> rev-parse --git-dir" "re-review-prompt.md" "sdd-workspace" "Apply, whole-branch review: open" "Split the cell at the first \`/\`" "routing" "Reviewer: <used> for <scope> (owner instruction:" "Reviewer: default for <scope>" "Final: round <R>/<cap>" "Reviewer for <step>:" "cannot start" "has no variant"; do tr '\n' ' ' <"$f" | grep -qF -- "$p" || echo "MISSING: $p"; done
  ```
- [ ] **Step 2: Run it** — Expected: a `MISSING:` line for every pattern except "Split the cell at
  the first `/`", "Reviewer for <step>:" and "cannot start", which are already there.
- [ ] **Step 3: Rewrite the Review rule's opening** per design Decision 1 and spec "Reviewer and round
  cap come from the run mark or defaults": the three-step order, the owner record and resolution of
  aliases ("Opus" → `--model opus` on Claude Code), a cell only with three parts, routing files never
  override, cap unchanged except task reviews, the run mark read from
  `git -C <Session checkout> rev-parse --git-dir` once `apply.md` records a `Session checkout`, any-host
  instance routing, `cannot start`. Keep "Split the
  cell at the first `/` and the last `#`". In the fallback sentences: `<cell>` is the reviewer as used for
  an owner's instruction; add `task <N>` and `whole-branch review` to `<step>`; "The next review starts
  from the cell again" becomes "from the chosen reviewer (the owner's model, else the cell) again"; the
  owner's model naming the session's model counts as already on the session's own model. Leave the rest of
  the rule as it is.
- [ ] **Step 4: Write `## Apply reviews`** per design Decision 2 and every requirement and scenario of
  `specs/apply-reviews/spec.md`, in this order: run mark path; scope (2a, 2b); reviewer by CLI recipe in
  the apply worktree, not the subagent tool, replacing 2b's self-review; prompt body without the
  template's model line plus the verdict request, and the class mapping (spec ❌ ≥ high, NOT ADDRESSED keeps
  class, new breakage by own severity, ⚠️ graded by controller); failed rounds, listing, no cap counted, the
  stop added to both executors' "only these" lists; task fix loop kept with its cap; whole-branch loop
  (overrides quoted, round 1, 2a's re-review is round 2, fixer and `[BRIEF_FILE]`/`[REPORT_FILE]`/
  `[FINDINGS]`, `code-reviewer.md` for a non-fix change, no downward re-grade before the cap, low findings,
  receipt waits, no code change after the cap, open-finding listing, the executor's workspace deletion
  waiting until the whole-branch loop ends); not used in apply; verify loop;
  listing in `brainstorm.md` in the apply worktree, and at finalize with the head review's listings.
- [ ] **Step 5: Run the Step 1 check** — Expected: no output.
- [ ] **Step 6: Commit** — `git add openspec/schemas/superspec/rules/review.md && git commit -m "feat(schema): reviewer order and apply reviews in the review rule"`

### Task 2: `apply:` block stub (tasks.md 2.3)

**Files:**
- Modify: `openspec/schemas/superspec/schema.yaml` (`apply:` block, step 2: the 2a paragraph "The skill
  reviews each task …" and 2b's "with the first three points above")

**Interfaces:**
- Consumes: `## Apply reviews` (Task 1).

- [ ] **Step 1: Write the check:**

  ```bash
  python3 -c "import yaml,re;a=re.sub(r'\s+',' ',yaml.safe_load(open('openspec/schemas/superspec/schema.yaml'))['apply']['instruction']);s=a[a.index('2. **Executor**'):a.index('3. **Receipt**')];print(s.count('Apply reviews section of \`openspec/schemas/superspec/rules/review.md\`'), 'so request no extra review' in a, 'Verdict:' in a, 'is round 1' in a, s.count('If that file is missing, stop and report it.'))"
  ```
- [ ] **Step 2: Run it** — Expected now: `0 True False False 0`.
- [ ] **Step 3: Edit** — replace the 2a sentence with: "Reviews: the executor's task reviews, its
  whole-branch review and every re-review follow the Apply reviews section of
  `openspec/schemas/superspec/rules/review.md`. Tell the executor so. If that file is missing,
  stop and report it." In 2b, "with the first three points above" becomes "with the first three points
  above and the Reviews point of 2a (Apply reviews section of `openspec/schemas/superspec/rules/review.md`.
  If that file is missing, stop and report it.)". Also, in the `apply:` block's last line ("If any skill is unavailable, fall back to manual
  implementation …"), add: "its whole-branch review follows the Apply reviews section of
  `openspec/schemas/superspec/rules/review.md`." In 2b, also reword "ends with a whole-branch review itself" to "ends with a whole-branch review, run as
  the Apply reviews section says", so it cannot be read as a self-review. Keep the YAML indentation.
- [ ] **Step 4: Run the check** — Expected: `2 False False False 2`.
- [ ] **Step 5: Commit** — `git add openspec/schemas/superspec/schema.yaml && git commit -m "feat(schema): apply names the apply reviews rule"`

### Task 3: Documentation (tasks.md 3.1, 3.2)

**Files:**
- Modify: `openspec/schemas/superspec/INTEGRATION.md` (touch-point rows 14, 15, 17; DAG bullet line 48;
  Claude Code and OpenCode "Run mark cell" and "Needs" bullets; new instance-to-host table under
  "Reviewer restriction")
- Modify: `openspec/schemas/superspec/README.md` (Fork › Executors, Reviews)
- Modify: `docs/workflow-details.md` (apply section, item 3 near line 96)
- Modify: `docs/project-layout.md` (tree comment line 16 and table row for `rules/`)

**Interfaces:**
- Consumes: `host-mapping-trial.md`; the strings of Global Constraints.

- [ ] **Step 1: Write the check:**
  `grep -c "Apply reviews" openspec/schemas/superspec/INTEGRATION.md; grep -c "did not exercise the mapping\|the instance is dropped and the rest maps" openspec/schemas/superspec/INTEGRATION.md; grep -c "requests no extra review" openspec/schemas/superspec/README.md; grep -c "owner's instruction" openspec/schemas/superspec/README.md; grep -c "apply reviews" openspec/schemas/superspec/README.md; grep -ci "whole-branch" docs/workflow-details.md; grep -c "apply reviews" docs/project-layout.md; grep -c "| Instance | Host | Started as | Trial |" openspec/schemas/superspec/INTEGRATION.md`
- [ ] **Step 2: Run it** — Expected now: `0 2 1 0 0 0 0 0`.
- [ ] **Step 3: Edit** per design Decision 5 and tasks.md 3.1–3.2; the instance table has columns
  `Instance | Host | Started as | Trial`, preceded by the trial's date and both host versions, rows `claudeAgent`, `opencode` (with and without `/`), and for
  any other instance (from any session host): a provider `opencode models` lists, a Claude model id, the
  one provider listing the model id, none or several (`cannot start`); each with the trial's result or
  "cannot confirm".
  Reword the Claude Code › Run mark cell bullet (do not keep "the instance is dropped and the rest
  maps"): an `opencode` instance goes to OpenCode's recipe; `claudeAgent` drops the instance and maps
  model id and effort to `--model` and `--effort`; any other instance follows the any-host order of the
  table.
  README Reviews entry: name the owner's instruction, the run mark's cell and the session's model in that
  order and the apply reviews, say the fix after the cap by the reviewer is for planning and head
  reviews only, and that the whole-branch loop lists, not fixes, the last round's findings (at least one
  re-review even with a cap of 1). `docs/workflow-details.md`: say the reviews of each task and of the whole branch run on the reviewer the
  review rule chooses, and a change after the whole-branch review is re-reviewed before the receipt.
- [ ] **Step 4: Run the check** — Expected: first ≥ 1, second `0`, third `0`, fourth ≥ 1, fifth ≥ 1,
  sixth ≥ 1, seventh ≥ 2, eighth `1`.
- [ ] **Step 5: Commit** — `git add openspec/schemas/superspec/INTEGRATION.md openspec/schemas/superspec/README.md docs/workflow-details.md docs/project-layout.md && git commit -m "docs(schema): apply reviews and the instance-to-host mapping"`

### Task 4: Proof (tasks.md 4.1, 4.2)

**Files:**
- Create: `openspec/changes/apply-reviews-under-review-rule/proof/searches.txt`,
  `proof/schema-validate.txt`, `proof/instructions-apply.txt`

- [ ] **Step 1:** Run tasks.md 4.1's searches over `schema.yaml`, `rules/review.md` and
  `INTEGRATION.md` (whitespace collapsed) and save each pattern with its result to `proof/searches.txt`.
  Expected: no match in `schema.yaml` for any of its patterns; every `rules/review.md` pattern found; no
  "did not exercise" in `INTEGRATION.md`.
- [ ] **Step 2:** Build the scratch repository of tasks.md 4.1 under the session's scratchpad, run
  `openspec schema validate superspec`, `openspec schemas` and
  `openspec instructions apply --change <toy>`; save trimmed outputs. Expected: validation passes,
  `superspec` listed, apply output, ignoring line breaks, contains "Apply reviews section of
  `openspec/schemas/superspec/rules/review.md`" twice and, in its step 2, "If that file is missing, stop
  and report it." at least twice, and no "Cannot apply".
- [ ] **Step 3:** `openspec validate --all` and `uvx pre-commit run --all-files`. Expected: all pass;
  fix any whitespace or end-of-file finding and rerun.
- [ ] **Step 4: Commit** — `git add openspec/changes/apply-reviews-under-review-rule/proof && git commit -m "test(openspec): proof for apply-reviews-under-review-rule"`
