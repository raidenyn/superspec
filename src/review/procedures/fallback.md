---
id: fallback
type: procedure
---

# Failed round definition

A round has failed when the reviewer's command exits non-zero (a reviewer started without a command has no exit status), when the last non-empty line of its output, stdout and stderr together and ignoring Markdown emphasis, backticks and colour codes, is not the verdict, or when the host cannot start a child on the chosen reviewer's instance, model and effort (or the session's model when the reviewer is the session's own).

Read this definition before deciding that a round ran: a zero exit with a malformed or missing verdict is a failed round, and a failed round gives no findings even if its output holds some. A command killed by the calling tool's own timeout is not a failed round; the retry procedure says how it is rerun.
