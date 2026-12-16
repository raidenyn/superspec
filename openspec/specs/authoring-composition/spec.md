# authoring-composition Specification

## Purpose

Define how Superspec composes typed domain Markdown into the delivered schema and current documentation with directed includes, stable entry points and deterministic output paths.

## Requirements

### Requirement: Typed domain sources
The build SHALL read the workflow from `src/workflow.yaml`, step pairs from `src/steps/<step>/`, reusable Markdown by domain and type, and external roots from `src/entrypoints/`. Every composed source document SHALL declare exactly a unique stable `id` and `type` in YAML frontmatter.

#### Scenario: Two apply roles
- **WHEN** the schema is built
- **THEN** the apply receipt instruction and top-level implementation command have distinct sources, destinations and dependency sets

#### Scenario: Unsupported metadata
- **WHEN** a source adds `public`, omits its type or reuses another unit's ID
- **THEN** the build fails identifying the offending source and any conflicting owner

### Requirement: Directed composition
The composer SHALL expand `{{include:id}}` and classify relative execution links by `required` or `conditional` titles. Before and after expansion, instructions and procedures can consume procedures, rules and references; rules can consume rules and references; references can consume references; templates have no execution dependencies. Human documentation can quote runtime content, never the reverse.

#### Scenario: Inline bypass
- **WHEN** a decision rule includes a procedure or a runtime unit consumes human documentation
- **THEN** composition fails even if the resulting Markdown would render

#### Scenario: Conditional read
- **WHEN** a conditional link is rendered
- **THEN** the prose still identifies the observable condition and required action; mandatory reads remain imperative

#### Scenario: Untyped read
- **WHEN** a local runtime content link lacks a valid execution title
- **THEN** reject it; only workflow transfers targeting declared step IDs and navigation in human docs are exempt

### Requirement: Standalone delivery
`pnpm build` SHALL produce a deterministic, committed `openspec/schemas/superspec/` containing only `schema.yaml` and runtime Markdown. It SHALL preserve the artifact graph, strip authoring metadata, directives and execution titles, emit reachable files and stable `entrypoints/` paths, and omit inclusion-only sources. Neither search tools nor persistent discovery indexes SHALL be required or generated.

#### Scenario: Included link changes location
- **WHEN** a fragment links to a host recipe with an anchor
- **THEN** CLI instructions resolve it from repository root and emitted Markdown from the containing file, using only the installed schema

#### Scenario: Internal move
- **WHEN** a domain source moves and its relative links are adjusted
- **THEN** ID-based inclusions and external entry paths still deliver the same decisions and records

### Requirement: Human publication
The build SHALL publish `src/docs/` separately under `docs/`, preserving the hand-authored root README and unrelated files.

#### Scenario: Shared rule changes
- **WHEN** a guide includes a rule whose wording changes
- **THEN** rebuilding updates the quotation from its runtime owner without maintaining another definition

#### Scenario: Deleted guide
- **WHEN** a guide disappears from source
- **THEN** checking detects stale output and rebuilding removes it only within reserved `docs/{tutorials,guides,concepts,reference,contributing}/` trees, preserving adjacent hand-authored files outside them
