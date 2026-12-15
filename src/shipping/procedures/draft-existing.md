---
id: ship-draft-existing
type: procedure
---

# Existing draft pull request

Run when the feature branch already has an open PR, or `gh pr create` reports "already exists" (reuse that PR).

When the open PR is ready (`isDraft` false), `gh pr ready <n> --undo` first. Write the body file as the draft procedure says, keeping the existing body's text, then update the PR with `gh pr edit <n> --body-file <file>` and add `--title <title>` when its title is not a Conventional Commits title from `proposal.md`.

Then set PR URL, Final state (`pr-open`, or `pr-updated` for Outcome `pr-updated`) and Archive (the archive path, whether specs were synced) in the archived `finalize.md`, commit it (`docs(openspec): record pull request for <change-name>`) and push. The draft procedure's done condition still applies; later unpushed monitoring fixes do not undo it.
