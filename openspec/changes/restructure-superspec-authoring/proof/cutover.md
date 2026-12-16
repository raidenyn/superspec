# Cutover evidence — Task 15 (4.3)

Date: 2026-12-16. Scope: local cutover in this checkout and tested consumer/self-hosting
rehearsals in disposable copies. The external consumer checkout
`/home/dev/repos/agentic-development-skills` was read-only and remained at
`ab476ab686308dccf6e4a3cd86de64bcab4f25f6` with a clean status; no external branch was
pushed, no PR was opened and no live consumer was upgraded.

## Revisions, digests and recipes

- Source checkout head before this cutover commit:
  `522d4a5480fbe202592822ae71726994ff139959` (source content last changed at `c317725`).
- Candidate schema tree digest (recipe
  `find openspec/schemas/superspec -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum`):
  `77b652fbbeb66f39201933cbc8f98aba9bbb6a28640f87a2e3e238c322bcfc13`.
  It matches the Trial 5 candidate/stage5 digest in [trial.md](trial.md).
- Candidate `schema.yaml` SHA-256:
  `75de7da33678d3362ffab3ab629e7c9f63a5ec7932e19eb5daf7f189415490dc`.
- Consumer bridge patch: [cutover/consumer-bridge.patch](cutover/consumer-bridge.patch),
  SHA-256 `2742659ab551fee9cbd8deed013dedab893bb6ecf4a6b07a6912bd9de6bea146`,
  364 lines, 15 files changed, 45 insertions and 42 deletions against consumer revision
  `ab476ab686308dccf6e4a3cd86de64bcab4f25f6`. It was applied only in disposable clones.
- Local disposable fork revisions used in the consumer rehearsals: baseline `main` at
  `80a310b4d1df3e68cf3d3daa8e852de1a24ea928` (consumer stamp base) and test `main` at
  `dc4f0dfbc2e944227b7ea4b95e3951c0f77385d6` (a disposable commit whose schema folder is
  the candidate digest above; never pushed). GitHub clone URLs were mapped to these
  local repositories only inside the disposable test environment.

## Consumer bridge patch (proposed external change; release is an owner gate)

The patch changes the consumer's skills and coordinated tests/specs so they support both
the baseline layout and the new entry points:

- `skills/task-run/SKILL.md`, `references/item-run.md`, `references/workflow-run.md`,
  `references/care-github.md`: cite `entrypoints/reviewer-selection.md`,
  `entrypoints/ship-resume.md` and `entrypoints/head-review.md` when present, with the
  baseline `rules/review.md` / `schema.yaml` fallback; care-github uses operation names
  instead of finalize step numbers and preserves the routing order.
- `skills/rfc-breakdown/SKILL.md`, `skills/milestone-breakdown/SKILL.md`: cite
  `entrypoints/breakdown-review.md` with the baseline `rules/review.md` fallback.
- `skills/superspec-setup/SKILL.md`: widens the Superpowers-name check to the recursive
  `grep -rohE 'superpowers:[a-z0-9-]+' openspec/schemas/superspec`; updates the reminder
  pointer to `entrypoints/ship-resume.md` when present with fallback to `finalize` in
  `schema.yaml`. Stamp, copy, migrate and update machinery are unchanged.
- `skills/superspec-setup/references/superspec-reminder.md` and
  `.agents/hooked-rules/superspec-reminder.md`: same ship-resume fallback pointer.
- `.agents/hooked-rules/repo-superspec-finalize.md`: corrects C7 so that when every task
  is ticked and `openspec instructions apply` omits the `apply:` block, the agent reads
  the top-level `apply:` instruction in `openspec/schemas/superspec/schema.yaml`.
- `openspec/specs/task-run-thread/spec.md` and `openspec/specs/unattended-run-setup/spec.md`:
  update the consumer's own pinned wording to the stable entry points with baseline
  fallback.
- `tests/integrations/project-conductor/restart-recovery.test.mts` and
  `tests/integrations/task-run/care-auto-merge.test.mts`: follow the operation names in
  care-github.

**Evidence at `ab476ab` + bridge patch (disposable clone):**

- `pnpm run check` in `/tmp/opencode/cutover-consumer-bridge`: exit 0. `build:check`,
  `typecheck`, `lint`, `contract:check` passed. Test runs: 487/487, 585/585, 463/463,
  479/479, 540/540, 373/373 unit/package runs and 1413/1413 integration tests passed;
  0 failures. (The disposable dependency copy added `yaml` and the semantic-release
  plugin links needed by the existing release-lifecycle tests; the consumer repository
  patch contains no dependency changes.)
- `node scripts/skills.mts validate`: 14 skills, 0 errors, 1 pre-existing warning
  (`harness-audit/SKILL.md` 509 lines).
- `openspec validate --all --json`: exit 0.

The patch is **not released or merged** in `raidenyn/agentic-development-skills`. The
external bridge release and merge is an owner/PR gate that must happen before the schema
is published to consumers; no claim is made that the external bridge was released.

## Consumer contract evidence (C1–C17)

Every consumer is either continued-compatible or has a locally tested bridge replacement
in the patch above. No consumer contract was retired; owner-approved retirement was not
used. Because the external bridge is not yet released, every replacement is local
evidence plus an owner/PR release gate, not a completed external release.

| Consumer | Tested revision / observed behavior | Disposition |
|---|---|---|
| C1 setup folder and stamp | Actual setup flow blocks from bridge `SKILL.md` ran in fresh disposable consumers against baseline (`80a310b`, folder digest with stamp `e4abc56f…`, commit `d2004bb`) and candidate (`dc4f0df`, digest with stamp `00c2cf6f…`, commit `dba6b31`): both copied `openspec/schemas/superspec/` whole and wrote `source`, `ref`, `commit`, `installed` correctly (`80a310b` / `dc4f0df`, `2026-12-16`). | Continued compatibility; bridge keeps folder/stamp contract. |
| C2 setup name check | Widened recursive loop checked 8 names on baseline and 7 on candidate; baseline also checks `requesting-code-review` now visible in its human docs. On candidate, removing a fake `test-driven-development` skill made the widened loop print `not on disk: superpowers:test-driven-development`; the old `schema.yaml` + `templates/*` glob saw only 4 names and printed none. | Bridge replacement tested locally (widened check); owner release gate. |
| C3 setup checks and commit | Both setup runs printed `openspec schemas` including `superspec`, `openspec validate --all` exit 0, and step 8 committed the added files through the skill's baseline-path pathspec commit (no pre-existing changes included). | Continued compatibility. |
| C4 stamped update | Actual update blocks from bridge `references/update.md` ran against the local candidate fork (`base` `80a310b`, `theirs` `dc4f0df`): `merge` exit 0 with 76 `from-fork`, 4 `unchanged`, 1 `from-ours` (`templates/design.md`), 1 `conflict` (`schema.yaml`); `apply` refused with `stop: conflict markers are left in the result`; after owner resolution, `apply`, checks (`openspec schema validate superspec` exit 0, widened name loop 0 findings, `openspec validate --all` exit 0, 34 passed / 0 failed), report and commit all exited 0. Commit `71f577b3` (`chore: update the Superspec schema to dc4f0df`) rewrote stamp `commit` to `dc4f0dfbc2e944227b7ea4b95e3951c0f77385d6` and `installed` to `2026-12-15`, kept `source`/`ref`, preserved the local design-template edit, and recorded the owner answer for the conflict. Report: [cutover/consumer-update-report.md](cutover/consumer-update-report.md). | Bridge tested with three-way update, local edit, owner clash resolution, deletions/additions, stamp and report. |
| C5 migrate | `migrate.md` and its scripts are unchanged by the bridge; its consumer integration tests pass in the full suite above. The new file set is handled as a replacement and reported in the dropped-diff section. | Continued compatibility; bridge does not change migrate behavior. |
| C6 finalize pointer / reminder | Bridge reminder template, `.agents/hooked-rules` copy and non-handler `AGENTS.md` line point to `entrypoints/ship-resume.md` when present, else `finalize` in `schema.yaml`. Route check on baseline and candidate passed; `finalize` stays reachable in `schema.yaml` in both layouts. | Bridge replacement tested; baseline continued compatibility. |
| C7 post-tick pointer | Baseline and candidate disposable repos: after all tasks ticked, `openspec instructions apply --change posttick-check --json` printed `All tracked tasks are complete.` and no `apply:` block; both `schema.yaml` files have a top-level `apply:` key. The bridge-patched `repo-superspec-finalize.md` now directs that case to the top-level `apply:` instruction. | Bridge correction tested locally (resolves the D32 contradiction); owner release gate. |
| C8 stop predicate | Candidate templates retain `**Iteration**` (`apply.md`), `**Checked tree**`, `**Iteration**`, and the three Overall Decision glyph lines `✅ PASS`, `⚠️ PASS WITH WARNINGS`, `❌ FAIL` (`verify.md`), and `finalize.md` remains the receipt; consumer `stops`/hooked-rules tests passed in the full suite. | Continued compatibility. |
| C9 head review gate | Candidate retains `<!-- superspec:orientation -->` markers, the `Head review:`/`Head review stopped:` grammar, finalize step 9 as the head review, and the step-9 recovery sentence is still accurate; consumer head-review and delivery tests passed. P8 consumer code/spec change is not needed, so the recovery sentence remains compatible. | Continued compatibility. |
| C10 task-run skill | Patched `task-run/SKILL.md` cites reviewer-selection and ship-resume entries with baseline fallbacks and changes no precedence/routing rule. Disposable route check passed on both layouts; task-run/restart-recovery/delivery consumer tests passed. | Bridge replacement tested locally; owner release gate. |
| C11 care-github routing | Patched `care-github.md` uses operation names (`monitoring`, `head-review`, `ready`, `auto-merge`, `ship-resume`) and no longer cites finalize step 9/10/11; routing order, guard and hand-off checks preserved. Consumer care-auto-merge and restart-recovery tests passed after their coordinated assertion updates. | Bridge replacement tested locally; owner release gate. |
| C12 breakdown skills | Patched `rfc-breakdown` and `milestone-breakdown` cite `entrypoints/breakdown-review.md` with `rules/review.md` fallback; `Review rounds` and critical/high/low class behavior unchanged. Consumer tests passed; route check passed on both layouts. | Bridge replacement tested locally; owner release gate. |
| C13 project-conductor | `schema.yaml`/review rules keep reading the owner's `Use <cell> for review.` sentence and the run mark cell; conductor tests and `contract:check` passed. No schema field change. | Continued compatibility. |
| C14 conductor settings | Candidate `rules/reviewer.md` keeps `reviewRounds` else 5 and task-review caps; consumer conductor settings tests passed. | Continued compatibility. |
| C15 item-run / close-run | Patched `item-run.md` cites reviewer-selection entry with fallback and keeps the "schema's steps" sentence; patched `workflow-run.md` cites ship-resume entry with fallback; `close-run.md` unchanged. Consumer task-run tests passed. | Bridge replacement for references; owner release gate. |
| C16 run mark and reviewer precedence | Candidate `rules/reviewer.md` keeps the order owner instruction > run mark cell (`<git dir>/agent-harness/conductor-run.json`, `reviewModel`) > separate child on session model, and cap `reviewRounds` else 5. `rules/reviewer.md` names both fields; routing and consumer tests passed. | Continued compatibility. |
| C17 host recipe classification | Candidate `references/claude-code.md` read-only command carries `--permission-mode plan`; `references/opencode.md` config names a `probe-reviewer` agent with `"edit":"deny","bash":"deny"`; `references/failure.md` keeps the `d=$(mktemp -d)` / `tee` / `${PIPESTATUS[0]}` capture shape. Direct classifier run against the built consumer classifier returned `{"role":"review","ampersand":false}` for the Claude command, OpenCode command and capture snippet; `children` tests passed. | Continued compatibility. |

## Consumer setup and stamped-update rehearsal details

Commands ran in disposable copies; the exact setup script is
[cutover/run-consumer-setup.sh](cutover/run-consumer-setup.sh) and the route checker is
[cutover/check-bridge-routes.mjs](cutover/check-bridge-routes.mjs).

- **Fresh setup, baseline schema (bridge skills):** local fork `main` = `80a310b`.
  Result commit `d2004bb`; stamp `commit: 80a310b4d1df3e68cf3d3daa8e852de1a24ea928`,
  `installed: 2026-12-16`; folder digest `e4abc56f8b57b710f751444490ccca491b05d65adc1159b741e13f4584a62507`;
  no `entrypoints/`, baseline four `rules/` files; step 5 checked 8 names; step 8
  `openspec schemas` listed `superspec`, `validate --all` exit 0.
- **Fresh setup, candidate schema (bridge skills):** local fork `main` = `dc4f0df`.
  Result commit `dba6b31`; stamp `commit: dc4f0dfbc2e944227b7ea4b95e3951c0f77385d6`,
  `installed: 2026-12-16`; folder digest `00c2cf6f8199fd68abba2214f556641147ae2a246b6e66354ab679c9e3aaa419`;
  four `entrypoints/` and four `rules/`; step 5 checked 7 names; `openspec schemas`
  listed `superspec`, `validate --all` exit 0.
- **Route checks:** `node proof/cutover/check-bridge-routes.mjs` on baseline returned
  `layout=baseline-rules entrypoints=false`, all routes resolved to baseline fallbacks,
  `routes-ok`; on candidate returned `layout=new-entrypoints entrypoints=true`, all
  routes resolved to entry points, `routes-ok`.
- **Stamped update with local edits and clash:** `/tmp/opencode/cutover-consumer-release`
  (clone of `ab476ab`) had bridge patch committed as `56897caa`
  (`feat: bridge superspec entrypoints`) and a nonconflicting local edit in
  `openspec/schemas/superspec/templates/design.md` committed as `42c0ab36`.
  Running the actual `update.md` blocks with `GIT_CONFIG_GLOBAL` mapping to the local
  candidate fork:
  - prepare: `base: 80a310b…`, `theirs: dc4f0df…`, `work: .git/superspec-update`,
    `report: openspec/superspec-updates/2026-12-15-dc4f0df.md`.
  - merge: exit 0; 76 `from-fork`, 4 `unchanged`, 1 `from-ours`
    (`templates/design.md`), 1 `conflict` (`schema.yaml`).
  - apply before owner resolution: exit 1, `stop: conflict markers are left in the
    result`.
  - owner resolution in the disposable copy: took the fork's `schema.yaml` and moved the
    consumer's required-only Ready-gate policy into the new owner
    `procedures/monitor.md` (failed required checks only; with none required read none,
    otherwise `gh pr checks <n> --required`). `apply` exit 0; checks passed; report written
    and committed (`71f577b3`); stamp `commit`/`installed` updated with `source`/`ref`
    kept; `templates/design.md` local edit preserved; owner answer recorded in the report.
    (This owner answer is test-only; D23 remains an owner decision and no consumer policy
    was adopted into the schema.)
- **Rollback order:** first `git revert --no-edit 71f577b3` restored the schema and stamp
  (`e084cffa`): stamp returned to `80a310b…`, `installed: 2026-12-05`; entry points were
  absent and `rules/review.md` present; bridge skills remained valid through fallbacks;
  `openspec validate --all` passed 34/34. Then `git revert --no-edit 56897caa` restored
  the consumer skills (`ebae43c2`); `git diff --stat ab476ab6 HEAD` showed only the local
  `templates/design.md` edit. A new change `post-rollback-check` resolved the original
  instructions: finalize instruction SHA-256 `9bd1d3ed…` length 26,893, matching the
  baseline instruction from the B1+S0 state (`cutover-check`); the candidate B1+S1 state
  returned finalize instruction SHA-256 `e5c5e5b4…` length 1,176 linking
  `procedures/resume.md`. After removing the test change, `openspec validate --all` passed
  34/34.
- **Never upgraded a live consumer:** all of the above ran in `/tmp/opencode` disposable
  copies; `/home/dev/repos/agentic-development-skills` stayed clean at `ab476ab`.

## Self-hosting rehearsal (before replacing this checkout's schema)

Script: [cutover/selfhost-rehearsal.sh](cutover/selfhost-rehearsal.sh). Summary:
[cutover/selfhost-evidence.txt](cutover/selfhost-evidence.txt). The script aborts on any
candidate or bridge digest mismatch (candidate `77b652…`, bridge patch `2742659…`, copied
bridge skills/hook rules compared against the patched consumer clone), and rechecks the
same candidate and bridge after every phase, retry and re-entry. It overlays the tested
candidate package, activation files and bridge skills on a disposable clone of this
checkout (`main` base `522d4a5…`) with the baseline planning records and the final task
`4.3` ticked, on branch `change/restructure-superspec-authoring` (overlay head
`4b288bebc2a96d8ae34417571eed065f5aeea9d2`).

- **Whole-branch review:** reviewer child invoked through the candidate OpenCode
  read-only recipe (`--standalone --agent probe-reviewer`, `edit`/`bash` deny, capture
  snippet from `references/failure.md`) with a mock CLI. Attempt 1 exited 1 (simulated
  model failure, no verdict); retry on the same reviewer exited 0 with
  `Verdict: 0 critical, 0 high, 0 low`; ledger line
  `Final: round 1/5, head 4b288be…, 0 critical, 0 high, 0 low`.
- **Receipt and verify:** wrote `apply.md` (iteration 1, range
  `522d4a5..4b288be`, 15/15 tasks) at commit `7f680c72…`; computed checked tree
  `f7c3290334e171f2a9e5c0ab0ec9740c953a357f` with the candidate recipe; ran
  `openspec validate --all --json` (all valid) and `pnpm check` (exit 0, 242 tests pass),
  recomputed the same checked tree, wrote `verify.md` PASS, committed at `f863296f…`;
  finalize Gate recheck passed with the same checked tree.
- **Finalize and safe re-entry:** one-checkout finalize receipt committed at `13f3bd4…`;
  real `openspec archive restructure-superspec-authoring --yes --json` archived to
  `openspec/changes/archive/2026-12-16-restructure-superspec-authoring` and synced specs
  (commit `8eb13f23…`); mock draft PR created at
  `https://github.com/rehearsal/superspec/pull/1` and receipt updated in archived
  `finalize.md` (commit `9d68191c446a4a641a61d777be38ecf27111fe00`). From a fresh-session
  re-entry, the candidate resume locator reported:
  `checkout=/tmp/opencode/selfhost-rehearsal-run; archived=openspec/changes/archive/2026-12-16-restructure-superspec-authoring; step6_reached=yes; step7_done=yes; next=step 8 Monitor draft`.
  Monitoring passed the ready gate from mock `gh`; head review through the candidate
  recipe returned `Verdict: 0 critical, 0 high, 0 low` and wrote
  `Head review: 1 rounds, reviewer rehearsal-model, clean, head 9d68191c446a4a641a61d777be38ecf27111fe00`
  in the PR orientation section between the markers and before `## Decided without you`.
  Re-entry stopped before step 10 Ready; the mock `gh` log had no `gh pr ready` and no
  `gh pr merge` call. A second re-entry (retry) reported
  `step9_done=yes; next=step 10 Ready; stop=before Ready` with the same candidate/bridge
  digests, clean worktree and no ready/merge calls.
- **Resume location recorded:** archived change folder
  `openspec/changes/archive/2026-12-16-restructure-superspec-authoring/`, archived
  `finalize.md` final state `pr-open`, step 9 head review recorded, next unfinished step
  step 10 Ready (not run). This is a self-hosting rehearsal only; it imposes no mid-task
  upgrade gate on consumers.

## Local activation, build and verification

- Activated `proof/integration/.pre-commit-config.yaml`, `.github/workflows/authoring.yml`
  and `AGENTS.md` by exact copy into the repository root (byte-identical to the staged
  drafts; existing hooks preserved and the local `authoring-check` hook added).
- Published the root `README.md` by moving `proof/README.md` (365 words, 39 lines,
  within the 500-word limit). Replaced `docs/workflow.md`, `docs/workflow-details.md`,
  `docs/workflow-mermaid.md` and `docs/project-layout.md` with short pointer stubs after
  verifying inbound links (only the old README/old pages and untouched historical
  `docs/superpowers/` referenced them); every stub target exists under the generated
  `docs/` trees. `docs/superpowers/` (6 files) and `docs/assets/` (9 images) are
  untouched (`git status` clean).
- Updated [docs-migration.md](docs-migration.md) with the Task 15 publication, stub and
  schema-removal status while retaining the pending owner wording record.
- `pnpm build` in this checkout: `Wrote 84 files` (77 schema files + 7 published docs),
  removing `openspec/schemas/superspec/README.md`, `INTEGRATION.md`, `rules/checked-tree.md`,
  `rules/review.md` and `rules/stop-check.md` inside the owned schema tree. Schema tree
  digest is `77b652fbbeb66f39201933cbc8f98aba9bbb6a28640f87a2e3e238c322bcfc13`; generated
  schema+reserved-docs digest `878ea641a92917f734b732d975f17849a7ed9edb6eda70f128af77bd4e58e76c`
  was unchanged by a second `pnpm build` (no stale/orphan output).
- `pnpm check`: exit 0 (typecheck, 242/242 tests, static check, budgets and copy-only
  validation).
- `pnpm test`: exit 0, 242/242 tests.
- `openspec validate --all --json`: exit 0; 6 items valid, 0 failed. There are 33
  pre-existing warnings on the living specs (`apply-reviews` 4,
  `artifact-and-head-review` 16, `review-mode-selection` 7, `shared-schema-rules` 3,
  `verify-receipt` 3); the active change has 0 warnings. No failures.
- `git diff --check`: exit 0.

## Owner gates before consumer publication and merge

- **External skills bridge:** the patch in [cutover/consumer-bridge.patch](cutover/consumer-bridge.patch)
  is locally tested but is **not yet released or merged** in
  `raidenyn/agentic-development-skills`. An owner/PR must apply, review and release that
  bridge first; only then may the new schema be published to consumers. This task did not
  modify the external repository, push a branch or open a PR.
- **Branch protection:** `.github/workflows/authoring.yml` defines job id/name
  `authoring-check`. The repository administrator must require `authoring-check` on the
  integration branch after its first successful PR run (confirm the active ruleset or
  branch protection before merge and record that confirmation in the PR). This is not
  configured here; a green optional check is insufficient.
- **Pending owner decisions:** D10 (post-review HEAD ordering), D19 (OpenSpec version
  wording/range), D23 (consumer-local required-only Ready gate; the disposable update
  rehearsal's owner answer is test-only), D28–D30 (setup/version/project-scope docs) and
  the Task 14 A5 limitation remain recorded as pending/awaiting owner confirmation in
  [decisions.md](decisions.md) and [review.md](review.md); no unapproved behavior was
  adopted in this cutover.
