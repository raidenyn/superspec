## Context

- `openspec/schemas/superspec/schema.yaml` (v6) carries two repeated texts:
  - the "Question boundary" paragraph, identical, at the top of `proposal`, `design`, `specs`, `tasks`,
    `plan`, `apply`, `verify`, `finalize` and the top-level `apply:` block (9 copies);
  - the "Separate review" paragraph at the end of `proposal`, `design`, `specs`, `tasks`, and before the
    hand-off paragraph in `plan` (identical) and inside finalize step 9 (same rule, its own inputs, question and listing).
- OpenSpec 2.2.0 parses `schema.yaml` with the `yaml` package and passes each `instruction` to the agent
  as one plain string (`dist/core/artifact-graph/instruction-loader.js`); there is no include or
  templating. YAML aliases reuse a whole scalar, so a shared block cannot be joined to step text.
- The schema folder is copied whole: root `README.md` step 4 (`cp -r …/schemas/superspec`) and
  `superspec-setup` (`cp -R`, and a per-file merge of the folder on update). OpenSpec only scans schema
  directories, so a `rules/` subfolder is ignored by the CLI.
- Instructions already send the agent to other files in the schema folder by repository path
  (`openspec/schemas/superspec/INTEGRATION.md` for the reviewer recipe), so a file reference is an
  existing pattern.
- Spec `artifact-and-head-review` requires each planning step's output to contain the full review
  paragraph; this change modifies that.
- While this change was in flight, main merged `review-model-unavailable` and
  `contain-opencode-writable-fix` (archived under `openspec/changes/archive/`). They rewrote the
  "Separate review" paragraph (failed rounds and the `Verdict:` line, one retry, fallback to the
  session's model, a contained writable fix checked for stray writes, `fix failed`, the `Stopped:` record,
  the outcome `owner cleared`), added a `Stopped:` check paragraph after the question boundary of all nine
  steps, and a stopped-head-review guard in finalize. This change was merged with main and carries those
  rules in its rule files (Decision 7).
- `task-run` (conductor runs) hands off at the end of the `plan` step with its phase report, which
  switches to the implement model.
- This repository has no `openspec/decision-policy.md`; `superspec-setup` installs a policy template
  whose rows are situations plus a catch-all "No row fits → Ask".

## Goals / Non-Goals

**Goals:**
- One copy of the review rule and one of the question boundary, under `openspec/schemas/superspec/rules/`.
- Each step names the rule file and its own role in a stub of a few lines.
- The agent picks `batch` or `per-artifact` review by written criteria at the end of brainstorm.
- In `batch` mode, one review of all planning artifacts in `plan`, before the hand-off.

**Non-Goals:**
- Changing the head review's place, its record line or its outcome values.
- Changing reviewer choice, round cap, run-mark parsing, finding classes, the fix after the cap or the
  listing.
- Changing the artifact DAG, `apply.requires` or `task-run`.
- Moving other repeated text (step-specific skill overrides) into rule files.

## Decisions

1. **Two rule files, repository paths.** `openspec/schemas/superspec/rules/question-boundary.md` and
   `openspec/schemas/superspec/rules/review.md`. Stubs name them by this repository path, as
   instructions already name `INTEGRATION.md`. Two files rather than one so each stub points at exactly
   one rule and the question boundary file stays a few lines long. Alternatives: copies in each step
   (owner rejected: maintenance), a generated `schema.yaml` (adds a build step to a hand-copied schema),
   a new `review` artifact (changes the DAG for every change).

2. **Stub shape.** Every stub names its file by the full repository path, names this step's role,
   and ends with "If that file is missing, stop and report it." so a partial copy of the schema fails
   loudly instead of skipping reviews or questions. `plan.md` copies these texts verbatim; `<id>` is the
   step's artifact id.
   - **Question boundary** (top of the 9 places, replacing the paragraph):
     > Question boundary: follow `openspec/schemas/superspec/rules/question-boundary.md` for this step.
     > If that file is missing, stop and report it.
   - **Stop check** (right after the question boundary stub in the same 9 places, replacing main's
     `Stopped:` paragraph; before any Review guard):
     > Stop check: before anything else in this step, follow
     > `openspec/schemas/superspec/rules/stop-check.md`. If that file is missing, stop and report it.
   - **brainstorm** (before "When brainstorm.md is written, go on to the proposal artifact"):
     > Review mode: once the approach is agreed, decide the review mode yourself, without asking the
     > owner, and write the Review mode entry in this change's `brainstorm.md` by the Review mode section
     > of `openspec/schemas/superspec/rules/review.md`. If that file is missing, stop and report it.
   - **proposal, design, specs** (end of the instruction, replacing "Separate review"):
     > Review: read the Review mode entry in this change's `brainstorm.md` and follow
     > `openspec/schemas/superspec/rules/review.md` for step `<id>`. A missing or invalid entry is
     > `per-artifact` (see its Review mode section). In `per-artifact` mode, review this artifact now by
     > its Review rule with the Planning inputs; this step is not done until that review has ended. In
     > `batch` mode, do not review it here: `plan` reviews it. If that file is missing, stop and report
     > it.
   - **tasks** (end of the instruction, replacing "Separate review"):
     > Review: read the Review mode entry in this change's `brainstorm.md` and follow
     > `openspec/schemas/superspec/rules/review.md` for step `tasks`. A missing or invalid entry is
     > `per-artifact` (see its Review mode section). In `per-artifact` mode, review this artifact now by
     > its Review rule with the Planning inputs; this step is not done until that review has ended. In
     > `batch` mode with `Source: criteria`, first run the Re-check: if it keeps `batch`, do not review
     > here, `plan` reviews it; if it switches, its catch-up review covers `tasks.md`. In `batch` mode
     > with an owner source, do not review here: `plan` reviews it. If that file is missing, stop and
     > report it.
   - **plan** (replacing its "Separate review" paragraph, before "Do not ask the owner for a plan
     review…"):
     > Review: follow `openspec/schemas/superspec/rules/review.md` for step `plan`. A missing or invalid
     > entry is `per-artifact` (see its Review mode section). In `per-artifact` mode, review `plan.md` by
     > its Review rule with the Planning inputs. In `batch` mode, run its Batched review and record it in
     > the Review mode entry. Finish the review before the hand-off below. If that file is missing, stop
     > and report it.
     Plus, at the top of `plan` before superpowers:writing-plans is invoked:
     > Review guard: run the Review guard of `openspec/schemas/superspec/rules/review.md` before
     > writing the plan. If that file is missing, stop and report it.
   - **apply guard** (in the `apply` artifact instruction and at the start of pre-flight step 0 of the
     `apply:` block, because once `plan.md` exists OpenSpec never shows the plan instruction again):
     > Review guard: before implementing, run the Review guard of
     > `openspec/schemas/superspec/rules/review.md`. If that file is missing, stop and report it.
   - **finalize step 9**: keeps its own inputs (`git fetch origin <base>`, `git diff origin/<base>...HEAD`,
     the archived change folder), question, commit and push handling, listing location and the
     `Head review:` line, and takes the outcome values from the Review rule; the shared text is replaced by "by the Review rule of
     `openspec/schemas/superspec/rules/review.md`. If that file is missing, stop and report it." The head
     review runs in every mode.

   The brainstorm stub is not a review, so the requirement that `brainstorm` adds no review still holds.

3. **`rules/question-boundary.md` content.** The current paragraph verbatim (decide by
   `openspec/decision-policy.md`, ask or stop where it says, it also answers the questions and pauses of
   skills run in the step, note calls under "Decided without you" in `brainstorm.md`, finalize copies
   them into the PR, go on to the next step without offering it), plus a heading. No behaviour change.

4. **`rules/review.md` sections.**
   - **Review mode**: the five criteria (2 or fewer capabilities new or modified; no REMOVED or RENAMED
     requirement and no incompatible behaviour change; no data, config or install migration and no
     rollback plan; 8 or fewer `- [ ]` checkboxes in `tasks.md`, expected at brainstorm; no sensitive
     area: nothing touching security, permissions, money, data loss or irreversible actions, and nothing
     a specific decision-policy row marks Ask or Stop, the catch-all row excluded; without a readable
     policy only the named areas). For the policy, only rows whose situation describes the change's
     planned work count; rows that start "In a conductor run:", rows about PR comments and the
     catch-all are excluded.
     `batch` only when every criterion holds; failed or unsure → `per-artifact`. The agent decides
     without asking the owner. Owner override: only when the task file, or the owner unprompted during
     brainstorm, names `batch` or `per-artifact` for review; it wins in either direction, is recorded as
     `Source: owner (task file)` or `Source: owner (brainstorm)`, and the re-check does not change it.
     An owner who asks for `per-artifact` after brainstorm, while the mode is `batch`, gets it: `Mode:
     per-artifact`, `Source` kept, and, if `proposal.md` exists, `Catch-up review: pending` and a catch-up
     review of the planning artifacts written so far; later ones are reviewed at their steps.
     The section also gives the entry format and validity rule of Decision 5. No valid entry →
     `per-artifact`. The mode and
     any override are listed under "Decided without you".
   - **Review rule**: today's "Separate review" paragraph word for word (run mark read and never
     written, cell split, defaults, fallback listing, host that cannot start the child → policy, per-host
     recipe in `INTEGRATION.md`, no file left in the worktree, trust where no read-only restriction,
     rounds, classes, ending, fix after the cap, listing), except that the inputs, the question and the
     listing location are supplied by the caller (Planning inputs, or finalize step 9). It also defines
     the outcome values `clean`, `capped`, `fixed after cap` and `owner cleared` (moved from finalize
     step 9). After the merge with main it is main's paragraph word for word except the slots each
     caller fills (Decision 7). Its opening
     reads "Have a separate reviewer review what the calling step names"; the timing stays in the stubs.
   - **Planning inputs** (one shared section, because the five planning steps had identical inputs;
     this refines the proposal's "each step keeps its own inputs", which now holds for finalize step 9
     only): for a planning review, the inputs are the reviewed artifact(s), the change's
     input (the task file when there is one), `brainstorm.md` and every artifact they depend on, directly
     or indirectly; the question is whether the change can be implemented correctly from these files
     alone in a fresh session; the listing goes to the change's `brainstorm.md`. It also gives the files
     the writable fix may change and the `Stopped:` stop record (Decision 7).
   - **Batched review**: in `plan`, one Review rule run with planning inputs covering proposal, design,
     specs, tasks and plan, also asking whether they agree with each other; findings may name any file.
     It does not re-check the criteria.
   - **Re-check**: at `tasks`, in `batch` mode with source `criteria`, every criterion is checked
     against the written artifacts. On a failed or unsure criterion: rewrite the entry to `per-artifact`
     (keeping `Source: criteria`), set that criterion's line to `fails` or `unsure` with the reason and
     add `Catch-up review: pending` and `Re-check: switched (<criterion>)`, all in one edit call that
     replaces the whole `## Review mode` section (if one call is not possible, `Catch-up review: pending`
     is written first and `Mode` after it). Then update "Decided without you" (listed mode to
     `per-artifact`, copies of both lines), run one catch-up Review rule with Planning inputs covering
     those of proposal, design, specs, tasks and plan that exist, also asking whether they agree with
     each other, and review a `plan.md` not yet written at the `plan` step. It always writes
     `Re-check: holds` or `Re-check: switched (<criterion>)`.
   - **Review guard**: run at `plan` before writing-plans and at the start of apply, because a fresh
     session after an interruption never sees an earlier step's instruction again. In order: (1) a switch
     not finished (`Source: criteria`, `tasks.md` exists, and either a `Re-check: switched` or `Catch-up
     review:` line with a part of the switch missing from the entry or the listing, or no valid `batch`
     entry while the listing still says `batch` and no `Batched review:` line) → finish it, keeping a
     recorded catch-up outcome, else writing `Catch-up review: pending`; with every criterion holding and
     no `Re-check: switched` line (the owner's request) none is added; (2) batch, `Source: criteria`,
     `tasks.md` exists, no `Re-check:` line → run the Re-check; (3) `Catch-up review: pending` → run the
     catch-up over those of proposal, design, specs, tasks and plan that exist; (4) batch, `plan.md`
     exists, no `Batched review:` line → run the Batched review. An interrupted per-artifact review of
     `plan.md` stays out of scope, as today.

5. **Review mode entry.** `templates/brainstorm.md` gains a `## Review mode` section, after "Key
   Decisions" and before "Decided without you":
   ```
   Mode: batch | per-artifact
   Source: criteria | owner (task file) | owner (brainstorm)
   - Scope (≤2 capabilities): holds | fails | unsure — <reason>
   - No breaking spec change: …
   - No migration: …
   - Small work (≤8 checkboxes): …
   - No sensitive area: …
   Re-check: holds | switched (<criterion>)          (batch mode with Source: criteria, written at tasks)
   Batched review: <rounds> rounds, <outcome>        (batch mode, written by plan)
   Catch-up review: pending | <rounds> rounds, <outcome>   (only after a switch at tasks or on the owner's later request)
   ```
   `<outcome>` is `clean`, `capped`, `fixed after cap` or `owner cleared`, as for the head review. The review lines are
   copied under "Decided without you"; a changed line replaces its copy there. The re-check writes `Catch-up review: pending` before starting
   it. The Review guard reads these lines, so an interrupted review is resumable and visible in the PR.
   Valid when `Mode` and `Source` carry one of their values; with `Source: criteria`, `batch` is valid
   only when all five lines read `holds`. Anything else means `per-artifact`. With `Source: owner` the
   criteria lines may be omitted. An entry with a `Re-check: switched` or `Catch-up review:` line is
   `per-artifact`, whatever `Mode:` says: only a switch writes them, so a half-written one is never read
   as `batch`.

6. **Docs.** Where the docs say the rules are in `schema.yaml` (and only there), they now say
   `schema.yaml` and `rules/`; where they say each artifact is reviewed once written, they say "by the
   review mode". The brainstorm sections of `docs/workflow.md` and `docs/workflow-details.md` (Step 1)
   say brainstorm also decides the review mode. `docs/project-layout.md` shows `rules/`. Schema README Fork: Reviews (review mode,
   batched review), Question boundary (now in `rules/question-boundary.md`), Templates (Review mode
   section), and a new entry "Rule files". `INTEGRATION.md`: the reviews bullet and a pointer to `rules/`.

7. **Main's review rules in the rule files.** Merged with `git merge origin/main`.
   - `rules/review.md` › Review rule holds main's planning "Separate review" paragraph word for word
     except the parts that differ per caller: the opening, the inputs and question, `<step>` in the
     `Reviewer for <step>:` listing, the files the writable fix may change, the stop record and what
     follows `, cleared`, and the listing place. Planning inputs gives the planning values; finalize
     step 9 gives the head's (inputs, question, `<step>` `head`, its allowed files, the
     `Head review stopped` record, listing) and keeps the stopped-head guard, the commit and push
     handling and the `Head review:` line with `<rounds>` and `<model>`; its outcome values point to the
     Review rule. The finalize term "Head review stopped" stays in finalize.
   - `rules/stop-check.md` holds main's `Stopped:` paragraph verbatim; every place main had it carries
     the stop check stub.
   - Writable fix scope: a review of one artifact keeps main's list. A Batched or catch-up review may
     change only the planning files under review (any file under `specs/` for the specs) and
     `brainstorm.md`, since it has no single "files this step wrote".
   - `<step>` in the fallback listing is `batched review` for the Batched review and `catch-up review`
     for a catch-up review, so the listing tells them from a per-artifact review of `plan` and from
     the step that ran the guard.
   - `<artifact>` in the `Stopped:` line is `batched review of <files>` or `catch-up review of <files>`
     (the planning files the finding names, else the files the fixer reported changing, else the planning
     files under review, so it is never empty), so the entry tells which review stopped and the stop
     check has files to check the fix against.
   - A stopped Batched or catch-up review writes no result line (a catch-up review keeps
     `Catch-up review: pending`), so the Review guard would run it again once the owner clears the stop.
     The stop check therefore records it before it replaces a cleared entry, replacing `pending` or adding
     the `Batched review:` line, and the copy under "Decided without you": `<rounds>` is the cap that
     review used (a fix only runs after the cap; the run mark's `reviewRounds`, else 5, or the current
     cap if a changed run mark hides it) and the outcome is `fixed after cap`, or `owner cleared` when
     no fix was kept. `owner cleared` is an outcome value of the Review rule, so the planning lines
     allow it.
   - The stop check runs before the Review guard: its stub comes first in `plan`, `apply` and the
     `apply:` block, and the Review guard section says so. A stop made in the session and cleared
     mid-step is checked at that point.
   - Main's spec requirement that the failed-round rule is stated in each of the six "Separate review"
     paragraphs becomes "stated once in `rules/review.md`"; the delta spec carries main's full text of
     every requirement it touches, so archiving keeps main's additions.

## Risks / Trade-offs

- [The agent skips opening the rule file] → each stub names the step's role and the section to follow;
  the mode and the `Batched review:` / `Catch-up review:` lines are listed under "Decided without you",
  and `plan` does not hand off in batch mode without a recorded batched review, so a skipped or
  interrupted review is resumable and visible in the PR.
- [A partial schema copy without `rules/`] → stubs say to stop and report a missing file.
- [`openspec instructions <step>` no longer shows the full rule] → accepted by the owner for
  maintainability; the stub names the section to read.
- [A wrong batch decision lets a flaw cascade from proposal into specs, tasks and plan] → conservative
  criteria (unsure → per-artifact), re-check at tasks, and the head review still runs.
- [Thresholds (2 capabilities, 8 checkboxes) are guesses] → they live in one file and can be tuned.
- [Changes in flight when a repository updates] → no Review mode entry, so `per-artifact`, today's
  behaviour.

## Migration Plan

No data migration. Repositories pick the change up on their next schema copy or `superspec-setup`
update; the whole folder, `rules/` included, is copied. Rollback: restore the previous `schema.yaml` and
drop `rules/`; `brainstorm.md` files with a Review mode entry are then ignored. A change in `batch`
mode and past `tasks` at rollback has its unreviewed artifacts reviewed once together with `plan` by
hand.

## Open Questions

None.
