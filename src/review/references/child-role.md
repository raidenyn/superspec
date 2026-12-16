---
id: child-role
type: reference
---

# Child role marker

Every child prompt Superspec starts has exactly one role marker as its first non-whitespace line, with no text before it and no conflicting role marker in the prompt. The exact markers are:

- `<!-- superspec:child-role=reviewer-docs -->` — planning, batched, catch-up and breakdown reviews.
- `<!-- superspec:child-role=reviewer-implementation -->` — apply task and whole-branch reviews, and head reviews.
- `<!-- superspec:child-role=writer -->` — the writable post-cap fixer.

A check round inherits the role of the review it checks. Retries and fallbacks keep the role.
