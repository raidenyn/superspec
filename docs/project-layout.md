# Project layout (after install)

After running through the [Installation](../README.md#installation) steps, your repository will contain the following Superspec-related files under `openspec/`:

```
openspec/
├── config.yaml                    # schema: superspec
├── decision-policy.md             # what the agent decides, lists and asks (you write it)
└── schemas/
    └── superspec/
        ├── schema.yaml            # artifact pipeline + instructions
        ├── README.md              # purpose, usage, differences from upstream
        ├── INTEGRATION.md         # Superpowers touch points
        ├── rules/                 # shared rule text the steps name
        │   ├── checked-tree.md    # the tree hash verify records and finalize's Gate compares
        │   ├── question-boundary.md  # question boundary for every step after brainstorm
        │   ├── review.md          # review mode, review rule, apply reviews, batched review, re-check, guard
        │   └── stop-check.md      # check for a stopped review fix, every step after brainstorm; also runs the check round after a cleared stop
        └── templates/             # markdown stubs per artifact
            ├── brainstorm.md
            ├── proposal.md
            ├── design.md
            ├── spec.md
            ├── tasks.md
            ├── plan.md
            ├── apply.md
            ├── verify.md
            └── finalize.md
```

| Path | Purpose |
|---|---|
| `openspec/config.yaml` | Sets `schema: superspec` as the default for new changes. A single change can use another schema; name it when you start the change with `openspec-new-change`. |
| `openspec/decision-policy.md` | The repository's decision policy for every step after brainstorm. Not part of the schema folder. |
| `openspec/schemas/superspec/schema.yaml` | Machine-readable schema definition — the artifact pipeline, ordering, and per-artifact `instruction` fields that hand off to Superpowers skills. |
| `openspec/schemas/superspec/README.md` | Purpose, usage, and differences from upstream. |
| `openspec/schemas/superspec/INTEGRATION.md` | Where Superpowers hooks into the schema. |
| `openspec/schemas/superspec/rules/` | Shared rule text the steps name: `checked-tree.md` (the tree hash verify records and finalize's Gate compares), `question-boundary.md` (question boundary), `review.md` (review mode, review rule, apply reviews, batched review, re-check, guard) and `stop-check.md` (check for a review fix stopped for the owner; it also runs the check round after a cleared stop and clears `open after check` stops the owner marked `, cleared`). |
| `openspec/schemas/superspec/templates/` | Markdown stubs copied into a new change directory when the matching artifact is generated. |

Once you start working on changes, OpenSpec adds `openspec/changes/<change-name>/` directories at the same level as `schemas/`, holding the per-change `brainstorm.md`, `proposal.md`, `design.md`, `specs/`, `tasks.md`, `plan.md`, `apply.md`, `verify.md`, and `finalize.md` artifacts. After archival, completed changes move into `openspec/changes/archive/`.

## See also

- [README → Installation](../README.md#installation) — how the layout above gets created
- [docs/workflow.md](workflow.md) — visual overview of the workflow
- [docs/workflow-details.md](workflow-details.md) — what happens inside `openspec/changes/<name>/` for each phase
- [`openspec/schemas/superspec/INTEGRATION.md`](../openspec/schemas/superspec/INTEGRATION.md) — Superpowers touch points
