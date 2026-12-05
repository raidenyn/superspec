# Proof: clauses of the old Review rule

Tasks 4.1. The 41 clauses are the baseline split of the old `rules/review.md` › Review rule paragraph
(task 1.1). "Step n" is the numbered step of the new Review rule; "opening" is its opening sentence.
Every clause maps to a step; where its wording or effect changed, the design decision is named.

| # | Old clause (short) | New location |
|---|---|---|
| 1 | Have a separate reviewer review what the calling step names | opening |
| 2 | Caller gives inputs, question, fix files, stop record, where to list | opening; changed: the caller also gives `<step>` and what follows the owner's `, cleared` (Decision 1, first sentence) |
| 3 | Run mark read, never written | step 1 |
| 4 | Reviewer on `reviewModel` cell, cap `reviewRounds` | step 1 |
| 5 | Split the cell at the first `/` and the last `#` | step 1 (verbatim) |
| 6 | No run mark: session's model, cap 5 | step 1 |
| 7 | Invalid field takes its default, listed | step 1 |
| 8 | Host recipe in INTEGRATION.md, no file left in the worktree | step 1 |
| 9 | No read-only restriction: trust the reviewer | step 1 |
| 10 | Each round: caller's inputs and question | step 2 |
| 11 | Findings critical, high or low | step 2 |
| 12 | `Verdict: <n> critical, <n> high, <n> low` line | step 2 (verbatim) |
| 13 | Failed: command exits non-zero | step 3 |
| 14 | Failed: last line is not a verdict | step 3 |
| 15 | Failed: host cannot start the child | step 3 |
| 16 | Longest timeout, in the background | step 2 (moved to the round, Decision 1 step 2) |
| 17 | Own-tool timeout rerun is the retry | step 3 |
| 18 | Failed round gives no findings, not counted | step 3 |
| 19 | Retry a failed round once on the same reviewer. | step 3 (verbatim) |
| 20 | Run mark's reviewer fails twice: fallback to session's model | step 3 |
| 21 | `Reviewer for <step>: <cell> failed (<reason>); used <session model>` and its forms | step 3 (verbatim) |
| 22 | Next review starts from the cell again | step 3 |
| 23 | Session-model reviewer fails twice: stop and ask | step 3 |
| 24 | Writable fix on the last round's reviewer, same retry, fallback, listing, stop | step 6 ("gets the same retry, fallback and listing as a round (step 3)"); changed: the stop is step 8 (Decision 1 steps 6 and 8) |
| 25 | Write the fix's listing only after its last comparison | step 6 |
| 26 | Fix fails for good: stop with `fix failed (<reason>)` | step 6, stopping by step 8 |
| 27 | Fix accepted findings, note rejections; next round judges | step 4 |
| 28 | Review ends after a clean round or at the cap | step 5; changed: at the cap the rounds end but the review goes on to steps 6 and 7 (Decision 1 step 5, check round) |
| 29 | After the cap, unfixed critical/high findings are open | step 5 |
| 30 | If any is open, start the reviewer once more, writable | step 6; changed: the "if any is open" branch is in step 5 (go to step 6, else step 7) |
| 31 | Record HEAD, status, hashes before and after each attempt | step 6 |
| 32 | Stray write, each record compared with the one before the first attempt | step 6 (verbatim) |
| 33 | Gitignored files are not checked | step 6 |
| 34 | On a stray write undo nothing, write stop record, tell owner, end turn | step 6 (go to step 8) and step 8; changed: the stop record now carries a `<reason>` of three values and is preceded by the stop list (Decisions 1 step 8, 5, 7) |
| 35 | Once the owner appended `, cleared`, go on as the caller says | step 8; changed: after a stray-write or `fix failed` stop with a stop list, that includes the check round (Decision 8) |
| 36 | Otherwise check its fix once | step 6; changed: then go to step 7, the check round (Decision 1 step 6) |
| 37 | Then go on, list each finding and its fix | step 7; changed: listed after a clean check round, with its low findings (Decisions 1 step 7, 3) |
| 38 | Outcome `clean` | step 9 (and step 5) |
| 39 | Outcome `capped` | step 9; changed: also requires a clean check round (Decision 4) |
| 40 | Outcome `fixed after cap` | step 9; changed: kept by the owner when cleared, and a clean check round (Decision 4) |
| 41 | Outcome `owner cleared` | step 9; changed: after a stray-write or `fix failed` clear a clean check round, or any cleared `open after check` stop (Decision 4) |

Unmapped clauses: none.
