# Proof: searches

Tasks 4.3. All searches join line breaks (`tr '\n' ' ' | tr -s ' '`) and use fixed strings (`grep -F`).
The scripts live in the scratch directory outside the checkout; `$SC` is `openspec/schemas/superspec`.
Every check below printed PASS; no FAIL.

## Check scripts of Tasks 2-4

`check-review.sh` (rules/review.md, Task 2): exit 0, 50 PASS, 0 FAIL. Note: its last check grepped
tasks.md for the unticked `- [ ] 2.2` line, which failed once 2.2 was ticked; the pattern was widened
to `^- \[[ x]\] 2\.2` (the checked text is the same) and the rerun passed.

```
(a) opening sentence then one ordered list 1.-9.
(a) step label Reviewer and cap
(a) step label A round
(a) step label A failed round
(a) step label Fixing a round's findings
(a) step label End of the rounds
(a) step label Fix after the cap
(a) step label Check round
(a) step label Stop for the owner
(a) step label Outcome
(b) Review rule has: open after check
(b) Review rule has: check round
(b) Review rule has: stop list
(b) Review rule has: reviewer in use
(b) Review rule has: joined by `; `
(b) Review rule has: `clean`
(b) Review rule has: `capped`
(b) Review rule has: `fixed after cap`
(b) Review rule has: `owner cleared`
(b) Review rule has: fixed by you: <files>
(b) Review rule has: fixed by the reviewer: <files>
(b) Review rule has: rejected: <reason>
(b) Review rule has: where the caller says
(b) Review rule has: stray write <files>
(b) Review rule has: open after check <findings>
(b) Review rule has: fixed by the owner
(b) Review rule has: <rounds>
(b) Review rule has: Fix nothing after it
(b) capped requires a clean check round
(b) fixed after cap requires a clean check round
(c) review.md has: Split the cell at the first `/`
(c) review.md has: Verdict: <n> critical, <n> high, <n> low
(c) review.md has: Retry a failed round once on the same reviewer.
(c) review.md has: Reviewer for <step>:
(c) review.md has: fix failed (<reason>)
(c) review.md has: each record being compared with the one taken before the first attempt
(c) review.md has: from these files alone in a fresh session
(c) review.md has: by the fix of <finding>
(d) Recording: stray-write/fix failed result after a clean check round
(d) Recording: open after check -> owner cleared, no check round
(e) Planning inputs has: Stopped: <reason> in <artifact>
(e) Planning inputs has: stray write <files> by the fix of <finding>
(e) Planning inputs has: fix failed (<reason>) by the fix of <finding>
(e) Planning inputs has: open after check <findings>
(e) Planning inputs has: last ` in `
(e) Planning inputs has: directly before
(f) Recording: entry with no stop list cleared as before, no check round, result line as before
(f) step 8: check round follows only when the stop has a stop list
(f) review-mode-selection spec: old stop exception
(f) tasks.md 2.2: old stop exception
```

`check-stop.sh` (rules/stop-check.md, Task 3): exit 0, 28 PASS, 0 FAIL.

```
kept sentence verbatim
scope sentence names stray-write or fix failed
scope sentence: check round between check and replacement
check round named by step
runs from the stop list on recorded reviewer
Planning inputs of stopped step
owner's call among inputs
clean check: result line then replace
check stop: one edit call
check stop: old marks get owner's call
check stop: new list then new entry
check stop: fallback order
check stop: no result line
uncleared entry wins
only the newer cleared entry processed
older finished without its check again
failed-for-good leaves entry
check round runs again on resume
open after check named
open after check: no check round
open after check: replacement content
cap rounds owner cleared
marks replaced on every resolve
old-stop branch condition
old-stop listing line
old-stop: no check round
no 'with the same <artifact>'
new entry artifact from Planning inputs' Stop record
```

`check-finalize.sh` (schema.yaml finalize step 9 and entry guard, Task 4): exit 0, 32 PASS, 0 FAIL.

```
step 9: no 'after the last round or the reviewer's fix'
schema: no 'after the last round or the reviewer's fix'
step 9: open after check
step 9: stop list
step 9: start no review round
step 9: check round
step 9: check round of the Review rule
step 9: <stopped sha> from the last ', head '
step 9: stop line with <reason>
step 9: reason slot values
step 9: old-stop listing line
step 9: stopped sha at check round
step 9: reviewer the stop list records
step 9: owner's call input
step 9: only open and reviewer-fixed entries
step 9: check stop in one gh pr edit
step 9: check fails for good leaves line
step 9: nothing re-committed on resume
step 9: cleared open after check runs no check round
step 9: commit check findings' files and open entries
step 9: other uncommitted files listed
step 9: replaced or added, never twice
step 9: post-cap fixes committed before check
step 9: <model> check round included
step 9: fallback only by a fix with no check round
step 9: <rounds> excludes check round
step 9: same list in archived brainstorm
step 9: old open-findings listing gone
step 9: Review rule steps not numbered
guard: no 'the fix it left uncommitted stays untouched'
guard: any uncommitted change, fixer's or owner's
step 9: check stop line names the check round's reviewer
```

## Searches of tasks.md 4.3

`search-4.3.sh`: exit 0, 64 PASS, 0 FAIL.

```
PASS schema.yaml lacks: Split the cell at the first `/`
PASS schema.yaml lacks: Verdict: <n> critical, <n> high, <n> low
PASS schema.yaml lacks: Retry a failed round once on the same reviewer.
PASS schema.yaml lacks: after the last round or the reviewer's fix
PASS rules/review.md has: Split the cell at the first `/`
PASS rules/review.md has: Verdict: <n> critical, <n> high, <n> low
PASS rules/review.md has: Retry a failed round once on the same reviewer.
PASS rules/review.md has: Reviewer for <step>:
PASS rules/review.md has: fix failed (<reason>)
PASS rules/review.md has: open after check
PASS rules/review.md has: each record being compared with the one taken before the first attempt
PASS rules/review.md has: from these files alone in a fresh session
PASS rules/review.md Review rule: 9 numbered steps (shape checked by check-review.sh (a))
PASS docs/project-layout.md has: check round
PASS docs/project-layout.md has: , cleared
PASS docs/workflow.md has: check round
PASS docs/workflow.md has: , cleared
PASS docs/workflow-details.md has: check round
PASS docs/workflow-details.md has: , cleared
PASS docs/workflow-mermaid.md has: check round
PASS docs/workflow-mermaid.md has: , cleared
PASS openspec/schemas/superspec/README.md has: check round
PASS openspec/schemas/superspec/README.md has: , cleared
PASS openspec/schemas/superspec/INTEGRATION.md has: check round
PASS openspec/schemas/superspec/INTEGRATION.md has: , cleared
PASS rules/stop-check.md has: `, cleared` means check the fix it names once against its `<artifact>`
PASS rules/stop-check.md has: open after check
```

Instruction outputs of 4.4 (`new-<step>.txt`, apply including the `apply:` block, which is its
`### Instruction` section): none of the six strings occurs in any of them (36 checks, all PASS).

| String | proposal | design | specs | tasks | plan | apply |
|---|---|---|---|---|---|---|
| `Verdict:` | absent | absent | absent | absent | absent | absent |
| Retry a failed round once on the same reviewer. | absent | absent | absent | absent | absent | absent |
| `Reviewer for <step>:` | absent | absent | absent | absent | absent | absent |
| `fix failed (<reason>)` | absent | absent | absent | absent | absent | absent |
| `open after check` | absent | absent | absent | absent | absent | absent |
| each record being compared with the one taken before the first attempt | absent | absent | absent | absent | absent | absent |

The rest of the `rules/stop-check.md` items of 4.3 (check round after a cleared stray-write or
`fix failed` entry, no check round for a cleared `open after check` entry, the scope sentence right
after the searched one) are checks of `check-stop.sh` above.

Extra searches for the shared-schema-rules scenarios:

```
schema.yaml                 "This also answers the questions and pauses of every skill": 0
rules/question-boundary.md  "This also answers the questions and pauses of every skill": 1
schema.yaml                 "`, cleared` means check the fix it names once against its `<artifact>`": 0
```

## search-4.3.sh

`$W` is the checkout, `$R` the scratch repository of 4.4.

```bash
# tasks.md 4.3 searches; all texts joined (line breaks ignored).
SC=$W/openspec/schemas/superspec
j() { tr '\n' ' ' < "$1" | tr -s ' '; }
fail=0
has() { if printf '%s' "$2" | grep -qF -- "$3"; then echo "PASS $1 has: $3"; else echo "FAIL $1 has: $3"; fail=1; fi; }
no()  { if printf '%s' "$2" | grep -qF -- "$3"; then echo "FAIL $1 lacks: $3"; fail=1; else echo "PASS $1 lacks: $3"; fi; }
Y=$(j $SC/schema.yaml); RV=$(j $SC/rules/review.md); SK=$(j $SC/rules/stop-check.md)
for s in 'Split the cell at the first `/`' 'Verdict: <n> critical, <n> high, <n> low' \
  'Retry a failed round once on the same reviewer.' "after the last round or the reviewer's fix"; do no schema.yaml "$Y" "$s"; done
for s in 'Split the cell at the first `/`' 'Verdict: <n> critical, <n> high, <n> low' \
  'Retry a failed round once on the same reviewer.' 'Reviewer for <step>:' 'fix failed (<reason>)' 'open after check' \
  'each record being compared with the one taken before the first attempt' 'from these files alone in a fresh session'; do has rules/review.md "$RV" "$s"; done
N=$(awk '$0=="## Review rule"{on=1;next} on&&/^## /{exit} on&&/^[0-9]+\. /{n++} END{print n}' $SC/rules/review.md)
[ "$N" = 9 ] && echo "PASS rules/review.md Review rule: $N numbered steps (shape checked by check-review.sh (a))" || { echo "FAIL Review rule steps=$N"; fail=1; }
for d in docs/project-layout.md docs/workflow.md docs/workflow-details.md docs/workflow-mermaid.md \
  openspec/schemas/superspec/README.md openspec/schemas/superspec/INTEGRATION.md; do
  T=$(j $W/$d); has $d "$T" 'check round'; has $d "$T" ', cleared'; done
for s in '`, cleared` means check the fix it names once against its `<artifact>`' 'open after check'; do has rules/stop-check.md "$SK" "$s"; done
for st in proposal design specs tasks plan apply; do T=$(j $R/new-$st.txt)
  for s in 'Verdict:' 'Retry a failed round once on the same reviewer.' 'Reviewer for <step>:' 'fix failed (<reason>)' \
    'open after check' 'each record being compared with the one taken before the first attempt'; do no new-$st.txt "$T" "$s"; done; done
grep -q '^apply:' $SC/schema.yaml && has new-apply.txt "$(j $R/new-apply.txt)" '### Instruction' || true
exit $fail
```
