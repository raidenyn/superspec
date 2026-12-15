---
id: convergence
type: procedure
---

# Convergence loop

- PASS or PASS_WITH_WARNINGS → go on to the `finalize` artifact.
- FAIL with code-fixable items → fix the findings (directly, or as new tasks), commit, write the receipt (next iteration), and verify again; do not re-run the whole plan.
- FAIL with artifact-level items (e.g. spec drift) → fix the offending artifact (specs, design, tasks or plan), then what that leaves to do in the code, write the receipt and verify again the same way.
- FAIL because the checked tree changed during the checks → find and commit or revert what changed it, write the receipt (next iteration), and verify again.
- Iteration > 5 → stop the loop and report to the user instead of continuing automatically.
