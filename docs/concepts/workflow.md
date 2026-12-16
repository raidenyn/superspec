# Workflow

Six phases, ten steps. OpenSpec owns artifacts; Superpowers supplies execution discipline. Delivered rules are authoritative; see the [flowchart](flow.md).

| Phase | Steps |
|---|---|
| 1. Brainstorm | `brainstorm` |
| 2. Artifact creation | `proposal`, `design`, `specs`, `tasks`, `plan` |
| 3. Code implementation | `apply` |
| 4. Spec validation | `verify` |
| 5. Finalization | `finalize` |
| 6. Archival | run by `finalize` |

Owner questions belong in brainstorm; afterwards decide only as `openspec/decision-policy.md` allows, list calls under "Decided without you", and continue.

Brainstorm writes `brainstorm.md` and picks the review mode: `per-artifact` reviews each planning artifact in its step; `batch` reviews all five at `plan`. The owner may override; owner-selected `batch` stays at `tasks`. At `tasks`, a `Source: criteria` `batch` re-checks its criteria; a failed or unsure criterion switches to `per-artifact` with one catch-up review. Missing or invalid mode is `per-artifact`. `design.md` is always written; `tasks` requires `specs` and `design`.

`apply` runs in an isolated worktree with TDD and writes `apply.md`; its reviews use the chosen reviewer. Task reviews keep the executor's cap and loop; the whole-branch review re-reviews changes up to the cap; apply writes no outcome line or writable reviewer fix.

`verify` records `Checked tree` before five checks; a changed tree fails. PASS or PASS_WITH_WARNINGS proceeds; FAIL returns to apply, stopping after iteration 5.

`finalize` gates on the verified tree, merges back, writes `finalize.md`, archives, opens a draft PR, monitors it, runs the head review in every mode over `git diff origin/<base>...HEAD` with archived folder, then marks ready, requests review, arms auto-merge and watches. Missing worktree or detached HEAD takes the escape hatch.

A capped review may get one reviewer fix, checked for stray writes. A stray write, failed fix or `open after check` writes `Stopped:` in `brainstorm.md` or `Head review stopped:` in the PR body and stops until the owner appends `, cleared`; the head PR stays a draft. Clearing a stray-write or `fix failed` stop runs the check round; `open after check` runs none.

# Review outcomes

The review's outcome is one of these four values.

- `clean` when it ended on a round with no critical or high finding.
- `capped` when the cap was reached, you fixed every critical or high finding of the last round (none open, no reviewer fix) and the check round found no critical or high finding.
- `fixed after cap` when the reviewer made the fix after the cap (kept by the owner when its stop was cleared) and the check round found no critical or high finding.
- `owner cleared` when the owner cleared a stray-write or `fix failed` stop without keeping the reviewer's fix and the check round then found no critical or high finding, or cleared an `open after check` stop.

`capped` and `fixed after cap` require a check round without an open critical or high finding. Record the value where the caller says: the planning review's records or the head review's line. Apply reviews write no outcome line.
