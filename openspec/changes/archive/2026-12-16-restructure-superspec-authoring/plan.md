# Superspec authoring implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans as selected by the apply command. Use the checklist in [tasks.md](tasks.md) for OpenSpec progress.

**Goal:** Deliver concise workflow guidance with one editable owner per decision.

**Architecture:** Type-check a domain-based Markdown graph, render in memory, then validate the exact copied schema. Stage everything before replacing the distribution.

**Tech Stack:** Node.js 26, pnpm, TypeScript, `node:test`, `yaml`, `mdast-util-from-markdown`, `mdast-util-gfm`, `micromark-extension-gfm`, OpenSpec CLI.

**Spec:** [Design](design.md), [cutover contract](proposal.md#what-changes), [composition](specs/authoring-composition/spec.md), [validation](specs/authoring-validation/spec.md) and the domain deltas linked below.

## Global Constraints

- Preserve schema v6, graph, receipts, review precedence, stop handling and automation handoffs. Update between tasks only.
- Consumers copy `openspec/schemas/superspec/` without build tools. No persistent discovery index. `repo-search` is optional.
- Record each proposed simplification, conflict, before/after, rationale, consumers, evidence and individual owner disposition. Keep existing behavior absent approval; stop on unresolved conflicts.
- Only static checks recur. The local review, fresh-repository experiment and release rehearsal belong to this migration.

## Review Focus

1. Relative links inside includes must survive both file and CLI delivery.
2. A conditional reset must not hide a content cycle.
3. A shared file reached by a longer route must still fail depth checks.
4. A session starting after the last tick must still find the implementation command.
5. A stopped head review must never mark a draft ready prematurely.

---

## Task 1: Baseline (1.1)

**Files:** create `proof/baseline.md`, `proof/decisions.md`, `proof/consumers.md` in this change. All `proof/` paths below are change-relative; code paths are repository-relative.

- [ ] Record `git rev-parse HEAD`, `openspec --version` and the consumer revision. Start with `raidenyn/agentic-development-skills@ab476ab686308dccf6e4a3cd86de64bcab4f25f6`. Inventory task-run, both breakdowns, conductor and setup/update references, including stamp handling.
- [ ] Map every existing requirement and schema instruction to its proposed owner, triggers, inputs, outcome, stop and recovery cases. Include host restrictions and trial evidence. Use `git grep -nE 'superspec/|reviewModel|reviewRounds'` in the consumer checkout to check for omissions.
- [ ] Compare against `openspec list --specs` and every `openspec/schemas/superspec/` file. No unmapped rule or consumer. Name stable entry paths by the operations found, not current step numbers.
- [ ] Commit the baseline and decision log. Append evidence to these records during each migration.

## Implementation conventions

Tasks 2–13 each use the named test file with `node --test tests/<name>.test.ts`. For each: write the specified assertions using `node:assert/strict`, run red, implement, rerun green and commit only that task’s files. Use `pnpm exec tsc --noEmit` after TypeScript changes. Each commit is a review boundary.

## Task 2: Load sources (2.1)

**Files:** `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `tools/source.ts`, `tests/source.test.ts`, `tests/fixtures/minimal/`.

- [ ] Bootstrap ESM, Node 26 and pnpm 12 with the libraries above, TypeScript and `@types/node`. Use strict NodeNext, erasable syntax, explicit `.ts` imports. Track the generated lockfile.
- [ ] Test a workflow with two apply roles: `assert.notEqual(receipt.id, command.id)`. Reject missing fields, duplicate IDs, unknown types, `public`, repeated YAML keys and paths outside the source root. Run red.
- [ ] Export `load(root: string): Project` and `Unit = {id:string; type:Kind; path:string; body:string}`. Kind is instruction, template, rule, procedure, reference or doc. Project holds parsed workflow, `Map<string,Unit>` by ID and root IDs. Bind manifest instruction/template source paths relative to `src/`; include docs and entry points as roots. Use `artifacts[].instruction`, `artifacts[].template` and `apply.instruction` as source path slots; emit bodies for instructions and template names for templates.
- [ ] Run green and commit.

Use this binding excerpt in `tests/fixtures/minimal/src/workflow.yaml` alongside the normal schema header and planning prerequisites:

```yaml
artifacts:
  - id: apply
    generates: apply.md
    requires: [plan]
    description: Implementation receipt
    template: steps/apply/template.md
    instruction: steps/apply/instruction.md
apply:
  requires: [plan]
  tracks: tasks.md
  instruction: steps/apply/command.md
```

Entry points are `instruction` roots. A `doc` can include rules, procedures or references and navigate to published docs; it cannot add runtime obligations. Consumer inputs such as `openspec/decision-policy.md` are literal code spans in prose, neither schema links nor included files. Test that the obligation survives publication without packaging the consumer file.

## Task 3: Dependency graph (2.2)

**Files:** `tools/graph.ts`, `tests/graph.test.ts`.

- [ ] Test `assert.throws(() => analyze(cyclic), /cycle/)` for include → conditional → original; reject rule → procedure, unresolved IDs, absent or mistyped execution titles, orphans and matching normalized prose paragraphs. Prove a fenced example, output syntax and reciprocal human navigation are harmless. Run red.
- [ ] Pin handoffs as untitled links to workflow-bound instruction files. From `steps/tasks/template.md`, `[resume](../apply/command.md)` emits the repository path `openspec/schemas/superspec/schema.yaml` and `apply:`; `[receipt](../apply/instruction.md)` emits the same path and `artifacts[id=apply].instruction`. Other artifact handoffs emit the CLI command with artifact ID. Reject untitled local runtime links to non-roots.
- [ ] Implement `analyze(project: Project): Graph`. Parse Markdown with GFM; retain source spans and origins. Graph holds Project and edges `{from:string; to:string; kind:'include'|'required'|'conditional'|'navigation'|'handoff'}` plus source spans. Resolve content links by path, includes by ID. Reject unclassified runtime reads. Only transfers to declared instruction roots (including the implementation command) qualify as handoffs; render their destination as the OpenSpec step or manifest key. Check type matrix and detect cycles on content edges only.
- [ ] Run green and commit.

## Task 4: Render staged files (2.3)

**Files:** `tools/render.ts`, `tools/build.ts`, `tests/render.test.ts`, `package.json`.

- [ ] Render the same included anchored link into a CLI instruction and standalone procedure. Assert repository-relative vs file-relative destinations, retained imperative/condition text, stripped titles/frontmatter, stable entry paths after an internal move and no inclusion-only file. Run red.
- [ ] Implement `render(graph: Graph): Output` with `files: Map<string,string>` keyed by repository-relative path, expanded bodies by ID and effective read edges. Expand in dependency order, preserving link origins. Recheck types after substitution. Serialize instructions as YAML block strings. Map templates to existing names, domain files to schema-relative paths, doc sources to `docs/`.
- [ ] Add `pnpm build --out <directory>` for clean staging; default build publishes owned outputs only. Compare two independent builds byte-for-byte; run green and commit.

## Task 5: Budgets (2.4)

**Files:** `tools/budget.ts`, `tools/stats.ts`, `tests/budget.test.ts`, `package.json`.

- [ ] Test exact passes at 500 words, 499 lines, 800 paired words, 1,500 required words and two hops. Fail each +1. Assert `requiredWords === 1500` for a diamond reaching the limit only when its shared target counts once. Assert two inline copies count twice. Run red.
- [ ] Add a third hop to a directly reachable target; expect depth failure despite deduplication. Replace that edge with a conditional link; expect independent limits on its target.
- [ ] Implement `measure(graph: Graph, output: Output): Report[]` reporting ID, metric, actual, limit, contributors. Count nonempty whitespace tokens, physical lines without a phantom trailing line, and longest required paths independently from unique-body totals. Measure source without frontmatter and final bodies including docs and root README, not historical plans or OpenSpec deltas. Expose total reachable words separately with `pnpm stats`.
- [ ] Run green and commit.

## Task 6: Copy-only validation (2.5)

**Files:** `tools/fixture.ts`, `tests/fixture.test.ts`, `tests/fixtures/consumer/`.

- [ ] In a temporary initialized consumer, break an anchor, a host recipe link and the post-tick destination separately. Expect each diagnostic to name the source and missing target. Run red.
- [ ] Independently corrupt each apply surface. Parse the copied `artifacts[id=apply]`, compare its instruction and resolved template to the expected receipt and verify `generates: apply.md`. With a task unticked, compare the CLI's implementation instruction to the command body. After ticking all tasks, resolve both tasks and verify handoffs directly to the copied `apply.instruction`, not the receipt. Each mutation must fail even when the other role is valid.
- [ ] Implement `verifyCopy(output: Output): Promise<string[]>`. Copy only the generated schema into the fixture; run `openspec schemas`, `openspec validate --all --json` and `openspec instructions <id> --change sample --json` against prepared artifact states. Check anchors, referenced files, template paths and exact top-level apply key after all ticks. Resolve no source or external human-doc dependency.
- [ ] Run green and commit. Use this same fixture with the complete staged schema before release.

## Migration conventions

For tasks 7–12, exercise the migrated subset with a test-only workflow and minimal stand-ins for unmigrated neighbors under `tests/fixtures/migration/`. Never publish stand-ins. Match delivered obligations, fields, ordering and destinations against Task 1 examples, not full-text snapshots. Check semantic equivalence separately at Task 14.

## Task 7: Planning and shared entry (3.1)

**Files:** `src/workflow.yaml`, `src/shared/rules/question-boundary.md`, `src/shared/procedures/step-entry.md`, `src/steps/{brainstorm,proposal,design,specs,tasks,plan}/{instruction,template}.md`, `tests/planning.test.ts`.

- [ ] Test six planning roles, including invalid mode default, batch switching, interrupted catch-up and pending stop. Assert order `stop check < guard < writing-plans` in resolved obligations. Run red.
- [ ] Preserve the DAG and template names, including `spec.md`. Separate output slots from action sequences. Invoke the shared policies in [shared rules](specs/shared-schema-rules/spec.md) and [mode selection](specs/review-mode-selection/spec.md); retain planning handoffs, missing-file stops and review records.
- [ ] Run green and commit.

## Task 8: Reviewer selection and host recipes (3.2)

**Files:** `src/review/rules/reviewer.md`, `src/review/references/{claude-code,opencode}.md`, `tests/routing.test.ts`.

- [ ] Check owner over run mark over session, model and effort routing, read-only versus writable restrictions, and host recipe reachability from a copied review fixture. Run red.
- [ ] Extract reviewer selection and host recipes from the existing review rule and integration notes. Keep the trial provenance, denied commands, fallback limitations and allowed writes. Split by operation if necessary.
- [ ] Run green and commit.

## Task 9: Review rounds and recovery (3.3)

**Files:** `src/review/rules/{mode,outcomes}.md`, `src/review/procedures/{planning,guard,round,fix,check,recovery}.md`, `src/review/references/records.md`, `src/entrypoints/` paths from Task 1, `tests/review.test.ts`.

- [ ] Test entry-point reachability, failed-round retry/fallback, verdict syntax and post-cap outcomes. Assert a cleared listed fix requires one check, while clearing `open after check` requires none. Run red.
- [ ] Extract the [review contracts](specs/artifact-and-head-review/spec.md) from review and stop-check prose. Reuse Task 8, preserve listing formats and share decision tables across callers. Use separate conditional procedures for expensive branches. Link real planning roots and remove superseded test stand-ins.
- [ ] Run green and commit.

## Task 10: Apply and verification (3.4)

**Files:** `src/steps/apply/{instruction,command,template}.md`, `src/steps/verify/{instruction,template}.md`, `src/review/procedures/apply.md`, `src/verification/{procedures/convergence,references/checked-tree}.md`, `tests/verification.test.ts`.

- [ ] Test both executor branches and manual fallback, receipt field names, all five fresh checks, record-before-verifier ordering, and one checked-tree reference. Run red.
- [ ] Port [apply reviews](specs/apply-reviews/spec.md) and [verification](specs/verify-receipt/spec.md). Keep worktree selection, per-task versus whole-branch caps, no writable apply reviewer, preflight guard and post-tick route. Use one convergence owner.
- [ ] Run green and commit.

## Task 11: Shipping (3.5)

**Files:** `src/steps/finalize/{instruction,template}.md`, `src/shipping/procedures/{gate,merge,archive,draft,monitor,head-review,resume}.md`, `tests/shipping.test.ts`.

- [ ] Check draft → monitor → head review → ready ordering, no readiness on pending stop, ancestry check before cleared recovery, and changed-tree refusal across one and two checkouts. Capture post-review HEAD movement in the decision log; owner approved D10 moved-head re-review rule (2026-12-16). Run red.
- [ ] Port shipping including escape hatch, merge-back, archived receipts, monitoring fixes, clean-check reuse and re-entry. Reuse shared recovery and checked-tree owners. Remove remaining stand-ins and verify the full runtime package.
- [ ] Run green and commit.

## Task 12: Documentation (3.6)

**Files:** `src/docs/{tutorials/first-change,guides/installation,concepts/workflow,reference/layout,reference/fork,contributing/authoring}.md`, `tests/docs.test.ts`, staged `README.md` draft in `proof/`.

- [ ] Test that changing a shared rule updates its guide quotation, human links resolve, and no docs-only file enters the schema. Run red.
- [ ] Migrate `docs/{workflow,workflow-details,workflow-mermaid,project-layout}.md`, schema README and integration rationale, preserving upstream attribution. Split topics as budgets require. Historical `docs/superpowers/` and `docs/assets/` are removed by the D25 owner override 2026-12-16 (not preserved); record removals/replacements for current pages; no redirect stubs remain. Explain optional search and authoring targets.
- [ ] Run green and commit.

## Task 13: Static acceptance (4.1)

**Files:** `tools/check.ts`, `tests/check.test.ts`, `package.json`, `.pre-commit-config.yaml`, `.github/workflows/authoring.yml`, `AGENTS.md`.

- [ ] Test `assert.equal(await check(clean), 0)` and nonzero for stale, missing and orphan outputs, malformed schema and each budget failure. Confirm unchanged file hashes after failure, path and excess in diagnostics, and stale-guide removal on rebuild without touching adjacent files. Run red.
- [ ] Implement `check(root: string): Promise<number>` over Task 2–6 APIs. Compare clean renders to schema and reserved doc trees only. Reject unexpected files in owned trees; establish ownership before any replacement. Preflight collisions and fail rather than removing unrelated work.
- [ ] Set `pnpm check` to type-check, run static tests, then run `tools/check.ts`. Test the function, never recursively invoke the script. Prepare a local pre-commit hook (`pass_filenames: false`, `always_run: true`), PR workflow with frozen install and OpenSpec CLI 2.3.0, and agent verification instructions. Stage activation edits under `proof/integration/` until publication so commits never demand missing output. In a disposable checkout overlay the candidate outputs and activation drafts, including the shortened README, before testing.
- [ ] Run green against the staged tree, including `pnpm check` with no agents, search or network required after dependency installation. Commit tools, tests and activation drafts.

## Task 14: One-time acceptance (4.2)

**Files:** `proof/review.md`, `proof/trial.md`, `proof/decisions.md`.

- [ ] Record source revision, staged package digest, CLI/host versions and expected results **before** dispatch. Independently compare emitted instructions, host recipes, conditional reads and record formats with the Task 1 inventory. Log missing or contradictory obligations.
- [ ] Create a fresh disposable repository with a tested small CLI and a documented decision policy. Install only the candidate schema plus normal consumer prerequisites. Ask DeepSeek 4.1 1214 to add a filter flag with invalid-input tests. If the requested model is unavailable, stop and report rather than substituting.
- [ ] Have a separate observer trace actual OpenSpec reads, mode selection and planning review, apply checks and receipt, verification and safe finalize re-entry. Use a disposable remote or controlled draft fixture; stop before marking ready or merging. Assess correct behavior, not merely file presence.
- [ ] Compare observations to expectations, recording misses, interventions, outputs and failures. Recheck affected paths after corrections or obtain explicit individual disposition. Commit evidence without credentials. Never add this experiment to CI.

## Task 15: Cutover (4.3)

**Files:** `proof/cutover.md`, `openspec/schemas/superspec/`, `docs/`, `README.md` and Task 13 activation targets.

- [ ] For each Task 1 consumer, record the tested replacement revision and observed behavior, continued compatibility or owner-approved retirement. A proposed external patch is insufficient. Verify the separate skills update resolves entry paths and respects setup stamps and local edits.
- [ ] Release order: first confirm a separately released skills bridge supports both the baseline layout and new entry points, then publish the schema. In disposable consumers exercise actual setup and stamped update against both revisions, including a nonconflicting local edit and a clash requiring owner resolution. Check stamp commit, preserved edits and routes at each stage. Roll back schema first, then skills; confirm a new change resolves the original instructions. Block cutover if the bridge or evidence is missing.
- [ ] Self-hosting only: before replacing this checkout's schema, overlay the tested package on a disposable copy of this change with baseline planning records and last task ticked. Rehearse whole-branch review, receipt, verify and safe finalize re-entry under the candidate with bridge skills. Record digest, revisions and resume location in `proof/cutover.md`. Use that same candidate and bridge for all post-switch phases including retries; stop on mismatch or failure. This does not impose a mid-task upgrade gate on consumers.
- [ ] Activate reviewed integration drafts and README, replace obsolete human pages after verifying inbound links, and run `pnpm build` in the release checkout. Confirm generated bytes match the tested package. Preserve unrelated files.
- [ ] Run `pnpm check`, `openspec validate --all --json` and `git diff --check`; require zero failures. Commit matching outputs and hook configuration together. Rebuild and require clean generated paths. Never upgrade a live consumer as part of this task.
- [ ] Assign the repository administrator to require `authoring-check` on the integration branch after its first successful PR run. Hand off that exact job name at PR creation and require confirmation from the active ruleset or branch protection before merge. Record confirmation in the PR; a green optional check is insufficient.
