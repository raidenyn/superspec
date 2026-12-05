## Why

Issue [raidenyn/superspec#10](https://github.com/raidenyn/superspec/issues/10): `verify.md` is filled in from memory. In run #108 it was written 5 seconds after `openspec-verify-change` loaded, and its "Structural Validation ✓" came from a validate run made before the final review's fixes; five other sessions skipped four of the five checks the same way. Nothing ties the receipt to the tree it vouches for, so finalize can ship a tree no check ran on. The receipts' typed times are guesses and disagree with the files' real times.

## What Changes

**Checked tree** (new `openspec/schemas/superspec/rules/checked-tree.md`)
- One hash, computed with a temporary index: the tree `git add -A` would commit from the working tree,
  less this change's `apply.md`, `verify.md`, `finalize.md`, `retrospective.md` and `brainstorm.md` (the
  decision log). Verify and finalize both name the file.

**Verify step** (`schema.yaml` › `verify` instruction, `templates/verify.md`)
- From: run the five checks and record results; `Verified at` is typed in.
- To: in the apply worktree, before invoking `openspec-verify-change`, record `Checked head` and
  `Checked tree` (committing nothing); invoke the skill and run all five checks after the record (no
  earlier result counts); compute the checked tree again, and a change is a FAIL for the apply loop.
  Uncommitted code stays a check 5 FAIL. `verify.md` carries `Checked head` and `Checked tree`;
  `Verified at` is gone.
- Reason: the receipt must speak for the tree its checks ran on.
- Impact: non-breaking; one short git recipe per verify run.

**Finalize Gate** (`schema.yaml` › `finalize` step 1)
- From: Overall Decision, tasks ticked and a clean apply worktree.
- To: also, while no `finalize.md` exists, the checked tree of the apply worktree equals `verify.md`'s
  `Checked tree`, and a session checkout that contains the worktree branch has the same HEAD as the apply worktree; a missing or
  different value is a failed step whose report names both and says to verify again.
- Reason: the tree finalize starts from (steps 1–4) must be the tree verify checked. Commits the flow
  makes from step 5 on, and the escape hatch's merge-locally, are not covered.
- Impact: a `verify.md` from an older schema copy fails the Gate; runs in progress keep their copy.

**Typed times** (`templates/apply.md`, `templates/verify.md`, `templates/finalize.md`, `apply:` step 3)
- From: `Applied at`, `Verified at`, `Finalized at` and "an ISO timestamp", typed by the agent.
- To: removed; each template says its times are those of the commits that changed it
  (`git log --follow --format=%cI -- <file>`).
- Reason: typed times were wrong in #108; the commit time is recorded by git.
- Impact: non-breaking.

**Docs**: the schema README's Verify and Rule files bullets, `docs/workflow-details.md` (verify and
finalize) and `docs/project-layout.md` (the `rules/` tree and table) mention the checked tree and its
rule file.

Schema name, folder and `version: 6` are unchanged.

## Capabilities

### New Capabilities
- `verify-receipt`: what `verify.md` and the other receipts record, the checked tree verify records after
  the last code commit, the finalize Gate's comparison with the shipped tree, and receipts without typed
  times.

### Modified Capabilities
- `shared-schema-rules`: "Docs describe the rule files" names four rule files, `rules/checked-tree.md`
  included.

## Impact

- `openspec/schemas/superspec/rules/checked-tree.md` (new).
- `openspec/schemas/superspec/schema.yaml`: the `verify` instruction, `finalize` step 1 and the
  `apply:` block's step 3.
- `openspec/schemas/superspec/templates/apply.md`, `verify.md`, `finalize.md`.
- `openspec/schemas/superspec/README.md`, `docs/workflow-details.md`, `docs/project-layout.md`.
- `openspec/specs/verify-receipt/spec.md` (new) and `openspec/specs/shared-schema-rules/spec.md` via this
  change's deltas.
- No code, CLI or dependency changes.
