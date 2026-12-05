## MODIFIED Requirements

### Requirement: Docs describe the rule files
`docs/project-layout.md` SHALL show the `rules/` folder and its four files. Docs that say the rules are in
`schema.yaml` SHALL say they are in `schema.yaml` and `rules/`. The schema README's "Fork" section SHALL
have a "Rule files" entry, its "Question boundary" entry SHALL name `rules/question-boundary.md`, and its
"Templates" entry SHALL name the Review mode section of `brainstorm.md`.
`docs/workflow-details.md` and `INTEGRATION.md` SHALL say planning artifacts are reviewed by the review
mode, and the brainstorm sections of `docs/workflow.md` and `docs/workflow-details.md` SHALL say
brainstorm decides the review mode.

#### Scenario: Layout shows rules
- **WHEN** `docs/project-layout.md` is read
- **THEN** its tree and table list `rules/question-boundary.md`, `rules/review.md`,
  `rules/stop-check.md` and `rules/checked-tree.md`

#### Scenario: No doc promises a review per artifact
- **WHEN** `docs/` and the schema folder's `.md` files are searched for "reviews it once it is written"
- **THEN** no match remains that does not name the review mode

#### Scenario: No doc says the rules are only in schema.yaml
- **WHEN** `README.md`, `docs/workflow.md`, `docs/workflow-details.md`, `docs/workflow-mermaid.md`,
  `openspec/schemas/superspec/README.md` and `openspec/schemas/superspec/INTEGRATION.md` are read
- **THEN** every sentence that says where the rules live names `rules/` as well as `schema.yaml`, and
  none says "and only there"
