# Agent and contributor verification

Edit authored sources under `src/`. Do not edit generated files by hand:
`openspec/schemas/superspec/` and the reserved
`docs/{tutorials,guides,concepts,reference,contributing}/` trees are built from
`src/` by `pnpm build`. Preserve hand-authored files outside those trees.

Run `pnpm check` after changes. It type-checks, runs the static tests, compares a
clean render with the committed generated schema and reserved docs, enforces the
body, pair, context and depth budgets with actual, limit and excess in each
diagnostic, and validates a copy-only OpenSpec delivery of the schema. Any
failure, stale, missing or orphan output exits nonzero. There are no
suppressions: fix the source or rebuild instead of bypassing a check.

- Build owned outputs: `pnpm build`
- Run all checks: `pnpm check`
- Run static tests only: `pnpm test`
- Inspect reachable context (non-gating): `pnpm stats`

`repo-search` is optional for code navigation. `pnpm check` needs no agents,
search tools or network after dependencies and the OpenSpec CLI are installed.

See [docs/contributing/authoring.md](docs/contributing/authoring.md) and
[docs/reference/layout.md](docs/reference/layout.md).
