## 1. Rule text

- [x] 1.1 In `openspec/schemas/superspec/rules/review.md` › Review rule step 1, replace the CLI
  instance-to-host routing, recipe pointer and `INTEGRATION.md` read-only reference with the session
  host's in-session subagent tool rule (Claude Code aliases and effort, OpenCode
  `provider/model#variant` with variant rerun, trusted, `cannot start` when the tool cannot start the
  chosen model).
- [x] 1.2 In Review rule steps 2, 3, 6, replace command exit status, stdout/stderr, timeout and
  "host's writable recipe" wording with the subagent tool call wording; failure reason `exit <code>:
  <line>` becomes `error: <line>`.
- [x] 1.3 In Apply reviews, remove the "Do not start a reviewer with the in-session subagent tool"
  prohibition and the CLI-recipe exception/listing; state the reviewer is a separate child of the
  host's in-session subagent tool, trusted; drop the OpenCode shell clause from the prompt paragraph.

## 2. Documentation

- [x] 2.1 `openspec/schemas/superspec/INTEGRATION.md`: delete the "Reviewer restriction", "Instance to
  host" and "Failed round" sections; fix the DAG bullet and `requesting-code-review` row wording.
- [x] 2.2 `openspec/schemas/superspec/README.md` › Fork › Reviews: update the reviewer-start wording,
  remove CLI containment and "cell's instance chooses the host" claims.
- [x] 2.3 Check `docs/workflow-details.md` and `docs/project-layout.md` for stale CLI/recipe wording and
  update if present.

## 3. Specs and checks

- [x] 3.1 Delta specs for `apply-reviews` and `artifact-and-head-review` written (modified + removed
  requirements).
- [x] 3.2 Run `openspec validate --all` and `openspec schema validate superspec`.
- [x] 3.3 Self-review the diff against the two owner comments and the delta specs; fix any gap.

After the last task: write the receipt and verify as the `apply:` block of `openspec/schemas/superspec/schema.yaml` says.
