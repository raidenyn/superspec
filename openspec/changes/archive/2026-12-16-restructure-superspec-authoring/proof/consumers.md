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

Seventeen live surfaces, C1–C17. "Stability" is the class of dependency: **path** = a literal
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
| C7 | `.agents/hooked-rules/repo-superspec-finalize.md` (line 7) | `openspec instructions apply --change <name>` **after the last apply task** and before `finalize.md` exists | instruction | **Resolved by A5 option 2:** the candidate's `openspec/config.yaml` registers the `change.apply.completed` lifecycle action pointing to `entrypoints/apply-completed.md` and the tasks template keeps a plain-text repository-root fallback naming `artifacts[id=apply].instruction` and `apply:` in `schema.yaml` (readable active/archived); the consumer setup skill must write the lifecycle block (issue #195). The bridge-patched `repo-superspec-finalize.md` keeps the top-level `apply:` fallback |
| C8 | `src/hooked-rules/lib/stops.mts` (lines 20–23, 328–362) | Receipts only: the newest `apply.md` across searched checkouts by `**Iteration**: <n>`, `verify.md` beside it, `finalize.md` or an archived copy anywhere. Pending unless the same-iteration verify has a ticked `- [x] ❌ FAIL`; a ticked `✅ PASS`/`⚠️ PASS WITH WARNINGS` stays pending with `verify: pass`; missing or different-iteration verify stays pending with `verify: none` | marker/field | Keep `**Iteration**` and the FAIL/PASS glyph lines in the templates (D18). The predicate does **not** read `**Checked head**`/`**Checked tree**` and is a reminder, not the schema gate (D31) |
| C9 | `src/hooked-rules/lib/head-review.mts` (63–73, 200–215, 251–297) and `.agents/hooked-rules/repo-head-review-ready.md` | PR body only: the first two `<!-- superspec:orientation -->` markers; a single `Head review: …` line between them and before `## Decided without you`; `head <sha>` last; `<sha>` must resolve and be an ancestor of the PR head. Commits after it are allowed only when exempt: a one-parent commit whose every path starts `openspec/changes/`, or a merge of the base whose tree equals `git merge-tree --write-tree` | marker/field | Keep the marker and line grammar (D17). The check is looser than the schema's step-9 done condition ("names the PR's current head"): covered descendants pass (D31). The recovery sentence naming step 9 is P8 |
| C10 | `skills/task-run/SKILL.md` (line 30 Reviewer; line 81 Apply) | "the Review rule (`openspec/schemas/superspec/rules/review.md`, step 1)"; the owner/thread-over-sentence precedence (C16); "reread `finalize` in `openspec/schemas/superspec/schema.yaml` and resume at its first step that is not done"; `Review model`/`Review rounds` fields | path, instruction | Cite `entrypoints/reviewer-selection.md` and `entrypoints/ship-resume.md` (P1, P5); keep the precedence |
| C11 | `skills/task-run/references/care-github.md` (5, 95–96, 114, 120, 127, 161) | "finalize … steps 8 to 11 and 'Rules for steps 7 to 11'"; step 9/10/11 by number; Push/Ready-gate/Review/Auto-merge rules; `Head review:` line and arming; the head-review recovery sentence | instruction | Replace step numbers with operation names (P3); the recovery sentence change is P8, with the consumer spec and test edits |
| C12 | `skills/rfc-breakdown/SKILL.md` (233) and `skills/milestone-breakdown/SKILL.md` (282) | The Superspec Review rule (`openspec/schemas/superspec/rules/review.md`) with `Review rounds` rounds and findings classed critical/high/low; records go into the milestone plan and the thread | path, instruction | Cite `entrypoints/breakdown-review.md` (P4); that review is not a change-folder planning review and needs the caller slots as today |
| C13 | `skills/project-conductor/` (`SKILL.md` 26, 42, 380; `references/run-github.md` 2033–2156; `references/onboarding-github.md` 194–221; `assets/conductor/lib/{messages,settings}.mjs`; `templates/{apply,close,planning,refresh,start}.md`) | Emits the instruction fields `Review model:`/`Review rounds:` and the `Use <cell> for review.` sentence, and the refresh message's `Review model:`; resolves nothing and **writes no run mark** | instruction, field | None in the schema, if the reviewer rule reads the sentence as the owner's instruction and the mark cell as the fallback |
| C14 | `src/conductor/lib/{messages,settings,ready,conductor.types}.mts` (and the `assets/` copies) | Defines the board settings `reviewRounds` default 5 and the instruction sentences | field | None, if the mark fields and their defaults stay as in D16 |
| C15 | `skills/task-run/references/{item-run,close-run}.md` | A review refresh sets `reviewModel`; the next round of the breakdown's independent review runs on it (phase `plan` only); the stop text's "schema's steps" sentence | instruction | None if the breakdown review keeps a round a refresh can retarget |
| C16 | `skills/task-run/references/run-mark.md` (5–12, 37–43) and `task-run/SKILL.md` 30, 37–42 | **Sole writer** of `<git dir>/agent-harness/conductor-run.json`: fields `reviewModel` (cell or null) and `reviewRounds`; the refresh command changes `reviewModel` only, in phase `plan` and before the plan report. Also the precedence rule: owner's thread instruction > the instruction's `Use <cell> for review.` sentence for that phase's reviews > the mark's cell > the session's model; a newer sentence replaces an older one; withdrawal lists `Reviewer: default for <scope>` | path, instruction, field | Keep the mark path and fields; the schema reviewer rule must keep reading them, and the sentence must stay the owner's instruction |
| C17 | `src/hooked-rules/lib/children.mts` (303–321) and `children.test.mts` (63–70, 139–142) | Classifies a started child as reviewer only when Claude Code carries `-p`/`--print` with `--permission-mode plan`, or OpenCode runs `--agent` with an `OPENCODE_CONFIG_CONTENT` whose agent denies `edit`; the capture snippet shape is pinned by test | instruction | Superseded by the owner option 1 child-role marker contract (issue #194 tracks the consumer bridge mapping; old CLI recipe requirement is gone) |

Also live but derived: `AGENTS.md` lines 46–47 (generated pointer block), `.claude-plugin/marketplace.json`
105–107, `README.md` line 22, `opencode.json` — they describe or load the skills, not the schema.

## 3. Dependencies the path grep cannot see

`git grep -nE 'superspec/|reviewModel|reviewRounds'` finds every literal path and run-mark
field. It cannot find these, which were found by reading the live files; any of them can break
a consumer without a path change:

| Contract | Consumer | Why it matters |
|---|---|---|
| At least two `<!-- superspec:orientation -->` markers; the first two bound the record | C9 | Fewer than two is "no Head review line"; later markers do not bound it |
| One `Head review: …` line in that section and before `## Decided without you`; `head <sha>` last | C9 | Zero or several candidate lines fail; a line without a trailing head sha fails |
| The recorded sha resolves and is an ancestor of the PR head; commits after it pass only when exempt (single-parent, every path `openspec/changes/`; or a base merge with a clean `merge-tree`) | C9 | A covered descendant passes; a mixed commit fails ("not covered"). The schema's step 9 is stricter: its done condition names the PR's current head (D31) |
| `## Decided without you` heading boundary | C9 | Lines after it are ignored for the record |
| `**Iteration**: <n>` in `apply.md`, compared with `verify.md`'s | C8 | The newest apply iteration across roots competes; a missing line reads as 0 |
| Overall Decision glyph lines in `verify.md` | C8 | A ticked `❌ FAIL` in the **same iteration** suppresses the pending change; `✅ PASS`/`⚠️ PASS WITH WARNINGS` keeps it pending with `verify: pass`; missing or stale verify keeps it pending with `verify: none` |
| `finalize.md` or an archived copy anywhere | C8 | Either ends the predicate, in any searched root |
| `Review model:`/`Review rounds:` fields and `Use <cell> for review.` | C13, C16 | The conductor emits them and resolves nothing; **task-run alone writes the mark**; the schema's reviewer rule reads the sentence as the owner's instruction and the mark's cell as the fallback |
| Run mark path `<git dir>/agent-harness/conductor-run.json` and fields `reviewModel`, `reviewRounds` | C16, C10 | Apply reviews read the session checkout's git dir once `apply.md` records it, not the apply worktree's |
| Finalize step numbers 7–11 and "Rules for steps 7 to 11" | C11 | Care routes by them; renaming steps without a patch misroutes a woken turn |
| The step-9 recovery sentence (`Recover: run the finalize head review (step 9)…`) | C9 | Pinned verbatim in `head-review.test.mts` 89–97 and the `head-review-coverage` spec 102; renaming step 9 edits both |
| Reviewer/writer classification of a child command | C17 | `--permission-mode plan`, OpenCode edit-deny agent config and the capture snippet shape decide whether a fixer or reviewer is seen |
| Template filenames (`spec.md` for `specs`) and `.md` outputs | C1–C5, C8 | OpenSpec copies templates by the manifest's `template` value |

## 4. What the grep found, and what it did not

Run in the consumer checkout, exactly as the task names it:

```
git grep -nE 'superspec/|reviewModel|reviewRounds'
```

- **801** hits in **208** files. Only part of that is a dependency:
  - **564** hits are `openspec/changes/**` history — earlier onboarding, migration, update
    and ship-proof runs. They must not be patched.
  - **237** hits are outside `openspec/changes/`: **104** in 39 live skill, source and test
    files outside `openspec/` (C1–C17), **48** in the consumer's own six schema-copy files
    (fork-owned self-references), **32** in the consumer specs that pin the contract, **36** in
    past `openspec/superspec-updates/` reports, and **17** in `openspec/design/archive/` history.
  - **The most dangerous consumer files contain none of them.** `src/hooked-rules/lib/stops.mts`
    builds `openspec/changes/` from path segments (`['openspec', 'changes']`),
    `src/hooked-rules/lib/head-review.mts` parses `<!-- superspec:orientation -->` and the
    `Head review:` grammar, and `src/hooked-rules/lib/children.mts` keys off recipe flags.
    None contains `superspec/`, `reviewModel` or `reviewRounds`, so the grep reports zero
    hits for them while they consume the receipt fields, the PR body and the host recipes.
    The omissions found by reading are §3.
- `reviewRounds` has two live roles that must not be merged: the run mark's cap (read by the
  schema) and the Project board's `reviewRounds` setting (default 5, written into the
  instruction's `Review rounds` line by the conductor and then into the mark by task-run).
  The schema's fallback of 5 matches the board default, which is why the two look like one
  field.
- The consumer's own specs pin the same contracts and are the acceptance evidence:
  `openspec/specs/{superspec-onboarding,superspec-migration,superspec-ship-proof,task-run-thread,openspec-stop-reminder,head-review-coverage}/spec.md`.
- The consumer's tests pin the contracts, and some pin text this restructure would change:
  `tests/integrations/hooked-rules/{head-review,cli,delivery,worktree}.test.mts`,
  `src/hooked-rules/**/*.test.mts`, `tests/integrations/superspec-setup/{update,migrate,reminder}.test.mts`,
  `src/conductor/**/*.test.mts`, `tests/integrations/project-conductor/*.test.mts` and
  `src/instruction-files/lib/rule-sets.test.mts`. They do **not** all pass unchanged: the
  step-9 recovery sentence is asserted verbatim (`head-review.test.mts` 89–97, matched in
  `head-review-coverage/spec.md` 102) and the reviewer classifier keys off the host recipes
  (`children.test.mts` 63–70, 139–142). Those are coordinated changes in the consumer (P7,
  P8), not evidence of compatibility.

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
- **D23 owner decision (2026-12-16):** all three hunks of the consumer-local edit are adopted
  globally in the fork's `src/shipping/procedures/monitor.md` and `monitor-fixes.md`: monitoring
  fixes only failed required checks (a failed non-required check goes in the report, not fixed,
  no fix commit), and the Ready gate requires no conflict and no unaddressed write-access
  comment, waits for every required base check reported from rulesets and classic protection
  together, reads none when none are required, otherwise gates on `gh pr checks <n> --required`
  (non-required checks not waited). Conflict and unaddressed-comment behavior is unchanged. The
  consumer-local edit is fully retired; the consumer bridge release tracked in issue #195
  should remove/reconcile it and rebase/retest the bridge patch on current `f6e6575…` (the patch
  fails `git apply --check` on four files there). The external repo was not modified.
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
| `apply.md` `**Iteration**`, `verify.md`'s same-iteration Overall Decision glyphs, `finalize.md`/archive presence | C8's stop predicate reads exactly these. `**Checked tree**` is read by finalize's Gate; `**Checked head**` is recorded by verify but no consumer or Gate compares it (the Gate compares live HEADs in two checkouts) |
| The step-9 recovery sentence and the host-recipe classification signals | C9, C17; renaming or reshaping them edits consumer code and tests (P7, P8) |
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
| P7 Host recipes move and their text is reshaped | C17: owner option 1 child-role markers replace the old CLI signals; consumer classifier mapping is tracked in issue #194 (project #6) |
| P8 Step 9 is renamed or restructured | C9: `head-review.mts`'s `RECOVERY` text, `head-review.test.mts` 89–97 and `openspec/specs/head-review-coverage/spec.md` 102, which quote it verbatim |

The bridge must support both layouts during the window: the consumer's skills are loaded from
its own folder while the schema copy may already be the new one. The two-layout rule is: the
patched skill cites the entry path when it exists and falls back to the baseline path
otherwise, exactly as task-run already does for a Review rule without an owner's-instruction
step.

**Coordinated downstream changes.** P3–P5 and P7–P8 change consumer text, code and specs
together: `skills/task-run/SKILL.md`, `references/{care-github,item-run,close-run}.md`, both
breakdown skills, the reminder template and its `.agents/hooked-rules` copy,
`src/hooked-rules/lib/head-review.mts` with `head-review.test.mts` and
`openspec/specs/head-review-coverage/spec.md`, and `src/hooked-rules/lib/children.mts` with
`children.test.mts`. The consumer's tests for those files change in the same commit and run
green there; the schema repository cannot prove them alone.

### 6a. Schema obligations and consumer hook predicates are different contracts

Keeping them separate is a constraint on the migration and the consumer patch:

| Contract | Schema obligation | Consumer predicate | Compatibility evidence |
|---|---|---|---|
| Finalize pending | Verify decision PASS or PASS_WITH_WARNINGS, every task ticked, Gate's checked tree and heads, then steps 5–11 | `apply.md` present, no `finalize.md`/archive, and the newest verify either missing, of another iteration, or without a ticked FAIL (D31) | positive: apply + missing verify → pending; negative: same-iteration `❌ FAIL` → not pending; stale: verify iteration 2 vs apply 1 → still pending; pass: `✅ PASS` → pending with `verify: pass` |
| Head review record | Step 9 done only when a `Head review:` line names the PR's current head | Single line between the first two markers before `## Decided without you`, sha an ancestor of head, commits after it exempt | positive: one line for head → allowed; negative: no line, two lines, or a mixed commit → blocked; recovery: a later change-folder-only commit still allowed, a code commit not |
| Implementation command | `change.apply.completed` lifecycle action points to `entrypoints/apply-completed.md`; `tasks.md` carries a plain-text repository-root fallback to `artifacts[id=apply].instruction` and `apply:`; verify also points to `apply:` when the CLI omits the block | `repo-superspec-finalize` runs `openspec instructions apply` after the last task | **resolved by A5 option 2 / D32**; consumer setup lifecycle block tracked in issue #195 |

## 7. Evidence to capture per consumer at cutover (Task 15)

| Consumer | Evidence required |
|---|---|
| C1–C5 install/update/migrate | in disposable consumers, run actual onboard and stamped update against both revisions; a nonconflicting local edit survives; a clash is asked and answered; stamp `commit`/`installed` correct; rollback by restoring the previous schema commit |
| C6, C7 pointers | a fresh change resolves `openspec instructions`; the reminder's `finalize` target resolves; the post-tick route is proven by the lifecycle hook when the consumer config carries it **and** by the plain-text schema fallback (A5 option 2, D32 resolved; consumer setup lifecycle block tracked in issue #195) |
| C8 stop predicate | positive: apply receipt, missing verify → pending; negative: same-iteration `❌ FAIL` → not pending; stale: verify of an older iteration → still pending; pass: `✅ PASS` → pending with `verify: pass`; `finalize.md` or an archived copy → not pending; `**Iteration**` and glyph lines unchanged |
| C9 head-review gate | positive: one line naming the head → ready and merge allowed; negative: no line, two lines, or a code commit after the recorded sha → blocked; recovery: a change-folder-only descendant or a base merge is allowed; `Head review stopped` never counts |
| C16 run mark and reviewer precedence | the mark is written only by task-run; a start instruction's sentence covers planning reviews; the owner's thread line wins over it; the refresh in phase `plan` retargets the next round; withdrawal and `none` list the default; the schema's reviewer rule reads the same cell |
| C17 host recipe classification | candidate emits one of the three exact child-role markers as the first non-whitespace line of review children and the writable post-cap fixer (`references/child-role.md`); `check-c17.mjs` runs all three marked prompts on Claude Code and OpenCode; consumer classifier mapping is tracked in issue #194 (project #6) and remains unresolved until released |
| C10–C13, C15 skills | the consumer's own test suites pass; a dry planning and care turn routes by the patched names; `reviewModel`/`reviewRounds` still reach the reviewer and cap |
| Local edit (D23) | after update, the consumer-local edit is fully retired and the fork's required-only gate plus failed-required-check/non-required-report policy are present; the owner's answer records the retirement; issue #195 removes/reconciles the consumer copy and rebases/retests the bridge patch on `f6e6575…` |
