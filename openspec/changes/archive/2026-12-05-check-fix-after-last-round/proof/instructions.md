# Proof: instructions before and after

Tasks 4.4. Scratch repository of task 1.1 (outside the checkout) with the toy change `toy`; the new
`openspec/schemas/superspec` folder copied over the old one (`diff -r` against the checkout: identical).

```
$ openspec schema validate superspec
✓ Schema 'superspec' is valid                      (exit 0)
$ openspec schemas
  superspec (project)
    Artifacts: brainstorm → proposal → design → specs → tasks → plan → apply → verify → finalize
$ for s in proposal design specs tasks plan apply finalize; do
    openspec instructions $s --change toy > new-$s.txt; done        (each exit 0)
$ diff -q baseline-<step>.txt new-<step>.txt
proposal: identical
design: identical
specs: identical
tasks: identical
plan: identical
apply: identical
finalize: DIFFERS
$ grep -c 'Cannot apply' new-apply.txt
0
```

Only `finalize` differs, as expected: the other steps name `rules/review.md` and `rules/stop-check.md`
without quoting them, so the rewritten rule files do not change their instructions.

## finalize diff (trimmed)

Hunks: `78,79c78,79` (entry guard), `194,195c194,198`, `200,214c203,267`, `227c280`, `229,231c282,286`,
`233,235c288,292`, `240,242c297,306`, `244,245c308,310`, `247c312` (step 9).

```diff
# entry guard
<   on every entry, before any step; the fix it left uncommitted stays
<   untouched. With a cleared one, ...
>   on every entry, before any step; any uncommitted change, the fixer's
>   or the owner's, stays untouched. With a cleared one, ...

# step 9 guard
<    round. One ending in `, cleared`: start no round; take `<rounds>`,
<    `<model>` and `<stopped sha>` from it.
>    round. One ending in `, cleared`: start no review round (the check
>    round of the Review rule runs after a cleared stray-write or
>    `fix failed` line, below); take `<rounds>`, `<model>`, the reason and
>    `<stopped sha>` from it, `<stopped sha>` from the last `, head ` of the line.

# 200,214c203,267: the single cleared-line path becomes three cases
<    `<stopped sha>`. Take the findings and the fixer's files from the PR body's entries ...
<    ... run the tests, push once (Push rule) and monitor until the ready gate holds ...
>    - A stray-write or `fix failed` line with a stop list: ... Then run the check round of the Review
>      rule on that HEAD, on the reviewer the stop list records as in use ... With a critical or high
>      finding, commit and push nothing further, and in one `gh pr edit` replace the cleared line with
>      `Head review stopped: <rounds> rounds, reviewer <model>, open after check <findings>, head <HEAD>` ...
>    - An `open after check` line: run no check round. ... `owner cleared` ...
>    - A stray-write or `fix failed` line without a stop list, written before the check round was
>      added: clear it as before, with no check round ... `Cleared stop without a stop list: no check round`

# stop record
<    `Head review stopped: <rounds> rounds, reviewer <model>, stray write <files>, head <stopped sha>`
>    `Head review stopped: <rounds> rounds, reviewer <model>, <reason>, head <stopped sha>`
>    (`<reason>`: `stray write <files>`, `fix failed (<reason>)` or `open after check <findings>`; ...
>    or for `open after check` HEAD at the check round)
<    line, and list each open finding and the files the fixer reported
>    line, and write the Review rule's stop list (for `open after check` with the check round's
>    critical and high findings) ... and the same list in the archived `brainstorm.md`

# commits, tests and push
<    even when there are no fixes; after the last
<    round or the reviewer's fix, run the tests and push once (Push rule),
>    even when there are no fixes. At the cap, commit your fixes of the last round before the fixer's
>    record is taken, and commit the fixes after the cap ... before the check round, so that its
>    `git diff origin/<base>...HEAD` shows them; after the check round, commit its listings ...
>    When the review ends without a stop ..., run the tests and push once (Push rule), ...
>    on a stop nothing further is committed or pushed.

# head review line
<    (`<rounds>`: completed rounds only; `<model>`: the reviewer of the last completed round, written
>    (`<rounds>`: completed rounds only, the check round excluded;
>    `<model>`: the reviewer of the last completed round, the check round included, written
<    fallback; a fallback used only by the fix does not change it)
>    fallback; a fallback used only by a fix with no check round after it does not change it)
```

## Validation in this repository

```
$ openspec validate --all
Totals: 4 passed, 0 failed (4 items)
```

Warnings: only "Requirement text is very long (>500 characters)" on the change's and the main specs'
requirements, plus one "Purpose section is still a placeholder" on the main spec
`openspec/specs/artifact-and-head-review/spec.md` (`TBD - created by archiving change
review-artifacts-and-head`), which is on `main` and not touched by this change.

```
$ uvx pre-commit run --all-files        (.pre-commit-config.yaml exists)
check for case conflicts....................Passed
check illegal windows names.................(no files to check)Skipped
check for merge conflicts...................Passed
trim trailing whitespace....................Passed
mixed line ending...........................Passed
fix end of files............................Passed
```
