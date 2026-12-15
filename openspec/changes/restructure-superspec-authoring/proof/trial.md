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

Completed planning, batched review, apply, verify and finalize through archive before Draft PR, stopping at the trial boundary. An independent audit found a record-location regression (review result lines were missing from the Review mode entry), a missing finalize template time-note, smaller documentation/instruction gaps, and that finalize re-entry was not exercised. Those findings were fixed in `8caf6fc`, the candidate was rebuilt, and Trial 2 was recorded above before dispatch.
