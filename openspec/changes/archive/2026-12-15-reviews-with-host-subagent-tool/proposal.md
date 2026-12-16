## Why

The schema currently forbids starting a reviewer with the host's in-session subagent tool and instead
documents per-host CLI recipes, an instance-to-host mapping table and OpenCode permission maps in
`INTEGRATION.md`. The owner wants the prohibition and those CLI recipes removed and accepts the
limitations of the built-in subagent tools (Claude Code cannot pin a model id, OpenCode cannot restrict
writes), so the rule should direct reviewers and the writable fix to the session host's in-session
subagent tool.

## What Changes

**How reviewers are started**
- From: reviewers and the fix after the cap are started as separate children by the host's CLI
  read-only/writable recipe in `INTEGRATION.md`; starting a reviewer with the in-session subagent tool
  is forbidden except when the host has no CLI recipe; per-host recipes, the instance-to-host mapping
  table and the OpenCode permission-map note are documented.
- To: reviewers and the fix after the cap are started with the session host's in-session subagent tool,
  trusted as it is (no read-only restriction claimed); the chosen model and effort are passed in the
  form the tool takes (Claude Code family alias plus effort; OpenCode `provider/model#variant`, with a
  rejected variant rerun without it). A chosen model the tool cannot start is a failed round with
  reason `cannot start`, then the existing retry and fallback follow. `INTEGRATION.md` drops the
  "Reviewer restriction", "Instance to host" and CLI-specific "Failed round" sections.
- Reason: owner direction; built-in subagent tools are acceptable despite their limitations.
- Impact: breaking for the spec text (three artifact-and-head-review requirements removed, several
  modified); no code or API.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `apply-reviews`: apply reviews and the apply reviewer choice start with the host's in-session
  subagent tool instead of the CLI read-only recipe; the CLI-recipe exception and listing are removed;
  failed-round reasons no longer use exit codes.
- `artifact-and-head-review`: reviewer starting, failed-round wording and fallback use the in-session
  subagent tool; the read-only restriction, writable-fix containment and narrowed OpenCode fixer
  requirements are removed; the fork notes entry is updated.

## Impact

Schema rule text `rules/review.md`, `INTEGRATION.md`, `README.md` fork notes, `docs/workflow-details.md`
if needed, and the two capability specs in `openspec/specs/`.
