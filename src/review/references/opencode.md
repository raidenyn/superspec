---
id: opencode
type: reference
---

# OpenCode

The [selection mechanics](selection.md "conditional") give the value and cell forms; this reference gives the OpenCode in-session subagent tool's model and effort form, variant rerun and failure semantics. The [failed round mechanics](failure.md "required") own the failure reasons and retry.

## Model and effort

The session host's in-session subagent tool takes a model id as `<provider>/<model>#<variant>`. When the model id has no `/`, the cell's instance is the provider, so `opencode/big-pickle#low` and `ollama-cloud/<model>#low` name the provider in the cell. The provider and model part is pinned.

The tool may reject a variant the model lacks. Rerun the call at once on the same model without `#<effort>`; that rerun is not the round's retry. List it once per review as `Reviewer for <step>: <model> has no variant <effort>; ran without it`; later rounds and that review's retry start without `#<effort>`. A model the tool cannot start makes the round fail with reason `cannot start`.

## Reviewer and fix

The reviewer is trusted: use the in-session subagent tool as it is, even where it cannot restrict writes. Tell the reviewer not to edit files, commit or change the repository. Run it in the foreground where the tool can and wait for its final message. The fix after the cap uses the same tool, allowed to edit.
