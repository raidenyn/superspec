---
id: authoring
type: doc
---

# Authoring Superspec

Runtime schema and published docs are generated from typed Markdown sources in `src/`. Edit sources, never generated files: `openspec/schemas/superspec/` and `docs/{tutorials,guides,concepts,reference,contributing}/` are build outputs. The root README is hand-managed; `docs/` contains only current generated documentation.

## Source format

Every source declares exactly two frontmatter fields:

```yaml
---
id: stable-unique-id
type: instruction | procedure | rule | reference | template | doc
---
```

IDs are unique; template IDs are single `.md` filenames and become installed template names. Entry points live in `src/entrypoints/` (instructions); step pairs in `src/steps/<step>/`; reusable units in `src/{shared,review,verification,shipping}/<type>/`; docs under `src/docs/` in the five reserved trees. `src/workflow.yaml` owns manifest fields and binds step instruction/template paths; the apply receipt and top-level `apply:` command are distinct.

## Composition and links

Inline with `{{include:<id>}}`. Relative runtime links need the title `"required"` or `"conditional"` and keep "Follow …" or "If …, follow …" prose. Untitled runtime links are handoffs only to declared workflow instruction roots; documentation navigation links only to published docs. Reference-style local links are rejected; use inline links. The build rebases links and strips metadata, directives and link titles.

Allowed dependencies (includes and titled links):

| Source type | May consume |
|---|---|
| instruction | procedure, rule, reference |
| procedure | procedure, rule, reference |
| rule | rule, reference |
| reference | reference |
| template | none |
| doc | procedure, rule, reference; navigation to docs |

Runtime units never consume documentation. Docs may include or quote runtime rules, procedures and references so quotations propagate, but cannot add runtime obligations or carry execution titles.

## Gates and commands

- `pnpm build` validates and writes owned outputs; `pnpm build --out <dir>` stages a clean copy outside the checkout. Never write through symlinks.
- `pnpm check` runs type-checking, static tests and output comparison; it fails on stale or missing outputs, malformed OpenSpec output, duplicate IDs, unresolved references, orphans, cycles (including conditional edges), duplicate authored prose, dependency violations and every budget. No suppressions; no live agent, search or network is required after install. Run it before commit, in CI and in agent verification.
- `pnpm stats` reports total reachable words per root; it does not gate.
- Budgets: every authored and rendered body is at most 500 words and fewer than 500 lines; instruction plus template at most 800 words; each step, entry point or conditional target at most 1,500 words with at most two successive required hops. Conditional reads reset limits; shared required files count once per unit, inline copies every time.

Optional `repo-search` or search helps find owners; no persistent index is generated. Check candidates against current sources; archived copies can rank.

## Change discipline

The build is maintainer-only: consumers copy the schema without Node, pnpm or TypeScript. Keep orchestration and external skill changes outside this repository. Behavior changes or simplifications require recorded owner approval in the change decision log; preserve baseline behavior until approved and state pending wording honestly. Documentation must account for both planning review modes. See [layout](../reference/layout.md).
