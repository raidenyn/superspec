<p align="center">
  <img src="docs/assets/superspec-logo.png" alt="SuperSpec — Spec-driven development with superpowers" width="640">
</p>

<p align="center">
  Spec-driven workflow that connects <a href="https://github.com/Fission-AI/OpenSpec">OpenSpec</a> governance with <a href="https://github.com/obra/superpowers">Superpowers</a> execution discipline so a single change is fully traceable from idea → spec → TDD-verified code.
</p>

<p align="center">
  MIT licensed · Schema version 6 · OpenSpec 2.2.0 + Superpowers 7.0.2
</p>

---

## About Superspec

**Superspec is an opinionated integration of OpenSpec and Superpowers**, with OpenSpec as the orchestrator. The artifact pipeline drives the workflow; each phase invokes the right Superpowers skill at the right time so the path from idea to TDD-verified code is traceable, reproducible, and auditable.

**[OpenSpec](https://github.com/Fission-AI/OpenSpec)** turns feature ideas into versioned, reviewable specs — proposals, capability deltas, and tasks that live in the repo alongside the code.

**[Superpowers](https://github.com/obra/superpowers)** is a set of execution skills for coding agents — brainstorming, plan-writing, TDD, subagent dispatch, and code review — that enforce discipline during implementation.

The two overlap (both produce design and task artifacts) but focus on different domains: OpenSpec governs **spec-driven planning**, Superpowers governs **spec-driven development and implementation**. Used independently, you end up with duplicate documents, parallel task lists, and manual decisions about which skill to invoke at each step.

OpenSpec supports custom schemas, and Superspec is exactly that — a drop-in schema that picks the best of both frameworks and wires them together for a fully integrated workflow combining spec-driven and test-driven development. No fork of OpenSpec, no modification to Superpowers skills.

This repository is a fork of [danielhanold/superspec](https://github.com/danielhanold/superspec). The [schema README](openspec/schemas/superspec/README.md#fork) lists every difference.

---

## Concepts

> **Looking for the workflow map?** See **[docs/workflow.md](docs/workflow.md)** for the overview, or **[docs/workflow-details.md](docs/workflow-details.md)** for each step.

### The six phases of a Superspec change

Every change moves through the same six phases, in order:

1. **Brainstorm** — nail down the idea for the change through a guided conversation.
2. **Artifact creation** — produce the proposal, design, [delta specs](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md#delta-specs), tasks, and the micro-task plan.
3. **Code implementation** — write the code in an isolated worktree using subagent-driven development and TDD.
4. **Spec validation** — verify the implementation against the specs, design and tasks, repeating phases 3 and 4 until it passes.
5. **Finalization** — the ship flow: merge the work back, archive the change, open a draft pull request, keep it green and answered, have a separate reviewer review the head, mark it ready with auto-merge, and watch it until it merges.
6. **Archival** — merge the change's delta specs into the project's living specs and archive the change directory. Finalization runs this for you.

### Who gets asked what

Your questions belong in brainstorm. After it, the agent decides what your repository's decision policy, `openspec/decision-policy.md`, lets it decide, asks where the policy says so, and lists the calls the policy wants listed in the pull request under "Decided without you".

---

## Installation

Run the repository steps from the root of your git repository.

> The planned `superspec-setup` skill is meant to install and update this schema. Until it is available, copy the schema by hand as below.

### 1. Install the tools

- [OpenSpec](https://github.com/Fission-AI/OpenSpec/blob/main/docs/installation.md) 2.2.0.
- [Superpowers](https://github.com/obra/superpowers#installation) 7.0.2, installed for your agent harness.
- [GitHub CLI](https://cli.github.com/) (`gh`), signed in. The ship flow works on GitHub pull requests.

Other versions are not checked.

### 2. Enable the OpenSpec workflows (once per machine)

```bash
openspec config set profile custom
openspec config set workflows '["explore","new","continue","apply","ff","verify","sync","archive"]'
```

This replaces your current workflow selection. To add to it instead, run `openspec config profile`.

### 3. Initialize OpenSpec

```bash
openspec init --tools claude,opencode --profile custom
```

Name your own harness in `--tools` (`openspec init --help` lists them). Skills are installed for every project on the machine; add `--scope project` to put them in the repository.

### 4. Copy the schema

Skip this if `openspec/schemas/superspec/` already exists: copying over it would discard your edits.

```bash
tmp="$(mktemp -d)" &&
  git clone --depth 1 https://github.com/raidenyn/superspec.git "$tmp" &&
  mkdir -p openspec/schemas &&
  cp -r "$tmp/openspec/schemas/superspec" openspec/schemas/
```

### 5. Configure the repository

1. In `openspec/config.yaml`, set `schema: superspec` and keep the other keys.
2. Write `openspec/decision-policy.md`: which choices the agent makes itself, which it lists in the pull request, and which it asks you about. Without this file the agent has no permission to decide anything after brainstorm.
3. On GitHub, allow auto-merge if you want pull requests to merge on their own.

Before relying on auto-merge, note that once a pull request passes the ready gate with nothing left to wait for, arming auto-merge merges it at once. Require an approval on the base branch if a person must review first.

### 6. Verify and commit

```bash
openspec schemas          # superspec is listed
openspec validate --all   # no errors
```

Commit `openspec/`, plus the skill folders if you used `--scope project`.

---

## Quick start

Ask your agent harness to run these OpenSpec skills (in Claude Code, for example, `/openspec-ff-change my-feature`). They are not shell commands.

1. Start a change with `openspec-ff-change` and a name or a description of what you want. It begins with brainstorming.
2. Answer the brainstorm questions and approve the design.
3. The agent carries on without offering each next step: planning, implementation, verification and the ship flow. It asks or stops where your decision policy or the schema says so.

If a run stops, resume it with the matching skill:

| To | Skill |
|---|---|
| Start a change without planning it yet | `openspec-new-change` |
| Create the next artifact, including `verify` and `finalize` | `openspec-continue-change` |
| Implement | `openspec-apply-change` |

The ship flow archives the change itself, so there is no separate archive step. Once `finalize.md` exists, resume by telling the agent to follow the `finalize` instruction in [`schema.yaml`](openspec/schemas/superspec/schema.yaml).

To use OpenSpec's own workflow for one change, start it with the `spec-driven` schema.

---

## Further reading

- [`docs/workflow.md`](docs/workflow.md) — the six phases at a glance
- [`docs/workflow-details.md`](docs/workflow-details.md) — each step, what it produces and why
- [`docs/workflow-mermaid.md`](docs/workflow-mermaid.md) — flowchart
- [`docs/project-layout.md`](docs/project-layout.md) — files Superspec adds under `openspec/`
- [`openspec/schemas/superspec/README.md`](openspec/schemas/superspec/README.md) — purpose, usage and differences from upstream
- [`openspec/schemas/superspec/INTEGRATION.md`](openspec/schemas/superspec/INTEGRATION.md) — where Superpowers hooks in
- [`openspec/schemas/superspec/schema.yaml`](openspec/schemas/superspec/schema.yaml) and [`openspec/schemas/superspec/rules/`](openspec/schemas/superspec/rules/) — the rules
- [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec) — upstream OpenSpec
- [obra/superpowers](https://github.com/obra/superpowers) — Superpowers skills

---

## Credits

Superspec is based on [JiangWay/OpenSpec — `schemas/sdd-plus-superpowers`](https://github.com/JiangWay/OpenSpec/tree/main/schemas/sdd-plus-superpowers), which originated the integration of OpenSpec's spec-driven workflow with Superpowers execution skills. This repository repackages that schema as a standalone, drop-in addition for any OpenSpec project.

---

## License

[MIT](LICENSE) © 2026 Daniel Hanold.
