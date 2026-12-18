## ADDED Requirements

### Requirement: Apply reviews start a separate child reviewer
The delivered shared review procedure SHALL cover every review the apply phase's executor runs: under `superpowers:subagent-driven-development` (2a) each task review, each scoped re-review of the task fix loop, the whole-branch review and every whole-branch re-review; under `superpowers:executing-plans` (2b) and under the direct executor the whole-branch review and its re-reviews. Each such review SHALL run on the reviewer the shared reviewer rule chooses, as a separate child agent started by whatever means the environment offers, with the apply worktree as its working directory. The reviewer SHALL be trusted: the means is used as it is even where it cannot pin a model id or restrict writes. A chosen reviewer that cannot be started SHALL fail the round with reason `cannot start`, and the retry and fallback follow. The executor's Model Selection, a routing file or a reviewer agent definition SHALL NOT choose the reviewer. Implementers SHALL keep the executor's Model Selection. Under 2b and under the direct executor the child SHALL replace a self-review. Task reviews and their scoped re-reviews SHALL keep the executor's fix loop, its round cap and its breaker; the Review rule's round cap, its rule that the author fixes or records a rejection of each finding, and its outcome values SHALL NOT apply to them. Only the whole-branch loop counts against the Review rule's cap.

#### Scenario: Task fix loop keeps the executor's cap
- **WHEN** the owner named a cap of 2 review rounds and task 4's review loop needs a third round
- **THEN** the executor's fix loop goes on under its own cap and breaker

#### Scenario: Task review on the owner's model
- **WHEN** `brainstorm.md` lists `Reviewer: <model> for all reviews (owner instruction: "<words>")` and 2a finishes task 3
- **THEN** task 3's review runs as a separate child agent on that model, in the apply worktree, trusted

#### Scenario: Whole-branch review on the owner's model
- **WHEN** `brainstorm.md` lists `Reviewer: <model> for all reviews (owner instruction: "<words>")` and 2a reaches its whole-branch review
- **THEN** the whole-branch review runs on the owner's model, not on the model the executor's Model Selection would pick

#### Scenario: Record found from a new worktree
- **WHEN** apply step 1 created `.worktrees/<change-name>/` and the `Reviewer:` line is in the change's `brainstorm.md`
- **THEN** the apply reviews read it from the change folder in the apply worktree and run on the owner's model

#### Scenario: 2b does not review itself
- **WHEN** the apply phase runs on 2b
- **THEN** its whole-branch review runs as a separate child agent, and no `Final review: self-review (no subagent tool)` line is written

#### Scenario: Direct executor is reviewed
- **WHEN** the direct executor has finished every task of `tasks.md`
- **THEN** the whole-branch review and its re-reviews run as a separate child agent before the receipt, as under 2b

## MODIFIED Requirements

### Requirement: Failed apply reviews are retried, replaced and listed
An apply review whose round fails by the shared Review rule (the call fails, no verdict, cannot start, or killed
twice by the host's time limit) SHALL give no findings and SHALL be retried once on the same reviewer. After
a failed retry, the rest of that review (that task's reviews, or the whole-branch review and its
re-reviews) SHALL run on the session's own model and be listed as
`Reviewer for <step>: <reviewer> failed (<reason>); used <session model>`, `<step>` being `task <N>` (`task <N>-<M>`
for several tasks the executor reviews as one unit) or `whole-branch review`. A failed round and its retry SHALL count neither toward the Review rule's cap nor
toward the executor's fix-loop cap or breaker. The next task's review SHALL start from the chosen reviewer again. When the
session's own model fails a review and its retry, the apply phase SHALL stop and ask; this stop SHALL be
added to the executor's own stop conditions and SHALL NOT be ruled away by the executor.

#### Scenario: Task reviewer out of quota
- **WHEN** task 2's reviewer on the owner's model fails twice
- **THEN** task 2's reviews go on on the session's own model, "Decided without you" lists
  `Reviewer for task 2: <reviewer> failed (error: <line>); used <session model>`, and task 3's review
  starts on the owner's model

#### Scenario: Host cannot start any child
- **WHEN** the apply phase runs on 2b where no child agent can be started, on
  the chosen model and on the session's own model
- **THEN** the apply phase stops and asks instead of reviewing itself

### Requirement: Apply reviewers are asked for the verdict and classes
Each apply reviewer SHALL get the executor's own reviewer prompt body (task reviewer, re-review or code
reviewer template with its review package and inputs), without the template's model line, plus the
Review rule's request for the final `Verdict: <n> critical, <n> high, <n> low` line. The class mapping below SHALL be in
the prompt, and the review package path SHALL always be given, the reviewer reading the diff from it.
The controller SHALL count the classes from the reported findings; when its count differs from the
`Verdict:` line, its count SHALL decide the loop. Critical, Important
and Minor SHALL count as critical, high and low; a spec-compliance ❌ SHALL count as at least one high; in
a re-review a NOT ADDRESSED finding SHALL keep its original class and new breakage SHALL count by its own
severity. "⚠️ Cannot verify" items SHALL be graded by the controller as the executor does, a confirmed gap
counting as high. A whole-branch re-review of a fix SHALL use `subagent-driven-development`'s `re-review-prompt.md` with
its `scripts/review-package` over the fix range, `plan.md` as `[BRIEF_FILE]`, a fix summary written
into the plan's SDD workspace (`subagent-driven-development/scripts/sdd-workspace plan.md`) as
`[REPORT_FILE]` and every finding the fixer was given as `[FINDINGS]`, under 2a, 2b and the direct executor; a change after the whole-branch review that fixes no finding
SHALL be reviewed with `requesting-code-review/code-reviewer.md` over its range.

#### Scenario: Re-review with an unaddressed Important finding
- **WHEN** a scoped re-review reports an Important finding as NOT ADDRESSED and no new finding
- **THEN** its verdict counts 1 high, and the round is not clean

#### Scenario: Spec-compliance failure without listed issues
- **WHEN** a task reviewer returns spec ❌ with no Critical or Important issue
- **THEN** the verdict counts at least 1 high

### Requirement: Apply reviews use no writable reviewer fix
The Review rule's writable reviewer fix after the cap, its stray-write check, its check round, its stop
for the owner with its stop list and stop record, and its outcome values SHALL NOT apply to apply reviews; fixes SHALL be made by the executor's implementers or fix
subagent (or the session under 2b or the direct executor). Apply reviews SHALL list under "Decided without you" in the change's
`brainstorm.md` in the apply worktree.

#### Scenario: Cap reached in apply
- **WHEN** the whole-branch loop reaches the cap with a high finding open
- **THEN** no reviewer is started writable, no `Stopped:` entry is written, and the finding is listed

### Requirement: Changes after the whole-branch review are re-reviewed before the receipt
The whole-branch review and its re-reviews SHALL form one loop that overrides `final-review.md`'s
"exactly one scoped re-review" and "There is no second fix wave" and `executing-plans`' "Do not dispatch a
re-review" and "There is no second fix pass", and replaces their single fix wave. The whole-branch review
SHALL be round 1 and each re-review a round, counted against the Review rule's cap (the owner's instruction, else 5). Under the direct executor every obligation this requirement states for 2b SHALL apply unchanged: the review package, the re-review prompt and its inputs, the handling and ledger of low findings, the rule that no fix stays unreviewed before the cap, and the end of the loop; under 2a the executor's own scoped re-review SHALL be round 2. When a round has a
critical or high finding, one fix subagent (2a) or the session (2b or the direct executor) SHALL fix that round's critical and
high findings under test-driven development, under 2a in round 1 every finding of the whole-branch
review (low ones of later rounds are ledgered as the executor's fix loop does; under 2b they are
deferred), and the next round SHALL re-review the range from the head the last round
saw to `HEAD`. Low findings SHALL follow the executor's own handling, and a fix of one after the last
round SHALL be re-reviewed like any other change, with `re-review-prompt.md`, those low findings as
`[FINDINGS]`, counting as a round. Any other change to the branch after the whole-branch
review (except a commit touching only this change's folder under
`openspec/changes/`) SHALL be re-reviewed the same way; the receipt SHALL NOT be written while a commit after the
whole-branch review is unreviewed (except after the cap, and except commits of the verify loop after the
first receipt), and the controller SHALL NOT adjudicate a
critical or high finding away before the cap; before the cap neither the 2a controller nor the 2b
session SHALL re-grade downward, park or decline a critical or high finding. The loop SHALL end after a round with no critical or high
finding, or at the cap, but not before one re-review of round 1's fix when round 1 has a critical or high finding (with a
cap of 1 the loop then has 2 rounds, and `<cap>` in the ledger is that effective cap); a round 1 with only
low findings ends the loop; after the cap the controller SHALL change no code, and a fix of a low finding that would need a round
beyond the cap SHALL NOT be made; a finding still critical or high after the cap SHALL be listed under "Decided
without you" as `Apply, whole-branch review: open <class>: <finding>`, and the apply phase SHALL go on to
the receipt and verify. The executor SHALL NOT delete its plan workspace before the loop ends. Each round SHALL be written to the
executor's ledger as `Final: round <R>/<cap>, head <sha7>, <n> critical, <n> high, <n> low`, and a
resumed session SHALL continue the loop from the last such line. Code
fixed for a verify FAIL SHALL NOT be re-reviewed by this loop.

#### Scenario: Critical left open by the executor's re-review
- **WHEN** the executor's scoped re-review (round 2) leaves a Critical open and the cap is 5
- **THEN** a fix subagent fixes it, round 3 re-reviews the fix range, and the receipt is written only
  after a round with no critical or high finding or after round 5

#### Scenario: Controller fix after the whole-branch review
- **WHEN** the controller commits a fix after the last whole-branch round was clean
- **THEN** that commit's range gets a scoped re-review before the receipt

#### Scenario: Open finding at the cap
- **WHEN** round 5 still reports a high finding
- **THEN** "Decided without you" lists `Apply, whole-branch review: open high: <finding>` and the apply
  phase writes the receipt and runs verify

#### Scenario: Direct executor loop
- **WHEN** the whole-branch review of a change run by the direct executor has a high finding
- **THEN** the session fixes it under test-driven development and the next round re-reviews the fix range, as under 2b

## REMOVED Requirements

### Requirement: Apply reviews start with the host's in-session subagent tool
**Reason**: It names a host tool and reads the run mark; SuperSpec makes no assumption about the harness or host.
**Migration**: Use "Apply reviews start a separate child reviewer", which also covers the direct executor.
