---
id: head-review
type: procedure
---

# Head review

Review the head before ready, in every review mode. Only a `Head review: ` line naming the current PR head counts; `Head review stopped` never counts; merged, closed or non-draft PRs are done. Later operations follow this ordering regardless of numbering.

## Guard

Read orientation section first:

- A `Head review stopped` line without `, cleared` stops: report it and stop, starting no round.
- With `, cleared`, first confirm the session checkout is on the feature branch (receipt `Branch`); else fail without switching. Take `<rounds>`, `<model>`, reason and `<stopped sha>` (its last `, head `). `git merge-base --is-ancestor <stopped sha> HEAD` must succeed; else, unknown commit included, fail changing nothing, leaving the line and reporting that this checkout lacks `<stopped sha>`. Entries under "Decided without you" marked awaiting the owner are stop list; it has one when they name the reviewer in use. Listings written in archived `brainstorm.md` and the PR body are replaced or added, never twice. Then follow the [cleared stop procedure](head-review-clear.md "conditional").

## Review

When the ready gate holds and the review is not stopped or done, fetch `origin/<base>` and review `git diff origin/<base>...HEAD` with the archived change folder. Ask whether the head implements the archived specs, design and tasks correctly and completely, without defects, and is ready to merge. `<step>` is `head`. Writable fix files: those findings name, test directories you name from the repository's test locations, and non-ignored files a test run creates, named after one test run before the first record.

Run rounds by the [round procedure](../../review/procedures/round.md "conditional") with these inputs, question, `<step>` and files; its fix procedure owns the stray-write record and allowed files. Commit each round's fixes and listings, a fallback listing included, even with none. At the cap commit your fixes of the last round before the fixer's record; commit fixes after the cap, yours and the reviewer's once checked, with listings before the check round so its `git diff origin/<base>...HEAD` shows them; after the check round commit its listings. On stop follow the [head stop procedure](head-review-stop.md "conditional"); on a cleared stop follow the [cleared stop procedure](head-review-clear.md "conditional").

When the review ends without a stop (a clean round or the check round), run tests and push once by the [monitor rules](monitor.md "conditional") (Push rule), then monitor until the ready gate holds again. Write `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` into the orientation section, replacing an older one, with `gh pr edit <n> --body-file <file>`: `<rounds>` counts completed rounds only, the check round excluded; `<model>` is the last completed round's reviewer, check round included, written `<session model> (fallback from <cell>)` when that round ran on the fallback (one used only by a fix with no check round after it does not change it); `<outcome>` is the [outcomes rule](../../review/rules/outcomes.md "conditional") value; `<sha>` is the PR head. Done when a line starting `Head review: ` names the PR's current head (`gh pr view <n> --json headRefOid`), or the PR is merged, closed or no longer a draft.
