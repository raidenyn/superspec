# Verification Report

> This file is the `verify` artifact, written after apply completes,
> to confirm that the implementation is consistent with specs / design / tasks.
> Failed checks must be fixed in the corresponding artifact, then re-run verify.
> Its times are those of the commits that changed it (`git log --follow --format=%cI -- <file>`).

**Change**: `verify-shipped-tree`
**Checked head**: `4251595bb8fe96931ef07c8190a4bd7e169aabe3`
**Checked tree**: `262818235fd557c852c249e60aee2d20ccc1ba51`
**Iteration**: `1`
**Verifier**: Claude Code session (Opus 5.5) with `openspec-verify-change`, run in the apply worktree after the record

---

## 1. Structural Validation (`openspec validate --all --json`)

- [x] All items `"valid": true`

**Result**:

```text
artifact-and-head-review: valid
review-mode-selection: valid
shared-schema-rules: valid
verify-shipped-tree: valid
(3 non-blocking warnings: verify-receipt requirements longer than 500 characters)
```

| Item | Type | Issues |
|---|---|---|
| — | — | — |

---

## 2. Task Completion (`tasks.md`)

- [x] All `- [ ]` have been changed to `- [x]` (8 of 8, from `openspec instructions apply`)

| Task | Reason incomplete | Blocks archive? |
|---|---|---|
| — | — | — |

---

## 3. Delta Spec Sync State

| Capability | Sync status | Notes |
|---|---|---|
| `verify-receipt` | ✗ pending sync | new capability; `openspec/specs/verify-receipt/` does not exist yet; finalize step 6 syncs it |
| `shared-schema-rules` | ✗ pending sync | "Docs describe the rule files" says "three files" in the main spec and "four files" in the delta; finalize step 6 syncs it |

---

## 4. Design / Specs Coherence Spot Check

| Sample item | design description | specs counterpart | Gap |
|---|---|---|---|
| Hash recipe | D1: temporary index, `cd` to top level, chained, index and `.lock` removed | "The checked tree is defined once" | none; the rule file's bash block equals D1's block (diffed) |
| Excluded files | D2: `apply.md`, `verify.md`, `finalize.md`, `retrospective.md`, `brainstorm.md`; `tasks.md` in | same requirement and its first scenario | none |
| Verify order | D3: record in the apply worktree before the skill; tree change during checks is FAIL | "Verify runs its checks on the recorded tree" | none; `schema.yaml:316` precedes the skill line at `:332` |
| Gate and step 4 | D4: tree clause, ancestry-keyed head clause, stand-in, step 4 recheck and one-checkout "Done when" | "The finalize Gate ships only the checked tree" | none |
| Typed times | D5 | "Receipts carry no typed times" | none |

**Drift warnings** (non-blocking):

- The behaviour scenarios of the verify and Gate requirements (re-entry, one and two checkouts, missing apply worktree, step 3 pulls) are checked by reading the rendered instructions and by the final whole-branch review's walk-through, not by an end-to-end run of the flow; the repository has no test runner for agent behaviour. The recipe scenarios are run (`proof/checked-tree-trial.txt`, six cases).
- `proof/instructions-finalize.txt` was captured before the final fix wave (`87f0cc1`), so its step 4 excerpt lacks the one-checkout "Done when" clause now at `schema.yaml:542-547`.
- Cosmetic: `schema.yaml:322` wraps "Commit nothing" onto its own short line.

---

## 5. Implementation Signal

- [x] No unstaged files in the worktree (this change's `apply.md`, `verify.md`, `tasks.md` and `brainstorm.md` are exempt): `git status --porcelain` lists only `tasks.md` and `apply.md`
- [x] Checked tree computed again after the checks equals the recorded one (`2628182…`)

**Commit range** (if known): `e74979d..4251595`

---

## Overall Decision

- [ ] ✅ PASS — no CRITICAL issue, failed `openspec validate`, uncommitted code or changed checked tree, warning or unverified check; ready for the finalize artifact
- [x] ⚠️ PASS_WITH_WARNINGS — none of the FAIL causes or changed checked tree, but warnings or checks reported as not verified: behaviour scenarios checked by reading and review, not by a run; a proof excerpt predates the last fix; one cosmetic wrap; ready for the finalize artifact
- [ ] ❌ FAIL — CRITICAL issue, failed `openspec validate`, uncommitted code or a checked tree that changed during the checks: `<which>`

**Next step**:

Commit `verify.md`, `apply.md` and `tasks.md`, then go on to the `finalize` artifact.

> **Convergence loop reminder**:
> - PASS / PASS_WITH_WARNINGS → the finalize artifact (`openspec-continue-change`).
> - FAIL, code-fixable → fix the findings (directly, or as new tasks), then the receipt (next iteration) and verify again.
> - FAIL, artifact-level → fix the artifact, then what that leaves to do in the code, then the receipt (next iteration) and verify again.
> - FAIL, checked tree changed → commit or revert what changed it, then the receipt (next iteration) and verify again.
> - Iteration > 5 → stop and report to the user.
