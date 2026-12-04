## Why

When the reviewer's model cannot run (out of quota, failed auth, unknown model id), the schema says
only "decide by the policy" and no policy has a row for it. In #108 one agent switched models on its own
and another could just as well have stopped to ask. A failed round also looks like a clean one: the
provider's error is printed into the output, and a wrapper that extracts findings finds none. Every run
should treat this the same way and show it in the PR (raidenyn/agentic-development-skills#133).

## What Changes

**Verdict line and failed round**
- From: a round's output is read for findings; nothing marks a round that did not happen.
- To: each round's prompt asks the reviewer to end with `Verdict: <n> critical, <n> high, <n> low`, numbers filled in. A round
  whose command exits non-zero, or whose last non-empty output line is not such a verdict, or whose
  child the host cannot start on the cell's instance, model and effort, has failed: it gives no findings
  and does not count toward the cap or toward `<rounds>` in the `Head review:` line.
- Impact: non-breaking; applies to all six review paragraphs.

**Unavailable reviewer**
- From: "when the host cannot start a child agent on that instance, model and effort, decide by the
  policy".
- To: each failed round is retried once on its current reviewer. When the run mark's reviewer fails a
  round and its retry, the rest of that review runs on a separate child on the session's own model id
  and effort, started by the session host's own `INTEGRATION.md` recipe whatever the cell's instance (read-only for rounds, writable for the fix).
  The switch is listed under "Decided without you", with the paragraph's other listings, as
  `Reviewer for <step>: <cell> failed (<reason>); used <session model>`, `<reason>` being
  `exit <code>: <line>`, `timeout`, `no verdict` or `cannot start`. Each review
  starts from the run mark's cell again. When a reviewer already on the session's own model (no run
  mark, a cell that took its default, the fallback, or a cell naming the session's model) fails a round
  and its retry, the review stops and asks in the task thread (or the session).
- The reviewer's writable fix after the cap has failed when its command exits non-zero (it writes no
  verdict); it gets the same one retry, fallback, listing and stop.
- Impact: runs no longer differ by agent; a provider outage does not block an unattended run.

**Head review record**
- In `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>`, `<model>` is the reviewer
  of the last completed round, written `<session model> (fallback from <cell>)` when it fell back, and
  `<rounds>` counts completed rounds only. Resuming still compares only `head <sha>`.

**Docs**
- `INTEGRATION.md` says per host how a failed round shows (each claim trialled or marked "cannot
  confirm", as that file already does) and that only the exit status and the
  `Verdict:` line decide it. Its general "cannot pin the model or effort → decide by the policy" line
  is narrowed: a child that cannot start on the model is a failed round, and an effort that cannot be
  confirmed (OpenCode's `#<effort>`) is passed as given and the run goes on without asking. The schema README's "Fork" list and the workflow docs mention the rule.

## Capabilities

### New Capabilities
- None.

### Modified Capabilities
- `artifact-and-head-review`: the review rule gains the verdict line, the failed round, the retry and
  fallback for an unavailable reviewer, and the fallback in the head review's record.

## Impact

- `openspec/schemas/superspec/schema.yaml`: the "Separate review" paragraph in `proposal`, `design`,
  `specs`, `tasks`, `plan` and finalize step 9, and step 9's `Head review:` line. Name, folder and
  `version: 6` unchanged.
- `openspec/schemas/superspec/INTEGRATION.md`, `openspec/schemas/superspec/README.md`,
  `docs/workflow-details.md`.
- No code, no new dependencies. Not in scope (in `raidenyn/agentic-development-skills`): a
  decision-policy row, and the conductor refreshing the `reviewModel` of a run still in planning.
