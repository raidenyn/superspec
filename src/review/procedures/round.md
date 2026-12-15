---
id: round
type: procedure
---

# Review round

Choose the reviewer and the cap by the [reviewer rule](../rules/reviewer.md "required") before the first round. The caller supplies the inputs, the question, `<step>`, the files the writable fix may change, the stop record, what follows the owner's `, cleared`, and where to list.

## A round

Before deciding that a round ran, apply the [failed round definition](fallback.md "required"): a non-zero exit, a last non-empty line that is not the verdict, or no child started has no findings. Give the reviewer the caller's inputs and ask the caller's question. It returns findings classed critical, high or low (Superpowers' code reviewer's Critical, Important and Minor), and is asked to end its final message with the plain-text line `Verdict: <n> critical, <n> high, <n> low`, numbers filled in. Run it with the host's longest timeout set explicitly, in the background where the host allows.

When a round has failed, or its command was killed by the calling tool's own timeout, follow the [retry and fallback](fallback-retry.md "conditional").

## Findings

After every ordinary round with a finding, accepted or rejected, follow the [fix procedure](fix.md "conditional"): fix the findings you accept and record why you reject any critical or high one; the next round judges the fixes and the rejections. This finding handoff does not apply to the check round: the check procedure says fix nothing after it. When the rounds end, at a round with no critical or high finding or at the cap, the caller runs the check procedure.
