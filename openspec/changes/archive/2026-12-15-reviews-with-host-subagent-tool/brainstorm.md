## Design Summary

The owner asked to remove the instruction that forbids starting a reviewer with the in-session subagent
tool ("Do not start a reviewer with the in-session subagent tool: on Claude Code it cannot pin a model
id, and on OpenCode it cannot restrict writes.") and to remove the per-host CLI recipes, the
instance-to-host mapping and the OpenCode permission-map note from `INTEGRATION.md`. The owner accepts
the limitations of the built-in subagent tools.

**Agreed approach**
- Every reviewer and the writable fix after the cap are started with the session host's in-session
  subagent tool (Claude Code's agent tool, OpenCode's subagent tool) instead of a nested CLI command.
- The reviewer choice order stays: owner's instruction, run mark's cell, session's own model. The chosen
  model and effort are passed in the form the host's subagent tool takes (Claude Code: family alias plus
  effort; OpenCode: `provider/model#variant`, variant rejected -> rerun without `#variant`).
- A chosen model the tool cannot start is a failed round with reason `cannot start`, followed by the
  existing retry and fallback to the session's model.
- The reviewer is trusted: the rule no longer claims a read-only restriction, and the stray-write check
  on the fix after the cap remains the only guard.
- `INTEGRATION.md` drops the "Reviewer restriction", "Instance to host" and CLI-specific "Failed round"
  sections.

## Alternatives Considered

### Alternative A: Keep the CLI recipes as an option alongside the in-session subagent tool
- **Approach**: delete only the prohibition paragraph, leave the recipes and instance-to-host table.
- **Pros**: no change to the reviewer model routing.
- **Cons**: the owner explicitly asked to remove the recipes too; two ways to start a reviewer keep
  the rule long and the CLI limitations documented.
- **Why not chosen**: owner said to remove the section.

### Alternative B: Drop the run mark cell and owner's model choice
- **Approach**: always review on a child of the session's model.
- **Pros**: simplest possible rule.
- **Cons**: loses the explicit reviewer choice order the repo just added (2026-12-05).
- **Why not chosen**: the owner asked to change how subagents are started, not who reviews.

### Alternative C: Replace the reviewer rules with nothing (no separate reviewer)
- **Approach**: rely on the executors' own review skills.
- **Pros**: shorter.
- **Cons**: removes the review mode, cap, verdict and fallback rules the repo relies on.
- **Why not chosen**: out of scope.

## Agreed Approach

Use the host's in-session subagent tool for all review children (rounds and writable fix), keep the
reviewer choice order and failed-round handling, accept the tools' limitations (Claude Code cannot pin
an exact model id, OpenCode cannot restrict writes), and delete the CLI recipes, host mapping table and
prohibition from `rules/review.md`, `INTEGRATION.md`, the specs and the README fork notes.

## Key Decisions

- Reviewer selection order is unchanged.
- A chosen model the session host's subagent tool cannot start fails the round (`cannot start`), then
  retries once and falls back to the session's model, as before.
- On Claude Code a Claude model id maps to its family alias; a non-Claude model cannot be started there.
- On OpenCode the model id and effort go as `provider/model#variant`; a rejected variant is retried
  without the suffix and listed once.
- Reviewer and fixer are trusted; stray-write checking for the fix after the cap is unchanged.

## Review mode

Mode: per-artifact
Source: criteria
- Scope (2 or fewer capabilities): holds — apply-reviews and artifact-and-head-review
- No breaking spec change: fails — removes three requirements of artifact-and-head-review and the CLI recipe text of apply-reviews; changes how reviewers are started
- No migration: holds — schema text only
- Small work (8 or fewer checkboxes): fails — more than 8 edits across rules, specs, docs
- No sensitive area: holds — no security, money or data change

Re-check: at tasks, criteria were checked against the written artifacts and still fail the same two
criteria, so the mode stays per-artifact.

## Decided without you

- Review mode: per-artifact (criteria fail "No breaking spec change" and "Small work").
- Owner asked for this change to be reviewed by the session itself, not a separate reviewer.

## Open Questions

None.
