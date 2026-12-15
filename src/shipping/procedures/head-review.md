---
id: head-review
type: procedure
---

# Head review

Review the head before ready, in every review mode. Only a `Head review: ` line naming the current PR head counts; `Head review stopped` never counts; merged, closed or non-draft PRs are done. Later operations follow this ordering regardless of numbering.

## Guard

Read orientation section first. `Head review stopped` without `, cleared`: report and stop, starting no round. With `, cleared`, confirm the session checkout is on the feature branch (receipt `Branch`) else fail without switching; take `<rounds>`, `<model>`, reason and `<stopped sha>` (last `, head `); `git merge-base --is-ancestor <stopped sha> HEAD` must succeed, else fail changing nothing, leaving the line and reporting this checkout lacks `<stopped sha>`. Awaiting-owner entries under "Decided without you" in the PR body are the stop list; it has one when they name the reviewer in use. Listings in archived `brainstorm.md` and the PR body are replaced or added, never twice. Then follow [cleared stop](head-review-clear.md "conditional").

## Review

When ready gate holds and review is not stopped or done: in each round after `git fetch origin <base>`, review `git diff origin/<base>...HEAD` with the archived change folder; ask whether the head implements archived specs, design and tasks correctly and completely, without defects, ready to merge; `<step>` is `head`. Writable fix files: those findings name, test directories named from repository test locations, and non-ignored files a test run creates, named after one test run before the first record.

Run every fresh eligible round by the [round procedure](../../review/procedures/round.md "conditional") with these inputs, question, `<step>` and files; its fix procedure owns stray-write record and allowed files. At end of rounds or cap run the [check procedure](../../review/procedures/check.md "conditional"); fix nothing after it. Listing destinations are under "Decided without you" in archived `brainstorm.md` (commit with fixes) and the PR body. Commit each round fixes/fallback listings even none; at cap commit last-round fixes before fixer record; commit post-cap fixes yours and reviewer's once checked with listings before check round so diff shows; after check commit its listings. On stop follow [head stop](head-review-stop.md "conditional"); nothing further is committed or pushed. When review ends without stop run tests, push once by [monitor rules](monitor.md "conditional") (Push rule), monitor until ready gate holds; write `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` in orientation replacing older via `gh pr edit <n> --body-file <file>`: rounds completed excluding check; model last completed round including check, `<session model> (fallback from <cell>)` when that round fallback (fix-only fallback without check unchanged); outcome [outcomes rule](../../review/rules/outcomes.md "conditional"); sha PR head. Done when line starting `Head review: ` names PR current head (`gh pr view <n> --json headRefOid`), or merged, closed or no longer draft.
