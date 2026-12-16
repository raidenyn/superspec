# Cutover evidence — Task 15 (4.3)

Date: 2026-12-16. Scope: local cutover in this checkout after merging PR17 into the
authoring restructuring, plus tested consumer and self-hosting rehearsals in
disposable copies. The external consumer checkout
`/home/dev/repos/agentic-development-skills` was read-only and was fast-forwarded
externally to `f6e6575b8b42361456966e75fa31c7198073c271` (PR #196) at 07:22 UTC on
2026-12-16, before source commit `67480a3` (07:58 UTC) and this D23 evidence rerun.
It was not modified here. The D23 rehearsals ran afterwards in disposable clones
pinned to the earlier revision `ab476ab686308dccf6e4a3cd86de64bcab4f25f6`; no
external branch was pushed, no PR was opened and no live consumer was upgraded.

## Revisions, digests and recipes

- PR17 merge commit: `91b3d918ec236fba8b4f4764b093a404b89c8039`; its merged
  baseline main was `92b4d037c966686cc50d5f4e848c9d4f7cf3846c` (`Merge pull
  request #17 from raidenyn/docs/skill-subagent-review-guidelines`). Merged
  living specs are authoritative and PR17's review-execution semantics were
  ported into the authored `src/` sources, tests and change deltas.
- Source revision containing the PR17 port, review fixes, C17 child-role markers, D10 moved-head rule, D19 OpenSpec 2.3+ docs, D23 required-check gate/monitor fixes, the tutorial wording fix, D30 setup-scope docs, A5 lifecycle hook plus plain-text fallback, historical docs removal and A5 review N1/L2/N3 fixes:
  `22caf4f648fad54e906ddb592140009a7f568439` (`fix(authoring): scope apply-completed review guard to first receipt (A5 review N1)`, after A5 review `315eece…`, D25 removal `9eee070…`, A5 `9ffa774…`, D30 docs `c58c101…`, tutorial fix `ac59021…`, D23 review fixes `11c26d4…`, D23 gate `67480a3…`, D19 docs `eae7ef0…`, D10 inline lookup `bd65ab0…`, child-role markers `3c5f1c3…`, PR17 port
  `077da77…` and review fixes `6fb9c9c…`; supersedes source `315eece…`, `9eee070…`, `9ffa774…`, `c58c101…`, `ac59021…`, `11c26d4…`, `67480a3…`, `eae7ef0…` and `bd65ab0…`);
  evidence and Task 15 evidence updates are committed after it.
- Candidate schema tree digest (recipe
  `find openspec/schemas/superspec -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum`):
  `418e30ddd8815cdf3d89be18b1e7177da730e42e93c944b62736f8966972cca8`
  (79 schema files; supersedes `e34108e2…`, `9e92839c…`, `f6b8103b…`, `1c2c0b35…`,
  `f73046fe…`, `15cc6442…`, `bffcb4ab…`, `da16b19…` and the pre-PR17 Trial 5
  digest `77b652…`).
- Candidate `schema.yaml` SHA-256:
  `8a2a8feb106f2de1488da67500d6ff290a28ae545e6a056a693d0b7a7f66ad49`
  (unchanged by this N1 wording fix; changed earlier by the A5 entry-point and
  tasks-instruction updates; behavior lives in the delivered rule, procedure,
  reference and entry-point Markdown). Generated
  schema + reserved docs digest (same files recipe including
  `openspec/schemas/superspec` and the five reserved `docs/` trees):
  `c72bfa86f497a6075dab7f714667d80d68a6c101d23dd78560af0cca41c6db89`
  (supersedes docs digests `51795658…`, `5ccab72b…`, `1f9c037a…`, `dc60683b…`,
  `8b9d8d9c…`, `9149780e…`, `b5844233…`, `ef4f52c0…` and `7a46aa71…`).
- Consumer bridge patch: [cutover/consumer-bridge.patch](cutover/consumer-bridge.patch),
  SHA-256 `c23d965a3b722712ce31df8e436647c495b67fc9539cd4d5f32d77593437ff6a`,
  364 lines, 15 files changed against consumer revision `ab476ab…`. It was
  applied only in disposable clones. This patch is unchanged by the child-role
  marker option; the consumer marker-mapping bridge is tracked separately in
  `raidenyn/agentic-development-skills` issue #194
  (https://github.com/raidenyn/agentic-development-skills/issues/194, added to
  project #6) and is pending another session. **Drift (2026-12-16):** this patch
  no longer applies to the current live consumer `f6e6575…`; `git apply --check`
  fails on four files: `openspec/specs/task-run-thread/spec.md`,
  `skills/task-run/SKILL.md`, `skills/task-run/references/care-github.md` and
  `skills/task-run/references/workflow-run.md`. It must be rebased and retested on
  `f6e6575…`; issue #195 tracks that rebase/retest. The evidence below applies to
  `ab476ab` only.
- Disposable fork revisions: baseline `main` at
  `92b4d037c966686cc50d5f4e848c9d4f7cf3846c` (published fork main; the live
  consumer's older stamp base is `80a310b…`) and test `main` at
  `22caf4f648fad54e906ddb592140009a7f568439` (candidate schema tree digest
  `418e30dd…`; never pushed; A5 review N1 evidence source). GitHub clone URLs were mapped to these local
  repositories only inside disposable test environments.

## Cutover draft gate (I1)

**Owner merge-first override (2026-12-16):** the owner directed this Superspec
restructuring to merge first and the consumer repository bridge work to follow
afterwards (issues #194/#195). The original draft gate below is therefore
superseded for this PR: it may ready and merge once `authoring-check` passes,
while the consumer publication/C17 gate remains a follow-up and is not claimed as
resolved here. The original gate text is retained for the historical record:

The cutover PR **must be opened as a draft and kept a draft**: do not run
`gh pr ready`, do not arm auto-merge and do not merge until **both** of these
owner gates hold:

1. the external `raidenyn/agentic-development-skills` bridge patch, including the
   C17 option 1 child-role marker mapping tracked in issue #194, is released and
   merged; and
2. ~~the repository administrator confirms that `authoring-check` is required on
   the integration branch by the active ruleset or branch protection~~ — **confirmed 2026-12-16**: active ruleset `main` (id `29661843`) on `raidenyn/superspec` requires status check `authoring-check` on the default branch (`strict_required_status_checks_policy: true`), with pull-request and linear-history rules.

Recorded in `brainstorm.md` under “Decided without you”. PR-body wording to use:

> Draft gate: open this pull request as a draft and do not ready, auto-merge or
> merge it until the external `raidenyn/agentic-development-skills` bridge release
> is merged (including the C17 option 1 child-role marker mapping tracked in issue
> #194). `authoring-check` is confirmed required on the integration branch by the
> active ruleset `main` (id `29661843`).

## Consumer bridge patch (proposed external change; release is an owner gate)

The patch changes the consumer's skills, coordinated tests and specs so they
support both the baseline layout and the new entry points:

- `skills/task-run/SKILL.md`, `references/item-run.md`, `references/workflow-run.md`,
  `references/care-github.md`: cite `entrypoints/reviewer-selection.md`,
  `entrypoints/ship-resume.md` and `entrypoints/head-review.md` when present, with
  baselines `rules/review.md` / `schema.yaml` fallback; care-github uses operation
  names instead of finalize step numbers and preserves routing order.
- `skills/rfc-breakdown/SKILL.md`, `skills/milestone-breakdown/SKILL.md`: cite
  `entrypoints/breakdown-review.md` and the procedures it links, with the baseline
  `rules/review.md` fallback (not claiming the entry owns all decisions).
- `skills/superspec-setup/SKILL.md`: widens the Superpowers-name check to the
  recursive `grep -rohE 'superpowers:[a-z0-9-]+' openspec/schemas/superspec`;
  updates the reminder pointer to `entrypoints/ship-resume.md` when present with
  fallback to `finalize` in `schema.yaml`. Stamp, copy, update and migrate scripts
  are unchanged; `references/migrate.md` changes one reminder pointer sentence.
- `skills/superspec-setup/references/superspec-reminder.md` and
  `.agents/hooked-rules/superspec-reminder.md`: same ship-resume fallback pointer.
- `.agents/hooked-rules/repo-superspec-finalize.md`: corrects C7 so that when
  every task is ticked and `openspec instructions apply` omits the `apply:`
  block, the agent reads the top-level `apply:` instruction in
  `openspec/schemas/superspec/schema.yaml`.
- `openspec/specs/task-run-thread/spec.md` and
  `openspec/specs/unattended-run-setup/spec.md`: update consumer pinned wording
  to the stable entry points and the procedures/rules they link, with baseline
  fallback (fixing the earlier false claim that `breakdown-review.md` alone
  owned every review decision). The updated-copy scenario states that the entry
  points and the procedures and rules they link have the fork's Review rule,
  that `schema.yaml`'s plan and apply instructions link the fork's Review guard
  (`procedures/guard.md`), and that `schema.yaml`'s finalize instruction names
  the head review; no entry point is claimed to reach `procedures/guard.md`.
- `tests/integrations/project-conductor/restart-recovery.test.mts` and
  `tests/integrations/task-run/care-auto-merge.test.mts`: follow care-github's
  operation names.

**Evidence at `ab476ab` + bridge patch (disposable clone):**

- `pnpm run check` in `/tmp/opencode/cutover-consumer-bridge`: exit 0.
  `build:check`, `typecheck`, `lint`, `contract:check` passed; unit/package
  suites passed (497, 478, 453, 518, 424, 557) and integration tests passed
  **1413/1413**, 0 failures.
- `node scripts/skills.mts validate`: 14 skills, 0 errors, 1 pre-existing warning
  (`harness-audit/SKILL.md` 509 lines).
- `openspec validate --all --json`: exit 0 (34 items, all valid).

The patch is **not released or merged** in `raidenyn/agentic-development-skills`.
That external release and merge is an owner/PR gate before the schema is
published to consumers; no claim is made that the external bridge was released.
The C17 option 1 marker mapping is **not** in this local bridge patch: consumer
bridge implementation is tracked in `raidenyn/agentic-development-skills` issue
#194 (added to project #6) in another session, and C17 stays unresolved/blocked
until that issue is released. The external repo was not modified.

## Consumer contract evidence (C1–C17)

Every consumer is continued-compatible or has a locally tested bridge replacement
in the patch above, except **C17**: PR17 removes the emitted CLI reviewer recipes
that the consumer classifier recognized, so C17 has no continued-compatibility
claim and needs an owner-approved consumer replacement or retirement. No
owner-approved retirement was available at this commit. Because the external
bridge is not yet released, every replacement is local evidence plus an owner/PR
gate.

| Consumer | Tested revision / observed behavior | Disposition |
|---|---|---|
| C1 setup folder and stamp | Actual setup flow blocks from bridge `SKILL.md` ran in fresh disposable consumers against published baseline main (`92b4d03`, commit `e2f620d`, folder digest with stamp `318aecde…`) and candidate (`22caf4f`, commit `72aab0e`, digest with stamp `c42321dd…`): both copied `openspec/schemas/superspec/` whole and wrote `source`, `ref`, `commit`, `installed` correctly (`92b4d03` / `22caf4f`, `2026-12-16`). | Continued compatibility; bridge keeps folder/stamp contract. |
| C2 setup name check | Widened recursive loop checked 8 names on baseline and 7 on candidate; baseline also checks `requesting-code-review` visible in its human docs. On candidate, removing fake `test-driven-development` made the widened loop print `not on disk: superpowers:test-driven-development`; old `schema.yaml` + `templates/*` glob saw only 4 names and printed none. | Bridge replacement tested locally (widened check); owner release gate. |
| C3 setup checks and commit | Both setup runs printed `openspec schemas` including `superspec`, `openspec validate --all` exit 0, and step 8 committed the added files through the skill's baseline-path pathspec commit. | Continued compatibility. |
| C4 stamped update | Actual update blocks from bridge `references/update.md` ran against local candidate fork (base `92b4d03` published main, `theirs` `22caf4f`): `merge` exit 0 with 78 `from-fork`, 4 `unchanged`, 1 `from-ours` (`templates/design.md`), 1 `conflict` (`schema.yaml`); `apply` refused with `stop: conflict markers are left in the result`; after owner resolution retired all three hunks of the consumer-local required-check edit, `apply`, checks (`openspec schema validate superspec` exit 0, widened name loop 0 findings, `openspec validate --all` exit 0, 34 passed / 0 failed), report and commit all exited 0. Commit `9a746fee` (`chore: update the Superspec schema to 22caf4f`) rewrote stamp `commit` to `22caf4f648fad54e906ddb592140009a7f568439` and `installed` to `2026-12-16`, kept `source`/`ref`, preserved the local design-template edit, and recorded the owner answer for the conflict; the fork's `procedures/monitor.md` and `monitor-fixes.md` carry the required-only gate, failed-required-check fix and non-required report. Report: [cutover/consumer-update-report.md](cutover/consumer-update-report.md); full log: [cutover/consumer-update-rollback.txt](cutover/consumer-update-rollback.txt). | Bridge tested with three-way update, local edit, owner clash resolution, deletions/additions, stamp and report; D23 consumer-local edit fully retired (all three hunks). |
| C5 migrate | The bridge changes one reminder pointer sentence in `skills/superspec-setup/references/migrate.md`; migrate scripts and replacement logic are unchanged, and the new file set is handled by that replacement/report path. Consumer migrate integration tests pass in the full suite above. | Continued compatibility by unchanged migration behavior; bridge pointer text tested by suite. |
| C6 finalize pointer / reminder | Bridge reminder template, `.agents/hooked-rules` copy and non-handler `AGENTS.md` line point to `entrypoints/ship-resume.md` when present, else `finalize` in `schema.yaml`. Route check on baseline and candidate (`cutover/route-check-baseline.txt`, `cutover/route-check-new.txt`) verified the actual fallback files (`rules/review.md`, `schema.yaml` finalize, `schema.yaml` top-level `apply`) and entry points. | Bridge replacement tested; baseline continued compatibility. |
| C7 post-tick pointer | Baseline `92b4d03` has no lifecycle action; candidate root `openspec/config.yaml` registers the `change.apply.completed` action+trigger pointing to `entrypoints/apply-completed.md`, whose entry starts with the question boundary/stop check, scopes the outstanding whole-branch review guard to the first receipt with the after-cap and verify-loop exceptions, and is idempotent by state check on re-entry (FAIL continues convergence without whole-branch re-review). The tasks template carries a plain-text repository-root fallback naming the lifecycle target and `artifacts[id=apply].instruction` and `apply:` in `schema.yaml`, readable active/archived. Disposable setup repos without the consumer lifecycle block still get no `apply:` block, so the fallback remains authoritative. `superspec-setup`/bridge must write the lifecycle action+trigger, tracked in issue #195. The bridge-patched `repo-superspec-finalize.md` keeps the top-level `apply:` fallback. | **D32 resolved by A5 option 2 (lifecycle primary + plain-text fallback); consumer bridge lifecycle block tracked in issue #195** |
| C8 stop predicate | Candidate templates retain `**Iteration**` (`apply.md`), `**Checked tree**`, `**Iteration**`, and the overall decision glyph lines `✅ PASS`, `⚠️ PASS WITH WARNINGS`, `❌ FAIL` (`verify.md`), and `finalize.md` remains the receipt; consumer stops/hooked-rules tests passed in the full suite. | Continued compatibility. |
| C9 head review gate | Candidate retains `<!-- superspec:orientation -->` markers, the `Head review:`/`Head review stopped:` grammar, finalize step 9 as the head review, and the step-9 recovery sentence is still accurate; consumer head-review and delivery tests passed. P8 consumer code/spec change is not needed, so the recovery sentence remains compatible. | Continued compatibility. |
| C10 task-run skill | Patched `task-run/SKILL.md` cites reviewer-selection and ship-resume entries with baseline fallbacks and changes no precedence/routing rule. Disposable route check passed on both layouts; task-run/restart-recovery/delivery consumer tests passed. | Bridge replacement tested locally; owner release gate. |
| C11 care-github routing | Patched `care-github.md` uses operation names (`monitoring`, `head-review`, `ready`, `auto-merge`, `ship-resume`) and no longer cites finalize step 9/10/11; routing order, guard and hand-off checks preserved. Consumer care-auto-merge and restart-recovery tests passed after coordinated assertion updates. | Bridge replacement tested locally; owner release gate. |
| C12 breakdown skills | Patched `rfc-breakdown` and `milestone-breakdown` cite `entrypoints/breakdown-review.md` and the procedures it links with `rules/review.md` fallback; `Review rounds` and critical/high/low class behavior unchanged. Consumer tests passed; route check passed on both layouts. | Bridge replacement tested locally; owner release gate. |
| C13 project-conductor | Candidate rules keep reading the owner's `Use <cell> for review.` sentence and the run mark cell (PR17 changes only the tool/model form and trust); conductor tests and `contract:check` passed. No schema field change. | Continued compatibility. |
| C14 conductor settings | Candidate `rules/reviewer.md` keeps `reviewRounds` else 5 and task-review caps; consumer conductor settings tests passed. | Continued compatibility. |
| C15 item-run / close-run | Patched `item-run.md` cites reviewer-selection entry with fallback and keeps the "schema's steps" sentence; patched `workflow-run.md` cites ship-resume entry with fallback; `close-run.md` unchanged. Consumer task-run tests passed. | Bridge replacement for references; owner release gate. |
| C16 run mark and reviewer precedence | Candidate `rules/reviewer.md` keeps owner instruction > run mark cell (`<git dir>/agent-harness/conductor-run.json`, `reviewModel`) > separate child on session model, and cap `reviewRounds` else 5. `rules/reviewer.md` names both fields; routing and consumer tests passed. | Continued compatibility. |
| C17 host recipe / child classification | PR17 removes every emitted CLI reviewer recipe and restriction/containment text (`cutover/consumer-c17.txt`: 79 schema files checked, 0 obsolete CLI/restriction hits, `mapping-trial.md` absent). The candidate now emits the option 1 exact child-role markers (`references/child-role.md`): `child_role_marker_reference_present=true`, all three exact marker strings present once, `child_role_markers_present=true`, `all_three_marker_strings_owned_once=true`. The unchanged consumer classifier still sees generic in-session subagent calls as `writer` (`consumer_in_session_claude_general=writer`, no type=`writer`, OpenCode general=`writer`), and all three markers on both hosts also classify as `writer` (`consumer_marked_claude` and `consumer_marked_opencode`: `reviewer-docs`, `reviewer-implementation` and `writer` all `writer`); legacy CLI rules still classify the removed CLI commands as `review` (`legacy_cli_claude_plan=review`, `legacy_cli_opencode_readonly=review`). The same writer classification is observed against published main `92b4d03` (`cutover/consumer-c17-main.txt`: no markers there, same writer fields): a consumer updating today to main already meets C17 without this cutover. Owner chose **option 1 explicit marker replacement**; consumer bridge implementation is tracked in `raidenyn/agentic-development-skills` issue #194 (added to project #6), pending another session. C17 is **unresolved/blocked**, not fixed, until #194 is released. | **Owner decision option 1 recorded; issue #194 release required**; task 4.3 was then unticked (completed under the 2026-12-16 merge-first override) and consumer schema publication stays blocked. |

## Consumer setup and stamped-update rehearsal details

Commands ran in disposable copies; scripts and outputs are committed under
`proof/cutover/`: `run-consumer-setup.sh`, `run-consumer-update-rollback.sh`,
`check-bridge-routes.mjs`, `check-c17.mjs`, `consumer-setup-evidence.txt`,
`consumer-update-rollback.txt`, `route-check-{baseline,new}.txt`,
`consumer-c17.txt`, `consumer-c17-main.txt`.

Baseline tests use published fork main `92b4d03` (the merge of PR17), not the
live consumer's older stamp base `80a310b`; the live external checkout was
already at `f6e6575…` (externally fast-forwarded at 07:22 UTC on 2026-12-16,
before source `67480a3` at 07:58 UTC) when these D23 rehearsals ran, which cloned
the earlier `ab476ab` revision with its `80a310b` stamp. The bridge patch is unchanged by the
child-role marker option; consumer marker mapping is pending issue #194 in
another session. D23's update rehearsal retires all three hunks of the
consumer's local required-check edit because `procedures/monitor.md` and
`monitor-fixes.md` now own the required-checks-only gate, the failed-required-check
fix and the non-required report; `raidenyn/agentic-development-skills` issue #195
should remove/reconcile that consumer copy and rebase/retest the drifted bridge
patch on `f6e6575…` (external repo not modified).

- **Fresh setup, published baseline schema (bridge skills):** local fork
  `main` = `92b4d03`. Result commit `e2f620d`; stamp
  `commit: 92b4d037c966686cc50d5f4e848c9d4f7cf3846c`, `installed: 2026-12-16`;
  folder digest with stamp
  `318aecded71b0f6bfecaecea7e24911090b8fa2b1d9c9f94dda0debb64cf2c9a`;
  no `entrypoints/`, four baseline `rules/` files; step 5 checked 8 names; step 8
  `openspec schemas` listed `superspec`, `validate --all` exit 0.
- **Fresh setup, candidate schema (bridge skills):** local fork `main` = `22caf4f`.
  Result commit `72aab0e`; stamp
  `commit: 22caf4f648fad54e906ddb592140009a7f568439`, `installed: 2026-12-16`;
  folder digest with stamp
  `c42321dd3cab1470e36b9a39570ed7c52181f0a8ab835a9bc51d47d0ac1d8686`;
  five `entrypoints/` and four `rules/`; step 5 checked 7 names; `openspec schemas`
  listed `superspec`, `validate --all` exit 0.
- **Route checks:** `node proof/cutover/check-bridge-routes.mjs` on the baseline
  setup returned `layout=baseline-rules entrypoints=false` and verified actual
  fallback files `rules/review.md`, `schema.yaml` finalize and `schema.yaml`
  top-level `apply`, `routes-ok`; on the candidate setup returned
  `layout=new-entrypoints entrypoints=true` with all entries present,
  `routes-ok`.
- **Stamped update with local edits and clash:** disposable base consumer
  `/tmp/opencode/cutover-consumer-main-r2` (clone of `ab476ab` at `f0b03c3f`,
  schema replaced with published main `92b4d03` plus the consumer's local policy
  edit; test-only fixture). The update work clone
  `/tmp/opencode/cutover-consumer-release-a5n` committed the current bridge
  patch as `a5e82091` and a nonconflicting local edit in
  `openspec/schemas/superspec/templates/design.md` as `97632ccd`. Running the
  actual `update.md` blocks with `GIT_CONFIG_GLOBAL` mapping to the local
  candidate fork:
  - prepare: `base: 92b4d03…`, `theirs: 22caf4f…`, `work:
    .git/superspec-update`, `report: openspec/superspec-updates/2026-12-16-22caf4f.md`.
  - merge: exit 0; 78 `from-fork`, 4 `unchanged`, 1 `from-ours`
    (`templates/design.md`), 1 `conflict` (`schema.yaml`).
  - apply before owner resolution: exit 1, `stop: conflict markers are left in the
    result`.
  - owner resolution in the disposable copy: took the fork's `schema.yaml` and
    retired all three hunks of the consumer's local required-check edit because
    the fork's `procedures/monitor.md` and `monitor-fixes.md` now own the
    required-checks-only gate, the failed-required-check fix and the non-required
    report (`schema-from-fork=1`, `monitor-from-fork=1`,
    `monitor-fixes-from-fork=1`, `fork-required-gate=1`, `fork-required-fix=1`,
    `fork-nonrequired-report=1`, no local reapply leftover). `apply` exit 0;
    checks passed; report written and committed (`9a746fee`); stamp
    `commit`/`installed` updated with `source`/`ref` kept; `templates/design.md`
    local edit preserved; owner answer recorded in the report. (Test-only owner
    answer; D23 adopted globally and no other consumer policy was adopted into
    the schema.)
- **Rollback order:** first `git revert --no-edit 9a746fee` restored the schema and
  stamp (`871b3934`): stamp returned to `92b4d03…`, `installed: 2026-12-16`;
  entry points absent and `rules/review.md` present; bridge skills remained valid
  through fallbacks; `openspec validate --all` passed 34/34. Then
  `git revert --no-edit a5e82091` restored the consumer skills (`f0a8e3c1`);
  `git diff --stat f0b03c3f HEAD` showed only the local
  `templates/design.md` edit. A new change `post-rollback-check` resolved the
  original instructions: finalize instruction SHA-256 `9bd1d3ed…` length 26,893,
  matching the baseline instruction from B1+S0 (`cutover-check`) and differing
  from the candidate B1+S1 finalize instruction. After removing the test change,
  `openspec validate --all` passed 34/34.
- **C17 checks:** candidate `consumer-c17.txt` shows the marker reference present,
  all three exact marker strings in `references/child-role.md` only, and unchanged
  consumer classifier fields (`writer`, legacy CLI `review`), including all three
  marked prompts on both Claude Code and OpenCode classifying as `writer`
  (`consumer_marked_claude`, `consumer_marked_opencode`); published main
  `consumer-c17-main.txt` shows no marker reference and the same writer fields.
  `c17_status=unresolved`, `consumer_marker_mapping` pending issue #194; no fixed
  claim is made.
- **Never upgraded a live consumer:** all of the above ran in `/tmp/opencode`
  disposable copies cloned at the earlier `ab476ab` revision; the live checkout
  was already at `f6e6575…` (externally fast-forwarded at 07:22 UTC on 2026-12-16,
  before source `67480a3` at 07:58 UTC) and was not touched. The old baseline run
  used `80a310b` only as the live consumer's
  stamp base; the baseline fixture here uses published main `92b4d03`.

## Self-hosting rehearsal (scripted simulation; after schema replacement)

Script: [cutover/selfhost-rehearsal.sh](cutover/selfhost-rehearsal.sh) — now
parameterized with explicit arguments (source repo, candidate stage, bridge
checkout, bridge patch, rehearsal repo, evidence dir, expected source revision,
expected candidate digest, expected bridge digest), and its verify report reads
the test count from the `pnpm check` log instead of hardcoding it. The source
commit used here already contained the replaced schema, so the rehearsal runs
after schema replacement. Summary:
[cutover/selfhost-evidence.txt](cutover/selfhost-evidence.txt).

**This rehearsal is a scripted simulation, not a fresh agent session and not a
host loading bridge skills.** `method=scripted-simulation`,
`fresh-agent-session=no`; the reviewer is a mock `in-session-subagent` script
using the PR17 model form (`--host opencode --model openai/gpt-6.2-sol#high
--effort high`) and `gh` is a mock; bridge skills were copied locally into the
disposable copy's `skills/` and `.agents/hooked-rules/` and were not loaded by an
agent host. The open owner gap is recorded below and in `decisions.md`/
`review.md`/`trial.md`. The script stops on any mismatch of source revision,
candidate digest, bridge patch digest or copied bridge skills/hook rules before
and after each phase, retry and re-entry; a mismatch exits nonzero.

- **Frozen revision/digests:** source `22caf4f…`, candidate
  `418e30ddd8815cdf3d89be18b1e7177da730e42e93c944b62736f8966972cca8`, bridge
  patch `c23d965a3b722712ce31df8e436647c495b67fc9539cd4d5f32d77593437ff6a`.
  Rehearsal copy: main base `22caf4f…`, overlay head
  `d412559d503353aab0f1fdd4da13b8e83df08546`, on branch
  `change/restructure-superspec-authoring`; baseline planning records present
  with Task 4.3 ticked in the copy (the live checkout keeps 4.3 unticked pending
  the C17 issue #194 bridge release).
- **Lifecycle hook:** `openspec lifecycle actions --at change.apply.completed --json`
  returned the `superspec-apply-completed` action in `auto` mode pointing to
  `openspec/schemas/superspec/entrypoints/apply-completed.md`; after the last task
  `openspec instructions apply --change restructure-superspec-authoring --json`
  returned `state: all_done` with `lifecycle.completed` naming that action. The
  summary records `lifecycle-action superspec-apply-completed auto` and
  `lifecycle-completed superspec-apply-completed auto`.
- **Whole-branch review:** scripted mock subagent call attempt 1 failed
  (`exit 1`, recorded reason `error: Model unavailable: rehearsal tool failure`);
  retry attempt 2 returned `Verdict: 0 critical, 0 high, 0 low`; ledger line
  `Final: round 1/5, head d412559…, 0 critical, 0 high, 0 low`.
- **Receipt and verify:** wrote `apply.md` (iteration 1, range
  `22caf4f..d412559`, 15/15 tasks) at commit `6a39e516…`; computed checked tree
  `1499c5521879ca4336d367f71aebda261b65b95e`; ran `openspec validate --all
  --json` (all valid) and `pnpm check` (exit 0, 246 tests read from the log and
  static check), recomputed the same checked tree, wrote `verify.md` PASS,
  committed at `1ed0d4bc…`; finalize Gate recheck passed with the same checked
  tree.
- **Finalize and safe re-entry (scripted checks):** one-checkout finalize receipt
  committed; real `openspec archive restructure-superspec-authoring --yes --json`
  archived to
  `openspec/changes/archive/2026-12-16-restructure-superspec-authoring` and synced
  specs (commit `8dfc2801…`); mock draft PR created at
  `https://github.com/rehearsal/superspec/pull/1` and receipt updated in archived
  `finalize.md` (commit `f0b038efa7d8ad601e00bb441dae999ff7c2e424`). The
  scripted re-entry check reported:
  `checkout=/tmp/opencode/selfhost-rehearsal-a5n; archived=openspec/changes/archive/2026-12-16-restructure-superspec-authoring; step6_reached=yes; step7_done=yes; next=step 8 Monitor draft`.
  Monitoring passed the ready gate from mock `gh` (ruleset and classic
  protection both returned no required checks, so no `gh pr checks` call was
  made); the mock head-review tool
  returned `Verdict: 0 critical, 0 high, 0 low` and wrote
  `Head review: 1 rounds, reviewer rehearsal-model, clean, head f0b038efa7d8ad601e00bb441dae999ff7c2e424`
  in the PR orientation section between the markers and before `## Decided
  without you`. Scripted re-entry stopped before step 10 Ready; the mock `gh` log
  had no `gh pr ready` and no `gh pr merge` call. A second scripted re-entry
  reported `step9_done=yes; next=step 10 Ready; stop=before Ready` with the same
  candidate/bridge digests, clean worktree and no ready/merge calls.
- **Resume location recorded by the scripted check:** archived change folder
  `openspec/changes/archive/2026-12-16-restructure-superspec-authoring/`,
  archived `finalize.md` final state `pr-open`, step 9 head review recorded, next
  unfinished step step 10 Ready (not run).
- **Owner waiver (I2, 2026-12-16):** no fresh-agent session with host-loaded bridge
  skills exercised this candidate; Trials 1–5 predate PR17 and the child-role
  marker contract. The owner explicitly accepted the static tests and scripted
  self-hosting rehearsal as evidence for the PR17/marker review-mechanism gap
  only; D10 moved-head has **static tests only**, and this scripted rehearsal
  never moves the PR head. This waiver does not resolve C17 or replace the
  external bridge release (#194/#195), does not tick task 4.3, and does not
  impose a mid-task upgrade gate on consumers.

## Real checkout post-switch resume point (I5)

- This checkout (`docs/review-skill-format`) is at source commit
  `22caf4f648fad54e906ddb592140009a7f568439` plus the Task 15 evidence commit;
  the generated schema matches tested candidate `418e30dd…` (79 files), built by
  `pnpm build` (`Wrote 86 files`: 79 schema + 7 docs), and the activation files
  (`.pre-commit-config.yaml`, `.github/workflows/authoring.yml`, `AGENTS.md`) and
  root `README.md` are active. The 2026-12-16 owner instruction removed
  historical `docs/superpowers/` and `docs/assets/` with the obsolete pages and
  stubs; `docs/` contains only current generated documentation trees, and the
  root `README.md` is outside `docs/`.
- **Post-switch resume point (updated 2026-12-16):** owner directed this Superspec
  restructuring to merge first and the consumer repository bridge follow-up to
  land afterwards (`raidenyn/agentic-development-skills` issues #194/#195). Task
  4.3 is complete; the authoring change proceeds through its `apply.md` receipt,
  `verify.md`, `finalize.md`, archive and PR merge. The C17 marker mapping and
  bridge release remain tracked in #194/#195 and do not block this repository's
  PR; no C17-fixed claim is made for the consumer until #194 releases.
- **Bridge skill loading for those phases:** the host-installed skills for the
  phases after whole-branch review are currently **unpatched**. On this host
  `~/.claude/skills/task-run` symlinks to `~/.agents/skills/task-run/SKILL.md`,
  which still cites `openspec/schemas/superspec/rules/review.md` (removed by this
  candidate); `~/.agents/skills/{milestone-breakdown,rfc-breakdown,superspec-setup}`
  and `~/.claude/skills/superspec-setup` (symlink to the external repository) are
  likewise pre-bridge copies. Patched bridge skills load from the consumer host's
  skill directories — on this host `~/.agents/skills/<skill>` (with
  `~/.claude/skills/<skill>` symlinks/copies for Claude Code) — plus the
  repository's `.agents/hooked-rules/` hook rules. The owner must either install
  the released patched bridge from `raidenyn/agentic-development-skills` into
  those host skill directories and reload the host session before those phases,
  or explicitly waive bridge-skill loading for those phases. **Owner merge-first
  override 2026-12-16:** bridge-skill loading is waived for completing this
  Superspec change's own apply/verify/finalize and PR merge; consumer phases
  still require the released bridge. Consumer marker mapping is tracked in issue
  #194 (pending another session) and is not in the current host bridge. This
  checkout contains no consumer skill tree and does not load the patch; the
  scripted rehearsal copied bridge skills locally and did not test host loading.
  Until the bridge is installed, consumer phases would follow stale paths to the
  deleted `rules/review.md`.
- **Digest check and mismatch handling:** `pnpm build` must reproduce schema
  digest `418e30ddd8815cdf3d89be18b1e7177da730e42e93c944b62736f8966972cca8` and
  generated-docs digest
  `c72bfa86f497a6075dab7f714667d80d68a6c101d23dd78560af0cca41c6db89`; the
  source revision must be
  `22caf4f648fad54e906ddb592140009a7f568439`; the bridge patch digest must be
  `c23d965a3b722712ce31df8e436647c495b67fc9539cd4d5f32d77593437ff6a`. If a
  source/schema/docs/bridge digest differs from these recorded values, stop: do
  not proceed to consumer publication or merge; rebuild from the recorded source
  or restore the matching candidate/bridge and record the new digest. The
  rehearsal script enforces the source, candidate and bridge pins before and
  after every phase, retry and re-entry.

## Local activation, build and verification

- Activated `proof/integration/.pre-commit-config.yaml`,
  `.github/workflows/authoring.yml` and `AGENTS.md` remain byte-identical to the
  staged drafts; root `README.md` is the moved staged draft (378 words, 39
  lines); the obsolete pages and stubs are removed; `docs/superpowers/` and
  `docs/assets/` are removed; `docs/` contains only current generated docs.
- `pnpm build` after the D10 moved-head rule, D19 docs wording, D23
  required-check gate/monitor fixes, the tutorial `failing required checks`
  wording fix, D30 setup-scope docs, A5 lifecycle/fallback, D25 historical docs removal and A5 review fixes (including N1/L2/N3):
  `Wrote 86 files` (79 schema + 7 docs); removed
  `openspec/schemas/superspec/references/mapping-trial.md` (obsolete CLI trial);
  added `openspec/schemas/superspec/references/child-role.md`,
  `openspec/schemas/superspec/procedures/moved-head.md` and
  `openspec/schemas/superspec/entrypoints/apply-completed.md`; schema digest
  `418e30dd…`; generated schema+docs digest `c72bfa86…`; a repeated build left
  generated paths clean (no stale/orphan output).
- `pnpm check`: exit 0 (typecheck, 246/246 tests, static check, budgets and
  copy-only validation).
- `pnpm test`: exit 0, 246/246 tests.
- `openspec validate --all --json`: exit 0; 7 items valid, 0 failed; 32 warnings
  (apply-reviews 4, artifact-and-head-review 13, change 2, review-mode-selection 7,
  shared-schema-rules 3, verify-receipt 3; warnings only, no errors). `openspec validate restructure-superspec-authoring`
  (non-strict) exit 0 valid; `--strict` exits 1 only for two long-requirement
  warnings on the reconciled MODIFIED blocks (Failed apply reviews / Reviewer
  and round cap), with **no OpenSpec errors and no archive refusal**. A
  disposable `openspec archive restructure-superspec-authoring --yes --json`
  against a copy of `openspec/` succeeded (`specsUpdated: true`, 12 added, 20
  modified, 0 removed) and the archived specs validated (8/8 valid).
- `git diff --check`: exit 0.

## Owner gates before consumer publication and merge

- **Cutover draft gate (I1) — superseded for merge order by owner override
  2026-12-16:** the owner directed merging this Superspec restructuring first,
  with consumer bridge/C17 work in #194/#195 afterwards. The draft gate no longer
  blocks ready/merge after `authoring-check` passes; the consumer publication gate
  below remains open and unclaimed for consumer release. `authoring-check` branch
  protection is confirmed (active ruleset `main`, id `29661843`, strict required
  check).
- **C17 owner decision (option 1) and issue #194:** the owner chose explicit
  child-role markers: Superspec emits the exact markers from
  `references/child-role.md` for review children and the writable post-cap fixer
  (planning/batched/catch-up/breakdown `reviewer-docs`; apply task/whole-branch
  and head `reviewer-implementation`; writable post-cap fixer `writer`; check
  round inherits its review's role; failed child keeps its marker on retry and
  fallback; only first non-whitespace line counts, quoted material later ignored,
  implementers and other child prompts unmarked). The consumer bridge implementation
  is tracked in `raidenyn/agentic-development-skills` issue #194
  (https://github.com/raidenyn/agentic-development-skills/issues/194, added to
  project #6) in another session and was **not** modified here. The unchanged
  consumer classifier still classifies in-session calls as `writer`; **C17 remains
  unresolved/blocked until issue #194 is released**, task 4.3 is complete under
  the owner's merge-first override, and no C17-fixed claim is made.
- **External skills bridge:** bridge patch (digest `c23d965a…`) is locally tested
  but **not released or merged** in `raidenyn/agentic-development-skills`;
  owner/PR must release it with the issue #194 marker mapping and resolve C17
  before consumer schema publication. Publishing this candidate is blocked while
  the unchanged consumer classifier sees the marker-bearing in-session calls as
  `writer`.
- **C17 is already live on published main via PR17:** `cutover/consumer-c17-main.txt`
  shows the same in-session-call classification (`writer`, never `review`) against
  published main `92b4d03` (which has no markers); a consumer updating today to
  main meets C17 without this cutover. The owner decision is shared with PR17 and
  still blocks publishing this candidate until #194 releases.
- **Branch protection — confirmed:** `.github/workflows/authoring.yml` defines job id/name `authoring-check`. On 2026-12-16 the active ruleset `main` (id `29661843`) was confirmed to require status check `authoring-check` on the default branch (`strict_required_status_checks_policy: true`), with pull-request and linear-history rules. No push/PR was made.
- **Fresh-agent validation waiver (2026-12-16):** Trials 1–5 predate PR17 and the
  child-role marker contract; the self-hosting rehearsal is a scripted
  simulation. The owner accepted static tests and the scripted rehearsal as
  evidence for this gap. The waiver covers **only** the PR17/child-role-marker
  gap, not D10 moved-head runtime; the scripted rehearsal never moves the PR head.
  The external bridge release (#194/#195) remains a gate.
- **D10 owner decision (2026-12-16, static tests only):** owner approved the
  moved-head rule in `src/shipping/procedures/moved-head.md` (conditionally linked
  from head review and both cleared-stop paths). The reviewed head is local HEAD
  after review-owned fix/listing commits and before tests/push; for a cleared stop
  `<reviewed>` is the commit carrying `check round: clean` and its listings,
  derived on resume with `git log --reverse --format=%H -S'check round: clean' <stopped sha>..HEAD -- <archived brainstorm> | head -1`
  (inline marks included, even after later edits) and never current HEAD (other
  cleared paths use local HEAD after their own commits). Automatic clean merge(s) without
  conflict resolution or manual edits — including a base merge or push-retry
  pull-merge bringing remote commits; evidence empty
  `git rev-list --first-parent --no-merges <reviewed>..<PR head>` and empty
  `git show --format= --remerge-diff <merge>` per first-parent merge, no manual
  edit — need no new review and record the current PR head. Conflict
  resolution, monitoring code/comment/check fixes, other non-merge or unexpected
  changes require a new head review after syncing to the PR head and confirming
  `git rev-parse HEAD` equals `gh pr view <n> --json headRefOid`, with fresh
  rounds/outcome/model/head; prior rounds do not carry over. D10 is no longer
  pending. D10 has static test evidence only (including real git regression tests
  for clean base/pull merges, manual-edit/conflict merges, fix commits and
  inline saved-mark lookup): the scripted self-hosting
  rehearsal never moves the PR head, and the owner waiver covers only the
  PR17/marker gap, not D10 runtime. Head-review entry restores the caller sentence
  within budget (496 rendered/1494 unit).
- **D19 owner decision (2026-12-16):** owner approved OpenSpec CLI 2.3+
  compatibility (tested with 2.3.0; compatible with 2.3+) and Superpowers 7.0.2.
  The README and installation guide state OpenSpec CLI 2.3.0 or newer (2.3.0
  tested; compatible with 2.3+), and CI pins 2.3.0; the
  consumer `superspec-setup` 2.2.0 wording update is tracked in
  `raidenyn/agentic-development-skills` issue #195 and not modified here. D19 is
  no longer pending.
- **D23 owner decision (2026-12-16):** owner adopted the consumer required-checks-only
  Ready gate globally in `src/shipping/procedures/monitor.md` (no conflict, no
  unaddressed write-access comment; every required base check reported for the PR
  head from rulesets and classic protection together; none required means no check
  gates and none is read; otherwise `gh pr checks <n> --required`, 0 green, 8
  pending, 1 failing, non-required checks not waited). Monitoring fixes only
  failed required checks; a failed non-required check goes in the report, not
  fixed (no fix commit), while conflict and unaddressed-comment behavior stays
  unchanged. All three hunks of the consumer-local edit are retired;
  `raidenyn/agentic-development-skills` issue #195 should remove/reconcile it and
  rebase/retest the bridge patch on the current `f6e6575…` checkout; the external
  repo was not modified. D23 is no longer pending.
- **D28 owner decision (2026-12-16):** owner approved D28 setup availability.
  The published `superspec-setup` skill is the supported install/update path;
  README and the installation guide already direct installation there and keep no
  stale "planned" statement or manual fallback. No runtime or doc behavior change
  was needed; D28 is no longer pending.
- **D29 owner decision (2026-12-16):** owner approved D29 unstamped manual copy.
  The staged README and installation guide already state `.superspec-source.yaml`
  is required, that a stamp-less manual copy is unsupported, and that it must use
  the skill's migrate flow. No runtime or doc behavior change was needed; D29 is
  no longer pending.
- **D30 owner decision (2026-12-16):** owner approved D30 project scope and
  machine-wide setup. Setup supports project scope (`--scope project`,
  recommended as self-contained and reproducible) or machine-wide skill
  installation (allowed); README and installation guide state this and the commit
  line says `openspec/` and any project-scoped skill folders. The consumer
  `superspec-setup` skill must stop requiring `--scope project`/stopping on
  machine-wide skill placement, tracked in `raidenyn/agentic-development-skills`
  issue #195 (external repo not modified). No fork runtime behavior changed; D30
  is no longer pending.
- **A5 owner decision (2026-12-16, option 2):** owner approved the OpenSpec
  `change.apply.completed` lifecycle action and trigger in `openspec/config.yaml`
  as the primary post-tick handoff to `entrypoints/apply-completed.md`, with a
  plain-text repository-root `tasks.md` fallback naming
  `artifacts[id=apply].instruction` and `apply:` in `schema.yaml`, readable active
  or archived. D32 is resolved and A5 is no longer an accepted limitation;
  consumer `superspec-setup` must install the lifecycle block, tracked in issue
  #195 (external repo not modified).
- **D25 owner override (2026-12-16):** owner instructed that historical docs
  are not supported; removed `docs/project-layout.md`, `docs/workflow.md`,
  `docs/workflow-details.md`, `docs/workflow-mermaid.md`, `docs/superpowers/`
  and `docs/assets/`; no redirect stubs remain; `docs/` contains only current
  generated documentation trees and root `README.md` stays outside `docs/`.
  Historical preservation D25 is overridden; attribution remains.
- **Pending owner decisions (updated 2026-12-16):** Task 4.3 is complete under the
  owner's merge-first override; the C17/issue #194 marker mapping and #195
  consumer bridge release now follow this Superspec PR and remain open in the
  consumer repository. PR17/marker evidence items in [decisions.md](decisions.md),
  [review.md](review.md) and [trial.md](trial.md) remain recorded with their prior
  dispositions; no owner confirmation is pending for this Superspec PR merge.
