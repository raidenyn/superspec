# Agent and contributor verification

Edit authored sources under `src/`. Do not edit generated files by hand:
`openspec/schemas/superspec/` and the reserved
`docs/{tutorials,guides,concepts,reference,contributing}/` trees are built from
`src/` by `pnpm build`. Preserve hand-authored files outside those trees.

Run `pnpm check` after turn edits; it stays under 5 seconds: type-check, fast
unit tests, output comparison, budgets and static copy-only checks. Before final
handoff and in CI, run `pnpm check:full`: it adds the full test suite and
OpenSpec CLI copy-only validation. Any failure, stale, missing or orphan output
exits nonzero. There are no suppressions: fix the source or rebuild instead of
bypassing a check.

- Build owned outputs: `pnpm build`
- Run the fast turn check: `pnpm check`
- Run the full final gate: `pnpm check:full`
- Run all tests: `pnpm test`
- Run fast unit tests only: `pnpm test:fast`
- Inspect reachable context (non-gating): `pnpm stats`

`repo-search` is optional for code navigation. The checks need no agents,
search tools or network after dependencies and the OpenSpec CLI are installed.

See [docs/contributing/authoring.md](docs/contributing/authoring.md) and
[docs/reference/layout.md](docs/reference/layout.md).
