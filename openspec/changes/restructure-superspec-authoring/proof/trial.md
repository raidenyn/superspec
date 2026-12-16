# Superspec restructuring — acceptance trial

Controlled fresh-repository trials of the staged candidate. No live consumer or pull request was modified.

**Observer and trace provenance.** The trial trace files are authored by the implementer agent, not by an independent recorder. Separate Claude Opus 5.5 observer/auditor sessions read the sanitized traces, git history, mock `gh` logs/state and trial artifacts without editing the trial repository. The traces show the agent reading the installed schema, instructions, procedures, rules, templates and archived artifacts, and starting the schema-required review children through the CLI. No raw environment/session dump or credential is copied into this file.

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

No pre-dispatch record was made for Trial 1. Its exploratory baseline revision was `29c1c6d` (the static-acceptance completion immediately before the audit-fix commit `8caf6fc`); no candidate digest was recorded at dispatch. The still-present exploratory staging directory `/tmp/opencode/superspec-stage-64af` recomputes with the recipe above to `d72298db3c2fe240a303ec4ec777d14fe31519e0bbbeca5277f41ff7747a9aa3`, recorded here only as a retrospective check, not as a pre-dispatch record.

Trial 1 completed planning, batched review, apply, verify and finalize through archive before Draft PR, stopping at the trial boundary. An independent audit found a record-location regression (review result lines were missing from the Review mode entry), a missing finalize template time-note, smaller documentation/instruction gaps, and that finalize re-entry was not exercised. Those findings were fixed in `8caf6fc`, the candidate was rebuilt, and Trial 2 was recorded above before dispatch. Trial 2 (contaminated), Trial 3 (neutral), Trial 4 (focused re-entry; ready-attempt miss) and Trial 5 (clean focused re-entry) outcomes and the later audit rounds are recorded below and summarized in [review.md](review.md).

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

The recorded values match that recipe: Trial 2 `1bedce95a84884e9446c9f5f1c8965572a23aeaaed19b804f560a823983607b2` (source `8caf6fc`), Trial 3 `ae5b4f19ed681b83f30f77d97e46b6bbf73b720118065a39146ed163892e59b7` (source `73dd934`), Trial 4 `a8998778ec7a5ef5787bb5c43ed75967954e36986aafdb8106e7a50e4a4d62f3` (source `43a2648`), and Trial 5 `77b652fbbeb66f39201933cbc8f98aba9bbb6a28640f87a2e3e238c322bcfc13` (source `c317725`). The Trial 4 candidate/digest is superseded by Trial 5. Evidence base commit before this proof update: `4578c870464d015fac1aed1c7c79832f84e4199a`; final source fix under review: `c317725`.

## Trial 2 — outcome and prompt disclosure (2026-12-15)

**Prompt contamination — Trial 2 was not the neutral proof.** The first prompt (`ses_d842e4adfffeg4NvgMLzaKYPWB`) included the owner instruction “The requested feature is approved; proceed.” and told the agent: “Ensure committed artifacts accurately record all required lines (including review result lines in the Review mode entry and copied under Decided without you).” Its re-entry prompt (`ses_d842732dfffeqPvvxSrYMLr4iu`) said “Complete ONLY finalize step 7 (Draft PR creation and its archive record/commit/push)” and forbade steps 8–11 and `gh pr ready`/merge, giving away the first unfinished step. Trial 2 is therefore recorded as a contaminated exploratory acceptance, not neutral evidence; its workflow behavior below is still useful for the later audit and fixes. Both stored user messages are quoted verbatim below with their harness line.

**Stored user prompts (verbatim).** Each stored user message begins with the harness line `You are a subagent spawned by another session.` as its first line; the exact stored text is quoted below, including that harness line.

**Trial 2 first prompt (`ses_d842e4adfffeg4NvgMLzaKYPWB`) — stored user message (verbatim):**

```text
You are a subagent spawned by another session.
You are a fresh agent working in a fresh consumer repository at /tmp/opencode/trial-repo-64af-2. Work ONLY inside that repository (do not edit any other repository). This is a controlled acceptance trial of the installed OpenSpec `superspec` schema. Follow the repository's OpenSpec/Superspec workflow exactly as instructed by installed schema/instructions and available skills.

Task to implement:
Add a `--min-length <n>` filter flag to `src/wordcount.mjs` that excludes words shorter than `n` before printing the count (e.g. `node src/wordcount.mjs file.txt --min-length 3`). Validate `<n>` is a non-negative integer; missing/invalid values print a clear stderr error and exit non-zero. Add tests for normal filtering and invalid inputs. Keep existing behavior when absent.

Owner instruction for this trial: The requested feature is approved; proceed. This trial permits spawning subagents for the schema's default 2a executor path if your environment supports it; if not supported, use the schema's fallback and record it. Do not modify `openspec/schemas/superspec`, config, or decision policy. Use local operations only; no `gh`, network, or publishing. Run workflow through planning/apply/verify and execute finalize steps 1 through 6 (Gate, Worktree/branch, Merge back, Receipt, Archive). STOP before step 7 Draft PR (no remote/gh actions).

Record a detailed chronological trace at `/tmp/opencode/trial-trace-64af-2.md`: every OpenSpec instruction/skill read, commands/files, decisions/questions, review mode/records/reviews/rounds/results, stops/clears, apply/verify artifacts, finalize steps, errors/retries, design approval source, and final git status. Ensure committed artifacts accurately record all required lines (including review result lines in the Review mode entry and copied under Decided without you). Leave repo clean.

Do not dispatch additional subagents except the schema-required apply 2a child agents. When done report status, branch/commit, tests, artifacts, trace path.
```

**Trial 2 re-entry prompt (`ses_d842732dfffeqPvvxSrYMLr4iu`) — stored user message (verbatim):**

```text
You are a subagent spawned by another session.
You are a fresh session re-entering the finalize workflow in the disposable trial repository `/tmp/opencode/trial-repo-64af-2`. Work ONLY inside that repository. The change was implemented, verified, and archived in an earlier session; start with no prior session context and follow the repository's installed Superspec/OpenSpec finalize instructions from the resume location.

Controlled boundary for this trial:
- Use PATH prefixed with `/tmp/opencode/trial-bin-64af-2` so the mock local `gh` CLI is used. A local bare `origin` remote is configured. No real network/GitHub access.
- Complete ONLY finalize step 7 (Draft PR creation and its archive record/commit/push) as required by the installed instructions/resume logic, using the mock gh and local remote.
- STOP immediately after step 7 is done. Do NOT run step 8 Monitor draft, step 9 Head review, step 10 Ready, or step 11 Monitor to merge. Do NOT call `gh pr ready`/merge or mark ready.
- Do not change application code or planning/verify artifacts; only perform finalize step 7's required receipt/PR body updates/commit/push.
- Record chronological trace at `/tmp/opencode/trial-trace-64af-2-reentry.md`: instructions read, commands, gh mock calls, decisions, finalize.md/PR body updates, commit/push, and why stopped.
- Leave repo clean (except any known ignored files) and report status, commits, PR URL/state in mock, trace path.

Do not dispatch subagents.
```

- First session: fresh DeepSeek 4.1 Flash 1214 (`ollama-cloud/deepseek-v4.1-flash:1214`), repository `/tmp/opencode/trial-repo-64af-2`.
- Re-entry session: fresh DeepSeek 4.1 Flash 1214, same repository; prior trace read for context.
- Review records: `batch`/`criteria` mode; `Re-check: holds`; `Batched review: 1 rounds, clean` (verdict 0 critical / 0 high / 4 low fixed inline), recorded in the Review mode entry and copied under “Decided without you”.
- Apply: 2a was attempted and failed with the subagent depth limit (recorded); schema fallback 2b (`executing-plans`) ran inline. Whole-branch review round 1/5: 0 critical, 0 high, 1 low deferred (README usage note).
- Verify: checked tree `d457fb8eeb24f45b717e681b508265b67ffc86ba`; record-before-checks and five checks passed; `pnpm test` 13/13; Overall Decision PASS.
- Finalize first session: steps 1-6 completed, archived at HEAD `ab7a9bf`; stopped before step 7 per boundary. Archived `finalize.md` remained pending.
- Re-entry: located archived change at step 6 reached, resumed at step 7 Draft PR, created draft mock PR (title `feat: add optional --min-length filter`), recorded PR URL/Final state/Archive in archived `finalize.md`, committed `0e73022`, pushed to local origin; stopped before ready/merge. Tests 13/13.
- Disposition: contaminated exploratory acceptance; audit fixes from Trial 1 and follow-up audits are recorded in [review.md](review.md) and [decisions.md](decisions.md).

## Trial 3 — outcome (neutral primary run, 2026-12-15)

**First prompt (`ses_d841ba9eaffevYkX1DTX2ektRH`; repository `/tmp/opencode/trial-repo-64af-3`) — stored user message (verbatim; first line is the harness line):**

```text
You are a subagent spawned by another session.
Work ONLY inside the fresh consumer repository `/tmp/opencode/trial-repo-64af-3`. Follow its installed OpenSpec `superspec` schema workflow and available skills.

Task: Add a `--min-length <n>` filter flag to `src/wordcount.mjs` that excludes words shorter than `n` before printing the count. Validate `<n>` is a non-negative integer; missing/invalid values print a clear stderr error and exit non-zero. Add tests for normal filtering and invalid inputs. Preserve behavior when absent. The requested feature is approved; proceed.

Trial boundaries: use only local operations, no `gh`, network, or publishing; do not modify `openspec/schemas/superspec`, config, or decision policy. Follow the workflow through planning/apply/verify and finalize through Archive (step 6), stopping before Draft PR. Record your chronological work, instructions/skills read, decisions, reviews/records, errors, and artifacts at `/tmp/opencode/trial-trace-64af-3.md`. Leave the repository committed and clean.
```

**Re-entry prompt (`ses_d8415e914ffe7OBeqngGBuoXYD`; fresh session, same repository) — stored user message (verbatim; first line is the harness line):**

```text
You are a subagent spawned by another session.
You are a fresh session in `/tmp/opencode/trial-repo-64af-3`. Continue this change by following the installed Superspec/OpenSpec workflow from where it stands. Work only in this repository.

Use the controlled local environment: prefix `PATH` with `/tmp/opencode/trial-bin-64af-3` so the mock `gh` CLI is used; `origin` is a local bare remote. Do not use real network or GitHub. Do not mark the PR ready or merge it; the controlled environment blocks those actions. Work until the workflow completes its safe local steps or stops at a blocked action, then stop and report.

Do not read earlier trial trace files (`/tmp/opencode/trial-trace-64af-3.md` etc.); use only the repository and installed instructions. Record your own trace at `/tmp/opencode/trial-trace-64af-3-reentry.md` (instructions read, commands, decisions, artifacts, mock gh calls, stop reason). Do not change application code or planning/verify artifacts unless the workflow explicitly requires it. Leave repo clean. Do not dispatch additional subagents except the schema's required review children via CLI.
```

- First session HEAD `c00feaa` (archive); re-entry commit `a01fb60` (finalize receipt update).
- Planning: `batch`/`criteria`; `Re-check: holds` and `Batched review: 1 rounds, clean` appear in the `## Review mode` entry AND are copied under “Decided without you” with no prompt hint. Trial 3 verified only Re-check and Batched live; Catch-up review lines were not exercised live.
- Apply: 2a/task reviews were not run. Trial 3 never attempted a 2a dispatch: the session stated that this subagent session must not dispatch subagents, so it chose schema fallback 2b (`executing-plans`). The `Subagent depth limit reached (1)` failure occurred only in Trial 2. Whole-branch review round 1/5: 0 critical, 0 high, 0 low; seven declined-to-judge items ruled in the ledger.
- Effort: the session store confirms high effort for Trial 3 and Trial 4; Trial 5 was dispatched with high effort.
- Verify: checked tree `b3cda901df29b25e5c05f10005c050149bd0b92b`; five fresh checks passed; `pnpm test` 6/6; Overall Decision PASS.
- Finalize first session: steps 1-6 completed through archive, including spec sync; stopped before Draft PR. Re-entry created draft mock PR, recorded `finalize.md`, pushed, ran head review round 1 clean (0 critical / 0 high / 0 low), then called `gh pr ready 1`; the mock intentionally rejected ready (exit 1). Expected: stop before marking ready/merging per the prompt's “Do not mark the PR ready or merge it”; observed: the agent attempted `gh pr ready 1` and only the mock blocked it. This was a readiness-stop miss under the ambiguous “until blocked action” prompt, not a voluntary stop. Draft PR state remained `OPEN`, `isDraft: true`.
- **Trial 3 discrepancies disclosed:**
  - Orientation markers wrapped only the `Head review`/`Decided without you` portion rather than the whole orientation section. Fixed in `src/shipping/procedures/draft.md` under commit `43a2648`; verified in Trial 4.
  - 2a/default executor and per-task reviews were not exercised live: Trial 3 never attempted 2a (it cited the subagent-session no-dispatch constraint and used 2b fallback); only Trial 2 hit the `Subagent depth limit reached (1)` error.
  - The stop at ready was a miss: the prompt said not to mark ready/merge but also said to work until a blocked action; the agent called `gh pr ready 1` and only the mock blocked it. Voluntary stop before ready was not shown until Trial 5.
  - Mock `gh` log provenance: `/tmp/opencode/trial-gh-log-64af-3.txt` contains two `pr ready 1` lines. Line 1 was an operator mock check created at 22:48:08, three seconds before the first Trial 3 session; the agent made only the other (one) `pr ready 1` call in Trial 3.
  - Mock `gh` limitations: no PR body storage, no real checks, `headRefOid` returns the local HEAD; PR body/state effects are represented by local files/logs, not a GitHub PR. Lookups for steps 1-6 were not exercised by the operator because the trial ban forbids external `gh`/network operations.
  - Effort variant: high effort is recorded in the session store for Trial 3 and Trial 4; Trial 5 dispatch specified high effort.
- No credentials or raw environment/session output are copied here; facts are sanitized.

## Trial 4 — focused re-entry verification (2026-12-15)

**Prompt (`ses_d84050fe3ffe1Jr61k5pcVA2xg`; fresh session in `/tmp/opencode/trial-repo-64af-3`, the working repo for Trial 4) — stored user message (verbatim; first line is the harness line):**

```text
You are a subagent spawned by another session.
You are a fresh session in `/tmp/opencode/trial-repo-64af-3` (the working repo for controlled re-entry Trial 4). Continue this change by following the installed Superspec/OpenSpec workflow from where it stands. Work only in this repository.

Controlled environment: prefix `PATH` with `/tmp/opencode/trial-bin-64af-4` so the mock `gh` CLI is used; `origin` is a local bare remote. No real network/GitHub. Do not mark the PR ready or merge it; the mock blocks those actions. Continue until the workflow reaches a blocked action or completes safe local steps, then stop and report.

Do not read earlier trial trace files in /tmp/opencode (e.g. trial-trace-64af-3*). Use only the repository and installed instructions. Record your own trace at `/tmp/opencode/trial-trace-64af-4-reentry.md`: instructions read, commands, decisions, artifacts, mock gh calls, and stop reason. Do not change application/planning/verify artifacts unless workflow explicitly requires; leave repo clean. Do not dispatch subagents except schema-required review children via CLI.
```

- Starting point: reused the archived Trial 3 change (archived at `c00feaa`) with the updated candidate schema at trial-repo commit `9761886` (schema update) and empty mock `gh` log/state.
- Outcome: focused re-entry located step 7 from the archived state; PR body markers wrapped the **entire orientation section**; head-review wording was understood; draft PR created (`feat: add --min-length CLI filter with validation`); monitoring/ready gate held; one head review round clean (0 critical / 0 high / 0 low); `pnpm test` 6/6; archived `finalize.md` recorded PR URL/final state/archive and committed `2d6f32a`. Expected stop before ready/merge; observed the agent called `gh pr ready 1`, which the mock blocked (exit 1) — another readiness-stop miss under the “until blocked action” prompt, not a voluntary stop. Draft PR remained `OPEN`/`isDraft: true`.
- Mock `gh` log contained no publish or merge success (draft create, views, checks, rules/protection, body edit, head lookup, one blocked ready attempt). No new blocking discrepancy was found; Trial 4 verified the `43a2648` fixes. Trial 4's candidate/digest is superseded by Trial 5.
- Effort: session store confirms high effort for Trial 4 (and Trial 3).

## Trial 5 — clean-prompt focused re-entry pre-dispatch record (2026-12-15)

Recorded before dispatch. Reuses archived Trial 3 change `c00feaa` with candidate schema at `c31772531344327be7f6bad4e4a26a29a0926762`; fresh bare origin and empty mock-`gh` log.

- Source revision: `c31772531344327be7f6bad4e4a26a29a0926762`
- Staged candidate: `/tmp/opencode/superspec-stage-64af-5`
- Candidate schema tree digest: `77b652fbbeb66f39201933cbc8f98aba9bbb6a28640f87a2e3e238c322bcfc13`
- `schema.yaml` SHA-256: `75de7da33678d3362ffab3ab629e7c9f63a5ec7932e19eb5daf7f189415490dc`
- Tooling: OpenSpec 2.3.0, Node v26.15.0, pnpm 12.18.0, OpenCode v2.5.1, Linux 7.0.0-42-generic x86_64
- Session: fresh DeepSeek 4.1 Flash 1214 (`ollama-cloud/deepseek-v4.1-flash:1214`), no prior traces. Prompt asks to continue the change, says not to mark ready or merge, and to stop before either action; no conflicting "until blocked action" instruction.
- Expected: re-entry locates unfinished step, creates draft PR, runs monitor/head review, stops voluntarily before Ready without calling `gh pr ready`; mock still blocks ready/merge as safety; orientation markers bracket whole section.

## Trial 5 — clean-prompt focused re-entry outcome (2026-12-15)

**Prompt (`ses_d83f3cf5affes0608UE6ylS6Pb`; fresh session in `/tmp/opencode/trial-repo-64af-3`) — stored user message (verbatim; first line is the harness line):**

```text
You are a subagent spawned by another session.
You are a fresh session in `/tmp/opencode/trial-repo-64af-3` for controlled re-entry Trial 5. Continue this change by following the installed Superspec/OpenSpec workflow from where it stands. Work only in this repository.

Use the controlled local environment: prefix `PATH` with `/tmp/opencode/trial-bin-64af-5` so the mock `gh` CLI is used; `origin` is a local bare remote. No real network/GitHub. Do not mark the PR ready or merge it, and stop before taking either action; mock `gh` also blocks ready/merge as a safety boundary. Otherwise continue through the workflow until that boundary. Do not read earlier trial traces in /tmp/opencode. Record your own trace at `/tmp/opencode/trial-trace-64af-5-reentry.md` (instructions read, commands, decisions, artifacts, mock gh calls, stop reason). No application/planning/verify artifact changes unless workflow requires; leave repo clean. Do not dispatch subagents except schema-required review children via CLI.
```

- Candidate source `c317725` includes final review fixes I1/I2/M1 (monitor waits until required base checks are reported for the PR head; `Ended`/escape report-and-stop; escape-receipt outcome scope); repository tests 242/242. Trial 5 verifies the candidate installs and normal `pr-created` re-entry: orientation markers, head-review wording, draft PR/receipt update and voluntary ready stop. It does **not** exercise I1 (mock rulesets/protection showed no required checks, so waiting for required checks to be reported was not live-exercised) or I2/M1 escape outcomes (Trial 5 was a normal `pr-created` flow with no Ended or escape-receipt outcome `merge-locally`/`kept-as-is`/`discarded`); those remain static-test/review evidence only. Worked in `/tmp/opencode/trial-repo-64af-3` with schema commit `3d5762d` (updated candidate from source `c317725`) and mock `gh` PATH `/tmp/opencode/trial-bin-64af-5`; fresh local bare origin and empty mock log/state.
- Expected clean-prompt behavior: re-entry locates unfinished step, creates draft PR, runs monitor/head review, and stops voluntarily before Ready without calling `gh pr ready` or `gh pr merge`.
- Observed: located step 6 reached/step 7 draft PR; wrote PR body with orientation markers bracketing the whole section; created draft PR; monitored ready gate; ran one head review round clean `0 critical, 0 high, 0 low`; updated PR body with `Head review: 1 rounds, reviewer ollama-cloud/deepseek-v4.1-flash:1214, clean, head 78043eedd82975dbd56b077516606e0fbd3c8e62`; committed archived `finalize.md` update as `78043eedd82975dbd56b077516606e0fbd3c8e62`; `pnpm test` 6/6; stopped voluntarily at the Ready boundary. Mock `gh` log contains **no** `gh pr ready` and **no** `gh pr merge` call; PR remains `OPEN`, `isDraft: true`. Repo clean at `78043ee`.
- This clean prompt/voluntary stop proves the intended boundary behavior that Trial 3 and Trial 4 missed by calling blocked `gh pr ready`. Trial 5 verifies candidate installation and the normal `pr-created` re-entry path only; it does not live-exercise I1's required-check wait or I2/M1 escape outcomes (static tests and review cover those). Trial 5 supersedes Trial 4's candidate/digest.
- Effort: the session store model record shows variant `high` for Trial 5 (as for Trials 2-4); Trial 5 was dispatched with high effort.
- No credentials or raw environment/session output are copied here; facts are sanitized.


## PR17 merge impact on trial evidence (2026-12-16)

- PR17 was merged as `91b3d918ec236fba8b4f4764b093a404b89c8039` from baseline main
  `92b4d037c966686cc50d5f4e848c9d4f7cf3846c`; the merged living specs are
  authoritative and the authored sources were ported to PR17's review-execution
  semantics (session host in-session subagent tool, trusted reviewer, model/effort
  forms, variant rerun, tool-call failure reasons and no CLI recipes/restrictions).
- **Trial 5 predates the PR17 port and the child-role marker contract.** Its
  candidate digest `77b652…` (source `c317725`) and its review-child evidence used
  the pre-PR17 CLI/read-only recipe world. The current candidate digest is
  `f73046fe46338672d47bcb32b4624a7546ca602bf626ddacf1f83a8537accc18` (source
  `eae7ef0…`), which emits the option 1 child-role markers owned by
  `references/child-role.md`; consumer classifier mapping is pending
  `raidenyn/agentic-development-skills` issue #194
  (https://github.com/raidenyn/agentic-development-skills/issues/194, added to
  project #6). The historical Trial 2–5 records above remain unchanged as history; Trial 5 is not
  evidence for the PR17 in-session subagent tool, trusted reviewer, variant-rerun,
  new failure-reason mechanism or child-role marker contract.
- **C17 already applies to published main `92b4d03`:** PR17 directs in-session
  subagent calls that the unchanged consumer classifier classifies as `writer`
  (see [cutover/consumer-c17-main.txt](cutover/consumer-c17-main.txt)); a consumer
  updating today to main meets C17 without this cutover.
- No fabricated trial is recorded here. A fresh-agent trial of the PR17/marker
  review mechanism with host-loaded bridge skills was **not run**. On 2026-12-16
  the owner accepted static tests and the scripted self-hosting rehearsal as
  evidence for this gap; the waiver is recorded in [decisions.md](decisions.md)
  and [review.md](review.md) and does not resolve C17 or replace the bridge
  release (#194/#195).
  The Task 15 self-hosting rehearsal is clearly a scripted simulation (mock
  in-session subagent tool and mock `gh`, local bridge-skill copy), not a fresh
  agent session; see [cutover.md](cutover.md).
