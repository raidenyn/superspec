## MODIFIED Requirements

### Requirement: Batched and catch-up reviews are recorded
The Review mode entry SHALL record the re-check as `Re-check: holds` or `Re-check: switched (<criterion>)`,
a batched review as `Batched review: <rounds> rounds, <outcome>` and a catch-up review as
`Catch-up review: pending` or `Catch-up review: <rounds> rounds, <outcome>`, `<outcome>` being `clean`,
`capped`, `fixed after cap` or `owner cleared` as the Review rule defines them, and `<rounds>` not
counting the check round. A batched or catch-up review that stops for the owner (a stray write or
`fix failed` after the cap, or a finding open after the check round) SHALL write no result line. When the
owner has cleared its `Stopped:` entry, the stop check of `rules/stop-check.md` SHALL write it, replacing
`Catch-up review: pending` or adding the `Batched review:` line, with the cap that review used as `<rounds>`
(the run mark's `reviewRounds`, else 5; the current cap if a changed run mark hides it):
- after a cleared stray-write or `fix failed` entry, only once the check round run from the stop list has
  found no critical or high finding, with `fixed after cap`, or `owner cleared` when no fix was kept; a
  check round that stops writes no result line; an entry with no stop list, written before this rule, is
  cleared as before it, with no check round, and gets its result line as before;
- after a cleared `open after check` entry, with `owner cleared`, running no check round.
These lines SHALL be copied under "Decided without you". The re-check SHALL write its line every time it
runs, and SHALL write `Catch-up review: pending` before it starts a catch-up review. When a review line
changes, its copy under "Decided without you" SHALL be replaced, not added to.

#### Scenario: Review shows in the pull request
- **WHEN** the batched review ends after 2 rounds with no critical or high finding
- **THEN** the entry and "Decided without you" read `Batched review: 2 rounds, clean`

#### Scenario: Pending line replaced in the listing
- **WHEN** a catch-up review marked `pending` ends after 3 rounds with no critical or high finding
- **THEN** the entry and "Decided without you" both read `Catch-up review: 3 rounds, clean`, with no
  `pending` line left

#### Scenario: Batched review capped after a clean check
- **WHEN** with a cap of 5 the batched review's fifth round has a high finding, the author fixes it and the
  check round finds no critical or high finding
- **THEN** the entry and "Decided without you" read `Batched review: 5 rounds, capped`

#### Scenario: Stopped batched review cleared with the fix
- **WHEN** with a cap of 5 the batched review's fix after the cap stopped on a stray write, the entry
  reads `Stopped: stray write <files> by the fix of <finding> in batched review of design.md`, and the
  owner keeps the fix and appends `, cleared`
- **THEN** the next step's stop check runs the check round; when it finds no critical or high finding,
  it records `Batched review: 5 rounds, fixed after cap` in the Review mode entry and under "Decided
  without you", replaces the entry, and the Review guard does not run the batched review again

#### Scenario: Stopped catch-up review cleared without the fix
- **WHEN** a catch-up review stopped with `fix failed (timeout)` and the owner appends `, cleared` without
  fixing the finding
- **THEN** the stop check runs the check round with the finding passed as left open by the owner, and on
  a clean check replaces `Catch-up review: pending` with `Catch-up review: <cap> rounds, owner cleared`
  and its copy under "Decided without you" likewise

#### Scenario: Catch-up review open after check cleared
- **WHEN** a catch-up review stopped with `open after check <name>` and the owner appends `, cleared`
- **THEN** the stop check runs no check round and replaces `Catch-up review: pending` with
  `Catch-up review: <cap> rounds, owner cleared`

#### Scenario: Re-check holds is recorded
- **WHEN** the re-check at tasks finds every criterion still holds
- **THEN** the entry gains `Re-check: holds`
