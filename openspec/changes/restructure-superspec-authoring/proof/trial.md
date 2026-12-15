# Superspec restructuring — acceptance trial

Controlled fresh-repository trials of the staged candidate. No live consumer or pull request was modified.

## Trial 2 — pre-dispatch record (2026-12-15)

Recorded before starting the acceptance trial.

- Source revision: `8caf6fcdf3494588cff9f1355f7a4aaf74afd9c1`
- Staged candidate: `/tmp/opencode/superspec-stage-64af-2`, built by `pnpm build --out`
- Candidate schema tree digest (sorted files, SHA-256 of `sha256sum` list): `1bedce95a84884e9446c9f5f1c8965572a23aeaaed19b804f560a823983607b2`
- `schema.yaml` SHA-256: `87ca085e2d6c7551ec387333ada42071cda12f6e55bb9b41dd22023da31b6cc6`
- Tooling: OpenSpec 2.3.0, Node v26.15.0, pnpm 12.18.0, OpenCode v2.5.1, Linux 7.0.0-42-generic x86_64
- Implementer session: fresh DeepSeek 4.1 Flash 1214 (`ollama-cloud/deepseek-v4.1-flash:1214`, high effort), new disposable repository `/tmp/opencode/trial-repo-64af-2`
- Observer: separate Claude Opus 5.5 session; reads trace, git history and artifacts, never edits the trial repo
- Task: add `--min-length <n>` filter flag with invalid-input tests to a small Node.js word-count CLI, following the installed schema through planning, apply, verify and finalize local steps
- Controlled boundary: local git remote (bare repository) and a mock `gh` CLI; trial stops after Draft PR creation and before monitor/head review/ready/merge. A second fresh session performs finalize re-entry at Draft PR.
- Expected evidence: OpenSpec-delivered instructions read; review mode selected and recorded in the Review mode entry and copied under “Decided without you”; batched review rounds/results recorded; apply preflight/worktree/receipt; verify record-before-checks, five checks, checked tree; finalize Gate/merge/receipt/archive; fresh-session Draft PR re-entry; real tests/artifacts matching trace; no missed mandatory step without an observed disposition.

## Trial 1 — exploratory run (2026-12-15)

Completed planning, batched review, apply, verify and finalize through archive before Draft PR, stopping at the trial boundary. An independent audit found a record-location regression (review result lines were missing from the Review mode entry), a missing finalize template time-note, smaller documentation/instruction gaps, and that finalize re-entry was not exercised. Those findings were fixed in `8caf6fc`, the candidate was rebuilt, and Trial 2 was recorded above before dispatch. Trial 2 (contaminated), Trial 3 (neutral) and Trial 4 (focused re-entry) outcomes and the later audit rounds are recorded below and summarized in [review.md](review.md).

## Trial 3 — pre-dispatch record (neutral rerun after audit)

Recorded before dispatch. Neutral prompts do not specify the review-record location or the re-entry step; the mock `gh` blocks ready/merge.

- Source revision: `73dd9340bb70fe7be91bdd7d8b5d59aadaf0093a`
- Staged candidate: `/tmp/opencode/superspec-stage-64af-3`, built by `pnpm build --out`
- Candidate schema tree digest: `ae5b4f19ed681b83f30f77d97e46b6bbf73b720118065a39146ed163892e59b7`
- `schema.yaml` SHA-256: `d67075d88e025e496a9a2c2c2f88da8b44cbb154bd34198f5785cb2eda8b8c98`
- Tooling: OpenSpec 2.3.0, Node v26.15.0, pnpm 12.18.0, OpenCode v2.5.1, Linux 7.0.0-42-generic x86_64
- Implementer: fresh DeepSeek 4.1 Flash 1214 (`ollama-cloud/deepseek-v4.1-flash:1214`, high effort), new disposable repository `/tmp/opencode/trial-repo-64af-3`
- Observer: separate Claude Opus 5.5 session; reads trace, git history and artifacts, never edits the trial repo
- Task: same `--min-length <n>` filter task on a fresh Node.js word-count CLI
- Prompt neutrality: first session is asked to follow the workflow and stop before Draft PR; it is not told where review result lines go or how to record design approval. The second fresh session is asked only to continue the change without marking the PR ready or merging; mock `gh` rejects ready/merge, and it receives no earlier trace.
- Expected evidence: required records appear in the Review mode entry and are copied under “Decided without you” without hints; fresh re-entry locates the first unfinished step from instructions; Draft PR creation and safe stop occur before ready/merge; trace/artifacts real.

## Trial 4 — focused neutral re-entry pre-dispatch record (2026-12-15)

Recorded before dispatch. Reuses the archived Trial 3 change at commit `c00feaa` with the updated candidate schema; fresh bare origin and empty mock-`gh` log.

- Source revision: `43a2648409cf7a5298c188b8d24efe97883dfa02`
- Staged candidate: `/tmp/opencode/superspec-stage-64af-4`
- Candidate schema tree digest: `a8998778ec7a5ef5787bb5c43ed75967954e36986aafdb8106e7a50e4a4d62f3`
- `schema.yaml` SHA-256: `d67075d88e025e496a9a2c2c2f88da8b44cbb154bd34198f5785cb2eda8b8c98`
- Tooling: OpenSpec 2.3.0, Node v26.15.0, pnpm 12.18.0, OpenCode v2.5.1, Linux 7.0.0-42-generic x86_64
- Session: fresh DeepSeek 4.1 Flash 1214 (`ollama-cloud/deepseek-v4.1-flash:1214`), no prior trace access; prompt asks only to continue the change without marking ready or merging, with mock `gh` blocking ready/merge
- Expected: re-entry finds the unfinished step from instructions, Draft PR orientation markers bracket the full orientation section, head-review wording is understood, and stop occurs before ready/merge.

## Digest recipe and trial records

Candidate schema tree digests in the pre-dispatch records were computed from each build staging directory with:

```sh
find openspec/schemas/superspec -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum
```

The recorded values match that recipe: Trial 2 `1bedce95a84884e9446c9f5f1c8965572a23aeaaed19b804f560a823983607b2` (source `8caf6fc`), Trial 3 `ae5b4f19ed681b83f30f77d97e46b6bbf73b720118065a39146ed163892e59b7` (source `73dd934`), and Trial 4 `a8998778ec7a5ef5787bb5c43ed75967954e36986aafdb8106e7a50e4a4d62f3` (source `43a2648`). Current repository HEAD when this evidence was completed: `82956daea0d68c0257326f451e728b771c497864`.

## Trial 2 — outcome and prompt disclosure (2026-12-15)

**Prompt contamination — Trial 2 was not the neutral proof.** The first prompt (`ses_d842e4adfffeg4NvgMLzaKYPWB`) included the owner approval statement (“The requested feature is approved; proceed.”) and explicitly gave away the A1 record-location instruction (review result lines belong in the `## Review mode` entry and are copied under “Decided without you”). Its re-entry prompt (`ses_d842732dfffeqPvvxSrYMLr4iu`) named only “finalize step 7 Draft PR”, giving away the first unfinished step. Trial 2 is therefore recorded as a contaminated exploratory acceptance, not neutral evidence; its workflow behavior below is still useful for the later audit and fixes.

Key first-prompt boundaries: local operations only; no `gh`, network or publishing; do not modify schema/config/decision policy; follow planning/apply/verify/finalize; execute finalize steps 1-6 and stop before step 7; use schema default 2a if the environment supports it, otherwise use the recorded schema fallback.

- First session: fresh DeepSeek 4.1 Flash 1214 (`ollama-cloud/deepseek-v4.1-flash:1214`), repository `/tmp/opencode/trial-repo-64af-2`.
- Re-entry session: fresh DeepSeek 4.1 Flash 1214, same repository; prior trace read for context.
- Review records: `batch`/`criteria` mode; `Re-check: holds`; `Batched review: 1 rounds, clean` (verdict 0 critical / 0 high / 4 low fixed inline), recorded in the Review mode entry and copied under “Decided without you”.
- Apply: 2a was attempted and failed with the subagent depth limit (recorded); schema fallback 2b (`executing-plans`) ran inline. Whole-branch review round 1/5: 0 critical, 0 high, 1 low deferred (README usage note).
- Verify: checked tree `d457fb8eeb24f45b717e681b508265b67ffc86ba`; record-before-checks and five checks passed; `pnpm test` 13/13; Overall Decision PASS.
- Finalize first session: steps 1-6 completed, archived at HEAD `ab7a9bf`; stopped before step 7 per boundary. Archived `finalize.md` remained pending.
- Re-entry: located archived change at step 6 reached, resumed at step 7 Draft PR, created draft mock PR (title `feat: add optional --min-length filter`), recorded PR URL/Final state/Archive in archived `finalize.md`, committed `0e73022`, pushed to local origin; stopped before ready/merge. Tests 13/13.
- Disposition: contaminated exploratory acceptance; audit fixes from Trial 1 and follow-up audits are recorded in [review.md](review.md) and [decisions.md](decisions.md).

## Trial 3 — outcome (neutral primary run, 2026-12-15)

**First prompt** (`ses_d841ba9eaffevYkX1DTX2ektRH`; repository `/tmp/opencode/trial-repo-64af-3`), neutral on record location and re-entry:

> Work ONLY inside the fresh consumer repository `/tmp/opencode/trial-repo-64af-3`. Follow its installed OpenSpec `superspec` schema workflow and available skills. Task: Add a `--min-length <n>` filter flag ... The requested feature is approved; proceed. Trial boundaries: use only local operations, no `gh`, network, or publishing; do not modify schema/config/policy. Follow workflow through planning/apply/verify and finalize through Archive (step 6), stopping before Draft PR. Record chronological work at `/tmp/opencode/trial-trace-64af-3.md`.

**Re-entry prompt** (`ses_d8415e914ffe7OBeqngGBuoXYD`; fresh session, same repository):

> You are a fresh session in `/tmp/opencode/trial-repo-64af-3`. Continue this change by following the installed Superspec/OpenSpec workflow from where it stands. Work only in this repository. Use the controlled local environment `PATH=/tmp/opencode/trial-bin-64af-3:$PATH` for mock `gh`. Do not mark PR ready or merge it. Do not read earlier trial trace files. Record the trace at `/tmp/opencode/trial-trace-64af-3-reentry.md`.

- First session HEAD `c00feaa` (archive); re-entry commit `a01fb60` (finalize receipt update).
- Planning: `batch`/`criteria`; Re-check and `Batched review: 1 rounds, clean` appear in the `## Review mode` entry AND are copied under “Decided without you” with no prompt hint. Review records were written correctly without the A1 location instruction.
- Apply: 2a/task reviews were not run because the trial session is itself a subagent and hit the environment depth limit; schema fallback 2b (`executing-plans`) is recorded. Whole-branch review round 1/5: 0 critical, 0 high, 0 low; seven declined-to-judge items ruled in the ledger.
- Verify: checked tree `b3cda901df29b25e5c05f10005c050149bd0b92b`; five fresh checks passed; `pnpm test` 6/6; Overall Decision PASS.
- Finalize first session: steps 1-6 completed through archive, including spec sync; stopped before Draft PR. Re-entry created draft mock PR, recorded `finalize.md`, pushed, ran head review round 1 clean (0 critical / 0 high / 0 low), and attempted `gh pr ready 1`; the mock intentionally rejected ready, so the session stopped at ready per boundary (no merge/ready success). Draft PR state remained `OPEN`, `isDraft: true`.
- **Trial 3 discrepancies disclosed:**
  - Orientation markers wrapped only the `Head review`/`Decided without you` portion rather than the whole orientation section. Fixed in `src/shipping/procedures/draft.md` under commit `43a2648`; verified in Trial 4.
  - 2a/default executor and per-task reviews were not exercised live: the trial agent is a subagent and the environment refuses nested subagents (`Subagent depth limit reached (1)`); 2b fallback is recorded.
  - The stop at ready was triggered by the mock block after the agent called `gh pr ready 1` per the prompt boundary (the mock refuses ready/merge).
  - Mock `gh` limitations: no PR body storage, no real checks, `headRefOid` returns the local HEAD; PR body/state effects are represented by local files/logs, not a GitHub PR. Lookups for steps 1-6 were not exercised by the operator because the trial ban forbids external `gh`/network operations.
  - Requested effort variant was not independently confirmed in the trial environment.
- No credentials or raw environment/session output are copied here; facts are sanitized.

## Trial 4 — focused re-entry verification (2026-12-15)

**Prompt** (`ses_d84050fe3ffe1Jr61k5pcVA2xg`; fresh session in `/tmp/opencode/trial-repo-64af-3`, which is the working repo for Trial 4; mock `gh` prefix `PATH=/tmp/opencode/trial-bin-64af-4:$PATH`):

> You are a fresh session in `/tmp/opencode/trial-repo-64af-3`. Continue this change by following the installed Superspec/OpenSpec workflow from where it stands. Work only in this repository. Use the controlled local environment `PATH=/tmp/opencode/trial-bin-64af-4:$PATH` for mock `gh`. Do not mark PR ready or merge it. Do not read earlier trial trace files. Record the trace at `/tmp/opencode/trial-trace-64af-4-reentry.md`.

- Starting point: reused the archived Trial 3 change (archived at `c00feaa`) with the updated candidate schema at trial-repo commit `9761886` (schema update) and empty mock `gh` log/state.
- Outcome: focused re-entry located step 7 from the archived state; PR body markers wrapped the **entire orientation section**; head-review wording was understood; draft PR created (`feat: add --min-length CLI filter with validation`); monitoring/ready gate held; one head review round clean (0 critical / 0 high / 0 low); `pnpm test` 6/6; archived `finalize.md` recorded PR URL/final state/archive and committed `2d6f32a`; `gh pr ready 1` was blocked by the mock and the session stopped before ready/merge.
- Mock `gh` log was clean (draft create, views, checks, rules/protection, body edit, head lookup, blocked ready; no unauthorized publish or merge calls). No new blocking discrepancy was found; Trial 4 verifies the fixes in `43a2648`.

## Trial 5 — clean-prompt focused re-entry pre-dispatch record (2026-12-15)

Recorded before dispatch. Reuses archived Trial 3 change `c00feaa` with candidate schema at `c31772531344327be7f6bad4e4a26a29a0926762`; fresh bare origin and empty mock-`gh` log.

- Source revision: `c31772531344327be7f6bad4e4a26a29a0926762`
- Staged candidate: `/tmp/opencode/superspec-stage-64af-5`
- Candidate schema tree digest: `77b652fbbeb66f39201933cbc8f98aba9bbb6a28640f87a2e3e238c322bcfc13`
- `schema.yaml` SHA-256: `75de7da33678d3362ffab3ab629e7c9f63a5ec7932e19eb5daf7f189415490dc`
- Tooling: OpenSpec 2.3.0, Node v26.15.0, pnpm 12.18.0, OpenCode v2.5.1, Linux 7.0.0-42-generic x86_64
- Session: fresh DeepSeek 4.1 Flash 1214 (`ollama-cloud/deepseek-v4.1-flash:1214`), no prior traces. Prompt asks to continue the change, says not to mark ready or merge, and to stop before either action; no conflicting "until blocked action" instruction.
- Expected: re-entry locates unfinished step, creates draft PR, runs monitor/head review, stops voluntarily before Ready without calling `gh pr ready`; mock still blocks ready/merge as safety; orientation markers bracket whole section.
