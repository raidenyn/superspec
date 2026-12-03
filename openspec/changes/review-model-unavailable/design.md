## Context

- The schema (`openspec/schemas/superspec/schema.yaml`, v6) repeats one "Separate review" paragraph in
  six places: the instructions of `proposal`, `design`, `specs`, `tasks`, `plan`, and `finalize`
  step 9 "Head review". The five planning copies are identical; the head copy differs in four slots
  (what is reviewed, its inputs, the question, where the listing goes). This was checked by the last
  change's `proof/copies-diff.txt`.
- The paragraph's only rule for an unavailable reviewer is "when the host cannot start a child agent
  on that instance, model and effort, decide by the policy". Policies have no row for it, so "No row
  fits → Ask" applies. Nothing defines a failed round.
- The reviewer comes from the run mark's `reviewModel` cell, or is a child on the session's own model
  when there is no run mark. `INTEGRATION.md` › Reviewer restriction gives each host's command for a
  read-only round: nested `claude -p … --permission-mode plan` on Claude Code, and
  `opencode run --standalone --agent probe-reviewer -m …` on OpenCode. For an invalid model id both print
  the error and exit non-zero (`reviewer-failure-trial.md`); for other provider errors: cannot
  confirm. In #108 the OpenCode output held
  `Error: ChatGPT usage limit reached. …`.
- Finalize step 9 records `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>`.
- `INTEGRATION.md` also says "decide by the policy" twice for a model or effort that cannot be
  *pinned*: OpenCode's `#<variant>` effort cannot be confirmed, plus the closing sentence of the
  section. That is a different case (the model runs, maybe at another effort); Decision 8 gives it a
  fixed action too.

## Goals / Non-Goals

**Goals:**
- One rule, the same in every reviewed step, for detecting a round that did not happen and for what
  to do when the reviewer's model cannot run.
- The switch shows in the PR ("Decided without you" and the `Head review:` line).
- `INTEGRATION.md` tells each host's agent how a failed round shows.

**Non-Goals:**
- A decision-policy row, and the conductor refreshing a planning run's `reviewModel` from the board.
  Both are in `raidenyn/agentic-development-skills`.
- Retrying with backoff, waiting for a quota to reset, or trying other models than the session's own.
- Changing round counting, severity classes or the fix after the cap.
- Changing the schema's name, folder or version.

## Decisions

1. **New sentences inserted into every copy of the paragraph.** In all six copies, including finalize
   step 9, the clause "; when the host cannot start a child agent on that instance, model and effort,
   decide by the policy" becomes a period, and the new text replaces the round sentence "It returns
   findings classed critical, high or low (…)", starting with that sentence's own words. The new text is identical
   in all six copies. It never names a file for its listing: it says "list it under 'Decided without
   you' with this paragraph's other listings". The existing location slot therefore covers it, and the
   "identical apart from the four slots" check still holds. Alternative: a single copy with pointers.
   Rejected for the same reason as last time: each step's `openspec instructions` output must carry
   the whole rule.

2. **Verdict line.** Each round asks the reviewer to end its final message with the line
   `Verdict: <n> critical, <n> high, <n> low`, with the numbers filled in. A round has a verdict only
   when its last non-empty output line matches that form with numbers. The prompt asks for plain text;
   the check removes colour codes, `*`, `_` and backticks from the line, so `**Verdict:** 0 critical, …` still counts.
   The verdict is read from stdout and stderr together; `<line>` in `<reason>` also needs stdout kept
   apart (Decision 8). The verdict line goes into the
   paragraph's round sentence, next to "It returns findings classed critical, high or low".
   Alternative: detect failure by searching for "Error:". Rejected because provider messages differ;
   a line the reviewer must write is a positive signal, and a missing one catches crashes, truncation
   and refusals too.

3. **Failed round.** A round has failed in three cases:
   - its command exits non-zero (when the reviewer runs without a command, there is no exit status
     and only the verdict decides);
   - it has no verdict;
   - the host cannot start a child on that instance, model and effort.

   A failed round gives no findings, even if the output holds some. It does not count toward the cap
   or toward `<rounds>` in the `Head review:` line. It is not the "round with no critical or high
   finding" that ends the review.

4. **Retry once, then fall back for the rest of this review.**
   - After a failed round, start the same reviewer once more for that round.
   - If that also fails, the reviewer for the rest of this review is a separate child on the
     session's own model id and effort, started by the session host's own recipe in `INTEGRATION.md`, whatever the cell's instance
     (in #108 the cell was on OpenCode and the session on Claude Code). Rounds already completed
     still count.
   - List the switch under "Decided without you", with this paragraph's other listings, as
     `Reviewer for <step>: <cell> failed (<reason>); used <session model>`. `<step>` is the
     artifact id, or `head`. `<session model>` is the session's model id. `<reason>` describes
     the retry, the last failure: `exit <code>: <line>` for a non-zero exit (`<line>`, colour codes removed, the first output line starting with `Error`, else the first
     non-empty stdout line, else the first non-empty line; per the trial, OpenCode colours its error
     and Claude Code prints it on stdout without `Error`), `timeout` when the rerun at the host's longest wait was killed too, `no verdict` for exit 0 without a
     verdict, and `cannot start` when the host cannot start the child. The fallback runs at the
     session's effort where the host exposes it, else without an effort flag.
   - The next review starts from the run mark's cell again. Alternative: keep the fallback for the
     rest of the run. Rejected because a fresh session cannot carry it reliably, and a failed attempt
     is cheap.

5. **The writable fix after the cap.** The fix is started on the reviewer of the last completed
   round. It has failed when its command exits non-zero or cannot start (a fix writes no verdict). It gets the
   same one retry and the same fallback and listing. If it still fails, the case falls under
   Decision 6.

6. **Nothing left to fall back to.** The reviewer that failed twice may already be on the session's
   own model, and it fails a round and that round's retry. It is on the session's model in three cases:
   - by default, with no run mark or a cell that took its default;
   - by the fallback;
   - because the cell names the session's own model id, whatever its instance or effort.

   Then the review, or the fix, cannot run. It stops and asks in the task thread (or, outside a conductor run, the session). It does not
   refer to the policy, so the follow-up policy row can point to this rule without a loop.
   Silently skipping a review is the failure the issue describes.

7. **Head review record.**
   - `reviewer <model>` names the reviewer of the last completed round.
   - When the last completed round ran on the fallback, it is written `reviewer <session model> (fallback from <cell>)`.
   - `<rounds>` counts completed rounds only.
   - A fallback used only by the writable fix does not change `<model>`; it shows in the listing.

8. **INTEGRATION.md › Reviewer restriction.**
   - A short "Failed round" note:
     - per host, the exit status and stream of a provider error, as found by the trial;
     - run each reviewer command in the background with the host's longest timeout set explicitly
       (Claude Code: `run_in_background: true` and `timeout: 7200000`; the background default is
       shorter, 30 minutes in Claude Code 2.1.332) and wait for
       it to exit; a command killed by the calling tool's timeout is not a model failure (this also
       goes into the schema block: rerun once with the host's longest wait; if that is killed too,
       the round has failed);
     - the fallback child is started by the session host's own recipe, whatever the cell's instance;
     - the agent checks the exit status of the reviewer command itself (`set -o pipefail` or
       `${PIPESTATUS[0]}` in a pipe), and a wrapper must pass it
       through;
     - the agent reads the verdict from the full output, never from findings extracted from it;
     - a reviewer run keeps both the combined output (for the verdict) and stdout on its own (for
       `<line>`), with the reviewer's own exit status;
     - a fix run is judged by its exit status alone.
   - The closing sentence "Where a host cannot pin the requested model or effort, decide by the
     policy" is narrowed and placed before the new `### Failed round` heading. A child that cannot be started on the model is a failed round; only an
     effort that cannot be confirmed as pinned is passed as the host's effort setting (`#<effort>` on
     OpenCode) and the run goes on without asking; the OpenCode effort note says the same. No policy
     has a row for it, and asking on every OpenCode cell would repeat the issue's problem 1.
   - The OpenCode effort note changes from "decide by the policy" to the same pass-and-go-on.
   - Each per-host claim about exit status and output is trialled during implementation (an invalid
     model id is enough) or marked "cannot confirm", as the file already does. The rule does not
     depend on it: the verdict check catches a provider that exits 0.

9. **Docs.**
   - The "Reviews" bullet of `openspec/schemas/superspec/README.md` gains a clause: "a round whose
     reviewer fails (non-zero exit or no `Verdict:` line) does not count; after one retry the rest of
     that review falls back to the session's model and is listed".
   - `docs/workflow-details.md` gets one sentence where it explains the reviews.
   - `docs/workflow.md` does not go into review mechanics and needs no change.

10. **Spec.**
    - Added to `artifact-and-head-review`: "A round without a verdict has failed" and "An unavailable
      reviewer is retried once, then replaced by the session's model".
    - Modified, with their full text: "The head review is recorded and resumable" (the reviewer and
      `<rounds>` in the line), "The reviewer fixes once after the cap" (the fix's failure) and
      "Review rounds run read-only where the host allows" (`INTEGRATION.md` documents the failed
      round).
    - Modified too: "Reviewer and round cap come from the run mark or defaults" gains "except as 'An
      unavailable reviewer is retried once…' says". "Rounds end on no open critical or high finding"
      does not change: the new requirements define the failed round apart from it.

## Risks / Trade-offs

- [The fallback reviewer is weaker than the board's choice] → The switch is listed in the PR, and the
  owner sees it before approving.
- [A reviewer that writes a `Verdict:` line with wrong counts] → The counts are not checked against
  the findings; the line only proves the round ran. Accepted.
- [A provider that exits 0 and prints an error] → No `Verdict:` line, so the round still fails.
- [A run that keeps failing on the mark's cell repeats two failed attempts per review] → Up to six
  reviews × two failures. A provider that errors fails fast; one that hangs costs up to 2 × the host's
  longest timeout per review (about 4 hours on Claude Code), so a long unattended run could stall for
  many hours. Accepted for the sake of picking up a quota that comes back; the listing in the PR shows
  it. Revisit if it happens in practice.
- [Policy-specific choices are lost] → A repository can no longer choose Ask for this case. The owner
  chose a single rule.
