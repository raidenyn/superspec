# Stop check

Steps after brainstorm name this file at their top, after the question boundary. Run it before anything
else in the step, the Review guard of `openspec/schemas/superspec/rules/review.md` included.

Before anything else, read this change's `brainstorm.md` (the archived one once archived): an entry
under "Decided without you" starting `Stopped:` without `, cleared` means report it and stop; one ending
in `, cleared` means check the fix it names once against its `<artifact>`, replace the entry with the
finding, the fix (none if the owner reverted it), the stray files and the owner's call, and go on.

When its `<artifact>` starts `batched review of` or `catch-up review of`, the stopped review was the
Batched or a catch-up review of `rules/review.md`, and that review has no line yet: when you replace the
entry, also record `Batched review: <rounds> rounds, <outcome>` or
`Catch-up review: <rounds> rounds, <outcome>` as its Recording section says, `<rounds>` being the round
cap (a fix only runs after the cap) and `<outcome>` `fixed after cap`, or `owner cleared` when no fix was
kept (the owner reverted it, or a `fix failed` stop left none). The Review guard then does not run that
review again.
