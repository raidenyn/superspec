---
id: round
type: procedure
---

# Review round

Choose the reviewer and the cap by the [reviewer rule](../rules/reviewer.md "required") before the first round. The caller supplies the inputs, the question, `<step>`, the files the writable fix may change, the stop record, what follows the owner's `, cleared`, and where to list.

## A round

Give the reviewer the caller's inputs and ask the caller's question. It returns findings classed critical, high or low (Superpowers' code reviewer's Critical, Important and Minor), and is asked to end its final message with the plain-text line `Verdict: <n> critical, <n> high, <n> low`, numbers filled in. Run it with the host's longest timeout set explicitly, in the background where the host allows.

When a round fails, follow the [failed round and fallback](fallback.md "conditional").

## Findings

After every round with a finding, accepted or rejected, follow the [fix procedure](fix.md "conditional"): fix the findings you accept and record why you reject any critical or high one; the next round judges the fixes and the rejections. When the rounds end, at a round with no critical or high finding or at the cap, the caller runs the check procedure.
