# Cutover evidence — Task 15 (4.3)

Date: 2026-12-16. Scope: local cutover in this checkout after merging PR17 into the
authoring restructuring, plus tested consumer and self-hosting rehearsals in
disposable copies. The external consumer checkout
`/home/dev/repos/agentic-development-skills` was read-only and remained at
`ab476ab686308dccf6e4a3cd86de64bcab4f25f6` with a clean status; no external branch
was pushed, no PR was opened and no live consumer was upgraded.

## Revisions, digests and recipes

- PR17 merge commit: `91b3d918ec236fba8b4f4764b093a404b89c8039`; its merged
  baseline main was `92b4d037c966686cc50d5f4e848c9d4f7cf3846c` (`Merge pull
  request #17 from raidenyn/docs/skill-subagent-review-guidelines`). Merged
  living specs are authoritative and PR17's review-execution semantics were
  ported into the authored `src/` sources, tests and change deltas.
- Source revision containing the PR17 port and remaining Task 15 review fixes:
  `6fb9c9c2c2f139ff87bb938e4990dbb3622d15fd` (`fix(authoring): address Task 15
  review findings`, after PR17 port `077da777f251fc58d22be2ae02a81530ff3b58cb`);
  evidence and Task 15 evidence updates are committed after it.
- Candidate schema tree digest (recipe
  `find openspec/schemas/superspec -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum`):
  `bffcb4ab5220d92fc332484c05255fa7f5f69dc486853a02c3a7481c45bcaf8a`
  (76 schema files; supersedes `da16b19…` and the pre-PR17 Trial 5 digest
  `77b652…`).
- Candidate `schema.yaml` SHA-256:
  `75de7da33678d3362ffab3ab629e7c9f63a5ec7932e19eb5daf7f189415490dc`
  (unchanged by the PR17 port and deduplication; the PR17 behavior lives in the
  delivered rule, procedure and reference Markdown). Generated schema + reserved
  docs digest (same files recipe including `openspec/schemas/superspec` and the
  five reserved `docs/` trees):
  `a589dccb7f277a9d266716922fc664f12e8e8e0c576c635185ea03a10b2c6af2`.
- Consumer bridge patch: [cutover/consumer-bridge.patch](cutover/consumer-bridge.patch),
  SHA-256 `c23d965a3b722712ce31df8e436647c495b67fc9539cd4d5f32d77593437ff6a`,
  364 lines, 15 files changed against consumer revision `ab476ab…`. It was
  applied only in disposable clones.
- Disposable fork revisions: baseline `main` at
  `92b4d037c966686cc50d5f4e848c9d4f7cf3846c` (published fork main; the live
  consumer's older stamp base is `80a310b…`) and test `main` at
  `6fb9c9c2c2f139ff87bb938e4990dbb3622d15fd` (candidate schema tree digest
  `bffcb4ab…`; never pushed). GitHub clone URLs were mapped to these local
  repositories only inside disposable test environments.

## Cutover draft gate (I1)

The cutover PR **must stay a draft**: do not run `gh pr ready`, do not arm
auto-merge and do not merge until **both** of these owner gates hold:

1. the external `raidenyn/agentic-development-skills` bridge patch is released
   and merged (and C17's owner decision is recorded); and
2. the repository administrator confirms that `authoring-check` is required on
   the integration branch by the active ruleset or branch protection (recorded in
   the PR).

Recorded in `brainstorm.md` under “Decided without you”. PR-body wording to use:

> Draft gate: this pull request stays a draft and must not be readied,
> auto-merged or merged until the external `raidenyn/agentic-development-skills`
> bridge release is merged (including the C17 writable-child-guard decision) and
> the repository administrator confirms `authoring-check` is required on the
> integration branch in the active ruleset or branch protection.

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
| C1 setup folder and stamp | Actual setup flow blocks from bridge `SKILL.md` ran in fresh disposable consumers against published baseline main (`92b4d03`, commit `2c4d0d6`, folder digest with stamp `318aecde…`) and candidate (`6fb9c9c`, commit `3a6cfe2`, digest with stamp `8e55fe72…`): both copied `openspec/schemas/superspec/` whole and wrote `source`, `ref`, `commit`, `installed` correctly (`92b4d03` / `6fb9c9c`, `2026-12-16`). | Continued compatibility; bridge keeps folder/stamp contract. |
| C2 setup name check | Widened recursive loop checked 8 names on baseline and 7 on candidate; baseline also checks `requesting-code-review` visible in its human docs. On candidate, removing fake `test-driven-development` made the widened loop print `not on disk: superpowers:test-driven-development`; old `schema.yaml` + `templates/*` glob saw only 4 names and printed none. | Bridge replacement tested locally (widened check); owner release gate. |
| C3 setup checks and commit | Both setup runs printed `openspec schemas` including `superspec`, `openspec validate --all` exit 0, and step 8 committed the added files through the skill's baseline-path pathspec commit. | Continued compatibility. |
| C4 stamped update | Actual update blocks from bridge `references/update.md` ran against local candidate fork (`base` `92b4d03` published main, `theirs` `6fb9c9c`): `merge` exit 0 with 75 `from-fork`, 4 `unchanged`, 1 `from-ours` (`templates/design.md`), 1 `conflict` (`schema.yaml`); `apply` refused with `stop: conflict markers are left in the result`; after owner resolution, `apply`, checks (`openspec schema validate superspec` exit 0, widened name loop 0 findings, `openspec validate --all` exit 0, 34 passed / 0 failed), report and commit all exited 0. Commit `75dc25e6` (`chore: update the Superspec schema to 6fb9c9c`) rewrote stamp `commit` to `6fb9c9c2c2f139ff87bb938e4990dbb3622d15fd` and `installed` to `2026-12-16`, kept `source`/`ref`, preserved the local design-template edit, and recorded the owner answer for the conflict. Report: [cutover/consumer-update-report.md](cutover/consumer-update-report.md); full log: [cutover/consumer-update-rollback.txt](cutover/consumer-update-rollback.txt). | Bridge tested with three-way update, local edit, owner clash resolution, deletions/additions, stamp and report. |
| C5 migrate | The bridge changes one reminder pointer sentence in `skills/superspec-setup/references/migrate.md`; migrate scripts and replacement logic are unchanged, and the new file set is handled by that replacement/report path. Consumer migrate integration tests pass in the full suite above. | Continued compatibility by unchanged migration behavior; bridge pointer text tested by suite. |
| C6 finalize pointer / reminder | Bridge reminder template, `.agents/hooked-rules` copy and non-handler `AGENTS.md` line point to `entrypoints/ship-resume.md` when present, else `finalize` in `schema.yaml`. Route check on baseline and candidate (`cutover/route-check-baseline.txt`, `cutover/route-check-new.txt`) verified the actual fallback files (`rules/review.md`, `schema.yaml` finalize, `schema.yaml` top-level `apply`) and entry points. | Bridge replacement tested; baseline continued compatibility. |
| C7 post-tick pointer | Baseline and candidate disposable repos: after all tasks ticked, `openspec instructions apply --change posttick-check --json` printed `All tracked tasks are complete.` and no `apply:` block; both `schema.yaml` files have a top-level `apply:` key. The bridge-patched `repo-superspec-finalize.md` directs that case to the top-level `apply:` instruction. | Bridge correction tested locally (resolves the D32 contradiction); owner release gate. |
| C8 stop predicate | Candidate templates retain `**Iteration**` (`apply.md`), `**Checked tree**`, `**Iteration**`, and the overall decision glyph lines `✅ PASS`, `⚠️ PASS WITH WARNINGS`, `❌ FAIL` (`verify.md`), and `finalize.md` remains the receipt; consumer stops/hooked-rules tests passed in the full suite. | Continued compatibility. |
| C9 head review gate | Candidate retains `<!-- superspec:orientation -->` markers, the `Head review:`/`Head review stopped:` grammar, finalize step 9 as the head review, and the step-9 recovery sentence is still accurate; consumer head-review and delivery tests passed. P8 consumer code/spec change is not needed, so the recovery sentence remains compatible. | Continued compatibility. |
| C10 task-run skill | Patched `task-run/SKILL.md` cites reviewer-selection and ship-resume entries with baseline fallbacks and changes no precedence/routing rule. Disposable route check passed on both layouts; task-run/restart-recovery/delivery consumer tests passed. | Bridge replacement tested locally; owner release gate. |
| C11 care-github routing | Patched `care-github.md` uses operation names (`monitoring`, `head-review`, `ready`, `auto-merge`, `ship-resume`) and no longer cites finalize step 9/10/11; routing order, guard and hand-off checks preserved. Consumer care-auto-merge and restart-recovery tests passed after coordinated assertion updates. | Bridge replacement tested locally; owner release gate. |
| C12 breakdown skills | Patched `rfc-breakdown` and `milestone-breakdown` cite `entrypoints/breakdown-review.md` and the procedures it links with `rules/review.md` fallback; `Review rounds` and critical/high/low class behavior unchanged. Consumer tests passed; route check passed on both layouts. | Bridge replacement tested locally; owner release gate. |
| C13 project-conductor | Candidate rules keep reading the owner's `Use <cell> for review.` sentence and the run mark cell (PR17 changes only the tool/model form and trust); conductor tests and `contract:check` passed. No schema field change. | Continued compatibility. |
| C14 conductor settings | Candidate `rules/reviewer.md` keeps `reviewRounds` else 5 and task-review caps; consumer conductor settings tests passed. | Continued compatibility. |
| C15 item-run / close-run | Patched `item-run.md` cites reviewer-selection entry with fallback and keeps the "schema's steps" sentence; patched `workflow-run.md` cites ship-resume entry with fallback; `close-run.md` unchanged. Consumer task-run tests passed. | Bridge replacement for references; owner release gate. |
| C16 run mark and reviewer precedence | Candidate `rules/reviewer.md` keeps owner instruction > run mark cell (`<git dir>/agent-harness/conductor-run.json`, `reviewModel`) > separate child on session model, and cap `reviewRounds` else 5. `rules/reviewer.md` names both fields; routing and consumer tests passed. | Continued compatibility. |
| C17 host recipe / child classification | PR17 removes every emitted CLI reviewer recipe and restriction/containment text (`cutover/consumer-c17.txt`: 76 schema files checked, 0 obsolete CLI/restriction hits, `mapping-trial.md` absent). The unchanged consumer classifier now sees generic in-session subagent calls from PR17 as `writer` (`consumer_in_session_claude_general=writer`, no type=`writer`, OpenCode general=`writer`), while its old CLI rules still classify the removed CLI commands as `review` (`legacy_cli_claude_plan=review`, `legacy_cli_opencode_readonly=review`). The same writer classification is observed against published main `92b4d03` (`cutover/consumer-c17-main.txt`): a consumer updating today to main already meets C17 without this cutover. Thus the old C17 contract is superseded and is not continued-compatible. | **Owner decision/bridge update required** (consumer replacement or retirement); blocks consumer schema publication until resolved, and is already live on main via PR17. |

## Consumer setup and stamped-update rehearsal details

Commands ran in disposable copies; scripts and outputs are committed under
`proof/cutover/`: `run-consumer-setup.sh`, `run-consumer-update-rollback.sh`,
`check-bridge-routes.mjs`, `check-c17.mjs`, `consumer-setup-evidence.txt`,
`consumer-update-rollback.txt`, `route-check-{baseline,new}.txt`,
`consumer-c17.txt`, `consumer-c17-main.txt`.

Baseline tests use published fork main `92b4d03` (the merge of PR17), not the
live consumer's older stamp base `80a310b`; the external consumer checkout at
`/home/dev/repos/agentic-development-skills` was not upgraded and remains at
`ab476ab` with its `80a310b` stamp.

- **Fresh setup, published baseline schema (bridge skills):** local fork
  `main` = `92b4d03`. Result commit `2c4d0d6`; stamp
  `commit: 92b4d037c966686cc50d5f4e848c9d4f7cf3846c`, `installed: 2026-12-16`;
  folder digest with stamp
  `318aecded71b0f6bfecaecea7e24911090b8fa2b1d9c9f94dda0debb64cf2c9a`;
  no `entrypoints/`, four baseline `rules/` files; step 5 checked 8 names; step 8
  `openspec schemas` listed `superspec`, `validate --all` exit 0.
- **Fresh setup, candidate schema (bridge skills):** local fork `main` = `6fb9c9c`.
  Result commit `3a6cfe2`; stamp
  `commit: 6fb9c9c2c2f139ff87bb938e4990dbb3622d15fd`, `installed: 2026-12-16`;
  folder digest with stamp
  `8e55fe720ccc368dbb68a8845c53016e4630afd8b3370f7638e5d49c946a64d3`;
  four `entrypoints/` and four `rules/`; step 5 checked 7 names; `openspec schemas`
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
  `/tmp/opencode/cutover-consumer-release-main-r2` committed the final bridge
  patch as `63577d9c` and a nonconflicting local edit in
  `openspec/schemas/superspec/templates/design.md` as `9f62857f`. Running the
  actual `update.md` blocks with `GIT_CONFIG_GLOBAL` mapping to the local
  candidate fork:
  - prepare: `base: 92b4d03…`, `theirs: 6fb9c9c…`, `work:
    .git/superspec-update`, `report: openspec/superspec-updates/2026-12-16-6fb9c9c.md`.
  - merge: exit 0; 75 `from-fork`, 4 `unchanged`, 1 `from-ours`
    (`templates/design.md`), 1 `conflict` (`schema.yaml`).
  - apply before owner resolution: exit 1, `stop: conflict markers are left in the
    result`.
  - owner resolution in the disposable copy: took the fork's `schema.yaml` and
    moved the consumer's required-only Ready-gate policy into the new owner
    `procedures/monitor.md` (failed required checks only; with none required read
    none, otherwise `gh pr checks <n> --required`). `apply` exit 0; checks passed;
    report written and committed (`75dc25e6`); stamp `commit`/`installed` updated
    with `source`/`ref` kept; `templates/design.md` local edit preserved; owner
    answer recorded in the report. (Test-only owner answer; D23 remains owner
    policy and no consumer policy was adopted into the schema.)
- **Rollback order:** first `git revert --no-edit 75dc25e6` restored the schema and
  stamp (`1fb45582`): stamp returned to `92b4d03…`, `installed: 2026-12-16`;
  entry points absent and `rules/review.md` present; bridge skills remained valid
  through fallbacks; `openspec validate --all` passed 34/34. Then
  `git revert --no-edit 63577d9c` restored the consumer skills (`09f545ed`);
  `git diff --stat f0b03c3f HEAD` showed only the local
  `templates/design.md` edit. A new change `post-rollback-check` resolved the
  original instructions: finalize instruction SHA-256 `9bd1d3ed…` length 26,893,
  matching the baseline instruction from B1+S0 (`cutover-check`) and differing
  from the candidate B1+S1 finalize instruction. After removing the test change,
  `openspec validate --all` passed 34/34.
- **Never upgraded a live consumer:** all of the above ran in `/tmp/opencode`
  disposable copies; `/home/dev/repos/agentic-development-skills` stayed clean
  at `ab476ab`. The old baseline run used `80a310b` only as the live consumer's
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

- **Frozen revision/digests:** source `6fb9c9c…`, candidate
  `bffcb4ab5220d92fc332484c05255fa7f5f69dc486853a02c3a7481c45bcaf8a`, bridge
  patch `c23d965a3b722712ce31df8e436647c495b67fc9539cd4d5f32d77593437ff6a`.
  Rehearsal copy: main base `6fb9c9c…`, overlay head
  `b828dafd65120e9f13215f71456067e630a8734d`, on branch
  `change/restructure-superspec-authoring`; baseline planning records present
  with Task 4.3 ticked in the copy (the live checkout keeps 4.3 unticked pending
  the C17 owner decision).
- **Whole-branch review:** scripted mock subagent call attempt 1 failed
  (`exit 1`, recorded reason `error: Model unavailable: rehearsal tool failure`);
  retry attempt 2 returned `Verdict: 0 critical, 0 high, 0 low`; ledger line
  `Final: round 1/5, head b828daf…, 0 critical, 0 high, 0 low`.
- **Receipt and verify:** wrote `apply.md` (iteration 1, range
  `6fb9c9c..b828daf`, 15/15 tasks) at commit `24ad9633…`; computed checked tree
  `6d97f003865ca1bcc8b23a5accbbc91a5bc87649`; ran `openspec validate --all
  --json` (all valid) and `pnpm check` (exit 0, 239 tests read from the log and
  static check), recomputed the same checked tree, wrote `verify.md` PASS,
  committed at `b9f7373f…`; finalize Gate recheck passed with the same checked
  tree.
- **Finalize and safe re-entry (scripted checks):** one-checkout finalize receipt
  committed; real `openspec archive restructure-superspec-authoring --yes --json`
  archived to
  `openspec/changes/archive/2026-12-16-restructure-superspec-authoring` and synced
  specs (commit `43766247…`); mock draft PR created at
  `https://github.com/rehearsal/superspec/pull/1` and receipt updated in archived
  `finalize.md` (commit `95275dfe0874437e7f44d2ecc79fa60f764f6eaa`). The
  scripted re-entry check reported:
  `checkout=/tmp/opencode/selfhost-rehearsal-pr17-r2; archived=openspec/changes/archive/2026-12-16-restructure-superspec-authoring; step6_reached=yes; step7_done=yes; next=step 8 Monitor draft`.
  Monitoring passed the ready gate from mock `gh`; the mock head-review tool
  returned `Verdict: 0 critical, 0 high, 0 low` and wrote
  `Head review: 1 rounds, reviewer rehearsal-model, clean, head 95275dfe0874437e7f44d2ecc79fa60f764f6eaa`
  in the PR orientation section between the markers and before `## Decided
  without you`. Scripted re-entry stopped before step 10 Ready; the mock `gh` log
  had no `gh pr ready` and no `gh pr merge` call. A second scripted re-entry
  reported `step9_done=yes; next=step 10 Ready; stop=before Ready` with the same
  candidate/bridge digests, clean worktree and no ready/merge calls.
- **Resume location recorded by the scripted check:** archived change folder
  `openspec/changes/archive/2026-12-16-restructure-superspec-authoring/`,
  archived `finalize.md` final state `pr-open`, step 9 head review recorded, next
  unfinished step step 10 Ready (not run).
- **Owner gap/decision (I2):** no fresh-agent session with host-loaded bridge
  skills exercised this candidate after the PR17 port. A focused fresh-agent
  trial of the PR17 review mechanism with bridge skills (and/or explicit owner
  acceptance of scripted-only validation) is still required before relying on
  the rehearsal as agent-behavior evidence. This does not impose a mid-task
  upgrade gate on consumers.

## Real checkout post-switch resume point (I5)

- This checkout (`docs/review-skill-format`) is at source commit
  `6fb9c9c2c2f139ff87bb938e4990dbb3622d15fd` plus the Task 15 evidence commit;
  the generated schema matches tested candidate `bffcb4ab…` (76 files), built by
  `pnpm build` (`Wrote 83 files`: 76 schema + 7 docs), and the activation files
  (`.pre-commit-config.yaml`, `.github/workflows/authoring.yml`, `AGENTS.md`) and
  root `README.md` are active. `docs/superpowers/` and `docs/assets/` remain
  untouched.
- **Post-switch resume point:** Task 4.3 is unticked in this checkout pending the
  C17 owner decision; there is no `apply.md`/`verify.md`/`finalize.md` for this
  authoring change in the live checkout. Once the owner resolves C17 and ticks
  4.3 (or the owner directs otherwise), the next workflow phases are:
  **whole-branch review**, then write the `apply.md` receipt, then **verify**,
  then **finalize through step 9** (gate, worktree, merge-back, receipt, archive,
  draft PR, monitor, head review), explicitly **stopping before step 10 Ready**.
  No `gh pr ready`, auto-merge or merge until the owner gates above hold and are
  recorded in the PR.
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
  or explicitly waive bridge-skill loading for those phases. This checkout
  contains no consumer skill tree and does not load the patch; the scripted
  rehearsal copied bridge skills locally and did not test host loading. Until the
  bridge is installed or waived, those phases would follow stale paths to the
  deleted `rules/review.md`.
- **Digest check and mismatch handling:** `pnpm build` must reproduce schema
  digest `bffcb4ab5220d92fc332484c05255fa7f5f69dc486853a02c3a7481c45bcaf8a` and
  generated-docs digest
  `a589dccb7f277a9d266716922fc664f12e8e8e0c576c635185ea03a10b2c6af2`; the
  source revision must be
  `6fb9c9c2c2f139ff87bb938e4990dbb3622d15fd`; the bridge patch digest must be
  `c23d965a3b722712ce31df8e436647c495b67fc9539cd4d5f32d77593437ff6a`. If a
  source/schema/docs/bridge digest differs from these recorded values, stop: do
  not proceed to consumer publication or merge; rebuild from the recorded source
  or restore the matching candidate/bridge and record the new digest. The
  rehearsal script enforces the source, candidate and bridge pins before and
  after every phase, retry and re-entry.

## Local activation, build and verification

- Activated `proof/integration/.pre-commit-config.yaml`,
  `.github/workflows/authoring.yml` and `AGENTS.md` remain byte-identical to the
  staged drafts; root `README.md` is the moved staged draft (365 words, 39
  lines); the four obsolete pages are short pointer stubs; `docs/superpowers/`
  and `docs/assets/` are clean and untouched.
- `pnpm build` after the review fixes: `Wrote 83 files` (76 schema + 7 docs);
  removed `openspec/schemas/superspec/references/mapping-trial.md` (obsolete CLI
  trial); schema digest `bffcb4ab…`; a repeated build left generated paths clean
  (no stale/orphan output).
- `pnpm check`: exit 0 (typecheck, 239/239 tests, static check, budgets and
  copy-only validation).
- `pnpm test`: exit 0, 239/239 tests.
- `openspec validate --all --json`: exit 0; 6 items valid, 0 failed; 32 warnings
  (apply-reviews 4, artifact-and-head-review 13, change 2, review-mode-selection 7,
  shared-schema-rules 3, verify-receipt 3; warnings only, no errors). `openspec validate restructure-superspec-authoring`
  (non-strict) exit 0 valid; `--strict` exits 1 only for two long-requirement
  warnings on the reconciled MODIFIED blocks (Failed apply reviews / Reviewer
  and round cap), with **no OpenSpec errors and no archive refusal**. A
  disposable `openspec archive restructure-superspec-authoring --yes --json`
  against a copy of `openspec/` succeeded (`specsUpdated: true`, 7 added, 20
  modified, 0 removed) and the archived specs validated.
- `git diff --check`: exit 0.

## Owner gates before consumer publication and merge

- **Cutover draft gate (I1):** PR stays draft; no `gh pr ready`, auto-merge or
  merge until both gates below hold and are recorded in the PR.
- **External skills bridge:** bridge patch (digest `c23d965a…`) is locally tested
  but **not released or merged** in `raidenyn/agentic-development-skills`;
  owner/PR must release it first, and resolve C17 (writable-child-guard
  classification under PR17's in-session subagent tool) by owner-approved
  replacement or retirement before consumer schema publication.
- **C17 is already live on published main via PR17:** `cutover/consumer-c17-main.txt`
  shows the same in-session-call classification (`writer`, never `review`) against
  published main `92b4d03`; a consumer updating today to main meets C17 without
  this cutover. The owner decision is shared with PR17 and still blocks
  publishing this candidate.
- **Branch protection:** `.github/workflows/authoring.yml` defines job id/name
  `authoring-check`. The repository administrator must require
  `authoring-check` on the integration branch after its first successful PR run
  and confirm the active ruleset or branch protection before merge; this is not
  configured here and no push/PR was made.
- **Fresh-agent validation gap:** Trial 5 predates the PR17 port and the
  self-hosting rehearsal is a scripted simulation; owner decision/focused trial
  for PR17 review execution with bridge skills remains open.
- **Pending owner decisions:** Task 4.3 stays unticked pending the C17 owner
  decision; D10, D19, D23, D28–D30, A5 and the PR17-related items recorded in
  [decisions.md](decisions.md), [review.md](review.md) and [trial.md](trial.md)
  remain pending/awaiting owner confirmation.
