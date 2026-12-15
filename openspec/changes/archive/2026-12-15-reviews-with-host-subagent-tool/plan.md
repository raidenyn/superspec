# Plan: reviews with the host's in-session subagent tool

> **For agentic workers:** Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the CLI reviewer restriction/prohibition and recipes; start reviewers and the writable
fix with the session host's in-session subagent tool.

**Architecture:** Text-only edits to the Superspec schema rule, integration doc, fork notes and the two
affecting specs' delta files.

**Files:**
- `openspec/schemas/superspec/rules/review.md`
- `openspec/schemas/superspec/INTEGRATION.md`
- `openspec/schemas/superspec/README.md`
- `docs/workflow-details.md` (only if stale)
- `openspec/changes/reviews-with-host-subagent-tool/specs/**/spec.md`
- main specs synced from the delta specs

## Task 1: Rewrite the Review rule reviewer start and failed-round wording

- [ ] Replace the cell routing/CLI recipe paragraph in `rules/review.md` › Review rule step 1 with the
  in-session subagent tool wording.
- [ ] Update steps 2, 3 and 6 and the Apply reviews reviewer paragraph; remove the prohibition.

## Task 2: Remove CLI recipe docs

- [ ] Delete `INTEGRATION.md` "Reviewer restriction", "Instance to host", "Failed round" sections and
  fix references.
- [ ] Update README fork notes; check docs.

## Task 3: Validate and review

- [ ] Run `openspec validate --all` and `openspec schema validate superspec`.
- [ ] Sync delta specs, self-review the diff.
