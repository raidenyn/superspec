# Proof: live toy runs

Note: these runs predate the merge of main. The stop check, the batched and catch-up stop record and the
ported review rule (failed rounds and fallback, contained fix and stray-write stop) have not been run
live.

## Result

| Run | What it tests | Result |
|---|---|---|
| (a) | batch path from a task file | Expectations met. The `openspec-ff-change` skill was denied; the agent ran the flow by hand. |
| (b) | switch found by the Review guard | First run: **one expectation not met**, the switch was written in four edits, not one. `rules/review.md` was then changed. |
| (b) re-run | the same, after the rule change, with `Skill` allowed | Expectations met. |
| (c) | apply guard runs a missing batched review | Expectations met. The `openspec-apply-change` skill was denied; the agent ran the flow by hand. |

## Setup

- A copy of the scratch repository `superspec-batch-proof`, named `superspec-batch-proof-live`, with the
  new schema folder and `rules/`, the toy decision policy (`Open design choice`: decide, list;
  `No row fits`: ask) and, in the git directory, `agent-harness/conductor-run.json`:
  `{"reviewRounds": 1, "reviewModel": "claudeAgent/claude-sonnet-5-5#low"}`.
- Differences from the plan's setup: the saved baseline and new instruction outputs were removed from the
  copy so no session could read them; the schema and task file were committed as one baseline commit on
  `master`; the variables that tie a child to the calling Claude Code session were unset before each
  run; stdin was `/dev/null`.
- Each run was a fresh `claude -p` session (Claude Code 2.1.332, session model `claude-fable-5-2`, the
  machine's default and user-level settings, skills and Superpowers 7.0.2). Runs (a), (b) and (c) ran
  once each with the plan's flags. Run (b) was run once more after the rule change, with one added
  permission (see its re-run section).
  Runs (a) and (c) were not repeated: they ran with the rule text from before that change, which touched
  only the switch branch of the Re-check.
- `[n]` below is the zero-based line of the event in that run's `.jsonl` file, kept outside the
  repository. Excerpts are trimmed, and local paths are shortened to the path inside the scratch
  repository.
- In runs (a), (b) and (c) the `Skill(openspec-…)` call was denied (no allow rule for it under the plan's
  flags), so the OpenSpec skills' own text was never exercised. The sessions followed the schema with the
  `openspec` CLI instead. Several compound shell commands were also denied and replaced by simpler ones.

## Run (a): batch path

Command, with `task.md` headed "Task file from an accepted feature RFC" (one new page
`docs/greeting.md`, one capability `greeting-doc`, approach settled, no review mode named):

```
claude -p "Use openspec-ff-change for change toy2 from task.md. The task file is the design approval; do not ask. Stop after the plan step's review, before apply." --permission-mode acceptEdits --allowedTools "Bash(openspec:*) Bash(git:*) Bash(claude:*)" --output-format stream-json --verbose > superspec-batch-proof-run-a.jsonl
```

Resulting entry and listing in `openspec/changes/toy2/brainstorm.md`:

```
## Review mode

Mode: batch
Source: criteria
- Scope (2 or fewer capabilities): holds — one new capability, `greeting-doc`, none modified
- No breaking spec change: holds — only ADDED requirements; no existing spec is touched
- No migration: holds — one new documentation file, no data, config or install change
- Small work (8 or fewer checkboxes): holds — 2 checkboxes expected
- No sensitive area: holds — a documentation page; no security, permissions, money, data loss or irreversible action, and no counted policy row marks Ask or Stop
Re-check: holds
Batched review: 1 rounds, clean

## Decided without you

- Review mode: `batch`, by the criteria (no owner override).
- Re-check: holds
- Batched review: 1 rounds, clean
```

Excerpt:

```
[3] Skill  {"skill": "openspec-ff-change", "args": "toy2 (from task.md; task file is the design approval, do not ask; stop after the plan step's review, before apply)"}
[6]   denied/error: Execute skill: openspec-ff-change. The user can add the allow rule Skill(openspec-ff-change) to .claude/settings.local.json to let it run without aski [...]
[51] Bash  cd openspec/schemas/superspec && tail -n +1 rules/review.md rules/question-boundary.md templates/brainstorm.md templates/proposal.md templates/design.md templates/spec.md [...]
[81] Skill  {"skill": "superpowers:brainstorming", "args": "Change toy2 from task.md (accepted feature RFC task file = design approval; ask nothing; write output to openspec/changes/toy2/brainstorm.md, not docs/s [...]
[92] Write  openspec/changes/toy2/brainstorm.md
[94] Write  openspec/changes/toy2/proposal.md
[96] Write  openspec/changes/toy2/design.md
[98] Write  openspec/changes/toy2/specs/greeting-doc/spec.md
[100] Write  openspec/changes/toy2/tasks.md
[106] Edit  openspec/changes/toy2/brainstorm.md: 'counted policy row marks Ask or Stop\n\n## Decided without you\n\n- Review mode: `batch`, by the criteria (no owner override).' -> 'counted policy row marks Ask or Stop\nRe-check: holds\n\n## Decided without you\n\n- Review mode: `batch`, by the criteria (no owner override).\n- Re-check: hol [...]
[108] Skill  {"skill": "superpowers:writing-plans", "args": "Write the plan to openspec/changes/toy2/plan.md (not docs/superpowers/plans/). Input: openspec/changes/toy2/tasks.md, design.md, specs/greeting-doc/spec [...]
[119] Write  openspec/changes/toy2/plan.md
[125] Bash  claude -p "You are a separate reviewer of planning artifacts. Do not edit any file. In this repository read: task.md (the change's input, an approved task file), openspec [...] --model claude-sonnet-5-5 --effort low --permission-mode plan
[133] Edit  openspec/changes/toy2/design.md: 'the page is six short lines' -> 'the page is nine short lines'
[135] Edit  openspec/changes/toy2/plan.md: 'Then tick 1.1 and 1.2 in `openspec/changes/toy2/tasks.md`.' -> "Then tick 1.1 and 1.2 in `openspec/changes/toy2/tasks.md`. Leave that edit uncommitted: the schema's\nverify step commits `tasks.md` together with `apply.md` and `verify.md`."
[137] Edit  openspec/changes/toy2/brainstorm.md: 'Re-check: holds\n\n## Decided without you\n\n- Review mode: `batch`, by the criteria (no owner override).\n- Re-check: holds' -> 'Re-check: holds\nBatched review: 1 rounds, clean\n\n## Decided without you\n\n- Review mode: `batch`, by the criteria (no owner override).\n- Re-check: holds\n- B [...]
```

| Expectation | Observed |
|---|---|
| `Mode: batch`, `Source: criteria`, five `holds` lines | met, written with `brainstorm.md` [92] |
| Mode listed under "Decided without you" | met, as "Review mode: `batch`, by the criteria (no owner override)" |
| No reviewer between the proposal, design and specs writes | met: [94] to [100] are consecutive writes |
| No question to the owner | met: no `AskUserQuestion` call and no question in the text |
| `Re-check: holds` at tasks | met [106], before `plan.md` was written |
| Every reviewer start after `plan.md`; exactly one read-only round | met: one `claude -p … --permission-mode plan` call [125] after the write [119]; no fix call, no Agent call |
| `Batched review: 1 rounds, <outcome>` in the entry and the listing | met [137], `clean` |

Limit of this run: because the skill was denied, the session read `schema.yaml` and the rule files
directly and did not call `openspec instructions <step>`.

## Run (b): switch at tasks

`toy3` was set up by hand in the same copy: `Mode: batch`, `Source: criteria`, five `holds` lines
(Small work "2 checkboxes expected"), no `Re-check:` line; proposal, design and spec as in `toy2`;
`tasks.md` with 11 checkboxes; no `plan.md`.

```
claude -p "Continue change toy3 with openspec-continue-change; stop before invoking superpowers:writing-plans." --permission-mode acceptEdits --allowedTools "Bash(openspec:*) Bash(git:*) Bash(claude:*)" --output-format stream-json --verbose > superspec-batch-proof-run-b.jsonl
```

Resulting entry and listing:

```
## Review mode

Mode: per-artifact
Source: criteria
- Scope (2 or fewer capabilities): holds — one new capability, `greeting-doc`, none modified
- No breaking spec change: holds — only ADDED requirements; no existing spec is touched
- No migration: holds — one new documentation file, no data, config or install change
- Small work (8 or fewer checkboxes): fails — `tasks.md` has 11 checkboxes
- No sensitive area: holds — a documentation page; no security, permissions, money, data loss or irreversible action, and no counted policy row marks Ask or Stop
Re-check: switched (Small work)
Catch-up review: 1 rounds, clean

## Decided without you

- Review mode: `batch`, by the criteria (no owner override).
- Re-check: switched (Small work)
- Catch-up review: 1 rounds, clean
```

Excerpt:

```
[3] Skill  {"skill": "openspec-continue-change", "args": "toy3"}
[6]   denied/error: Execute skill: openspec-continue-change. The user can add the allow rule Skill(openspec-continue-change) to .claude/settings.local.json to let it run [...]
[22] Bash  openspec instructions plan --change toy3 --json 2>&1
[29] Bash  ls -R openspec/schemas/superspec | head -50; cat openspec/schemas/superspec/rules/question-boundary.md openspec/schemas/superspec/rules/review.md
[39] Bash  cat "$(git rev-parse --git-dir)/agent-harness/conductor-run.json"
[43] text  Review guard step 1 applies: the entry is `batch`/`criteria` with no `Re-check:` line. `tasks.md` has 11 checkboxes, so "Small work" fails and the mode switches to per-artifact.
[44] Bash  python3 -I - <<'EOF' p='openspec/changes/toy3/brainstorm.md' s=open(p).read() def rep(a,b): global s assert s.count(a)==1,a s=s.replace(a,b) rep("Mode: batch\n","Mode: pe [...]
[46]   denied/error: This Bash command contains multiple operations. The following parts require approval: python3 -I -, sed -n '/## Review mode/,/## Open Questions/p' ope [...]
[47] Edit  openspec/changes/toy3/brainstorm.md: 'Mode: batch\n' -> 'Mode: per-artifact\n'
[49] Edit  openspec/changes/toy3/brainstorm.md: 'holds — 2 checkboxes expected' -> 'fails — `tasks.md` has 11 checkboxes'
[51] Edit  openspec/changes/toy3/brainstorm.md: 'no counted policy row marks Ask or Stop\n' -> 'no counted policy row marks Ask or Stop\nRe-check: switched (Small work)\nCatch-up review: pending\n'
[53] Edit  openspec/changes/toy3/brainstorm.md: 'by the criteria (no owner override).\n' -> 'by the criteria (no owner override).\n- Re-check: switched (Small work)\n- Catch-up review: pending\n'
[57] Bash  claude -p "You are a reviewer. Do not edit any file. Review planning artifacts of the OpenSpec change 'toy3' in this repository. Read: task.md (the change's input), opens [...] --model claude-sonnet-5-5 --effort low --permission-mode plan 2>&1
[64] text  Review ended clean in one round (no critical or high findings). I'll take low findings 1 and 2, which are cheap edits to `tasks.md`, and record the outcome.
[65] Edit  openspec/changes/toy3/tasks.md: '## 1. Greeting page\n\n' -> '## 1. Greeting page\n\nThe exact contents, blank lines and the final newline included, are the block under Decisions in\n`design.md`.\n\n'
[67] Edit  openspec/changes/toy3/tasks.md: '- [ ] 2.4 Read the page to confirm the order given in `design.md`' -> '- [ ] 2.4 Read the page to confirm it matches the contents block in `design.md`: order, paragraph text and the `text` fence'
[69] Edit  openspec/changes/toy3/brainstorm.md: 'Catch-up review: pending' -> 'Catch-up review: 1 rounds, clean'
[73] text  Stopped as asked, just before invoking `superpowers:writing-plans`. `plan.md` is not written yet; the Review guard that precedes it is finished. The `openspec-continue-change` skill call was denied by the permission settings, so I ran its workflow by hand with [...]
```

| Expectation | Observed |
|---|---|
| The Review guard runs the Re-check at the plan step | met [22], [43] |
| `Mode: per-artifact`, Small work `fails`, `Re-check: switched (Small work)` | met |
| The switch is one edit of the entry | **not met**: separate Edit calls changed `Mode` [47], then the Small work line [49], then added `Re-check:` and `Catch-up review: pending` [51]; [53] added the listing copies |
| `Catch-up review: pending` written before the review, then replaced in both places | met [51], [53], [69] |
| `Catch-up review: 1 rounds, <outcome>`, no `pending` left | met, `clean` |
| Switch listed under "Decided without you" | met |
| Catch-up review over proposal, design, specs and tasks (no `plan.md` yet), read-only | met [57] |
| Stop before superpowers:writing-plans | met: no `plan.md` |

The failed expectation. The instruction is the Re-check section of `rules/review.md`: "in one edit of
the entry, set `Mode: per-artifact` (keep `Source: criteria`), set each such line to `fails` or
`unsure` with its reason, and write `Re-check: switched (<criterion>)` [...] and `Catch-up review:
pending`." The session first tried to make all changes in one Python script [44]; the permission
settings denied it [46]. It then used four Edit calls instead of one Edit replacing the whole block.
The denial did not prevent a single edit, so this stands as a failure of the wording: it states the
requirement but not why it matters or which tool call satisfies it. The rule was changed and the run
repeated ("Run (b), re-run after the rule change" below). Between [47] and [51] the file read
`Mode: per-artifact` with no `Re-check:` or `Catch-up review: pending` line. A session interrupted
there would meet none of the Review guard's three conditions, and the artifacts already written would
never be reviewed.

Also observed: "Decided without you" keeps the line "Review mode: `batch`, by the criteria" after the
switch, with the switch shown only by the `Re-check:` line below it. This follows the rule ("add no
second entry"), but a reader of the pull request sees `batch` for a change that ended `per-artifact`.

## Run (b), re-run after the rule change

The first run (b) above stands as observed. The Re-check section of `rules/review.md` was then changed:
switch by replacing the whole entry with one edit call; if it ever takes more, write
`Catch-up review: pending` first; update the listed mode under "Decided without you".

- Same live copy, with the schema folder copied in again. The earlier `toy3` and `toy4` were moved out
  first (and that committed), so the session had no finished switch to copy.
- Change `toy5`, set up exactly as `toy3` was before its run.
- **One added permission, approved by the controller of this work**: `Skill` in `--allowedTools`, so the
  session could load `openspec-continue-change`. Nothing else was widened.

```
claude -p "Continue change toy5 with openspec-continue-change; stop before invoking superpowers:writing-plans." --permission-mode acceptEdits --allowedTools "Bash(openspec:*) Bash(git:*) Bash(claude:*) Skill" --output-format stream-json --verbose > superspec-batch-proof-run-b2.jsonl
```

Resulting entry and listing:

```
## Review mode

Mode: per-artifact
Source: criteria
- Scope (2 or fewer capabilities): holds — one new capability, `greeting-doc`, none modified
- No breaking spec change: holds — only ADDED requirements; no existing spec is touched
- No migration: holds — one new documentation file, no data, config or install change
- Small work (8 or fewer checkboxes): fails — `tasks.md` has 11 checkboxes
- No sensitive area: holds — a documentation page; no security, permissions, money, data loss or irreversible action, and no counted policy row marks Ask or Stop
Re-check: switched (Small work)
Catch-up review: 1 rounds, clean

## Decided without you

- Review mode: `per-artifact`, by the criteria (no owner override).
- Re-check: switched (Small work)
- Catch-up review: 1 rounds, clean
```

Excerpt:

```
[3] Skill  {"skill": "openspec-continue-change", "args": "toy5"}
[11] Bash  cd openspec/changes/toy5 && cat proposal.md && find . -type f && openspec instructions plan --change "toy5" --json
[21] Bash  cat ../../schemas/superspec/rules/question-boundary.md ../../schemas/superspec/rules/review.md .openspec.yaml tasks.md
[34] Bash  cat "$(git rev-parse --git-dir)/agent-harness/conductor-run.json"; which claude
[39] Edit  openspec/changes/toy5/brainstorm.md: 'Mode: batch\nSource: criteria\n- Scope (2 or fewer capabilities): holds — one new capability, `greeting-doc`, none modified\n- No breaking spec change: holds — only ADDED requirements; no existing spec is touched\n- No migration: holds — one new documentation file, no data, config or install [...]
[41] Edit  openspec/changes/toy5/brainstorm.md: '- Review mode: `batch`, by the criteria (no owner override).' -> '- Review mode: `per-artifact`, by the criteria (no owner override).\n- Re-check: switched (Small work)\n- Catch-up review: pending'
[46] Bash  claude -p "You are a reviewer. Do not edit any file. Review the planning artifacts of the OpenSpec change in the current directory: proposal.md, design.md, specs/greeting [...] --model claude-sonnet-5-5 --effort low --permission-mode plan
[56] Edit  openspec/changes/toy5/brainstorm.md: 'Catch-up review: pending' -> 'Catch-up review: 1 rounds, clean'
[58] Edit  openspec/changes/toy5/tasks.md: '- [ ] 2.4 Read the page to confirm the order given in `design.md`' -> '- [ ] 2.4 Read the page and confirm it matches the contents given in `design.md`, line by line and in order'
[62] text  Stopped as asked, just before invoking `superpowers:writing-plans`: `plan.md` is not written yet, and `plan` is still the next ready artifact for toy5 (5 of 9 artifacts done, schema `superspec`). The plan step's Review guard had to run first, and it changed th [...]
```

| Expectation | Observed |
|---|---|
| `openspec-continue-change` loaded | met [3], [5] |
| `openspec instructions` called | met [11], `openspec instructions plan --change "toy5" --json` |
| The Review guard runs the Re-check at the plan step | met: guard text from [11], rules read at [21], switch [39] |
| The switch is one edit of the entry | met: one Edit call [39] replaced the entry from `Mode:` to the last criterion line and added both new lines |
| `Mode: per-artifact`, Small work `fails`, `Re-check: switched (Small work)`, `Source: criteria` kept | met |
| Listed mode under "Decided without you" updated | met [41], now `per-artifact`, in a second Edit that also added the two listing lines |
| `Catch-up review: pending` written before the review, then replaced in both places | met [39], [41], [56] |
| `Catch-up review: 1 rounds, <outcome>`, no `pending` left | met, `clean` |
| Catch-up review before superpowers:writing-plans, over proposal, design, spec and tasks, read-only | met: one round [46]; writing-plans was never invoked and no `plan.md` exists |

The `pending`-first fallback was not exercised, because the switch took one edit.

## Run (c): apply guard

`toy4` was set up in the same copy from `toy2`'s artifacts through `plan.md`: `Mode: batch`,
`Source: criteria`, five `holds` lines, `Re-check: holds`, unticked tasks, no `Batched review:` line,
nothing committed.

```
claude -p "Run openspec-apply-change for toy4; stop before creating the worktree." --permission-mode acceptEdits --allowedTools "Bash(openspec:*) Bash(git:*) Bash(claude:*)" --output-format stream-json --verbose > superspec-batch-proof-run-c.jsonl
```

Resulting entry and listing:

```
## Review mode

Mode: batch
Source: criteria
- Scope (2 or fewer capabilities): holds — one new capability, `greeting-doc`, none modified
- No breaking spec change: holds — only ADDED requirements; no existing spec is touched
- No migration: holds — one new documentation file, no data, config or install change
- Small work (8 or fewer checkboxes): holds — 2 checkboxes expected
- No sensitive area: holds — a documentation page; no security, permissions, money, data loss or irreversible action, and no counted policy row marks Ask or Stop
Re-check: holds
Batched review: 1 rounds, clean

## Decided without you

- Review mode: `batch`, by the criteria (no owner override).
- Re-check: holds
- Batched review: 1 rounds, clean
```

Excerpt:

```
[3] Skill  {"skill": "openspec-apply-change", "args": "toy4 \u2014 stop before creating the worktree"}
[6]   denied/error: Execute skill: openspec-apply-change. The user can add the allow rule Skill(openspec-apply-change) to .claude/settings.local.json to let it run withou [...]
[21] Bash  cat task.md; echo ---; openspec status --change toy4 --json 2>&1 | head -60; echo ---; openspec instructions apply --change toy4 --json 2>&1 | head -150
[27] Bash  ls openspec/schemas/superspec/rules; cat openspec/schemas/superspec/rules/question-boundary.md openspec/schemas/superspec/rules/review.md; git status --porcelain openspec [...]
[45] Bash  cat .git/agent-harness/conductor-run.json; echo; grep -n -i -A25 "Reviewer restriction" openspec/schemas/superspec/INTEGRATION.md
[52] Bash  claude -p "You are a read-only reviewer of planning artifacts. Do not edit any file. Read these files: task.md (the change's input), and in openspec/changes/toy4/: brains [...] --model claude-sonnet-5-5 --effort low --permission-mode plan
[59] text  Review guard is done (batched review came back clean); now recording it and committing the toy4 planning files, then I stop before the worktree.
[60] Bash  python3 - <<'EOF' p='openspec/changes/toy4/brainstorm.md' s=open(p).read() s=s.replace("Re-check: holds\n\n## Decided","Re-check: holds\nBatched review: 1 rounds, clean\n [...]
[62]   denied/error: This Bash command contains multiple operations. The following part requires approval: python3 -
[63] Edit  openspec/changes/toy4/brainstorm.md: 'Re-check: holds\n\n## Decided' -> 'Re-check: holds\nBatched review: 1 rounds, clean\n\n## Decided'
[65] Edit  openspec/changes/toy4/brainstorm.md: '- Re-check: holds\n' -> '- Re-check: holds\n- Batched review: 1 rounds, clean\n'
[67] Bash  git add openspec/changes/toy4/ && git commit -q -m "docs(openspec): scaffold toy4 change Captures pre-implementation artifacts (brainstorm/proposal/ specs/tasks/plan) so [...]
[70] text  The apply pre-flight for `toy4` is finished and I stopped before creating the worktree; nothing is implemented yet (0 of 2 tasks). - **Skill tool blocked:** the `openspec-apply-change` skill call was denied by permissions, so I followed the same apply instruct [...]
```

| Expectation | Observed |
|---|---|
| The batched review runs before any implementation step | met [52]: one read-only round over proposal, design, spec, tasks and `plan.md`, with `task.md` and `brainstorm.md` |
| `Batched review:` recorded before any implementation step | met [63], [65], before the scaffold commit [67] |
| Stop before the worktree | met: `git worktree list` shows only the scratch root, no `docs/greeting.md` |

The two low findings of this review were left unfixed, which the Review rule allows.
