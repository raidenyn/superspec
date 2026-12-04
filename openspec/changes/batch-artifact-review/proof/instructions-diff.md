# Proof: instructions against the baseline

Scratch repository `superspec-batch-proof`, toy change `toy` (one capability, `tasks.md` with an
unticked task, `plan.md`). Baselines were saved before any schema edit. The whole new
`openspec/schemas/superspec/` folder, with `rules/`, was then copied in and every command run again.

## Schema

- `openspec schema validate superspec`: `Schema 'superspec' is valid`, same as the baseline (empty diff).
- `openspec schemas`: lists `superspec (project)` with artifacts brainstorm, proposal, design, specs,
  tasks, plan, apply, verify, finalize.

## `openspec instructions <step>`: diff against `baseline-<step>.txt`

Every command exited 0. Below, `QB` is the removed "Question boundary" paragraph and `SR` the removed
"Separate review" paragraph; `QB stub` is:

> Question boundary: follow `openspec/schemas/superspec/rules/question-boundary.md` for this step. If
> that file is missing, stop and report it.

### brainstorm

- Added: "Review mode: once the approach is agreed, decide the review mode yourself, without asking the
  owner, and write the Review mode entry in this change's `brainstorm.md` by the Review mode section of
  `openspec/schemas/superspec/rules/review.md`. If that file is missing, stop and report it."
- Added in the template: a `## Review mode` section (a comment holding `Mode:`, `Source:`, the five
  criterion lines and a note about the later lines).

### proposal, design, specs

- `QB` replaced by `QB stub`.
- `SR` replaced by: "Review: read the Review mode entry in this change's `brainstorm.md` and follow
  `openspec/schemas/superspec/rules/review.md` for step `<step>`. A missing or invalid entry is
  `per-artifact` (see its Review mode section). In `per-artifact` mode, review this artifact now by its
  Review rule with the Planning inputs; this step is not done until that review has ended. In `batch`
  mode, do not review it here: `plan` reviews it. If that file is missing, stop and report it."

### tasks

- `QB` replaced by `QB stub`.
- `SR` replaced by the review stub for step `tasks`: in `per-artifact` mode review now; "In `batch` mode
  with `Source: criteria`, first run the Re-check: if it keeps `batch`, do not review here, `plan`
  reviews it; if it switches, its catch-up review covers `tasks.md`. In `batch` mode with an owner
  source, do not review here: `plan` reviews it. If that file is missing, stop and report it."

### plan

- `QB` replaced by `QB stub`.
- Added before superpowers:writing-plans is invoked: "Review guard: run the Review guard of
  `openspec/schemas/superspec/rules/review.md` before writing the plan. If that file is missing, stop
  and report it."
- `SR` replaced by: "Review: follow `openspec/schemas/superspec/rules/review.md` for step `plan`. A
  missing or invalid entry is `per-artifact` (see its Review mode section). In `per-artifact` mode,
  review `plan.md` by its Review rule with the Planning inputs. In `batch` mode, run its Batched review
  and record it in the Review mode entry. Finish the review before the hand-off below. If that file is
  missing, stop and report it."

### apply (with an unticked task)

- `QB` replaced by `QB stub` at the top of the `apply:` block.
- Added at the start of pre-flight step 0: "Review guard: before implementing, run the Review guard of
  `openspec/schemas/superspec/rules/review.md`. If that file is missing, stop and report it."
- `grep -c "Cannot apply"` on the output: 0.

### verify

- `QB` replaced by `QB stub`. Nothing else.

### finalize

- `QB` replaced by `QB stub`.
- Step 9's review text replaced by: "have a separate reviewer review the head by the Review rule of
  `openspec/schemas/superspec/rules/review.md`. If that file is missing, stop and report it." Its own
  inputs, question, listing location, commit and push handling and `Head review:` line stay.
- The `<outcome>` parenthetical now reads "(`<outcome>`: an outcome value of the Review rule; `<sha>`
  the PR head)".

No other lines differ in any of the nine outputs.

## Text checks on this repository

Line breaks ignored.

| Check | Result |
|---|---|
| "This also answers the questions and pauses of every skill" | `schema.yaml` 0, `rules/` 1 |
| "Split the cell at the first `/`" | `schema.yaml` 0, `rules/` 1 |
| "from these files alone in a fresh session" | `rules/` 1 |
| Stubs naming `openspec/schemas/superspec/rules/question-boundary.md` | 9 (proposal, design, specs, tasks, plan, apply artifact, verify, finalize, `apply:` block) |
| Stubs naming `openspec/schemas/superspec/rules/review.md` | 10 (brainstorm, proposal, design, specs, tasks, plan twice, apply artifact, `apply:` block, finalize step 9) |
| "If that file is missing, stop and report it." | 19, one after each of the 19 stubs |
| `artifacts[id=apply].instruction` | names both rule files |
| "reviews it once it is written", "and only there" in `docs/` (without `docs/superpowers/`), the schema folder's `.md` files; "and only there" in `README.md` | no match |
| Sentences saying where the rules live (`README.md` Key files, `docs/workflow.md` intro, `docs/workflow-mermaid.md` intro, schema `README.md` intro, `INTEGRATION.md` intro) | each names `rules/` |
| `docs/project-layout.md` | tree and table list both rule files |

## Repository checks

- `openspec validate --all`: 2 passed, 0 failed (length and placeholder-Purpose warnings only).
- `uvx pre-commit run --all-files`: every hook passed or was skipped for lack of files.
- `python3 openspec/changes/batch-artifact-review/proof/check.py`: exit 0.
