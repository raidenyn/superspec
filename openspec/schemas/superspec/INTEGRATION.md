# OpenSpec × Superpowers Integration

> How the `superspec` schema, version 6, connects the two. Read it before changing the schema. The rules are in [schema.yaml](./schema.yaml) and the rule files in [rules/](./rules/).

OpenSpec governs the artifacts (what to build). Superpowers supplies the execution skills (how to build it). The integration is text only: the schema's `instruction` fields tell the agent which skill to run and what to override. Neither the skills nor the OpenSpec CLI is modified. The statements about skill behavior below were checked against Superpowers 7.0.2.

## Touch points

| Superpowers skill | Where | How it is reached |
|---|---|---|
| `superpowers:brainstorming` | `brainstorm` instruction | invoked |
| `superpowers:writing-plans` | `plan` instruction | invoked |
| `superpowers:using-git-worktrees` | apply step 1 | invoked |
| `superpowers:subagent-driven-development` | apply step 2a | invoked; its task reviews and whole-branch review follow the Apply reviews section of `rules/review.md` |
| `superpowers:executing-plans` | apply step 2b | invoked only without subagent support; it loads test-driven development itself and ends with a whole-branch review, which follows the Apply reviews section of `rules/review.md` and runs on a separate reviewer in place of its self-review |
| `superpowers:test-driven-development` | inside apply | indirect: every plan task follows it; `executing-plans` loads it, and under 2a implementers follow it only when the task says to, so apply tells the executor to say so |
| `superpowers:requesting-code-review` | inside apply | indirect: both executors use its reviewer template for the whole-branch review (2a also reviews each task with its own prompt); the Apply reviews section of `rules/review.md` chooses the reviewer and the review prompt |
| `superpowers:finishing-a-development-branch` | finalize escape hatch | invoked only there; apply tells the executors not to run it |

| OpenSpec skill | Where |
|---|---|
| `openspec-apply-change` | runs the apply phase |
| `openspec-verify-change` | `verify` instruction |
| `openspec-archive-change` | finalize ship flow |

## DAG and injection points

```text
brainstorm   ◄── superpowers:brainstorming
 ├──► design ─────────────┐
 └──► proposal            │
        └──► specs        │
               └──► tasks ◄┘
                      └──► plan     ◄── superpowers:writing-plans
                             └──► apply      ◄── openspec-apply-change
                                    │            superpowers:using-git-worktrees
                                    │            superpowers:subagent-driven-development
                                    │            (or superpowers:executing-plans)
                                    └──► verify     ◄── openspec-verify-change
                                           └──► finalize   ◄── openspec-archive-change
                                                               (escape hatch:
                                                                superpowers:finishing-a-development-branch)
```

- `tasks` requires `specs` and `design`, so the artifacts the apply phase depends on include `design`.
- `apply` is a node so that `verify` can require it; its instruction body is the top-level `apply:` block, which tracks `tasks.md`.
- The DAG checks only that files exist. Verify outcomes, the apply and verify loop and the ship flow are rules in the instructions.
- `proposal`, `design`, `specs`, `tasks` and `plan` are reviewed by a separate reviewer by the review mode: one by one, or once together at `plan`; when the re-check at `tasks` switches a change to per-artifact, those written so far get one catch-up review together. The head before ready (finalize step 9) is reviewed in every mode. Each review runs for a capped number of rounds, then, when the cap is reached with a critical or high finding, any fix made after it gets one more read-only round, the check round. In apply, the executor's task reviews and whole-branch review run on the reviewer the same rule chooses (Apply reviews). The rule is in `rules/review.md`: the session host's in-session subagent tool starts each reviewer, trusted as it is (on Claude Code it cannot pin a model id; on OpenCode it cannot restrict writes).

## Borrowed logic

Part of the `finalize` instruction is adapted from `superpowers:finishing-a-development-branch`. The attribution, the upstream commit and when to port changes are at the end of that instruction in [schema.yaml](./schema.yaml).

## Related

- [schema.yaml](./schema.yaml): the schema
- [README.md](./README.md): purpose, usage and fork notes
- [rules/](./rules/): the review, question boundary and stop check rules
- [templates/](./templates/): artifact templates
- [obra/superpowers](https://github.com/obra/superpowers): skill source
