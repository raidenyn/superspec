# SuperSpec

Spec-driven development with OpenSpec governance and Superpowers execution discipline, so one change stays traceable from idea to spec to TDD-verified code and a merged pull request.

SuperSpec is an opinionated OpenSpec schema. OpenSpec owns the artifact pipeline and lifecycle; Superpowers supplies brainstorming, planning, TDD, subagent execution and review skills. Each phase invokes the right skill at the right time, with no OpenSpec fork and no modification to Superpowers skills. Schema version 6; compatible with OpenSpec CLI 2.3.0 or newer (2.3.0 tested) and Superpowers 7.0.2.

## Install

Install and update with the `superspec-setup` skill: it copies `openspec/schemas/superspec/` with a `.superspec-source.yaml` install stamp, supports project-scoped or machine-wide skills and handles updates and migration. Set `schema: superspec` in `openspec/config.yaml`, write `openspec/decision-policy.md`, register the `change.apply.completed` lifecycle action in `openspec/config.yaml` (see the [installation guide](docs/guides/installation.md)), then run `openspec schemas` and `openspec validate --all`.

## Workflow

Every change moves through six phases:

1. **Brainstorm** — clarify the idea, test material assumptions, record the outcome in `brainstorm.md`, choose the review mode (`per-artifact` or `batch`).
2. **Artifact creation** — write `proposal.md`, `design.md`, `specs/*/spec.md`, `tasks.md` and `plan.md`; a separate reviewer reviews them by the chosen mode.
3. **Code implementation** — isolated worktree, TDD, executor reviews, `apply.md` receipt.
4. **Spec validation** — `verify.md` records the checked tree and six checks, repeating apply until it passes.
5. **Finalization** — merge back, archive, draft pull request, monitoring, head review, ready, auto-merge and watch to merge.
6. **Archival** — finalization syncs delta specs into living specs and archives the change.

Owner questions belong in brainstorm. Afterwards the agent decides only what `openspec/decision-policy.md` allows, asks where the policy says so, and lists policy calls in the pull request under "Decided without you". A review stop (`Stopped:` or `Head review stopped:`) waits for the owner to append `, cleared`; a stopped head review keeps the pull request a draft.

Start with the [first change tutorial](docs/tutorials/first-change.md), or read the [workflow guide](docs/concepts/workflow.md).

## Documentation

- [Installation](docs/guides/installation.md)
- [First change](docs/tutorials/first-change.md)
- [Workflow](docs/concepts/workflow.md)
- [Sources and installed layout](docs/reference/layout.md)
- [Fork and upstream differences](docs/reference/fork.md)
- [Contributing and authoring](docs/contributing/authoring.md)

Published docs come from `src/docs/`. The generated `openspec/schemas/superspec/` schema is also built from `src/`; do not edit the generated schema or docs by hand.

## Attribution

Fork of `danielhanold/superspec` at `e1c8f41`; finalize step 4 borrows `obra/superpowers` at `f2cbfbe`. Based on `JiangWay/OpenSpec` — `schemas/sdd-plus-superpowers`. MIT licensed.
