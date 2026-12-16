# Decision log — Superspec authoring restructuring

Companion to [baseline.md](baseline.md) and [consumers.md](consumers.md). It records every
proposed simplification, conflict and contradiction found while taking the baseline, with
the before and after, the rationale, the consumers it reaches and the evidence. **Nothing is
approved by this file.** The rule from the [proposal](../proposal.md#what-changes) holds:
existing behavior is preserved unless and until the owner answers a row here. Rows marked
`preserve` are not change proposals; they are constraints the migration must not break.

Append new rows with the next free ID when a migration finds another one.

| ID | Kind | Item | Before → proposed | Rationale | Consumers / evidence | Disposition |
|---|---|---|---|---|---|---|
| D1 | policy | No behavior change without approval | Implicit | Every other row is a proposal, not a decision | [baseline](baseline.md) §11 log | **preserve** |
| D2 | conflict | Review rule: one numbered list vs domain procedures | `rules/review.md` is one ordered list of nine steps ([SH-1 baseline text](../../../../specs/shared-schema-rules/spec.md), scenario "The Review rule is numbered steps") → the same nine decisions split across `review/rules/reviewer.md`, `review/procedures/{round,fix,check,recovery}.md`, `review/rules/outcomes.md`, reached in operational order | The 500-word budget cannot hold a 5,579-word list; one owner per decision is the change's goal; the delta already rewrites the requirement to "reachable units" | Task-run and both breakdowns read whole sections; planning, apply and head review call the same procedure | pending owner approval |
| D3 | conflict | Host recipes live in a document that disclaims authority | `rules/review.md` step 1: "How each host starts such a child … is in `INTEGRATION.md`"; `INTEGRATION.md` line 5 calls the integration "text only", and the schema `README.md` line 5 says both documents "only describe" the rules and "where they differ … those win" → recipes become `review/references/claude-code.md` and `review/references/opencode.md`; `INTEGRATION.md`/fork guide quote and point at them | A runtime obligation needs one normative owner; a document that says it only describes cannot own it; delivered references stay inside the copied schema | Every review round and fix; the dated trials named in [baseline §8](baseline.md) | pending owner approval |
| D4 | simplification | Schema folder stops shipping human prose | `openspec/schemas/superspec/README.md` (1,331 words) and `INTEGRATION.md` (2,323 words) are delivered in the copy → both become `src/docs/reference/fork.md` (plus `reference/layout.md` and the host references) and are no longer in the copied folder | Ends the "docs differ from the rules" ambiguity, keeps one build-owned doc tree, and lets both texts be split under the 500-word body budget they exceed today; the human text is still published | `superspec-setup` copies/updates the whole folder, so the two files disappear on update; root README links `schema README#fork`; `docs/project-layout.md` lists them | pending owner approval |
| D5 | simplification | Emitted domain layout replaces `rules/` | `rules/{review,stop-check,question-boundary,checked-tree}.md` → `openspec/schemas/superspec/{review,shared,verification,shipping}/…` mirroring `src/`, with `entrypoints/` beside them | Deterministic source→output mapping, no second naming scheme, one owner per decision; the delta removes the literal `rules/` paths from the requirements | `task-run/SKILL.md:30`, `rfc-breakdown/SKILL.md:233`, `milestone-breakdown/SKILL.md:282` name `rules/review.md`; docs name `rules/` | pending owner approval; needs the consumer bridge (D24) |
| D6 | open question | Which external operations need entry points | Design asks; consumers cite whole files and step numbers → four operation-named entries: `entrypoints/{reviewer-selection,breakdown-review,head-review,ship-resume}.md` ([baseline §7](baseline.md#7-stable-entry-paths-by-operation)) | Consumers must not depend on step numbers or section order; these are the operations they name directly or reach outside `openspec instructions` | `task-run`, `rfc-breakdown`, `milestone-breakdown`, `superspec-reminder`, `repo-superspec-finalize`; the `head-review` hook's recovery text says "step 9" | pending owner approval (new public surface) |
| D7 | duplicate owner | Convergence loop written twice | `schema.yaml` verify instruction 390–403 and `apply:` block step 4, 989–1003 → one owner, `src/verification/procedures/convergence.md`; both callers reach it | Two copies of the PASS/FAIL routing can drift; the migration must not make a third | Verify, apply, finalize | pending owner approval |
| D8 | duplicate owner | Head review machinery restated in finalize | Finalize step 9 (615–742) restates Review rule steps 6–8 nearly verbatim → `src/shipping/procedures/head-review.md` holds the guard, ancestry, clear paths and record; `review/procedures/{fix,check,recovery}.md` hold the shared machinery; finalize gives only the head's slots | The 4,079-word finalize instruction exists mostly because of this copy; a single owner is the point of the change | Finalize, task-run care, the head-review hook's recovery message | pending owner approval |
| D9 | duplicate owner | Recording and outcome formats in three places | `rules/review.md` Recording (56–76), step 9 outcome (234–240), `rules/stop-check.md` (57–67) and the `review-mode-selection` requirement → `review/references/records.md` for line grammar and `review/rules/outcomes.md` for the four values; callers reference them | One grammar and one outcome table, or each caller drifts | Planning, batched/catch-up, apply, head; PR body copies | pending owner approval |
| D10 | owner decision | HEAD can move between review and recording | Finalize step 9 writes the `Head review:` line only after the review ended without a stop: tests, one push (Push rule), monitor until the ready gate holds again, then the line with `<sha>` the PR head ([schema.yaml](../../../../schemas/superspec/schema.yaml) 726–741). Push can pull-merge (755–758) and Monitoring commits fixes, merges the base and pushes (759–775), so the recorded head can hold commits the reviewer never saw. → **owner approved 2026-12-16:** the reviewed head is local HEAD when review ends, after its own fix and listing commits and before tests and push (for a cleared stop, `<reviewed>` is the commit carrying `check round: clean` and its listings, derived on resume and never current HEAD). Automatic clean merge(s) without conflict resolution or manual edits (including a base merge or push-retry pull-merge bringing remote commits; `git rev-list --first-parent --no-merges <reviewed>..<PR head>` empty and each first-parent merge commit's `git show --format= --remerge-diff <merge>` empty, no manual edits) need no new head review and record the current PR head; conflict-resolution commits, monitoring code/comment/check fixes, other non-merge changes or unexpected changes require a new head review after syncing the checkout to the PR head, with fresh rounds/outcome/model/head. For a resuming cleared stop, `<reviewed>` is the commit that wrote `check round: clean` with its listings, derived from that commit and never current HEAD. The consumer's care route is stricter for its own turns: a line after a plain fast-forward push, and when Push had to pull-merge no line is written and the merged head is reviewed (`care-github.md:127`) | Closes D10 attribution risk; normal fast-forward path unchanged; risk that clean merges bring commits outside the original review is accepted under the owner rule | Finalize steps 8–11, task-run care, the head-review hook | **owner approved 2026-12-16 — implemented** in `src/shipping/procedures/moved-head.md`, conditionally linked from head review and both cleared-stop paths; static tests only |
| D11 | preserve | Two caps coexist | Apply task reviews keep the executor's fix-loop cap and breaker; only the whole-branch loop counts against the Review-rule cap (`rules/review.md` 117–119, 293–295; AP-1/AP-5) | Confusing on one reading; deliberate and machine-visible in the ledger | Both executors, apply procedure | preserve — migration must keep both explicit |
| D12 | preserve | Missing or invalid mode is `per-artifact` | `rules/review.md` 47–52; stubs say so | Fail-safe default; consumers resume from it | Every planning step, guard, apply pre-flight | preserve |
| D13 | preserve | Interrupted per-artifact plan review is not resumed | `rules/review.md` 419–420 | Deliberate scope limit; resuming it would change behavior | Plan, apply guard | preserve |
| D14 | preserve | Implementation command reachable after the last tick | `openspec instructions apply` omits the `apply:` block when every task is ticked; `tasks.md` closing line and the `verify` instruction point at `schema.yaml`'s top-level `apply` key (schema README "Hidden instructions") | Review Focus 4; a build that emits the command only as an instruction loses it | Any session resuming after the last tick | preserve — constraint on Tasks 3–6 and 10 |
| D15 | preserve | Names the CLI and consumers parse | Artifact ids, `generates`, `requires`, template filenames (`specs` → `spec.md`) unchanged; manifest fields owned by `src/workflow.yaml` | Breaking any of these changes the CLI contract | OpenSpec CLI, consumers, executors | preserve |
| D16 | preserve | Schema identity and stamp contract | `name: SuperSpec`, `version: 6`, folder `openspec/schemas/superspec/`; the consumer's `.superspec-source.yaml` (`source`, `ref`, `commit`, `installed`) is not part of the fork | Consumers' onboarding requirement pins name/folder/stamp | `superspec-setup`, `superspec-migration` | preserve |
| D17 | preserve | The PR orientation marker and record grammar | `<!-- superspec:orientation -->` at least twice, one `Head review: … head <sha>` line between the first two and before `## Decided without you` | Machine-consumed by the consumer's head-review check | `head-review` hook, task-run care | preserve |
| D18 | preserve | Receipt fields and folder naming the harness reads | `apply.md` `**Iteration**:`; `verify.md`'s same-iteration Overall Decision glyphs `❌ FAIL`, `✅ PASS`, `⚠️ PASS WITH WARNINGS`; `finalize.md` presence anywhere; archive directory `YYYY-MM-DD-<name>/` | The consumer's finalize-pending stop predicate parses exactly these (it never reads `**Checked head**`/`**Checked tree**`); a template rewrite can silently disable it | `hooked-rules` stop predicate, `repo-superspec-finalize` | preserve |
| D19 | contradiction | Tested OpenSpec version | Root README lines 10 and 60 and the setup skill name OpenSpec 2.2.0 as tested, while the installed CLI here is 2.3.0 and plan Task 13 pins CI to 2.3.0 → state OpenSpec CLI 2.3+ (2.3.0 tested), compatible with 2.3+, and pin CI to 2.3.0; the consumer `superspec-setup` 2.2.0 wording update is tracked in `raidenyn/agentic-development-skills` issue #195 (not modified here) | Two versions are claimed for the same tested surface, so a reader cannot tell what is supported | README, `docs/guides/installation.md`, `superspec-setup` | **owner approved 2026-12-16 — implemented in README and installation guide; CI pins 2.3.0; consumer skill tracked in issue #195** |
| D20 | defect | Stray gloss in a delivered template | `templates/spec.md` comment reads `<!-- requirement text — 須含 SHALL 或 MUST -->` → `must contain SHALL or MUST` | A non-English token in a delivered instruction; no behavior change either way | Specs step, OpenSpec validation (does not read comments) | pending owner approval (cosmetic) |
| D21 | simplification | Budget split boundaries | No budgets; `finalize` 4,079 words and `rules/review.md` 5,579 → split at the owners in [baseline §3–§5](baseline.md): finalize keeps the step skeleton and resume locator; shipping procedures take gate/merge/archive/draft/monitor/head-review/resume; the review rule splits as D2 | The 500/800/1,500-word gates need boundaries that cut, not merely rename; boundaries must follow the decisions, not the old line numbers | All consumers of finalize and review | pending owner approval (boundaries per domain) |
| D22 | simplification | Doc topic split | `docs/workflow-details.md` (178 lines) and `INTEGRATION.md` (138) become concepts, reference and contributing pages; integration rationale folds into the fork guide (Task 12 file list has no separate integration page) | Budgets and one home per topic; keeps attribution | Readers, `docs/project-layout.md` redirects | pending owner approval |
| D23 | consumer contract | The consumer's local required-check edit | Consumer copy of `schema.yaml` fixes only failed required checks (non-required failures reported), gates the Ready gate only on required checks (`gh pr checks --required`; none required → no check gates), commit `19b38300`; the fork's text has no such rule → adopt all three hunks globally in `src/shipping/procedures/monitor.md` and `monitor-fixes.md` and retire the consumer-local edit | It is a deliberate consumer policy, backed by consumer specs (`task-run-thread`, `conductor-workflow`); the fork must not silently drop it or silently change every fork consumer | Consumer schema copy, its three-way update, `task-run` care | **owner approved 2026-12-16 — implemented globally in `monitor.md`/`monitor-fixes.md`; consumer-local edit fully retired; bridge issue #195 to remove/reconcile and rebase/retest the patch on `f6e6575…`** |
| D24 | consumer patch | The consumer skills must be patched before the new paths exist | They cite `rules/review.md` and finalize step numbers ([consumers.md §2](consumers.md)) → cite `entrypoints/*` and operations; widen the Superpowers-name check beyond `schema.yaml` + `templates/*` | A schema release without the bridge breaks the three skills and the consumer's install check | `superspec-setup`, `task-run`, `rfc-breakdown`, `milestone-breakdown` | pending owner approval; gated by Task 15's bridge-first release order |
| D25 | preserve (overridden) | History and attribution | `docs/superpowers/{plans,specs}` (6 files), `docs/assets` (9 images), the fork's upstream attribution (`danielhanold/superspec` at `e1c8f41`, borrowed finalize logic from `obra/superpowers` at `f2cbfbe`) | Originally the build was not to own or delete these; **owner instruction 2026-12-16: do not support historical docs — remove historical docs/assets/stubs and keep `docs/` to current generated docs, while keeping attribution in the fork guide and root README** | Readers, license, old links | **owner override 2026-12-16 — historical docs/assets/stubs removed; not preserved; attribution kept** |
| D26 | preserve | Review Focus invariants | (1) relative links survive file and CLI delivery; (2) a conditional reset does not hide a content cycle; (3) a shared file reached by a longer route still fails depth; (4) a session after the last tick still finds the implementation command; (5) a stopped head review never marks a draft ready | Each has a test or validation in Tasks 3, 5, 6 and 9–11; dropping one changes behavior | Build gates, tests | preserve |
| D27 | preserve | Authoring tools stay maintainer-only | Consumers copy the committed schema and need no Node, pnpm or TypeScript; no persistent discovery index; `repo-search` optional contributor advice | Distribution contract in the proposal and design | All consumers | preserve |
| D28 | contradiction | Setup availability | Root README line 56 calls `superspec-setup` "planned" and tells readers to copy the schema by hand, while the skill is published and is the supported install/update path → point installation at the skill and keep only a minimal fallback | A reader trusts a stale statement over the supported path | README, `docs/guides/installation.md`, `superspec-setup` | **owner approved 2026-12-16 — implemented: README and installation guide already direct installation to the published `superspec-setup` skill with no manual fallback** |
| D29 | contradiction | Unstamped manual copy | Root README's manual copy leaves no `.superspec-source.yaml`; the consumer's update mode then stops with "no stamp: this copy needs migration", and migrate replaces the folder → state the stamp or defer to the skill | Following the README produces a copy the documented updater refuses | README, `superspec-setup` update and migrate | **owner approved 2026-12-16 — implemented: README and installation guide state the stamp is required and an unstamped manual copy must use the skill's migrate flow** |
| D30 | contradiction | Project scope | Root README line 81 presents `--scope project` as optional, while the setup skill always passes it (`openspec init --scope project`) and stops if a skill lands in a machine-wide folder → allow project scope (`--scope project`, recommended) or machine-wide skill installation and describe both consistently | Two install instructions disagree on a flag with a machine-wide side effect | README, `docs/guides/installation.md`, `superspec-setup` step 2 | **owner approved 2026-12-16 — implemented in README and installation guide: project scope recommended, machine-wide allowed; consumer `superspec-setup` must stop requiring `--scope project`/blocking machine-wide placement, tracked in issue #195** |
| D31 | preserve | Consumer hooks are reminders, not the schema gates | The finalize-pending predicate compares the newest apply and verify iterations and suppresses only on a ticked FAIL in the same iteration; a missing or stale verify still leaves the change pending. The head-review check accepts exempt commits after the recorded sha. The schema requires PASS/PASS_WITH_WARNINGS with every task ticked, and step 9's done condition names the PR's current head → keep both texts distinct; neither may be narrowed to the other | A hook predicate read as the obligation (or the reverse) silently weakens one side | `stops.mts` 328–362, `head-review.mts` 63–73 and 251–297; finalize Gate and step 9 | preserve (see [consumers.md §6a](consumers.md)) |
| D32 | contradiction | The post-tick pointer runs a command that omits its content | `repo-superspec-finalize` says to run `openspec instructions apply` after the last task; the CLI then prints only "All tracked tasks are complete." and no `apply:` block (fixture: 170 lines while unticked, 23 when ticked). The schema's fallbacks were the `tasks.md` closing line and the `verify` instruction pointing at `schema.yaml` → resolve with A5 option 2: an OpenSpec `change.apply.completed` lifecycle action and a plain-text repository-root task fallback | A consumer follows C7 and gets an instruction-less answer | C7, D14, [baseline §4.1](baseline.md#41-operation-level-inventory-recovery-and-selection-branches), schema 343–350 | **resolved 2026-12-16 by A5 option 2 — lifecycle action in `openspec/config.yaml` points to `entrypoints/apply-completed.md`; tasks template keeps plain-text fallback naming `artifacts[id=apply].instruction` and `apply:` in `schema.yaml`; consumer setup lifecycle block tracked in issue #195** |
| D33 | consumer patch | Executable consumer contracts pin recipe and recovery text | `children.mts` classifies a child as a reviewer only for Claude Code `--permission-mode plan` or an OpenCode agent config with edit deny, and its tests pin the capture snippet; `head-review.test.mts` and the `head-review-coverage` spec pin the step-9 recovery sentence verbatim → moving host recipes or renaming step 9 requires coordinated consumer spec and test changes (P7, P8), not "tests unchanged" | The restructure cannot land these changes and keep the consumer green without editing it | `src/hooked-rules/lib/children.mts` 303–321, `children.test.mts` 63–70 and 139–142, `head-review.test.mts` 89–97, `head-review-coverage/spec.md` 102 | pending owner approval; bridge-first |

## Task 11 evidence — post-review HEAD movement (D10)

**D10 owner approved 2026-12-16 and implemented (static tests only):** The reviewed head is local HEAD when the head review ends — after its own fix and listing commits and before tests and push. For a cleared stop, `<reviewed>` is the commit that commits the check/fix listings together with archived `brainstorm.md` carrying `check round: clean` (local HEAD after that commit, before tests and push); on resume when that mark is already present, derive `<reviewed>` from the commit that wrote it (`git log --reverse --format=%H -S'check round: clean' <stopped sha>..HEAD -- <archived brainstorm> | head -1`; inline marks included, even after later edits), never current HEAD. For the other cleared paths `<reviewed>` is local HEAD after their own fix/listing and archived-brainstorm commits and before tests and push. A moved PR head needs no new head review only for automatic clean merge(s) without conflict resolution or manual edits, including a base merge or a push-retry pull-merge that brings remote commits. Eligible evidence: `git rev-list --first-parent --no-merges <reviewed>..<PR head>` is empty, each first-parent merge commit has empty `git show --format= --remerge-diff <merge>`, and no manual edit was made. Conflict-resolution commits, monitoring code/comment/check fixes, other non-merge changes or unexpected head changes require a new head review: fetch the feature branch, bring the checkout to the PR head, confirm `git rev-parse HEAD` equals `gh pr view <n> --json headRefOid` before round 1, run fresh rounds/check/stop and record that new review's outcome, reviewer model and current head only when eligible (prior rounds do not carry over). The rule lives once in `src/shipping/procedures/moved-head.md`, conditionally linked from `src/shipping/procedures/head-review.md`, `head-review-clear.md` and `head-review-clear-other.md`, rendered inside `openspec/schemas/superspec/entrypoints/head-review.md` (the entry point includes the procedure; only the entry point is emitted), and tested in `tests/shipping.test.ts` (including real git tests for clean base/pull merges, manual-edit and conflict merges, fix commits, and inline saved-mark lookup after later edits).

**Risk / owner rule and evidence limits:** the owner accepted the rule that clean merges bringing remote commits do not trigger another head review; conflict-resolution, monitoring-fix, non-merge and unexpected changes do trigger one. This risk is owned by the owner decision, not silently narrowed by a classifier or proof claim. D10 has **static test evidence only**; the scripted self-hosting rehearsal uses the normal fast-forward path and **never moves the PR head**, so it does not exercise moved-head behavior. The owner waiver (2026-12-16) covers only the PR17/child-role-marker fresh-agent trial gap, not D10 moved-head runtime. Head-review entry restores the caller sentence within budget (496 rendered words / 1494 unit words).

## Rows that need an explicit owner answer before a migration depends on them

The following order is the one the migration hits; each answer is recorded in place with the
owner's words and date. Until an answer exists the migration keeps the baseline behavior.

1. **D3, D5, D6, D24** — the runtime layout, the five entry points and the consumer bridge.
   Tasks 8 and 9 cannot name real paths without D5/D6; Task 15 cannot cut over without D24
   and D33.
2. **D2, D8, D9, D21** — the review split and the duplicated machinery. Tasks 9–11 depend on
   the file owners; the split must keep every obligation of [baseline §3–§5](baseline.md).
3. **D4, D22, D20** — documentation movement and the template gloss. D19, D28,
   D29 and D30 were answered 2026-12-16 (OpenSpec CLI 2.3.0 or newer with 2.3.0
   tested, CI pins 2.3.0, consumer setup wording in issue #195; setup availability
   already points to the published `superspec-setup` skill; the stamp is stated as
   required and unstamped copies must migrate; project scope is recommended and
   machine-wide skill installation is allowed); D20 is separately answerable.
4. **None remaining** — D10, D23 and D32 were answered 2026-12-16 (moved-head re-review
   rule; required-checks-only Ready gate adopted globally in the fork monitor, consumer-local
   edit retired and tracked in bridge issue #195; A5 option 2 lifecycle hook plus plain-text
   fallback adopted, resolving D32). Task 15 still needs the bridge release before a
   consumer update or a C7 compatibility claim.
5. **D7, D14, D16, D17, D18, D31, D33** — preserves and deduplications that are safe only
   while every constraint stays visible in Tasks 4–11.

## What is *not* a decision here

The two new capabilities (`authoring-composition`, `authoring-validation`) and the five
rewritten capabilities are already defined by the change's delta specs; this log only
records the ownership and simplification choices the migration makes inside them, plus the
behavior that must survive it.

## Task 12 evidence — documentation migration and wording decisions (D22; D19, D28, D29 and D30 decided 2026-12-16)

Documentation was migrated into authored sources under `src/docs/` with no
runtime or live `docs/` change. The [documentation migration record](docs-migration.md)
maps every old page and schema document to its replacement and records the
removals: the owner instruction 2026-12-16 overrides D25, removes historical
`docs/superpowers/` and `docs/assets/` with the obsolete pages/stubs, and keeps
`docs/` to current generated docs only (root `README.md` outside `docs/`).

- **D19** was **owner approved 2026-12-16 and implemented**: README and the
  installation guide state OpenSpec CLI 2.3.0 or newer (2.3.0 tested; compatible
  with 2.3+) and Superpowers 7.0.2, and CI pins 2.3.0. Updating the consumer
  `superspec-setup` 2.2.0 wording is tracked in
  `raidenyn/agentic-development-skills` issue #195 and is not done here.
- **D28** was **owner approved 2026-12-16 and implemented**: the staged README
  and installation guide already direct installation to the published
  `superspec-setup` skill as the supported path and keep no stale "planned"
  statement or manual copy fallback; no runtime behavior changed. **D29** was
  **owner approved 2026-12-16 and implemented**: the guide states the
  `.superspec-source.yaml` install stamp, that a stamp-less manual copy is not
  supported, and that it must use the skill's migrate flow; no runtime behavior
  changed. **D30** was **owner approved 2026-12-16 and implemented**: README and
  the installation guide now state setup supports project scope (`--scope
  project`) or machine-wide skill installation, with project scope recommended
  (self-contained and reproducible) and machine-wide allowed; the commit line
  says `openspec/` and any project-scoped skill folders. The consumer
  `superspec-setup` skill must stop requiring `--scope project`/stopping on
  machine-wide skill placement, tracked in issue #195 (not modified here); no
  fork runtime behavior changed.
- **D22** was recorded pending owner approval in its historical row; the topic
  split is implemented under the approved change and later disposition. It uses
  `concepts/workflow.md`, `concepts/flow.md`, `reference/layout.md` and
  `reference/fork.md`; old pages were removed by the D25 owner override 2026-12-16, with
  no redirect stubs remaining.

## Implementation status (Task 14)

The owner approved the change design, proposal and specs and authorized implementation of the Superspec authoring restructuring. Historical decision rows above remain unchanged; this section records their implementation disposition for the implemented candidate (source `43a2648`, evidence `82956da`).

- **Structural and simplification rows D2–D9, D21, D22, D24–D27** are implemented or covered under the approved change: the review rule is split across reachable domain owners (D2), host recipes live in the authored references (D3), human schema prose moved to authored docs (D4), the emitted domain layout and five entry points exist (D5–D6; A5 added `apply-completed`), the convergence/review/recording/head-review duplicate owners have one authored owner each (D7–D9), budgets govern the split (D21), the doc topic split is authored (D22), and the preserve/maintainer constraints D26–D27 remain in force. **D25 was overridden by the owner on 2026-12-16** (historical docs/assets/stubs removed, not preserved). D24/D33 consumer-skill and consumer-contract patches remain gated behind Task 15's bridge-first release order, as recorded in those rows.
- **D10** was **owner approved 2026-12-16 and implemented (static tests only)**: `src/shipping/procedures/moved-head.md` defines `<reviewed>` as local HEAD after review-owned fix/listing commits and before tests/push (for a cleared stop, the commit with `check round: clean` and its listings, derived from that commit on resume and never current HEAD), records a moved PR head without a new review only for automatic clean merges without conflict resolution or manual edits (including base/pull-merge bringing remote commits; `git rev-list --first-parent --no-merges <reviewed>..<PR head>` empty and `git show --format= --remerge-diff <merge>` empty), and requires a new head review after syncing to the PR head for conflict-resolution, monitoring-fix, other non-merge or unexpected changes (`tests/shipping.test.ts` covers the conditional links, criteria, git behavior, budgets and decision log). The scripted self-hosting rehearsal never moves the PR head; D10 remains static evidence only, and the owner waiver covers only the PR17/marker gap.
- **D19** was **owner approved 2026-12-16 and implemented**: README and the installation guide state OpenSpec CLI 2.3.0 or newer (2.3.0 tested; compatible with 2.3+) and Superpowers 7.0.2; CI pins 2.3.0. The consumer `superspec-setup` 2.2.0 wording update is tracked in bridge issue #195 and not modified here.
- **D20** template gloss: the authored spec template uses the English `must contain SHALL or MUST` wording; cosmetic owner disposition remains recorded above.
- **D23** was **owner approved 2026-12-16 and implemented**: `src/shipping/procedures/monitor.md` and `monitor-fixes.md` now own all three hunks globally — monitoring fixes only failed required checks (a failed non-required check goes in the report, not fixed, no fix commit), and the Ready gate requires no conflict/unaddressed write-access comment, every required base check reported for the PR head from rulesets and classic protection together, reads no checks when none are required, otherwise gates on `gh pr checks <n> --required` (0 green, 8 pending, 1 failing; non-required checks not waited for). Conflict and unaddressed-comment behavior is unchanged. The consumer-local edit is fully retired; bridge issue #195 is to remove/reconcile it and rebase/retest the patch on current `f6e6575…` (not modified here).
- **D28** was **owner approved 2026-12-16 and implemented**: the staged README and installation guide already direct installation to the published `superspec-setup` skill with no manual fallback; no runtime or doc behavior change was needed. **D29** was **owner approved 2026-12-16 and implemented**: the staged documentation states the `.superspec-source.yaml` install stamp and that an unstamped manual copy must migrate through the skill; no runtime behavior change. **D30** was **owner approved 2026-12-16 and implemented**: README and installation guide allow project-scoped (`--scope project`, recommended) or machine-wide skill installation, and the commit line says any project-scoped skill folders; the consumer `superspec-setup` skill change is tracked in issue #195 (not modified here), and no fork runtime behavior changed.
- **D32** was resolved 2026-12-16 by A5 option 2: the root `openspec/config.yaml` registers the `change.apply.completed` lifecycle action and trigger pointing to `openspec/schemas/superspec/entrypoints/apply-completed.md` (authored at `src/entrypoints/apply-completed.md`), and `tasks.md` carries a plain-text repository-root fallback naming `artifacts[id=apply].instruction` and `apply:` in `openspec/schemas/superspec/schema.yaml`, readable active or archived; the consumer `superspec-setup`/bridge must write the lifecycle block, tracked in issue #195 (external repo not modified).
- **D1, D11–D18, D26, D27 and D31 preserves** were honored; **D25's historical preservation was overridden by the owner on 2026-12-16** (historical docs/assets/stubs removed, not preserved; upstream attribution kept). No behavior outside the approved change was adopted.

## Task 14 final review status (2026-12-15)

The final source review findings I1/I2/M1 were fixed in commit `c317725` (monitor ready-gate waits until required base checks are reported for the PR head; `Ended` term and escape `kept-as-is`/`discarded` re-entry report and stop; escape/resume re-entry is limited to escape receipt outcomes `merge-locally`/`kept-as-is`/`discarded`, while escaped `pr-created` resumes as normal flow). Tests pass 242/242, budgets pass, and Trial 5 (`ses_d83f3cf5affes0608UE6ylS6Pb`, candidate `c317725`, schema commit `3d5762d`) completed clean normal `pr-created` re-entry with voluntary stop before Ready and no `gh pr ready`/`gh pr merge` call; Trial 5 did not live-exercise I1's required-check wait (mock had no required checks) or I2/M1 escape outcomes (no Ended/escape-receipt outcome), which remain static-test/review evidence. Trial 2 prompt contamination, Trial 3/4 readiness-stop misses, Trial 4 candidate supersession, and Trial 5 clean prompt/stop are recorded in [trial.md](trial.md) and [review.md](review.md).

Owner-confirm items remain open where the historical rows say pending or where this evidence records a bounded gap:

- **A5** was **owner approved 2026-12-16 (option 2) and implemented**: the tasks template no longer uses clickable relative handoff links; its closing line is a plain-text repository-root fallback naming `artifacts[id=apply].instruction` and `apply:` in `openspec/schemas/superspec/schema.yaml`, readable from active and archived changes, and the OpenSpec `change.apply.completed` lifecycle action is the primary post-tick handoff. A5 is no longer an accepted limitation; consumer setup must add the lifecycle block, tracked in issue #195.
- **D10** was **owner approved 2026-12-16 and implemented (static tests only)**: moved PR head after review is recorded without a new review only for automatic clean merges without conflict resolution or manual edits, verified by empty `git rev-list --first-parent --no-merges <reviewed>..<PR head>` and empty `git show --format= --remerge-diff <merge>` per first-parent merge; conflict-resolution, monitoring-fix, other non-merge or unexpected changes are reviewed again on the synced PR head before recording. Cleared-stop resume derives `<reviewed>` from the commit that wrote `check round: clean`, never current HEAD. Selfhost rehearsal never moves the head; owner waiver covers only PR17/marker gap.
- **D19** was **owner approved 2026-12-16 and implemented**: authored README/installation docs state OpenSpec CLI 2.3.0 or newer (2.3.0 tested; compatible with 2.3+) and Superpowers 7.0.2; CI pins 2.3.0; consumer `superspec-setup` 2.2.0 wording tracked in issue #195, not modified here.
- **D23** was **owner approved 2026-12-16 and implemented**: `monitor.md` and `monitor-fixes.md` now carry all three consumer-local hunks (failed-required-check fix with non-required report, and the required-checks-only Ready gate); the consumer-local edit is fully retired and bridge issue #195 is to remove/reconcile it and rebase/retest the patch on current `f6e6575…` (not modified here).
- **D28** was **owner approved 2026-12-16 and implemented**: README and installation guide already use the published `superspec-setup` skill as the supported path with no manual fallback; no runtime behavior change. **D29** was **owner approved 2026-12-16 and implemented**: staged docs state the install stamp is required and unstamped manual copies must migrate through the skill; no runtime change. **D30** was **owner approved 2026-12-16 and implemented**: staged README/installation docs support project scope (recommended) or machine-wide skill installation and commit any project-scoped skill folders; consumer `superspec-setup` skill relaxation is tracked in issue #195, not modified here.
- **D24/D33** consumer bridge patches remain gated to Task 15's bridge-first release order.
- **2a/default executor and per-task reviews** were not live-exercised in any trial (Trial 2 attempted 2a and hit the subagent depth limit; Trial 3 chose 2b without attempting 2a; Trials 4/5 are focused finalize re-entry); static tests/review cover them. The live-unexercised path list is recorded in [review.md](review.md) (per-artifact reviews, switching Re-check, catch-up reviews, late owner request, stop/clear, check round, failed retry/fallback, comments/conflicts, verify FAIL, merge-locally escape, post-ready/auto-merge).

No unapproved behavioral change is adopted by this final evidence; no credentials or raw environment/session dumps are recorded.


## Task 15 cutover status (2026-12-16)

- **D24/D33 consumer bridge:** the bridge patch is recorded and locally tested in
  [cutover.md](cutover.md) and [cutover/consumer-bridge.patch](cutover/consumer-bridge.patch)
  (SHA-256 `c23d965a3b722712ce31df8e436647c495b67fc9539cd4d5f32d77593437ff6a`); the
  external `raidenyn/agentic-development-skills` release/merge remains a follow-up
  before consumer schema publication, and the external checkout was not modified.
  Owner override 2026-12-16: this Superspec restructuring merges first; the
  consumer bridge/C17 work proceeds in issues #194/#195 afterwards.
- **C1–C17:** every consumer contract has tested replacement revision, continued
  compatibility or pending owner gate evidence in [cutover.md](cutover.md); no
  owner-approved retirement was used.
- **D23** was **owner approved 2026-12-16 and implemented** in the fork monitor and
  `monitor-fixes.md` (all three hunks: failed-required-check fix, non-required
  report, required-only Ready gate); its consumer-local edit is fully retired and
  bridge issue #195 is to remove/reconcile it and rebase/retest the patch on
  current `f6e6575…`.
- **D28** was **owner approved 2026-12-16 and implemented**: setup availability
  already points to the published `superspec-setup` skill with no manual fallback.
- **D29** was **owner approved 2026-12-16 and implemented**: the staged docs
  state the stamp is required and an unstamped manual copy is unsupported and must
  migrate.
- **D30** was **owner approved 2026-12-16 and implemented**: README and
  installation guide allow project scope (recommended) or machine-wide skill
  installation; the consumer `superspec-setup` skill must stop requiring
  `--scope project`/blocking machine-wide placement, tracked in issue #195.
- **A5** was **owner approved 2026-12-16 (option 2) and implemented**: lifecycle hook
  primary plus plain-text repository-root fallback; D32 resolved and A5 no longer a
  limitation; consumer setup lifecycle block tracked in issue #195.
- No owner decisions remain pending for this Superspec PR; owner override
  2026-12-16 completes Task 4.3 and directs merging this restructuring first,
  with the consumer bridge/C17 marker mapping in issues #194/#195 afterwards. No
  unapproved behavior was adopted at cutover. The local activation, build and
  self-hosting rehearsal are recorded in [cutover.md](cutover.md).


## Task 15 review fixes and PR17 impact (2026-12-16)

- **PR17 merge (`91b3d91`, baseline main `92b4d03`) is authoritative:** merged
  living specs were reconciled with the authored restructuring and the change delta
  specs; the review mechanism now uses the session host's in-session subagent
  tool, trusted, with host-tool model/effort forms, variant rerun, tool-call
  failure reasons and no CLI recipes/read-only restrictions/containment/SIGKILL/
  narrowing. The old host-recipe restrictions are no longer part of the delivered
  schema. `mapping-trial.md` was removed. D2/D5/D6 layout decisions remain
  implemented; D3's host recipes are replaced by host tool mapping/failure
  references.
- **C17 is not continued-compatible under PR17:** the consumer
  `writable-child-guard` classifier recognized old `claude -p --permission-mode
  plan` and OpenCode `OPENCODE_CONFIG_CONTENT` edit-deny recipe commands; PR17
  removes those commands and directs ordinary in-session subagent calls, which the
  unchanged classifier classifies as `writer` (see `proof/cutover.md` and
  `proof/cutover/consumer-c17.txt`). C17 is **already live on published main
  `92b4d03` via PR17**: `proof/cutover/consumer-c17-main.txt` shows the same
  `writer` classification there, so a consumer updating today meets C17 without
  this cutover. **Owner-approved consumer replacement or retirement is required**
  before publishing the schema to consumers; no false compatibility claim is made.
- **Review-mechanism trial coverage is stale after PR17:** Trial 5 (candidate
  `77b652…`, source `c317725`) predates the PR17 port and the later child-role
  marker contract; current candidate is `418e30dd…` (source `22caf4f…`, docs digest `c72bfa86…`). The Task
  15 self-hosting rehearsal is a scripted
  simulation (mock in-session subagent tool and mock `gh`; bridge skills copied
  locally, not host-loaded), not a fresh agent session. **Owner waiver
  (2026-12-16):** static tests and the scripted rehearsal are accepted as evidence
  for this PR17/marker fresh-agent gap; the waiver does not resolve C17 or replace
  #194/#195 bridge release. Task 4.3 was later completed under the owner
  merge-first override 2026-12-16.
- **D24/D33 consumer bridge:** patch unchanged by the marker option (digest
  `c23d965a3b722712ce31df8e436647c495b67fc9539cd4d5f32d77593437ff6a`; wording fix
  for `breakdown-review.md` and the procedures it links, and the guard scenario
  now cites `procedures/guard.md` reached from `schema.yaml` plan/apply
  instructions, not from entry points); consumer marker-classifier mapping is
  tracked separately in `raidenyn/agentic-development-skills` issue #194 (added to
  project #6), pending another session; external release/merge remains an owner/PR
  gate. The live external checkout was fast-forwarded externally to `f6e6575…`
  (PR #196) at 07:22 UTC on 2026-12-16, before source `67480a3` at 07:58 UTC, and
  was not modified by this work; D23 rehearsals ran afterwards in disposable
  clones pinned to `ab476ab…`. **Drift:** the bridge patch no longer applies to
  `f6e6575…` (`git apply --check` fails on `openspec/specs/task-run-thread/spec.md`,
  `skills/task-run/SKILL.md`, `skills/task-run/references/care-github.md`,
  `skills/task-run/references/workflow-run.md`); it must be rebased and retested
  on `f6e6575…`, tracked in issue #195.
- **Second-pass Task 15 review fixes:** shared review decisions deduplicated
  (`procedures/fallback.md` owns failed-round definition; `references/failure.md`
  owns reasons; `references/selection.md#opencode-variants` owns variant
  rerun/listing) and candidate digest became `bffcb4ab…` (source `6fb9c9c…`),
  later superseded by the child-role marker pass below.
  Task 4.3 was unticked at this point pending the C17 option 1 consumer bridge issue #194 release/merge; it was later completed under the owner merge-first override 2026-12-16 (decision recorded above). Baseline setup and
  rollback were rerun against published main `92b4d03` (not the live consumer's
  older stamp base `80a310b`); the real resume point records whole-branch review,
  apply receipt, verify and finalize through step 9 with stop before step 10, plus
  unpatched host-installed `~/.claude/skills/task-run` and the requirement to
  install/release bridge skills or obtain an explicit owner waiver for those
  phases. Planning texts (`design.md`, `proposal.md`, `tasks.md` 3.2) now state
  PR17 supersedes pre-PR17 host recipes/restrictions/trial expectations.
- **Cutover draft gate (I1):** the cutover PR will be opened as a draft with no
  `gh pr ready`, auto-merge or merge until the external bridge release with the
  issue #194 marker mapping holds. `authoring-check` required-check confirmation
  is satisfied: active ruleset `main` (id `29661843`) requires `authoring-check`
  on the default branch (confirmed 2026-12-16).
- **A5** was later **owner approved 2026-12-16 (option 2)** and implemented
  (lifecycle hook plus plain-text fallback, resolving D32); the disposable update
  owner answer confirms the retired consumer-local edit and the adopted
  required-only gate; no other consumer policy was adopted into the schema.


## C17 owner decision — option 1 child-role markers (2026-12-16)

- **Owner decision:** option 1 explicit marker replacement for C17. Every child
  prompt Superspec starts for a review or the writable post-cap fixer carries one
  marker as its first non-whitespace line: `<!-- superspec:child-role=reviewer-docs -->`
  (planning, batched, catch-up and breakdown reviews),
  `<!-- superspec:child-role=reviewer-implementation -->` (apply task/whole-branch
  and head reviews), or `<!-- superspec:child-role=writer -->` (writable post-cap
  fixer). Only that line counts and quoted material later is ignored; implementers
  and other child prompts stay unmarked. A check round inherits the role of the
  review it checks, and a retry or fallback keeps the failed child's marker (the
  review's role for a round, `writer` for the writable post-cap fixer). The single
  owner is `references/child-role.md`; procedures/callers link it and name the
  role.
- **Superspec implementation:** emitted in authored sources, generated schema
  (`references/child-role.md`) and tests; candidate digest `418e30dd…` (source
  `22caf4f…`, 79 schema files), generated docs digest `c72bfa86…`; schema.yaml
  unchanged. Cutover setup/update/rollback/C17/selfhost evidence rerun against
  this candidate.
- **Consumer bridge and blocker:** the consumer classifier mapping is tracked in
  `raidenyn/agentic-development-skills` issue #194
  (https://github.com/raidenyn/agentic-development-skills/issues/194, added to
  project #6), pending another session; the external repo was not modified. The unchanged consumer
  classifier still classifies in-session calls as `writer`; **C17 is unresolved /
  blocked until issue #194 is released**, no C17-fixed claim is made. At that
  point Task 4.3 was unticked and the cutover PR was to be opened as a draft with
  no ready/auto-merge/merge until the gates hold; both are superseded by the
  2026-12-16 merge-first override above.
- **Fresh-agent gap waived:** Trials 1–5 predate PR17 and the marker contract; the
  Task 15 rehearsal is a scripted simulation (mock subagent/`gh`, local bridge
  copy). On 2026-12-16 the owner accepted static tests and the scripted rehearsal
  as evidence; this does not resolve C17 or replace the #194/#195 bridge release.

## D28 owner decision — setup availability (2026-12-16)

- **Owner decision:** owner approved D28 on 2026-12-16. The published
  `superspec-setup` skill is the supported install/update path; the root README
  and installation guide already direct installation there and keep no stale
  "planned" statement or manual copy fallback. No runtime or doc behavior change
  is required.
- **Disposition:** D28 is implemented and no longer a pending gate. A5 was later
  approved 2026-12-16 (option 2); task 4.3 was then unticked (completed under the 2026-12-16 merge-first override); the external bridge
  release gates #194/#195 remain open, and the external repo was not modified.

## D29 owner decision — unstamped manual copy (2026-12-16)

- **Owner decision:** owner approved D29 on 2026-12-16. The staged README and
  installation guide already state that `.superspec-source.yaml` is required and
  that a stamp-less manual copy is not supported; it must use the skill's migrate
  flow. No runtime or doc behavior change is required.
- **Disposition:** D29 is implemented and no longer a pending gate. A5 was later
  approved 2026-12-16 (option 2); task 4.3 was then unticked (completed under the 2026-12-16 merge-first override); the external bridge
  release gates #194/#195 remain open, and the external repo was not modified.

## D30 owner decision — project scope and machine-wide setup (2026-12-16)

- **Owner decision:** owner approved D30 on 2026-12-16. Setup supports project
  scope (`--scope project`) as well as machine-wide skill installation; project
  scope is recommended for a self-contained, reproducible repository, and
  machine-wide installation is allowed. README and the installation guide now
  state this, and the commit instruction says `openspec/` and any project-scoped
  skill folders.
- **Consumer follow-up:** the consumer `superspec-setup` skill must stop
  requiring `--scope project` and stopping on machine-wide skill placement;
  tracked in `raidenyn/agentic-development-skills` issue #195 (external repo not
  modified).
- **Disposition:** D30 is implemented and no longer a pending gate. No fork
  runtime behavior changed; A5 was later approved 2026-12-16 (option 2); task 4.3
  was then unticked (completed under the 2026-12-16 merge-first override); the
  external bridge release gates #194/#195 remain open.

## A5 owner decision — post-tick handoff option 2 (2026-12-16)

- **Owner decision:** owner approved A5 option 2 on 2026-12-16. The OpenSpec
  `change.apply.completed` lifecycle action and trigger in `openspec/config.yaml`
  are the primary post-tick handoff, pointing to
  `openspec/schemas/superspec/entrypoints/apply-completed.md`. The tasks template
  replaces clickable relative handoff links with a plain-text repository-root
  fallback naming `artifacts[id=apply].instruction` and `apply:` in
  `openspec/schemas/superspec/schema.yaml`, readable from active and archived
  changes. The entry point owns writing the apply receipt and running verify and
  convergence; it begins with the shared question boundary and stop check,
  completes any outstanding whole-branch review before the receipt, and acts only
  on the first matching state (no receipt writes iteration 1; missing or stale
  verify runs verify; same-iteration PASS/PASS_WITH_WARNINGS goes to finalize
  without rewriting; FAIL converges through the next receipt iteration and
  verify, stopping above iteration 5), so re-entry is safe.
- **Disposition:** A5 is implemented (including H1/H2 and N1 entry-point review
  fixes — the whole-branch review/receipt guard applies only before the first
  receipt with the after-cap and verify-loop exceptions, and FAIL re-entry
  continues convergence without whole-branch re-review — and M1/M2
  fallback/fixture validation) and is no longer an accepted limitation; D32 is
  resolved. Consumer setup must write or keep the lifecycle action and trigger in
  `openspec/config.yaml`, tracked in `raidenyn/agentic-development-skills` issue
  #195 (external repo not modified). Task 4.3 was then unticked (completed under the 2026-12-16 merge-first override); the external
  bridge release gates #194/#195 remain open.

## D25 owner override — historical docs removed (2026-12-16)

- **Owner instruction:** do not support historical docs; `docs/` contains only
  actual current information. `docs/project-layout.md`, `docs/workflow.md`,
  `docs/workflow-details.md`, `docs/workflow-mermaid.md`, `docs/superpowers/`
  (historical plans/specs) and `docs/assets/` (unreferenced brand images) were
  removed; no redirect stubs remain. `docs/` contains only current generated
  documentation under the five reserved trees, with the root `README.md` outside
  `docs/`.
- **Disposition:** D25's historical preservation is overridden and these files
  are not preserved; the upstream attribution stays in the root README and fork
  guide. Docs wording and tests now assert obsolete paths are absent and `docs/`
  matches only generated outputs. Task 4.3 was then unticked (completed under the 2026-12-16 merge-first override); #194/#195 remain
  open; external repo not modified.
