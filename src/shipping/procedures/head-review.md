---
id: head-review
type: procedure
---

# Head review

Review the head before ready, in every review mode. Only a `Head review: ` line naming the current PR head counts; `Head review stopped` never counts; merged, closed or non-draft are done. Order regardless of numbering.

## Guard

Read orientation first. `Head review stopped` without `, cleared`: report and stop, no round. With `, cleared`, confirm session checkout on feature branch (receipt `Branch`) else fail, no switch; take `<rounds>`, `<model>`, reason, `<stopped sha>` (last `, head `); `git merge-base --is-ancestor <stopped sha> HEAD` must succeed, else fail changing nothing, leaving line and reporting checkout lacks `<stopped sha>`. Awaiting-owner entries under "Decided without you" are stop list (naming reviewer in use). Listings in archived `brainstorm.md`/PR body replaced/added, never twice. Then follow [cleared stop](head-review-clear.md "conditional").

## Review

When ready gate holds and review not stopped/done: each round after `git fetch origin <base>`, review `git diff origin/<base>...HEAD` with archived change folder; ask whether head implements archived specs, design, tasks correctly and completely, without defects, ready to merge; `<step>` `head`. Writable fix files: those findings name, test dirs named from repo test locations, non-ignored files one test run creates, named after one test run before first record.

Run every fresh eligible round by the [round procedure](../../review/procedures/round.md "required") with these inputs, question, `<step>` and files; its fix procedure owns stray-write record and allowed files. Rounds end after a round with no critical or high finding, or at cap; a round with no critical or high finding ends review `clean` with no check round, even when low findings were fixed. At cap, every unfixed last-round critical/high finding is open (rejected included); if any open, follow its fix procedure once after cap. When the cap was reached on a round with a critical or high finding, follow the [check procedure](../../review/procedures/check.md "conditional"); fix nothing after it. Listing destinations: under "Decided without you" in archived `brainstorm.md` (commit with fixes) and PR body. Commit round fixes/fallback listings even none; at cap commit last-round fixes before fixer record; commit post-cap fixes yours/reviewer's once checked with listings before check round so diff shows; after check commit listings. On stop follow [head stop](head-review-stop.md "conditional"); nothing further committed or pushed. When review ends without stop run tests, push once via [monitor rules](monitor.md "conditional") (Push rule), monitor until ready gate holds; write `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` in orientation replacing older via `gh pr edit <n> --body-file <file>`: rounds completed excluding check; model last completed round including check, `<session model> (fallback from <cell>)` if fallback (fix-only fallback without check unchanged); outcome [outcomes rule](../../review/rules/outcomes.md "conditional"); sha PR head. Done when line starting `Head review: ` names PR current head (`gh pr view <n> --json headRefOid`), or merged, closed or no longer draft.
