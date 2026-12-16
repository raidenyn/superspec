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
- Source revision containing the PR17 port: `077da777f251fc58d22be2ae02a81530ff3b58cb`
  (`feat(authoring): port PR17 review execution semantics`); evidence and Task 15
  updates are committed after it.
- Candidate schema tree digest (recipe
  `find openspec/schemas/superspec -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum`):
  `da16b19cff92ba090300989b4648b9e1603ac2b46d77ede2ee9f520060295707`
  (76 schema files; supersedes the pre-PR17 Trial 5 digest `77b652…`).
- Candidate `schema.yaml` SHA-256:
  `75de7da33678d3362ffab3ab629e7c9f63a5ec7932e19eb5daf7f189415490dc`
  (unchanged by the PR17 port; the PR17 behavior lives in the delivered rule,
  procedure and reference Markdown). Generated schema + reserved docs digest:
  `281fe68627c2ffaf3265c9600bc3ece49567de35590f53a46d7e9d6c12c2dd36`.
- Consumer bridge patch: [cutover/consumer-bridge.patch](cutover/consumer-bridge.patch),
  SHA-256 `238857e8956bc95614ff7a54778af029d0520563ebc7a22461adf4e48e712876`,
  364 lines, 15 files changed against consumer revision `ab476ab…`. It was
  applied only in disposable clones.
- Disposable fork revisions: baseline `main` at
  `80a310b4d1df3e68cf3d3daa8e852de1a24ea928` (consumer stamp base) and test
  `main` at `077da777f251fc58d22be2ae02a81530ff3b58cb` (candidate schema tree
  digest `da16b19…`; never pushed). GitHub clone URLs were mapped to these local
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
  owned every review decision).
- `tests/integrations/project-conductor/restart-recovery.test.mts` and
  `tests/integrations/task-run/care-auto-merge.test.mts`: follow care-github's
  operation names.

**Evidence at `ab476ab` + bridge patch (disposable clone):**

- `pnpm run check` in `/tmp/opencode/cutover-consumer-bridge`: exit 0.
  `build:check`, `typecheck`, `lint`, `contract:check` passed; unit/package
  suites passed (449, 579, 485, 475, 456, 483) and integration tests passed
  **1413/1413**, 0 failures.
- `node scripts/skills.mts validate`: 14 skills, 0 errors, 1 pre-existing warning
  (`harness-audit/SKILL.md` 509 lines).
- `openspec validate --all --json`: exit 0.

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
| C1 setup folder and stamp | Actual setup flow blocks from bridge `SKILL.md` ran in fresh disposable consumers against baseline (`80a310b`, commit `e816d91`, folder digest with stamp `e4abc56f…`) and candidate (`077da77`, commit `81a5366`, digest with stamp `3d0624e5…`): both copied `openspec/schemas/superspec/` whole and wrote `source`, `ref`, `commit`, `installed` correctly (`80a310b` / `077da77`, `2026-12-16`). | Continued compatibility; bridge keeps folder/stamp contract. |
| C2 setup name check | Widened recursive loop checked 8 names on baseline and 7 on candidate; baseline also checks `requesting-code-review` visible in its human docs. On candidate, removing fake `test-driven-development` made the widened loop print `not on disk: superpowers:test-driven-development`; old `schema.yaml` + `templates/*` glob saw only 4 names and printed none. | Bridge replacement tested locally (widened check); owner release gate. |
| C3 setup checks and commit | Both setup runs printed `openspec schemas` including `superspec`, `openspec validate --all` exit 0, and step 8 committed the added files through the skill's baseline-path pathspec commit. | Continued compatibility. |
| C4 stamped update | Actual update blocks from bridge `references/update.md` ran against local candidate fork (`base` `80a310b`, `theirs` `077da77`): `merge` exit 0 with 75 `from-fork`, 4 `unchanged`, 1 `from-ours` (`templates/design.md`), 1 `conflict` (`schema.yaml`); `apply` refused with `stop: conflict markers are left in the result`; after owner resolution, `apply`, checks (`openspec schema validate superspec` exit 0, widened name loop 0 findings, `openspec validate --all` exit 0, 34 passed / 0 failed), report and commit all exited 0. Commit `bdb8a9c4` (`chore: update the Superspec schema to 077da77`) rewrote stamp `commit` to `077da777f251fc58d22be2ae02a81530ff3b58cb` and `installed` to `2026-12-16`, kept `source`/`ref`, preserved the local design-template edit, and recorded the owner answer for the conflict. Report: [cutover/consumer-update-report.md](cutover/consumer-update-report.md); full log: [cutover/consumer-update-rollback.txt](cutover/consumer-update-rollback.txt). | Bridge tested with three-way update, local edit, owner clash resolution, deletions/additions, stamp and report. |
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
| C17 host recipe / child classification | PR17 removes every emitted CLI reviewer recipe and restriction/containment text (`cutover/consumer-c17.txt`: 76 schema files checked, 0 obsolete CLI/restriction hits, `mapping-trial.md` absent). The unchanged consumer classifier now sees generic in-session subagent calls from PR17 as `writer` (`consumer_in_session_claude_general=writer`, no type=`writer`, OpenCode general=`writer`), while its old CLI rules still classify the removed CLI commands as `review` (`legacy_cli_claude_plan=review`, `legacy_cli_opencode_readonly=review`). Thus the old C17 contract is superseded and is not continued-compatible. | **Owner decision/bridge update required** (consumer replacement or retirement); blocks consumer schema publication until resolved. |

## Consumer setup and stamped-update rehearsal details

Commands ran in disposable copies; scripts and outputs are committed under
`proof/cutover/`: `run-consumer-setup.sh`, `run-consumer-update-rollback.sh`,
`check-bridge-routes.mjs`, `check-c17.mjs`, `consumer-setup-evidence.txt`,
`consumer-update-rollback.txt`, `route-check-{baseline,new}.txt`,
`consumer-c17.txt`.

- **Fresh setup, baseline schema (bridge skills):** local fork `main` = `80a310b`.
  Result commit `e816d91`; stamp `commit: 80a310b…`, `installed: 2026-12-16`;
  folder digest `e4abc56f8b57b710f751444490ccca491b05d65adc1159b741e13f4584a62507`;
  no `entrypoints/`, four baseline `rules/` files; step 5 checked 8 names; step 8
  `openspec schemas` listed `superspec`, `validate --all` exit 0.
- **Fresh setup, candidate schema (bridge skills):** local fork `main` = `077da77`.
  Result commit `81a5366`; stamp `commit: 077da777f251fc58d22be2ae02a81530ff3b58cb`,
  `installed: 2026-12-16`; folder digest
  `3d0624e566238d0d492b0171e36793106a7bf32bf002eec16d321de53bb75363`;
  four `entrypoints/` and four `rules/`; step 5 checked 7 names; `openspec schemas`
  listed `superspec`, `validate --all` exit 0.
- **Route checks:** `node proof/cutover/check-bridge-routes.mjs` on baseline
  returned `layout=baseline-rules entrypoints=false` and verified actual fallback
  files `rules/review.md`, `schema.yaml` finalize and `schema.yaml` top-level
  `apply`, `routes-ok`; on candidate returned `layout=new-entrypoints
  entrypoints=true` with all entries present, `routes-ok`.
- **Stamped update with local edits and clash:**
  `/tmp/opencode/cutover-consumer-release-pr17` (clone of `ab476ab`) had the
  final bridge patch committed as `c9e7d456` and a nonconflicting local edit in
  `openspec/schemas/superspec/templates/design.md` committed as `ccc6b9b9`.
  Running the actual `update.md` blocks with `GIT_CONFIG_GLOBAL` mapping to the
  local candidate fork:
  - prepare: `base: 80a310b…`, `theirs: 077da77…`, `work:
    .git/superspec-update`, `report: openspec/superspec-updates/2026-12-16-077da77.md`.
  - merge: exit 0; 75 `from-fork`, 4 `unchanged`, 1 `from-ours`
    (`templates/design.md`), 1 `conflict` (`schema.yaml`).
  - apply before owner resolution: exit 1, `stop: conflict markers are left in the
    result`.
  - owner resolution in the disposable copy: took the fork's `schema.yaml` and
    moved the consumer's required-only Ready-gate policy into the new owner
    `procedures/monitor.md` (failed required checks only; with none required read
    none, otherwise `gh pr checks <n> --required`). `apply` exit 0; checks passed;
    report written and committed (`bdb8a9c4`); stamp `commit`/`installed` updated
    with `source`/`ref` kept; `templates/design.md` local edit preserved; owner
    answer recorded in the report. (Test-only owner answer; D23 remains owner
    policy and no consumer policy was adopted into the schema.)
- **Rollback order:** first `git revert --no-edit bdb8a9c4` restored the schema and
  stamp (`2a441a6c`): stamp returned to `80a310b…`, `installed: 2026-12-05`;
  entry points absent and `rules/review.md` present; bridge skills remained valid
  through fallbacks; `openspec validate --all` passed 34/34. Then
  `git revert --no-edit c9e7d456` restored the consumer skills (`07ea155e`);
  `git diff --stat ab476ab6 HEAD` showed only the local
  `templates/design.md` edit. A new change `post-rollback-check` resolved the
  original instructions: finalize instruction SHA-256 `9bd1d3ed…` length 26,893,
  matching the baseline instruction from B1+S0 (`cutover-check`) and differing
  from the candidate B1+S1 finalize instruction. After removing the test change,
  `openspec validate --all` passed 34/34.
- **Never upgraded a live consumer:** all of the above ran in `/tmp/opencode`
  disposable copies; `/home/dev/repos/agentic-development-skills` stayed clean
  at `ab476ab`.

## Self-hosting rehearsal (scripted simulation; before schema replacement)

Script: [cutover/selfhost-rehearsal.sh](cutover/selfhost-rehearsal.sh) — now
parameterized with explicit arguments (source repo, candidate stage, bridge
checkout, bridge patch, rehearsal repo, evidence dir, expected source revision,
expected candidate digest, expected bridge digest). Summary:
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

- **Frozen revision/digests:** source `077da77…`, candidate
  `da16b19cff92ba090300989b4648b9e1603ac2b46d77ede2ee9f520060295707`, bridge
  patch `238857e8956bc95614ff7a54778af029d0520563ebc7a22461adf4e48e712876`.
  Rehearsal copy: main base `077da77…`, overlay head
  `896ad9c73a9ed1067e4a521ca7970ccec0e59da5`, on branch
  `change/restructure-superspec-authoring`; baseline planning records present
  with Task 4.3 ticked in the copy.
- **Whole-branch review:** scripted mock subagent call attempt 1 failed
  (`exit 1`, recorded reason `error: Model unavailable: rehearsal tool failure`);
  retry attempt 2 returned `Verdict: 0 critical, 0 high, 0 low`; ledger line
  `Final: round 1/5, head 896ad9c…, 0 critical, 0 high, 0 low`.
- **Receipt and verify:** wrote `apply.md` (iteration 1, range
  `077da77..896ad9c`, 15/15 tasks) at commit `9ad0895d…`; computed checked tree
  `b2c04b5be7e6247837e93d08b0a1c32ebb33259a`; ran `openspec validate --all
  --json` (all valid) and `pnpm check` (exit 0, tests and static check), recomputed
  the same checked tree, wrote `verify.md` PASS, committed at `a603e329…`;
  finalize Gate recheck passed with the same checked tree.
- **Finalize and safe re-entry (scripted checks):** one-checkout finalize receipt
  committed; real `openspec archive restructure-superspec-authoring --yes --json`
  archived to
  `openspec/changes/archive/2026-12-16-restructure-superspec-authoring` and synced
  specs (commit `5ee342b9…`); mock draft PR created at
  `https://github.com/rehearsal/superspec/pull/1` and receipt updated in archived
  `finalize.md` (commit `82524437fd2b63495b069ec232a20b67ed213bea`). The
  scripted re-entry check reported:
  `checkout=/tmp/opencode/selfhost-rehearsal-pr17; archived=openspec/changes/archive/2026-12-16-restructure-superspec-authoring; step6_reached=yes; step7_done=yes; next=step 8 Monitor draft`.
  Monitoring passed the ready gate from mock `gh`; the mock head-review tool
  returned `Verdict: 0 critical, 0 high, 0 low` and wrote
  `Head review: 1 rounds, reviewer rehearsal-model, clean, head 82524437fd2b63495b069ec232a20b67ed213bea`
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

- This checkout (`docs/review-skill-format`) is at source commit `077da77…`
  plus the Task 15 evidence commit; the generated schema matches tested candidate
  `da16b19…` (76 files), built by `pnpm build` (`Wrote 83 files`: 76 schema + 7
  docs), and the activation files (`.pre-commit-config.yaml`,
  `.github/workflows/authoring.yml`, `AGENTS.md`) and root `README.md` are
  active. `docs/superpowers/` and `docs/assets/` remain untouched.
- **Post-switch resume point:** local cutover implementation is complete except
  the draft/owner gates above; there is no `apply.md`/`verify.md`/`finalize.md`
  for this authoring change in the live checkout. Next action is the owner/PR
  process: keep the PR draft, do not run `gh pr ready`, do not arm auto-merge or
  merge until the external bridge release (with C17 decision) and the
  `authoring-check` required-branch confirmation exist. A future session resumes
  from this checkout's HEAD and the evidence in this file.
- **Where bridge skills load from:** in a real consumer repository they load
  from the consumer's host skill folders (`raidenyn/agentic-development-skills`
  installed skills); this checkout does not contain a consumer skill tree and
  does not load the patch. The rehearsal copy placed the bridge skills under its
  own `skills/` and `.agents/hooked-rules/`. The external skills release remains
  an owner/PR gate.
- **Digest check and mismatch handling:** `pnpm build` must reproduce schema
  digest `da16b19cff92ba090300989b4648b9e1603ac2b46d77ede2ee9f520060295707`
  and the generated-docs set; the bridge patch digest must be
  `238857e8956bc95614ff7a54778af029d0520563ebc7a22461adf4e48e712876`. If a
  source/schema/bridge digest differs from these recorded values, stop: do not
  proceed to consumer publication; rebuild from the recorded source or restore
  the matching candidate/bridge and record the new digest. The rehearsal script
  enforces this before/after every phase, retry and re-entry.

## Local activation, build and verification

- Activated `proof/integration/.pre-commit-config.yaml`,
  `.github/workflows/authoring.yml` and `AGENTS.md` remain byte-identical to the
  staged drafts; root `README.md` is the moved staged draft (365 words, 39
  lines); the four obsolete pages are short pointer stubs; `docs/superpowers/`
  and `docs/assets/` are clean and untouched.
- `pnpm build` after the PR17 port: `Wrote 83 files` (76 schema + 7 docs);
  removed `openspec/schemas/superspec/references/mapping-trial.md` (obsolete CLI
  trial); schema digest `da16b19…`; a repeated build left generated paths clean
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
- **External skills bridge:** bridge patch is locally tested but **not released
  or merged** in `raidenyn/agentic-development-skills`; owner/PR must release it
  first, and resolve C17 (writable-child-guard classification under PR17's
  in-session subagent tool) by owner-approved replacement or retirement before
  consumer schema publication.
- **Branch protection:** `.github/workflows/authoring.yml` defines job id/name
  `authoring-check`. The repository administrator must require
  `authoring-check` on the integration branch after its first successful PR run
  and confirm the active ruleset or branch protection before merge; this is not
  configured here and no push/PR was made.
- **Fresh-agent validation gap:** Trial 5 predates the PR17 port and the
  self-hosting rehearsal is a scripted simulation; owner decision/focused trial
  for PR17 review execution with bridge skills remains open.
- **Pending owner decisions:** D10, D19, D23, D28–D30, A5 and the PR17-related
  items recorded in [decisions.md](decisions.md), [review.md](review.md) and
  [trial.md](trial.md) remain pending/awaiting owner confirmation.
