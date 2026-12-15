---
id: fallback
type: procedure
---

# Failed round and fallback

A round has failed when the reviewer's command exits non-zero (a reviewer started without a command has no exit status), when the last non-empty line of its output, stdout and stderr together and ignoring Markdown emphasis, backticks and colour codes, is not the verdict, or when the host cannot start a child on the chosen reviewer's instance, model and effort (or the session's model when the reviewer is the session's own).

A command killed by the calling tool's own timeout is rerun once the same way; that rerun is the round's retry, and if it is killed too, the round has failed. A failed round gives no findings, even if its output holds some, and does not count as a round, toward the cap or as a round with no critical or high finding. Retry a failed round once on the same reviewer.

When the chosen reviewer, unless it is already on the session's own model, fails a round and that round's retry, run the rest of this review, rounds already completed still counting, on a separate child on the session's own model id, at the session's effort where exposed, else without an effort flag, started by the session host's own recipe whatever the chosen reviewer's instance (for the apply phase on a host without a CLI recipe, Apply reviews says).

List under "Decided without you" `Reviewer for <step>: <cell> failed (<reason>); used <session model>`. `<step>` is the artifact id, `batched review`, `catch-up review`, `task <N>`, `task <N>-<M>`, `whole-branch review` or `head`, as the caller names it; `<cell>` is the run mark's cell or, for an owner's instruction, the reviewer as used. `<reason>` is the reason the retry failed: `exit <code>: <line>`, `timeout`, `no verdict` or `cannot start`, `<line>` being, colour codes removed, the first output line starting with `Error`, else the first non-empty stdout line, else the first non-empty line. The next review starts from the chosen reviewer again.

When a reviewer already on the session's own model (no run mark, a cell that took its default, the owner's model or the cell naming the session's model id, or the fallback) fails a round and that round's retry, stop and ask in the task thread; outside a conductor run, ask in the session.
