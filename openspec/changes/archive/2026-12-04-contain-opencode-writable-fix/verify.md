# Verification Report

**Change**: `contain-opencode-writable-fix`
**Verified at**: `2026-12-03 19:27`
**Iteration**: `1`
**Verifier**: `main session (openspec-verify-change)`

---

## 1. Structural Validation (`openspec validate --all --json`)

- [x] All items `"valid": true`

**Result**:

```text
totals: 2 items, 2 passed, 0 failed (warnings only: long requirement text, placeholder Purpose)
openspec schema validate superspec: valid
```

---

## 2. Task Completion (`tasks.md`)

- [x] All `- [ ]` have been changed to `- [x]` (23 of 23)

---

## 3. Delta Spec Sync State

| Capability | Sync status | Notes |
|---|---|---|
| artifact-and-head-review | ✗ pending sync | synced when the change is archived |

---

## 4. Design / Specs Coherence Spot Check

| Sample item | design description | specs counterpart | Gap |
|---|---|---|---|
| OpenCode fixer | Decision 1: `--standalone`, deny-all-first map | "The OpenCode fixer is narrowed" | none |
| Claude Code recipe | Decision 2: unchanged, SIGKILL leak recorded | "leaves nothing running" | none |
| Stray-write check | Decision 3 | "checked for stray writes" | wording only (below) |
| Stop records | Decision 3 slots | planning and head stop requirements | none |

All five added and two modified requirements have matching text in `schema.yaml` or `INTEGRATION.md`.

**Drift warnings** (non-blocking):

- `design.md`'s quoted fix sentence and `plan.md`'s constraints summary still say "listed file"; the schema
  says "each file those entries list".
- `tasks.md` 3.2 and `plan.md` still call the stray-write check "the guard" for the SIGKILL leak;
  `INTEGRATION.md` states the limit.

---

## 5. Implementation Signal

- [x] No unstaged files in the worktree (this change's `apply.md`, `verify.md` and `tasks.md` are exempt)

**Commit range**: `d8c3247..b268191`

---

## Warnings and checks not verified

- The head-review stop scenarios (stopped, cleared with the fix, cleared without it) and the stray-write
  stop inside a real review were not run; they were checked by reading the text.
- The planning stop was walked live with one model that followed it (`claude-sonnet-5-5`); a first run on
  `claude-haiku-4-5` never read the step's instructions and so never saw the guard (`proof/stop-walk.md`).
- The OpenCode `#<variant>` and Claude Code `--effort` flags were not exercised.
- A plugin's worktree-removal tool stays listed under the OpenCode fixer map; no tried setting removes it.
- After SIGKILL, shells started by `claude -p` keep running and can write after the check.
- No scenario has an automated test: the repository is schema text with no test runner.

---

## Overall Decision

- [ ] ✅ PASS
- [x] ⚠️ PASS_WITH_WARNINGS — warnings and unverified checks listed above; ready for the finalize artifact
- [ ] ❌ FAIL

**Next step**:

The finalize artifact.
