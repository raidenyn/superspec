#!/usr/bin/env python3
"""Checks for the batch-artifact-review change.

Exits 0 when every check passes, else prints `FAIL: <name>` per failed check
and exits 1. A check that cannot run (missing file, unparsable YAML) fails.

Needs PyYAML: `uvx --with pyyaml python <this file>` provides it.
"""

import subprocess
import sys
from pathlib import Path

import yaml

# Found by walking up, so it also works once the change folder is archived.
ROOT = next(
    p for p in Path(__file__).resolve().parents
    if (p / "openspec" / "schemas" / "superspec").is_dir()
)
SCHEMA_DIR = ROOT / "openspec" / "schemas" / "superspec"
DOCS_DIR = ROOT / "docs"

QB_PATH = "openspec/schemas/superspec/rules/question-boundary.md"
REVIEW_PATH = "openspec/schemas/superspec/rules/review.md"
STOP_PATH = "openspec/schemas/superspec/rules/stop-check.md"
QB_SENTENCE = "This also answers the questions and pauses of every skill"
CELL_SENTENCE = "Split the cell at the first `/`"
INPUT_SENTENCE = "from these files alone in a fresh session"
MISSING_SENTENCE = "If that file is missing, stop and report it."
STOP_SENTENCE = ("`, cleared` means check the fix it names once against its "
                 "`<artifact>`")
# Distinctive sentences of the review rule merged from main (failed rounds,
# retry and fallback, the contained fix and its stray-write record).
MAIN_REVIEW_SENTENCES = (
    "`Verdict: <n> critical, <n> high, <n> low`",
    "Retry a failed round once on the same reviewer.",
    "`Reviewer for <step>: <cell> failed (<reason>); used <session model>`",
    "A failed round gives no findings, even if its output holds some",
    "`fix failed (<reason>)` in place of `stray write <files>`",
    "is a stray write, each record being compared with the one taken before "
    "the first attempt",
    "`git status --porcelain -z --untracked-files=all`",
    "`Stopped: stray write <files> by the fix of <finding> in <artifact>`",
)
# What finalize step 9 supplies for the head review's slots in the Review rule.
HEAD_SLOTS = (
    "`Head review stopped: <rounds> rounds, reviewer <model>, stray write "
    "<files>, head <stopped sha>`",
    "the guard at the start of this step goes on",
    "`<step>` in its fallback listing: `head`.",
    'Listing: under "Decided without you" in the archived `brainstorm.md` '
    "(commit it with the fixes) and in the PR body.",
)
PLANNING_STEPS = ("proposal", "design", "specs", "tasks", "plan", "apply",
                  "apply:")


def collapse(text):
    return " ".join(text.split())


def read(path):
    """File text, or "" when the file is missing."""
    return path.read_text(encoding="utf-8") if path.is_file() else ""


def flat(path):
    return collapse(read(path))


def schema_flat():
    return flat(SCHEMA_DIR / "schema.yaml")


def schema():
    return yaml.safe_load(read(SCHEMA_DIR / "schema.yaml"))


def instructions():
    """Collapsed instruction per artifact id, plus the `apply:` block."""
    data = schema()
    steps = {a["id"]: collapse(a["instruction"]) for a in data["artifacts"]}
    steps["apply:"] = collapse(data["apply"]["instruction"])
    return steps


def doc_files():
    """Markdown and other files the review wording rules apply to."""
    docs = [
        p for p in sorted(DOCS_DIR.rglob("*"))
        if p.is_file() and p.relative_to(DOCS_DIR).parts[0] != "superpowers"
    ]
    return docs + sorted(SCHEMA_DIR.rglob("*.md"))


def qb_moved():
    return (QB_SENTENCE not in schema_flat()
            and QB_SENTENCE in flat(ROOT / QB_PATH))


def rule_moved():
    review = flat(ROOT / REVIEW_PATH)
    return (CELL_SENTENCE not in schema_flat()
            and CELL_SENTENCE in review
            and INPUT_SENTENCE in review)


def stop_moved():
    return (STOP_SENTENCE not in schema_flat()
            and STOP_SENTENCE in flat(ROOT / STOP_PATH))


def head_slots():
    finalize = instructions()["finalize"]
    return all(slot in finalize for slot in HEAD_SLOTS)


def stop_records_review():
    stop = flat(ROOT / STOP_PATH)
    review = flat(ROOT / REVIEW_PATH)
    return ("`batched review of`" in stop
            and "`catch-up review of`" in stop
            and "`<artifact>` is the artifact under review; for a Batched or "
            "catch-up review it is `batched review of <files>` or "
            "`catch-up review of <files>`" in review)


def stop_stub_count():
    return schema_flat().count(STOP_PATH) == 9


def main_review_moved():
    steps = instructions()
    review = flat(ROOT / REVIEW_PATH)
    return all(
        all(sentence not in steps[s] for s in PLANNING_STEPS)
        and sentence in review
        for sentence in MAIN_REVIEW_SENTENCES
    )


def stop_before_guard():
    # The stop check runs before the Review guard wherever both appear.
    steps = instructions()
    return all(
        steps[s].index(STOP_PATH) < steps[s].index("Review guard")
        for s in ("plan", "apply", "apply:")
    )


def qb_stub_count():
    return schema_flat().count(QB_PATH) == 9


def review_stub_count():
    return schema_flat().count(REVIEW_PATH) == 10


def missing_sentence():
    return schema_flat().count(MISSING_SENTENCE) >= 28


def per_step():
    steps = instructions()
    boundary = ("proposal", "design", "specs", "tasks", "plan", "apply",
                "verify", "finalize", "apply:")
    review = ("brainstorm", "proposal", "design", "specs", "tasks", "plan",
              "apply", "apply:", "finalize")
    return (all("rules/question-boundary.md" in steps[s] for s in boundary)
            and all("rules/stop-check.md" in steps[s] for s in boundary)
            and all("rules/review.md" in steps[s] for s in review))


def plan_guard_order():
    plan = instructions()["plan"]
    # index() raises when a phrase is absent, which fails the check.
    return (plan.index("Review guard") < plan.index("superpowers:writing-plans")
            and plan.index("Review: follow")
            < plan.index("Do not ask the owner for a plan review"))


def brainstorm_order():
    text = instructions()["brainstorm"]
    return (text.index("Review mode:")
            < text.index("When brainstorm.md is written"))


def template():
    lines = [l.rstrip() for l in
             read(SCHEMA_DIR / "templates" / "brainstorm.md").splitlines()]
    return (lines.index("## Key Decisions")
            < lines.index("## Review mode")
            < lines.index("## Decided without you"))


def docs_review_wording():
    files = doc_files()
    for path in files:
        for line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
            if "reviews it once it is written" in line and "review mode" not in line:
                return False
    return all(
        "and only there" not in collapse(p.read_text(encoding="utf-8", errors="ignore"))
        for p in files + [ROOT / "README.md"]
    )


def docs_rules_named():
    # The further-reading list item for schema.yaml in the root README.
    items = [l for l in read(ROOT / "README.md").splitlines()
             if l.startswith("- ") and "schema.yaml" in l]
    pages = [
        DOCS_DIR / "workflow.md",
        DOCS_DIR / "workflow-details.md",
        DOCS_DIR / "workflow-mermaid.md",
        SCHEMA_DIR / "README.md",
        SCHEMA_DIR / "INTEGRATION.md",
    ]
    layout = read(DOCS_DIR / "project-layout.md")
    return (bool(items) and all("rules/" in l for l in items)
            and all("rules/" in read(p) for p in pages)
            and layout.count("question-boundary.md") >= 2
            and layout.count("review.md") >= 2
            and layout.count("stop-check.md") >= 2)


def version():
    data = schema()
    return data["version"] == 6 and data["name"] == "SuperSpec"


def schema_valid():
    return subprocess.run(
        ["openspec", "schema", "validate", "superspec"],
        cwd=ROOT, capture_output=True,
    ).returncode == 0


CHECKS = (
    qb_moved,
    rule_moved,
    stop_moved,
    main_review_moved,
    head_slots,
    stop_records_review,
    stop_stub_count,
    stop_before_guard,
    qb_stub_count,
    review_stub_count,
    missing_sentence,
    per_step,
    plan_guard_order,
    brainstorm_order,
    template,
    docs_review_wording,
    docs_rules_named,
    version,
    schema_valid,
)


def main():
    failed = False
    for check in CHECKS:
        try:
            ok = check()
        except Exception:  # an unrunnable check is a failed check
            ok = False
        if not ok:
            failed = True
            print(f"FAIL: {check.__name__}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
