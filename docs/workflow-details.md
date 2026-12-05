# Superspec Workflow Details

A Superspec change moves through **six phases** in **ten steps**. This page says what each step is for, what it produces and which system owns it. The rules each step follows are in [`schema.yaml`](../openspec/schemas/superspec/schema.yaml) and the rule files in [`rules/`](../openspec/schemas/superspec/rules/); where this page differs from the schema or its rule files, they win.

## At a glance

| Phase | # | Step | Output | Source |
|---|---:|---|---|---|
| **1. Brainstorm** | 1 | [`brainstorm`](#step-1-brainstorm) | `brainstorm.md` | `superpowers:brainstorming` |
| **2. Artifact Creation** | 2 | [`proposal`](#step-2-proposal) | `proposal.md` | OpenSpec |
| | 3 | [`design`](#step-3-design) | `design.md` | Hybrid |
| | 4 | [`specs`](#step-4-specs) | `specs/*/spec.md` | OpenSpec |
| | 5 | [`tasks`](#step-5-tasks) | `tasks.md` | OpenSpec |
| | 6 | [`plan`](#step-6-plan) | `plan.md` | `superpowers:writing-plans` |
| **3. Code Implementation** | 7 | [`apply`](#step-7-apply) | code, `apply.md` | Superpowers |
| **4. Spec Validation** | 8 | [`verify`](#step-8-verify) | `verify.md` | `openspec-verify-change` |
| **5. Finalization** | 9 | [`finalize`](#step-9-finalize) | `finalize.md`, pull request | Schema |
| **6. Archival** | 10 | [`archive`](#step-10-archive) | living specs, archive | `openspec-archive-change` |

## Questions and decisions

Brainstorm is the conversation with you. Every later step decides only what the repository's decision policy, `openspec/decision-policy.md`, lets it decide, asks or stops where the policy says so, and goes on to the next step without offering it. Where a Superpowers or OpenSpec skill would stop or ask on its own, the schema step that runs it says what happens instead. Calls the policy wants listed are recorded in `brainstorm.md` under "Decided without you" and copied into the pull request.

---

## Phase 1: Brainstorm

### Step 1. `brainstorm`

**Why.** Once `proposal` and `specs` exist they are a contract, and everything downstream follows them. Exploring the problem first is cheaper than correcting a misframed contract.

**What happens.** `superpowers:brainstorming` explores the project, asks questions, compares approaches and validates a design. The result is written into the change directory, not to `docs/superpowers/`. A task file from an accepted feature RFC counts as the design approval, so only what the policy requires is asked. At its end the agent decides, by fixed criteria unless the owner names a mode, whether the planning artifacts are reviewed one by one or once together at `plan`, and records it in `brainstorm.md`.

OpenSpec's `openspec-explore` stays available for ad-hoc investigation.

---

## Phase 2: Artifact Creation

Each review of the planning artifacts runs for a capped number of rounds; after the cap the reviewer fixes a remaining critical or high finding once. If that fix makes a stray write (it changes a file it was not allowed to, or moves HEAD) or fails (`fix failed`), the step stops: you deal with the cause, append `, cleared` to the `Stopped:` entry under "Decided without you" in `brainstorm.md`, and ask the agent to go on. Clearing it runs the check round, which may stop again. Once the cap is reached with a critical or high finding, any fix made after it (by the agent or by the reviewer) gets this one more read-only round, the check round, and nothing is fixed after it; a critical or high finding it leaves open stops the step the same way, and you append `, cleared` to the new `Stopped: open after check …` entry. If the reviewer's model cannot run, it is retried once and then falls back to the session's own model, listed in the pull request.

### Step 2. `proposal`

**Why.** One shared answer to what capability changes, why, and with what impact.

**What happens.** `proposal.md` extracts from the brainstorm: Why, What Changes, Capabilities (new and modified, each becoming a spec file) and Impact.

A separate reviewer reviews it by the review mode: on its own once written, or, in batch mode, together with the other planning artifacts at `plan`, or in the catch-up review of a change that leaves batch mode (Step 5).

### Step 3. `design`

**Why.** Specs stay free of implementation detail, while the reasons for the technical approach are kept for review and later maintenance.

**What happens.** `design.md` records context, goals and non-goals, decisions with alternatives, and risks. It is always written; when no technical decision needs explanation, it says why.

A separate reviewer reviews it by the review mode: on its own once written, or, in batch mode, together with the other planning artifacts at `plan`, or in the catch-up review of a change that leaves batch mode (Step 5).

### Step 4. `specs`

**Why.** Specs are the testable behavior contract and the basis for verification.

**What happens.** One delta spec per capability, with `ADDED`, `MODIFIED`, `REMOVED` and `RENAMED` sections. Requirements use `SHALL` or `MUST`, and each has at least one `#### Scenario:` block.

A separate reviewer reviews it by the review mode: on its own once written, or, in batch mode, together with the other planning artifacts at `plan`, or in the catch-up review of a change that leaves batch mode (Step 5).

### Step 5. `tasks`

**Why.** A coarse, reviewable checklist that apply and verify can track.

**What happens.** `tasks.md` groups ordered `- [ ]` tasks. It requires both `specs` and `design`.

In batch mode set by the criteria, this step checks them again. If one fails or is unsure, the change switches to per-artifact and the planning artifacts written so far get one catch-up review together. The same happens when you ask for per-artifact review after brainstorm.

A separate reviewer reviews it by the review mode: on its own once written, or, in batch mode, together with the other planning artifacts at `plan`, or in the catch-up review of a change that leaves batch mode.

### Step 6. `plan`

**Why.** The executor should not have to decide how to carry out each task while carrying it out.

**What happens.** `superpowers:writing-plans` turns the tasks into micro-steps with file paths, tests and commit points, in `plan.md`. The agent then goes on to implementation.

A separate reviewer reviews it by the review mode: on its own once written, or, in batch mode, together with every other planning artifact. A catch-up review (Step 5) covers `plan.md` only when it already exists as the change leaves batch mode.

---

## Phase 3: Code Implementation

### Step 7. `apply`

**Why.** This is where the system changes, under a stricter loop than working through the checklist directly.

**What happens.** `openspec-apply-change` runs the schema's `apply:` block:

1. The change files are committed, and the session's checkout and branch are noted.
2. `superpowers:using-git-worktrees` isolates the work. A session that already runs in its own worktree stays there.
3. `superpowers:subagent-driven-development` carries out the plan, one implementer per task, with a review of each task and of the whole branch. Every task is told to use `superpowers:test-driven-development`. Without subagent support, `superpowers:executing-plans` runs the plan in the session. The reviews of either executor run on the reviewer the review rule chooses, not on one the executor picks, and a change made after the whole-branch review is re-reviewed before the receipt is written.
4. The `apply.md` receipt records iteration, checkout, worktree, branch, commits and task counts.
5. Verification follows.

Once every task is ticked, the OpenSpec CLI no longer prints the `apply:` block. The last line of `tasks.md` points the agent back to it.

---

## Phase 4: Spec Validation

### Step 8. `verify`

**Why.** Code review compares code with the plan. Verification also checks that the plan still matches the specs.

**What happens.** `openspec-verify-change` reviews completeness, correctness and coherence. The schema adds checks for structural validation, task completion, spec sync state, design coherence and uncommitted code, and records PASS, PASS_WITH_WARNINGS or FAIL in `verify.md`. The checks run after the tree they check is recorded; `verify.md` carries it.

### Convergence loop

```text
apply ──► apply.md (iteration N) ──► verify ──► verify.md (iteration N)
                                        │
          PASS or PASS_WITH_WARNINGS ───┼──► finalize
          FAIL, code ───────────────────┼──► fix the findings ──► apply.md N+1 ──► verify
          FAIL, artifacts ──────────────┼──► fix the artifact and the code ──► apply.md N+1 ──► verify
          Iteration > 5 ────────────────┴──► stop and report
```

A failed verification fixes the findings; it does not run the whole plan again.

---

## Phase 5: Finalization

### Step 9. `finalize`

**Why.** A verified change still has to reach the integration branch, without leaving procedural steps to you.

**What happens.** The ship flow, in order:

1. Check that verification passed on the tree being shipped and every task is done.
2. Find the worktree and the feature branch, and merge the work back.
3. Write `finalize.md`.
4. Sync the specs and archive the change (step 10).
5. Push and open a draft pull request, or update the open one.
6. Fix failing checks, conflicts and comments from people with write access.
7. When the pull request is green, free of conflicts and answered: review the head with a separate reviewer, for a capped number of rounds (if the reviewer's model cannot run, it is retried once and then falls back to the session's own model, listed in the pull request), and record the result in the pull request body.
8. Mark it ready, request review and arm auto-merge.
9. Watch until it is merged or closed.

If the reviewer's fix after the cap of the head review makes a stray write, the pull request stays a draft until you deal with it, append `, cleared` to the `Head review stopped` line in its body, and then ask the agent to go on. Once the cap is reached with a critical or high finding, any fix made after it gets one more read-only round, the check round; a critical or high finding it leaves open also keeps the pull request a draft until you clear it the same way, and clearing a stray-write or `fix failed` stop runs the check round, which may stop again.

On the integration branch, the flow creates a `change/<change-name>` branch. If it cannot find the worktree, or the checkout has a detached HEAD, it falls back to `superpowers:finishing-a-development-branch`.

It stops at the verify iteration limit, at merge or close, and where the policy says to ask or stop. A step that fails stops the flow and is reported. It removes no worktree or branch and leaves your local integration branch alone, except for a local merge you ask for.

Arming auto-merge on a pull request with nothing left to wait for merges it at once. Require an approval on the base branch if a person must review first.

**Resuming.** Each step states how to tell that it is done. After the archive the change no longer resolves in the CLI, so tell the agent to follow the `finalize` instruction in `schema.yaml`.

**Retrospective (recommended).** Before the receipt, a short `retrospective.md` with wins, misses, plan deviations, surprises and candidates to promote. Skippable for trivial fixes.

---

## Phase 6: Archival

### Step 10. Archive

**Why.** The living specs have to describe the system as it now is, and the change's history is kept.

**What happens.** `finalize` runs `openspec-archive-change`: delta specs are synced into `openspec/specs/`, and the change moves to `openspec/changes/archive/YYYY-MM-DD-<name>/`. Incomplete work or specs that cannot be synced stop the flow instead of being archived. You do not run this step yourself.

---

## Superpowers skills

See [INTEGRATION.md](../openspec/schemas/superspec/INTEGRATION.md) for every touch point, including the skills activated inside others.

If a skill is unavailable, the `brainstorm` and `plan` files can be written by hand, and implementation can follow `tasks.md` task by task.

## See also

- [Workflow overview](workflow.md)
- [README](../README.md) — install and quick start
