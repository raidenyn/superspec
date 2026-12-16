#!/bin/bash
# Run the actual superspec-setup onboard blocks from the bridge-patched SKILL.md
set -euo pipefail
name="$1"; gitconfig="$2"
repo="/tmp/opencode/cutover-setup-$name"
home="/tmp/opencode/cutover-setup-home-$name"
log="/tmp/opencode/setup-$name.log"
rm -rf "$repo" "$home"
mkdir -p "$home/.claude/plugins/superspec-test"
for n in brainstorming executing-plans finishing-a-development-branch requesting-code-review subagent-driven-development test-driven-development using-git-worktrees writing-plans; do
  mkdir -p "$home/.claude/plugins/superspec-test/$n"
  printf '# %s\n' "$n" > "$home/.claude/plugins/superspec-test/$n/SKILL.md"
done
export HOME="$home"
export XDG_CONFIG_HOME="$HOME/.config"
export GIT_CONFIG_GLOBAL="$gitconfig"
mkdir -p "$repo"
cd "$repo"
git init -q -b main
cp -a /tmp/opencode/cutover-consumer-bridge/skills ./skills
mkdir -p .agents/hooked-rules
cp -a /tmp/opencode/cutover-consumer-bridge/.agents/hooked-rules/. .agents/hooked-rules/
printf '# Fresh consumer\n' > README.md
git add -A
git commit -q -m 'chore: initial consumer with bridge skills'
# prepare openspec profile required by setup step 1
openspec config set profile custom >/dev/null
openspec config set workflows '["explore","new","continue","apply","ff","verify","sync","archive"]' >/dev/null
{
echo "=== step 1 preflight"
for c in openspec git; do command -v "$c" >/dev/null || exit 1; done
root="$(git rev-parse --show-toplevel)" && cd "$root" || exit 1
openspec --version
config="$(openspec config list)"
for wf in new continue ff apply verify sync archive; do
  printf '%s\n' "$config" | grep -qE "^[[:space:]]*- ${wf}$" || echo "missing: ${wf}"
done
baseline="$(git rev-parse --git-dir)/superspec-setup-baseline"
git -c core.quotePath=false status --short --untracked-files=all | tee "$baseline"
git status --porcelain=v1 -z --untracked-files=all --no-renames > "$baseline.z"
echo "=== step 2 init"
openspec init --tools claude,opencode --profile custom --scope project --no-animation
echo "=== step 3 schema"
if [ -d openspec/schemas/superspec ]; then
  stamp=openspec/schemas/superspec/.superspec-source.yaml
  [ -f "$stamp" ] && sed -n 's/^commit: //p' "$stamp" || echo "no stamp"
else
  tmp="$(mktemp -d)" || exit 1
  git clone --depth 1 https://github.com/raidenyn/superspec.git "$tmp/src" || { rm -rf "$tmp"; exit 1; }
  commit="$(git -C "$tmp/src" rev-parse HEAD)"
  printf '%s' "$commit" | grep -qE '^[0-9a-f]{40}$' || { rm -rf "$tmp"; exit 1; }
  mkdir -p openspec/schemas || { rm -rf "$tmp"; exit 1; }
  cp -R "$tmp/src/openspec/schemas/superspec" openspec/schemas/ || { rm -rf "$tmp"; exit 1; }
  cat > openspec/schemas/superspec/.superspec-source.yaml <<EOF || { rm -rf "$tmp"; exit 1; }
# Written by superspec-setup: the fork commit this schema copy came from.
# superspec-setup reads it as the base of a three-way update. Do not edit.
source: https://github.com/raidenyn/superspec
ref: main
commit: $commit
installed: $(date +%F)
EOF
  rm -rf "$tmp"
fi
echo "stamp:"; cat openspec/schemas/superspec/.superspec-source.yaml
echo "=== step 4 config"
if test -f openspec/config.yaml; then
  if grep -q '^schema:' openspec/config.yaml; then
    sed 's/^schema:.*/schema: superspec/' openspec/config.yaml > openspec/config.yaml.new || exit 1
  else
    { printf 'schema: superspec\n'; cat openspec/config.yaml; } > openspec/config.yaml.new || exit 1
  fi
  mv openspec/config.yaml.new openspec/config.yaml
else
  echo "error: openspec/config.yaml is missing" >&2; exit 1
fi
echo "=== step 5 checks"
openspec schema validate superspec
for name in $(grep -rohE 'superpowers:[a-z0-9-]+' openspec/schemas/superspec | sed 's/^superpowers://' | sort -u); do
  [ -n "$(find ~/.claude/plugins ~/.config/opencode/skills .claude/skills .agents/skills -path "*/$name/SKILL.md" -print -quit 2>/dev/null)" ] \
    || echo "not on disk: superpowers:$name"
done
echo "names checked: $(grep -rohE 'superpowers:[a-z0-9-]+' openspec/schemas/superspec | sed 's/^superpowers://' | sort -u | tr '\n' ' ')"
echo "=== step 6 policy"
test -f openspec/decision-policy.md && echo "kept: openspec/decision-policy.md" \
  || { cp "/tmp/opencode/cutover-consumer-bridge/skills/superspec-setup/references/decision-policy.md" openspec/decision-policy.md && echo "wrote: openspec/decision-policy.md"; }
echo "=== step 7 reminder"
test -f .agents/harness/hooked-rules/cli.mjs && echo "harness" || echo "no harness"
if grep -Eq 'openspec instructions.*openspec/decision-policy\.md|openspec/decision-policy\.md.*openspec instructions' AGENTS.md 2>/dev/null; then
  echo "kept: AGENTS.md reminder"
else
  printf '\n- Superspec: before each step run `openspec instructions <step> --change <name>` and follow it; after archive follow `openspec/schemas/superspec/entrypoints/ship-resume.md` when present, else reread `finalize` in `openspec/schemas/superspec/schema.yaml`; decide, ask or stop by `openspec/decision-policy.md`.\n' >> AGENTS.md && echo "wrote: AGENTS.md reminder"
fi
echo "=== step 8 finish"
openspec schemas
openspec validate --all
git status --short --untracked-files=all
git diff --stat
baseline="$(git rev-parse --git-dir)/superspec-setup-baseline"
node -e '
const { execFileSync: run } = require("node:child_process"), { readFileSync } = require("node:fs");
const entries = (text) => text.split("\0").filter(Boolean).map((entry) => [entry.slice(3), entry.slice(0, 2)]);
const before = new Set(entries(readFileSync(process.argv[1], "utf8")).map(([path]) => path));
const now = entries(run("git", ["status", "--porcelain=v1", "-z", "--untracked-files=all", "--no-renames"], { encoding: "utf8" }));
const added = now.map(([path]) => path).filter((path) => !before.has(path));
const left = now.filter(([path]) => before.has(path));
if (left.length > 0) console.log(`left out (already changed before onboard):\n${left.map(([path, state]) => `  ${path}${state.includes("M") ? " (changed, was already modified)" : ""}`).join("\n")}`);
if (added.length === 0) { console.log("nothing new; nothing to commit"); process.exit(0); }
run("git", ["add", "--", ...added], { stdio: "inherit" });
run("git", ["commit", "-m", "feat: add the Superspec schema", "--", ...added], { stdio: "inherit" });
' "$baseline.z"
echo "=== result"
git log --oneline -2
(cd openspec/schemas/superspec && find . -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)
cat openspec/schemas/superspec/.superspec-source.yaml
echo "entrypoints: $(ls openspec/schemas/superspec/entrypoints 2>/dev/null | tr '\n' ' ')"
echo "rules: $(ls openspec/schemas/superspec/rules 2>/dev/null | tr '\n' ' ')"
} > "$log" 2>&1
tail -60 "$log"
