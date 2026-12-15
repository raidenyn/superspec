# Consumer contracts — Superspec authoring restructuring

External consumers of the Superspec schema, the operations they depend on, and what the
restructure must keep or patch before cutover. Companion to [baseline.md](baseline.md) and
[decisions.md](decisions.md). All findings are from the read-only checkout at
`/home/dev/repos/agentic-development-skills` revision
`ab476ab686308dccf6e4a3cd86de64bcab4f25f6`; nothing there was modified.

## 1. The consumer checkout

| Item | Value |
|---|---|
| Repository | `raidenyn/agentic-development-skills` |
| Revision | `ab476ab686308dccf6e4a3cd86de64bcab4f25f6`, 2026-12-15 16:25:25 +0700, `feat(project-conductor): run the board from the tick (#193)` |
| Schema copy | `openspec/schemas/superspec/`, stamped `commit: 80a310b4d1df3e68cf3d3daa8e852de1a24ea928`, `installed: 2026-12-05`, `source: https://github.com/raidenyn/superspec`, `ref: main` |
| Copy versus fork | byte-identical to this checkout's folder at baseline except `.superspec-source.yaml` and one local `schema.yaml` edit (§5) |
| Update history | `openspec/superspec-updates/{2026-12-02-1469308, 2026-12-03-d8c3247, 2026-12-04-749ba1c, 2026-12-05-80a310b}.md` |
| OpenSpec | CLI 2.3.0, `schema: superspec` in `openspec/config.yaml` |
| Harness | hooked-rules handler at `.agents/harness/hooked-rules/`, stops `superspec-finalize-pending` and `conductor-phase-open` in `.agents/harness.json` |
| Installer | skill `skills/superspec-setup/` (onboard, update, migrate, reminder) |

This is the pinned reference consumer for Task 1. It is one of several copies in the wild; the
fork cannot enumerate them, so the contract below is what any copy can rely on.

## 2. Live consumers and what each reads

Fifteen live surfaces, C1–C15. "Stability" is the class of dependency: **path** = a literal
filesystem path in the copied folder; **instruction** = prose the agent must be able to find;
**marker/field** = a machine-parsed string.

| # | Consumer file | Reads from Superspec | Stability | Change needed by this restructure |
|---|---|---|---|---|
| C1 | `skills/superspec-setup/SKILL.md` step 3 (lines 87–116) | Folder `openspec/schemas/superspec/` copied whole; stamp keys `source`, `ref`, `commit`, `installed` | path, field | None if folder and stamp stay as in D16 |
| C2 | same, step 5 (137–148) | `openspec schema validate superspec`; every `superpowers:<name>` in `schema.yaml` and `templates/*` must be installed | path, instruction | Widen the name check to the new runtime files (§6, patch P2) |
| C3 | same, steps 6–8 and "Install stamp" (155–228) | `openspec schemas`, `openspec validate --all`; stamp rewriting rules | path | None |
| C4 | `skills/superspec-setup/references/update.md` | Three-way merge of the folder file by file, excluding the stamp; added **and deleted** files count as changes; logical consistency check; report at `openspec/superspec-updates/<date>-<commit7>.md`; stamp `commit`/`installed` rewritten, `source`/`ref` kept | path, field | None mechanically; the folder's file set changes (D4, D5), which update handles as additions/deletions; a consumer local edit in a moved area becomes a contradiction to the owner (§5) |
| C5 | `skills/superspec-setup/references/migrate.md` | Unstamped copy → the fork's `main` folder plus a new stamp; rules outside the folder listed and placed; folder equals fork plus owner-approved edits | path, field | None, but the doc must list the new file set in its report |
| C6 | `skills/superspec-setup/references/superspec-reminder.md` and `.agents/hooked-rules/superspec-reminder.md` (line 11) | `openspec instructions <step> --change <name>`; after archive "reread `finalize` in `openspec/schemas/superspec/schema.yaml`" | path, instruction | Keep `finalize` reachable at that path, or patch the pointer to `entrypoints/ship-resume.md` (P1) |
| C7 | `.agents/hooked-rules/repo-superspec-finalize.md` (line 7) | `openspec instructions apply --change <name>` after the last task and before `finalize.md` exists | instruction | None: the CLI must keep delivering the `apply` block while a task is unticked (D14) |
| C8 | `src/hooked-rules/lib/stops.mts` (lines 20–23, 331–360) | `openspec/changes/<name>/apply.md` with `**Iteration**: <n>`; `verify.md` with `- [x] ❌ FAIL` / `- [x] ✅ PASS` / `- [x] ⚠️ PASS WITH WARNINGS`; no `finalize.md`; archive folder `YYYY-MM-DD-<name>/` | marker/field | Keep the receipt templates' field names and glyph lines (D18); a template rewrite that changes them disables the consumer's turn-end stop silently |
| C9 | `src/hooked-rules/lib/head-review.mts` (32–40) and `.agents/hooked-rules/repo-head-review-ready.md` | Two `<!-- superspec:orientation -->` markers in the PR body; exactly one `Head review: … head <sha>` line between them and before `## Decided without you`; the recovery message names "the finalize head review (step 9)" | marker/field | Keep the marker and line grammar (D17); the recovery text is a consumer patch (P3) |
| C10 | `skills/task-run/SKILL.md` (line 30 Reviewer; line 81 Apply) | "the Review rule (`openspec/schemas/superspec/rules/review.md`, step 1)"; "reread `finalize` in `openspec/schemas/superspec/schema.yaml` and resume at its first step that is not done"; `Review model`/`Review rounds` fields | path, instruction | Cite `entrypoints/reviewer-selection.md` and `entrypoints/ship-resume.md` (P1) |
| C11 | `skills/task-run/references/care-github.md` (5, 95–96, 114, 120, 127, 161) | "finalize … steps 8 to 11 and 'Rules for steps 7 to 11'"; step 9/10/11 by number; Push/Ready-gate/Review/Auto-merge rules; `Head review:` line and arming | instruction | Replace step numbers with operation names (P3); behavior must be identical |
| C12 | `skills/rfc-breakdown/SKILL.md` (233) and `skills/milestone-breakdown/SKILL.md` (282) | The Superspec Review rule (`openspec/schemas/superspec/rules/review.md`) with `Review rounds` rounds and findings classed critical/high/low; records go into the milestone plan and the thread | path, instruction | Cite `entrypoints/breakdown-review.md` (P4); that review is not a change-folder planning review and needs the caller slots as today |
| C13 | `skills/project-conductor/` (`SKILL.md` 26, 42, 380; `references/run-github.md` 2033–2156; `references/onboarding-github.md` 194–221; `assets/conductor/lib/{messages,settings}.mjs`; `templates/{apply,close,planning,refresh,start}.md`) | Writes the run mark fields `reviewModel` and `reviewRounds`; emits `Review model:`/`Review rounds:` lines and `Use <cell> for review.` sentences that the schema's reviewer rule reads; refresh message updates `reviewModel` | instruction, field | None in the schema, if the reviewer rule keeps reading the thread sentence and the run mark cell at `<git dir>/agent-harness/conductor-run.json` |
| C14 | `src/conductor/lib/{messages,settings,ready,conductor.types}.mts` (and the `assets/` copies) | Defines the board settings `reviewRounds` default 5 and the instruction sentences; writes and validates the mark fields | field | None, if the mark fields and their defaults stay as in D16 |
| C15 | `skills/task-run/references/{item-run,close-run}.md` | A review refresh sets `reviewModel`; the next round of the breakdown's independent review runs on it; the stop text's "schema's steps" sentence | instruction | None if C12's operation keeps a review round that a refresh can retarget |

Also live but derived: `AGENTS.md` lines 46–47 (generated pointer block), `.claude-plugin/marketplace.json`
105–107, `README.md` line 22, `opencode.json` — they describe or load the skills, not the schema.

## 3. Dependencies the path grep cannot see

`git grep -nE 'superspec/|reviewModel|reviewRounds'` finds every literal path and run-mark
field. It cannot find these, which were found by reading the live files; any of them can break
a consumer without a path change:

| Contract | Consumer | Why it matters |
|---|---|---|
| `<!-- superspec:orientation -->` twice, exactly | C9 | The head-review check refuses the body without two markers |
| One `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` line, `head` last | C9 | Record sha is taken from the last `, head `; two lines fail the check |
| `## Decided without you` heading boundary | C9 | Lines after it are ignored for the record |
| `**Iteration**: <n>` in `apply.md` | C8 | The stop predicate compares iterations; a missing line reads as 0 |
| Overall Decision glyph lines in `verify.md` | C8 | `❌ FAIL` suppresses the stop; `✅ PASS`/`⚠️ PASS WITH WARNINGS` raise it |
| `finalize.md` existence and archive folder naming | C8 | Ends the predicate; the date prefix is parsed |
| `Review model:`/`Review rounds:` field lines and `Use <cell> for review.` | C13, C10 | The conductor never resolves a reviewer; the schema's reviewer rule must read the sentence as the owner's instruction, and task-run notes "In a schema whose Review rule has no owner's instruction step, follow the sentence as written" |
| Finalize step numbers 7–11 and "Rules for steps 7 to 11" | C11 | Care routes by them; renaming steps without a patch misroutes a woken turn |
| `openspec instructions apply` while a task is unticked | C7 | The implementation command must stay in the manifest (D14) |
| Template filenames (`spec.md` for `specs`) and `.md` outputs | C1–C5, C8 | OpenSpec copies templates by the manifest's `template` value |

## 4. What the grep found, and what it did not

Run in the consumer checkout, exactly as the task names it:

```
git grep -nE 'superspec/|reviewModel|reviewRounds'
```

- **801** hits in **208** files. Only part of that is a dependency:
  - **564** hits are `openspec/changes/**` history — earlier onboarding, migration, update
    and ship-proof runs. They must not be patched.
  - **237** hits are outside `openspec/changes/`: **104** in 41 live skill, source and test
    files (C1–C15), **48** in the consumer's own six schema-copy files (fork-owned
    self-references), **32** in the consumer specs that pin the contract, **36** in past
    `openspec/superspec-updates/` reports, and **17** in `openspec/design/archive/` history.
  - **The two most dangerous consumer files contain none of them.** `src/hooked-rules/lib/stops.mts`
    builds `openspec/changes/` from path segments (`['openspec', 'changes']`) and
    `src/hooked-rules/lib/head-review.mts` parses `<!-- superspec:orientation -->` and the
    `Head review:` grammar. Neither contains `superspec/`, `reviewModel` or `reviewRounds`,
    so the grep reports zero hits for both while they consume the receipt fields and the PR
    body. The omissions found by reading are §3.
- `reviewRounds` has two live roles that must not be merged: the run mark's cap (read by the
  schema) and the Project board's `reviewRounds` setting (default 5, written into the
  instruction's `Review rounds` line by the conductor and then into the mark by task-run).
  The schema's fallback of 5 matches the board default, which is why the two look like one
  field.
- The consumer's own specs pin the same contracts and are the acceptance evidence:
  `openspec/specs/{superspec-onboarding,superspec-migration,superspec-ship-proof,task-run-thread,openspec-stop-reminder,head-review-coverage}/spec.md`.
- The consumer's tests pin the marker, receipt, stamp, merge, run-mark and pointer
  contracts: `tests/integrations/hooked-rules/{head-review,cli,delivery,worktree}.test.mts`,
  `src/hooked-rules/**/*.test.mts`, `tests/integrations/superspec-setup/{update,migrate,reminder}.test.mts`,
  `src/conductor/**/*.test.mts`, `tests/integrations/project-conductor/*.test.mts` and
  `src/instruction-files/lib/rule-sets.test.mts`. They must pass unchanged after any
  consumer patch.

## 5. Consumer local edits that a schema update must reconcile

The consumer's copy is not a plain mirror:

- **Only local edit:** `schema.yaml`, three hunks in Monitoring and Ready gate (commit `19b38300`,
  `fix(task-run): wait for subagents and the pull request by ending the turn (#154)`):
  "fix failed required checks (a failed check that is not required goes in the report)";
  "no failing or unfinished required check"; "with none required, no check gates the PR: read
  none. Otherwise read `gh pr checks <n> --required`". Backed by consumer specs
  `openspec/specs/task-run-thread/spec.md` and `conductor-workflow/spec.md`.
- This edit sits inside text the restructure rewrites and moves to
  `src/shipping/procedures/monitor.md` (D21). Under the update mode a fork change to the same
  lines is a contradiction the owner must answer, and an answered-then-reapplied edit must
  survive the move. Under migrate, the folder is replaced by the fork's and the edit must be
  re-applied through a placement answer.
- A second, implicit divergence: other copies may also have edited the delivered
  `README.md`/`INTEGRATION.md`. The update's logical consistency check reports references to
  steps that no longer exist, which D4/D5 will trigger in any such copy; migrate reports the
  same as a placement question.

## 6. Compatibilities and the patch set

### Must not change (any break is a behavior change, not a restructure)

| Item | Why |
|---|---|
| Folder `openspec/schemas/superspec/` and stamp keys | C1, C4, C5, consumer requirements `superspec-onboarding` and `superspec-migration` |
| `name: SuperSpec`, `version: 6`, artifact ids, `generates`, `requires`, `apply.requires`/`tracks` | CLI delivery, consumers' pinning |
| Every template's emitted filename (`spec.md` included) | CLI copies by manifest |
| `apply.md` `**Iteration**`, `verify.md` `**Checked head**`/`**Checked tree**`/Overall Decision glyphs, `finalize.md` presence | C8's stop predicate reads these; finalize itself reads the receipt fields |
| `<!-- superspec:orientation -->` markers and the `Head review:` grammar | C9 |
| Run mark path and fields `reviewModel`/`reviewRounds`; `Use <cell> for review.` sentence | C13, C10 |
| `finalize` reachable and the `apply:` block reachable while a task is unticked | C6, C7, D14 |
| The `openspec schema validate`/`openspec validate --all` outcome | C2, C3 |

### May change, but only with the bridge released first (Task 15)

| Change | Consumer patch |
|---|---|
| P1 The finalize instruction's internal locations and step numbers → `entrypoints/ship-resume.md` (+ `entrypoints/head-review.md` for the head review) | C6, C10: replace the path and the "first step that is not done" wording; the reminder template and `.agents/hooked-rules` copy |
| P2 `superpowers:` names may appear in `entrypoints/` and domain files, not only `schema.yaml` + `templates/*` | C2: widen the glob so a missing skill is still caught |
| P3 Finalize step numbers 7–11 → operation names (`monitor`, `head-review`, `ready`, `auto-merge`, `ship-resume`) | C11: care-github routing, step 9/10/11 references, the recovery text |
| P4 `rules/review.md` as the breakdown review → `entrypoints/breakdown-review.md` | C12: the two breakdown skills |
| P5 `rules/review.md` step 1 → `entrypoints/reviewer-selection.md` | C10's Reviewer rule, including the "no owner's instruction step" fallback |
| P6 The copied folder no longer holds README/INTEGRATION | Root README link, `docs/project-layout.md`, any consumer doc link; nothing machine-read |

The bridge must support both layouts during the window: the consumer's skills are loaded from
its own folder while the schema copy may already be the new one. The two-layout rule is: the
patched skill cites the entry path when it exists and falls back to the baseline path
otherwise, exactly as task-run already does for a Review rule without an owner's-instruction
step.

## 7. Evidence to capture per consumer at cutover (Task 15)

| Consumer | Evidence required |
|---|---|
| C1–C5 install/update/migrate | in disposable consumers, run actual onboard and stamped update against both revisions; a nonconflicting local edit survives; a clash is asked and answered; stamp `commit`/`installed` correct; rollback by restoring the previous schema commit |
| C6, C7 pointers | a fresh change resolves `openspec instructions`, the reminder's `finalize` target resolves, and the post-tick route still finds the implementation command |
| C8 stop predicate | with an apply receipt and a PASS verify, the turn-end stop fires; with FAIL or `finalize.md` it does not; iteration comparison unchanged |
| C9 head-review gate | ready and merge blocked without a line for the head, allowed with one; stopped line never counts |
| C10–C13 skills | the consumer's own test suites pass; a dry planning and care turn routes by the patched names; `reviewModel`/`reviewRounds` still reach the reviewer and cap |
| Local edit (D23) | after update, the required-only Ready gate is either still present as a local edit or adopted with the owner's answer recorded |
