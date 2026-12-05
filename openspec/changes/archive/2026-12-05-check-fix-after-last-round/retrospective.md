# Retrospective: check-fix-after-last-round

## Wins
- Every planning review ran on a separate reviewer; the per-artifact reviews caught real gaps (resume after a cleared stop, stop-list placement at the head, old stops without a list) before any rule text was written.
- The proof maps all 41 clauses of the old Review rule and all 43 spec scenarios to the new text (`proof/clauses.md`, `proof/scenarios.md`), so the restructure into numbered steps is checked clause by clause.
- Task reviews caught four real defects (old-stop result line, `<artifact>` of a new stop, `<model>` in the new stop line, missing doc points) and the final review one more (scope sentence in `stop-check.md`).

## Misses
- The proposal review hit the cap with a high finding the author fixed unchecked — the very gap this change closes (listed under "Decided without you").
- The artifacts grew detailed: several requirements trip the "very long" validation warning.

## Plan deviations
- The Fable review's 11 findings were folded into the artifacts at the start of apply.
- One extra planning-artifact edit during apply (old-stop exception in the review-mode-selection spec and tasks.md 2.2) and one in the final fix wave (stop-list state for rejected findings).

## Skill/workflow compliance
- The session ran in its own worktree; no second worktree was created. No git identity is configured, so commits use the repository's author `Shadow` per command.
- Behaviour was not exercised by a live toy review that hits the cap (verify: not verified).

## Surprises
- `rejected: <reason>` as a stop-list state turned out to be unreachable (rejected findings count as open at the cap); kept as a harmless clause.

## Promote candidates
- A toy-run harness for review-rule changes (a run mark with `reviewRounds: 1` and a reviewer stub) would let verify exercise the cap path instead of relying on text maps.
