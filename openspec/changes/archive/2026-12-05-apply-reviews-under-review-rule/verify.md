# Verification Report

> This file is the `verify` artifact, written after apply completes,
> to confirm that the implementation is consistent with specs / design / tasks.
> Failed checks must be fixed in the corresponding artifact, then re-run verify.

**Change**: `apply-reviews-under-review-rule`
**Verified at**: `2026-12-05 05:50`
**Iteration**: `1`
**Verifier**: Claude Code session (claude-opus-5-5), `openspec-verify-change`

---

## 1. Structural Validation (`openspec validate --all --json`)

- [x] All items `"valid": true`

**Result**:

```text
totals: 4 items, 4 passed, 0 failed
apply-reviews-under-review-rule (change) valid
artifact-and-head-review (spec) valid
review-mode-selection (spec) valid
shared-schema-rules (spec) valid
```

Only "requirement text is very long" warnings, as in the existing main specs.

| Item | Type | Issues |
|---|---|---|
| — | — | — |

---

## 2. Task Completion (`tasks.md`)

- [x] All `- [ ]` have been changed to `- [x]` (9 of 9; the one `- [ ]` left in the file is inside task 4.1's text, describing a toy `tasks.md`)

**Incomplete tasks** (if any):

| Task | Reason incomplete | Blocks archive? |
|---|---|---|
| — | — | — |

---

## 3. Delta Spec Sync State

| Capability | Sync status | Notes |
|---|---|---|
| `apply-reviews` | ✗ pending sync | new capability; `openspec/specs/apply-reviews/` does not exist yet |
| `artifact-and-head-review` | ✗ pending sync | 7 MODIFIED requirements; main spec has the old text |
| `shared-schema-rules` | ✗ pending sync | 3 MODIFIED requirements; main spec has the old text |

Synced by the archive in finalize.

---

## 4. Design / Specs Coherence Spot Check

| Sample item | design description | specs counterpart | Gap |
|---|---|---|---|
| Reviewer order and owner record with scope | Decision 1 | `artifact-and-head-review` "Reviewer and round cap…", scenarios "Owner limits the instruction…", "Owner withdraws…" | none |
| Instance-to-host routing, variant rerun | Decision 1 (Any host), Decision 4 | same requirement; scenarios "OpenCode cell from a Claude Code session", "OpenCode model without the effort variant" | the rule says the variant rerun is listed once per review and later rounds start without `#<effort>`; spec and design say only "listed" |
| Apply reviewer by CLI recipe; no-recipe host exception | Decision 2 (Reviewer) | `apply-reviews` "Apply reviews follow the Review rule's reviewer choice", scenario "Host without a CLI recipe" | none |
| Whole-branch loop, effective cap, ledger line | Decision 2 (Whole-branch re-review) | `apply-reviews` "Changes after the whole-branch review…" | none |
| Stub carries no rule text | Decision 3 | `shared-schema-rules` "Steps name the rule file in a stub" | none |

Implementation evidence: `openspec/schemas/superspec/rules/review.md` (Review rule lines 79–165, `## Apply reviews` from line 186), `schema.yaml` `apply:` block (lines 831–882), `INTEGRATION.md` (instance table at line 83, trial date and versions), schema `README.md` Fork entries (lines 69–70), `docs/project-layout.md`, `docs/workflow-details.md:96`. The plan's Task 1 pattern check passes, and `proof/` holds the searches and the scratch-repository outputs. A whole-branch review and a re-review of its fix wave left no critical or high finding.

**Drift warnings** (non-blocking):

- The variant rerun's "once per review; later rounds and the retry start without `#<effort>`" is in `rules/review.md` only, not in the `artifact-and-head-review` spec or design Decision 1.
- `proposal.md` does not mention the apply exception for a host without a CLI recipe (in design Decision 2 and the `apply-reviews` spec).
- The Review rule's fallback sentence ("started by the session host's own recipe") does not point to that exception; the Apply reviews section states it as "the one exception".

---

## 5. Implementation Signal

- [x] No unstaged files in the worktree (this change's `apply.md`, `verify.md` and `tasks.md` are exempt)

**Commit range** (if known): `67a2ab1..8552e42`

---

## Overall Decision

- [ ] ✅ PASS — no CRITICAL issue, failed `openspec validate`, uncommitted code, warning or unverified check; ready for the finalize artifact
- [x] ⚠️ PASS_WITH_WARNINGS — none of the FAIL causes, but warnings or checks reported as not verified: the three drift warnings in section 4; ready for the finalize artifact
- [ ] ❌ FAIL — CRITICAL issue, failed `openspec validate` or uncommitted code: `<which>`

**Next step**:

Go on to the `finalize` artifact.

> **Convergence loop reminder**:
> - PASS / PASS_WITH_WARNINGS → the finalize artifact (`openspec-continue-change`).
> - FAIL, code-fixable → fix the findings (directly, or as new tasks), then the receipt (next iteration) and verify again.
> - FAIL, artifact-level → fix the artifact, then what that leaves to do in the code, then the receipt (next iteration) and verify again.
> - Iteration > 5 → stop and report to the user.
