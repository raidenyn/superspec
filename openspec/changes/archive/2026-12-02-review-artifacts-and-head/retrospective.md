# Retrospective: review-artifacts-and-head

## Wins
- Every task and the whole branch were reviewed by a separate Opus reviewer; the final review found no critical issue and its two Important findings were real (a contradicting pre-existing sentence in `plan`, an ambiguous dependency set).
- The planning review earlier caught 6 high findings before any implementation (stale base for the head diff, undefined "open", an unusable trial setup).
- The trial was run live on both hosts and found a hard read-only child only for OpenCode standalone.

## Misses
- Both proof runs ended before their round cap, so the stop at the cap and the writable fix were never exercised live.
- Task 5's first excerpt misstated the reviewer's findings (one low instead of four) until review.
- The "tail -6" evidence for the re-probes in Task 3 was thin; a second request was needed for command output.

## Plan deviations
- The planning paragraph's writable-fix sentence and the `<n>` / `<rounds>` naming were reworded after implementation; the spec, design, plan and proof files were updated to match.
- A `capped` outcome was added to the head-review line after the final review.
- The review model for this change's own reviews was Opus on the owner's request, not the session's own model the paragraph defaults to.

## Skill/workflow compliance
- The controller fixed one Minor itself in Task 1 (ledgered as a ruling); all other fixes went to implementers.
- No git identity existed on the machine; commits used per-command `-c` flags.

## Surprises
- `OPENCODE_CONFIG_CONTENT` is ignored by the shared OpenCode service; `--standalone` is required.
- The in-session Claude Agent tool accepts only model aliases, so exact model ids need the nested CLI.

## Promote candidates
- A head-review outcome and resume rule may need a round-count record if interrupted reviews prove costly.
- `superspec-setup` should carry this schema text to other repositories (task `…/4`).
