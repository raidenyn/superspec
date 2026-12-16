## Why

The current finalize instruction exceeds 4,000 words and the review rule exceeds 5,500. Agents overlook conditions, interpret competing copies differently and miss recovery steps. Maintainers need one place to change a decision and a way to check the instructions a consumer actually reads.

## What Changes

- Replace direct editing of the distribution with domain-based Markdown sources and a reproducible build. Commit the copyable OpenSpec schema and publish human documentation separately.
- Give each decision one authored owner. The build neither writes nor requires a persistent index. Strip composition IDs and type metadata; distribute plain Markdown with stable entry points and the required OpenSpec manifest.
- Gate routine changes on static checks only. For this restructuring, independently review delivered instructions against the compatibility baseline locally. After refactoring, copy the schema into a fresh repository for one monitored DeepSeek 4.1 1214 trial. Predefine expected decisions and records for OpenSpec-delivered planning review, apply, verification and safe finalize/resume. A separate observer records the tested revision, reads, artifacts, misses and interventions. Fix and recheck regressions or obtain explicit owner disposition before cutover.
- Inventory existing behavior and external dependencies first. Record individual owner decisions against each proposed simplification or contradiction resolution in the inventory. Preserve existing behavior without documented approval.
- Before this cutover, require a tested rollback plan and evidence for every affected consumer contract: a verified replacement, continued compatibility or explicitly approved retirement. A proposed downstream update alone does not qualify. Upgrades happen between tasks; cross-version resumption is outside the acceptance criteria.

## Capabilities

### New Capabilities

- `authoring-composition`: typed sources, dependency rules, generated schema, stable entry points and human documentation.
- `authoring-validation`: static budgets, diagnostics, structural checks and reproducible output.

### Modified Capabilities

Replace requirements tied to literal paths, prose or section numbers with checks on the delivered behavior:

- `shared-schema-rules`: check single ownership, entry order, missing-rule handling and documentation discovery.
- `review-mode-selection`: locate selection, recording and resume guards through their responsibilities.
- `artifact-and-head-review`: require reachable review procedures and host tool mapping/failure references, preserving routing, caps, recovery and readiness.
- `apply-reviews`: preserve executor coverage and review invocation semantics independently of review file layout.

PR17 (merged during this change) supersedes the pre-PR17 host CLI recipes, read-only restrictions and dated trial expectations in these capabilities: the delivered schema uses the session host's trusted in-session subagent tool, host-tool model/effort forms and tool-call failure reasons, with static and scripted-simulation evidence and an owner-visible fresh-agent trial gap.
- `verify-receipt`: resolve one checked-tree definition from verify and finalize without fixing its location.

## Impact

Maintainers need Node.js 26, pnpm and TypeScript. Consuming repositories still copy `openspec/schemas/superspec/` and use OpenSpec. Moving paths can break direct readers: coordinate the separate `raidenyn/agentic-development-skills` reference update before retiring those paths. Keep automation there. Preserve machine-consumed fields, precedence, outcomes and handoffs; any incompatible contract change requires coordinated approval.
