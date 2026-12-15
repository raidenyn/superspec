---
id: round
type: procedure
---

# Review round

Choose the reviewer and the cap by the [reviewer rule](../rules/reviewer.md "required") before the first round. The caller supplies the inputs, the question, `<step>`, the files the writable fix may change, the stop record, what follows the owner's `, cleared`, and where to list.

## A round

Give the reviewer the caller's inputs and ask the caller's question. It returns findings classed critical, high or low (Superpowers' code reviewer's Critical, Important and Minor), and is asked to end its final message with the plain-text line `Verdict: <n> critical, <n> high, <n> low`, numbers filled in. Run it with the host's longest timeout set explicitly, in the background where the host allows.

## A failed round

A round has failed when the reviewer's command exits non-zero (a reviewer started without a command has no exit status), when the last non-empty line of its output, stdout and stderr together and ignoring Markdown emphasis, backticks and colour codes, is not such a verdict, or when the host cannot start a child on the chosen reviewer's instance, model and effort (or the session's model when the reviewer is the session's own).

A command killed by the calling tool's own timeout is rerun once the same way; that rerun is the round's retry, and if it is killed too, the round has failed. A failed round gives no findings, even if its output holds some, and does not count as a round, toward the cap or as a round with no critical or high finding. Retry a failed round once on the same reviewer.

When the chosen reviewer, unless it is already on the session's own model, fails a round and that round's retry, run the rest of this review, rounds already completed still counting, on a separate child on the session's own model id, at the session's effort where exposed, else without an effort flag, started by the session host's own recipe whatever the chosen reviewer's instance. List under "Decided without you" `Reviewer for <step>: <cell> failed (<reason>); used <session model>`; `<cell>` is the run mark's cell or, for an owner's instruction, the reviewer as used; `<reason>` is `exit <code>: <line>`, `timeout`, `no verdict` or `cannot start`, `<line>` being, colour codes removed, the first output line starting with `Error`, else the first non-empty stdout line, else the first non-empty line. The next review starts from the chosen reviewer again.

When a reviewer already on the session's own model (no run mark, a cell that took its default, the owner's model or the cell naming the session's model id, or the fallback) fails a round and that round's retry, stop and ask in the task thread or the session.

## Fixing findings

Fix nothing in a round itself. Follow the [fix procedure](fix.md "conditional") after a round with findings you accept; the next round judges the fixes and the rejections. When the rounds end, at a round with no critical or high finding or at the cap, the caller runs the check procedure.
