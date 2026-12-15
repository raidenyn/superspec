---
id: ship-draft
type: procedure
---

# Draft pull request

Ready open PR (`isDraft` false): `gh pr ready <n> --undo` first, before push; Push. Body temp file outside repo: keep existing text; replace between two `<!-- superspec:orientation -->` lines or append one; holds change, capabilities, reading order with archived proposal, specs, design, diff, `verify.md`, tasks, iterations, verify, tests, retrospective, `Head review:`/`Head review stopped` once written, `## Decided without you` from archived `brainstorm.md`. Title Conventional Commits from `proposal.md`. Open PR or "already exists": [draft](draft-existing.md "conditional"); else `gh pr create --draft --base <integration branch> --head <feature branch> --title "<title>" --body-file <file>`. Set PR URL, Final state (`pr-open`/`pr-updated`), Archive (path, specs synced) in archived `finalize.md`, commit (`docs(openspec): record pull request for <change-name>`), push. Done: PR open/merged, archived `finalize.md` records URL, recording commit pushed/clean: `<c>` = `git log -1 --format=%H -- <archived finalize.md>`, `git fetch origin <feature branch>`, `git merge-base --is-ancestor <c> origin/<feature branch>` ok, `git status --porcelain -- <archived finalize.md>` empty; later unpushed fixes do not undo.
