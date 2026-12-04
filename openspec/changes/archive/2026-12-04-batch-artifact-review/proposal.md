## Why

Each planning artifact (proposal, design, specs, tasks, plan) is reviewed by a separate reviewer right
after it is written, for up to 5 rounds each. For small and medium changes that is five review loops
before any code, more time than the risk justifies. The owner wants the agent to decide by a written
framework when one batched review after the plan is enough. Meanwhile the review rule and the "Question
boundary" paragraph are copied into 6 and 9 places, so every edit must touch every copy.

## What Changes

**Review mode**
- From: every planning artifact is reviewed right after it is written.
- To: at the end of brainstorm the agent decides `batch` or `per-artifact` by fixed criteria (2 or
  fewer capabilities, no breaking spec change, no migration, 8 or fewer `- [ ]` checkboxes in
  `tasks.md`, and no sensitive area: nothing touching security, permissions, money, data loss or
  irreversible actions, and nothing a specific decision-policy row marks Ask or Stop) and records it in a
  "Review mode" entry in `brainstorm.md` with its source (`criteria`, `owner (task file)` or
  `owner (brainstorm)`) and each criterion's result; the mode is also listed under "Decided without you" so the PR shows it.
  In `batch` mode proposal, design, specs and tasks are not reviewed on their own; `plan` reviews all
  planning artifacts together before the hand-off to apply and before `task-run`'s phase report. Any
  failed or unsure criterion means `per-artifact`, which is today's behaviour. The criteria are defined
  in full in `brainstorm.md` ("Review mode (the framework)").
- A review mode the owner names in the task file or during brainstorm wins in either direction; the
  criteria and the re-check do not change it. A change with no valid "Review mode" entry (mode and
  source) is `per-artifact`.
- Impact: non-breaking; per-artifact behaviour is unchanged.

**Re-check at tasks**
- When `tasks.md` is written in `batch` mode without an owner override, the agent re-checks every
  criterion against the written artifacts. If one fails or is
  unsure, the mode switches to `per-artifact`: proposal, design, specs and tasks (plus plan, when already written) get one catch-up review
  together, then plan is reviewed at its step. The re-check rewrites the entry, marking that criterion,
  and
  the switch is listed under "Decided without you". The entry records the batched and catch-up reviews (`pending` or rounds and outcome);
  a Review guard at `plan` (before writing the plan) and at the start of apply runs a missing re-check
  or review before going on. The batched
  review in `plan` does not re-check the
  criteria; it already reviews every artifact together.

**Shared rule files**
- From: the full review paragraph is repeated in proposal, design, specs, tasks, plan and finalize step
  9; the "Question boundary" paragraph in proposal, design, specs, tasks, plan, apply, verify, finalize
  and the `apply:` block.
- To: `openspec/schemas/superspec/rules/review.md` holds the review mode framework, the review rule, the
  batched review and the re-check; `openspec/schemas/superspec/rules/question-boundary.md` holds the
  question boundary. Each step keeps a short stub that names the file and its role in it.
  `rules/review.md` holds the shared rule (reviewer and cap, rounds, classes, fix after the cap) and the
  planning steps' shared inputs, question and listing location; finalize step 9 keeps its own.
  `brainstorm` gets a stub to decide and record the review mode by `rules/review.md`; the `tasks` stub
  also names the re-check.
- Impact: non-breaking for repositories that copy the whole schema folder (README install and
  `superspec-setup` both do); a copy of `schema.yaml` alone would miss the rules.

**Merged from main**
- Main's review rules (failed rounds with a `Verdict:` line, one retry, fallback to the session's
  model, a contained writable fix checked for stray writes, `fix failed`, `owner cleared`) live in
  `rules/review.md`, worded as on main except what each caller supplies. Main's `Stopped:` check moves
  to `openspec/schemas/superspec/rules/stop-check.md`, named by a stub after the question boundary in
  the same nine places, before any Review guard. The stopped-head-review guard stays in finalize.
- A Batched or catch-up fix may change only the planning files under review and `brainstorm.md`; its
  stop names the review (`batched review of <files>`), and clearing it records the review's line so
  the Review guard does not run it again.

**Unchanged**: the head review's place and outcome values, reviewer and round cap from the run mark or
defaults, finding classes, the reviewer's fix after the cap, the listing, the artifact order and
`apply.requires`.

## Capabilities

### New Capabilities
- `review-mode-selection`: how the agent chooses between batched and per-artifact planning review: the
  criteria, the record in `brainstorm.md`, the batched review in `plan` and the re-check at tasks.
- `shared-schema-rules`: shared instruction text (the review rule, the question boundary and the stop
  check) lives in files under `openspec/schemas/superspec/rules/`, and each step that uses it carries a
  short stub naming the file and its role, instead of a copy.

### Modified Capabilities
- `artifact-and-head-review`: planning artifacts are reviewed by the review mode (defined in
  `review-mode-selection`, which owns the batched review); its scenario that each step's output contains the full review paragraph becomes a check for the
  stub (the stub requirement itself is in `shared-schema-rules`); the head review reads its rule from
  `rules/review.md`. Main's requirements that name the "Separate review" paragraphs or the
  "Question boundary" paragraph's stop check (failed round, fallback listing, stray-write check, planning
  stop) now name the rule files, and the fallback listing and allowed files cover batched and catch-up
  reviews.

## Impact

- `openspec/schemas/superspec/schema.yaml`: instructions of `brainstorm`, `proposal`, `design`, `specs`,
  `tasks`, `plan`, `apply`, `verify`, `finalize` and the `apply:` block. Name, folder and `version: 6`
  unchanged.
- New `openspec/schemas/superspec/rules/review.md`, `openspec/schemas/superspec/rules/question-boundary.md`
  and `openspec/schemas/superspec/rules/stop-check.md`.
- `openspec/schemas/superspec/templates/brainstorm.md` (a "Review mode" section).
- Docs where "the rules are in `schema.yaml`" now means `schema.yaml` plus `rules/`, and where every
  artifact is said to be reviewed once written: `README.md`, `openspec/schemas/superspec/README.md`
  (intro and the Fork entries Reviews, Question boundary and Templates),
  `openspec/schemas/superspec/INTEGRATION.md`, `docs/workflow.md`, `docs/workflow-details.md`,
  `docs/workflow-mermaid.md`, `docs/project-layout.md`.
- No code, no new dependencies.
