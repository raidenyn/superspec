---
id: ship-draft
type: procedure
---

# Draft pull request

Push by the Push rule. For an existing ready or open PR and a reused PR follow the [existing draft procedure](draft-existing.md "conditional").

Write the body to a temp file outside the repository: keep existing text and replace the section between two `<!-- superspec:orientation -->` lines, or append one. It holds, in your words: the change, capabilities, reading order with archived paths (proposal, specs, design, diff, `verify.md`), tasks done, apply iterations, verify outcome, tests and retrospective notes, the `Head review:`/`Head review stopped` line once step 9 writes it, then `## Decided without you` from archived `brainstorm.md`. Title Conventional Commits from `proposal.md`. Create with `gh pr create --draft --base <base> --head <branch> --title "<title>" --body-file <file>` ("already exists" reuses it). Set PR URL, Final state (`pr-open`/`pr-updated`) and Archive (path, specs synced) in archived `finalize.md`, commit (`docs(openspec): record pull request for <change-name>`) and push. Done when an open or merged PR exists, archived `finalize.md` records its URL, and its recording commit is pushed and clean: with `<c>` from `git log -1 --format=%H -- <archived finalize.md>`, `git fetch origin <branch>` then `git merge-base --is-ancestor <c> origin/<branch>` succeeds and `git status --porcelain -- <archived finalize.md>` is empty; later unpushed monitoring fixes do not undo it.
