---
id: stop-check
type: procedure
---

# Stop check

Run before anything else after the question boundary, the review guard included; if a stop made this session is cleared mid-step, run it.

Read `brainstorm.md`, archived once archived. An entry under "Decided without you" starting `Stopped:` without `, cleared` stops the step: report it in the task thread and end the turn. An uncleared `Stopped:` entry wins over a cleared one: report and stop without re-running its check. A newer cleared entry is processed alone; an older cleared entry still there finishes as its record without re-checking.

Owner clears by appending `, cleared` after dealing with it. With `, cleared`, follow the [clear procedure](clear.md "conditional") before either check: it owns the interruption exception, the one check of the fix, the check round, the replacement of the entry and the result line.
