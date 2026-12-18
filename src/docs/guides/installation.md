---
id: installation
type: doc
---

# Installation and updates

The supported way to install and update Superspec is the `superspec-setup` skill. It copies the schema folder, writes the install stamp and handles updates; do not edit generated files under `openspec/schemas/superspec/`.

## Requirements

- OpenSpec CLI 2.3.0 or newer (2.3.0 tested); CI pins 2.3.0.
- Superpowers 7.0.2, installed for your agent harness.
- GitHub CLI `gh`, signed in, for the finalize ship flow.

## Install with superspec-setup

Run the skill from your agent harness at your git repository root. Setup installs OpenSpec and the schema, supports project scope (`--scope project`) or machine-wide skill installation, and copies the whole `openspec/schemas/superspec/` folder. Project scope is recommended (self-contained and reproducible); machine-wide installation is allowed.

Setup writes `openspec/schemas/superspec/.superspec-source.yaml` with `source`, `ref`, `commit` and `installed`. Keep that stamp: updates use it to compare revisions. A stamp-less manual copy is not a supported install; the update flow refuses it until migration.

Configure the repository as part of setup:

- Set `schema: superspec` in `openspec/config.yaml`.
- Write `openspec/decision-policy.md`. It says what the agent decides, what it lists in the pull request under "Decided without you", and when it asks or stops. Without it the agent has no permission to decide after brainstorm. To allow tasks-only plans, add the row `| Planning depth of a change | Tasks-only planning allowed |`.
- On GitHub, enable auto-merge if you want the ship flow to arm it; it arms only when branch protection or rulesets enforce every check the repository documents as required. Require an approval on the base branch if a person must review first: a ready pull request with nothing left to wait for merges immediately when auto-merge is armed.
- Configure OpenSpec's `change.apply.completed` lifecycle action in `openspec/config.yaml`; `superspec-setup` is to write or keep it (tracked in issue #195). Until then add:

```yaml
lifecycle:
  actions:
    superspec-apply-completed:
      title: Finish Superspec apply
      description: Write the apply receipt and verify the change
      instructions: |
        After the last task, follow `openspec/schemas/superspec/entrypoints/apply-completed.md`.
  triggers:
    - on: change.apply.completed
      action: superspec-apply-completed
      mode: auto
```

Verify and commit:

```bash
openspec schemas
openspec validate --all
```

Commit `openspec/` and any project-scoped skill folders.

## Update and migrate

Run the same `superspec-setup` skill to update. It performs a three-way merge of the schema folder, preserves non-conflicting local edits, asks the owner to resolve clashes, and writes a report under `openspec/superspec-updates/`. Added and deleted files count as changes; moving files can turn a local edit into a conflict.

For an unstamped copy, use the skill's migrate flow: it replaces the folder with the current schema and new stamp and reports where rules outside the folder belong. Roll back a schema update by restoring the previous schema commit and stamp; keep upgrades between tasks, since resuming a task across schema versions is not gated. See [layout](../reference/layout.md) for the installed files and the [first change tutorial](../tutorials/first-change.md) to begin.
