#!/usr/bin/env bash
# Regenerates the per-member git commit log section inside docs/scrum/DAILY_WORKLOG.md
# Usage: bash scripts/worklog.sh  (or: sh scripts/worklog.sh)

set -eu

if [ -d /usr/bin ]; then
  PATH="/usr/bin:/bin:$PATH"
fi

if git rev-parse --show-toplevel >/dev/null 2>&1; then
  REPO_ROOT="$(git rev-parse --show-toplevel | tr -d '\r')"
else
  REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
fi
WORKLOG_FILE="$REPO_ROOT/docs/scrum/DAILY_WORKLOG.md"
TMP_SECTION="$(mktemp)"
TMP_OUT="$(mktemp)"

cleanup() {
  rm -f "$TMP_SECTION" "$TMP_OUT"
}
trap cleanup EXIT

if [[ ! -f "$WORKLOG_FILE" ]]; then
  echo "Error: $WORKLOG_FILE not found." >&2
  exit 1
fi

cd "$REPO_ROOT"

append_member_commits() {
  local label="$1"
  local author_regex="$2"
  local commits

  echo "### $label" >> "$TMP_SECTION"
  commits="$(git log HEAD --no-merges --date=short --regexp-ignore-case --extended-regexp --author="$author_regex" --pretty=format:'- `%h` (%ad) — %s' || true)"

  if [[ -z "$commits" ]]; then
    echo "- _No commits recorded on current branch yet._" >> "$TMP_SECTION"
  else
    local count
    count="$(printf '%s\n' "$commits" | wc -l | tr -d ' ')"
    echo "_Total commits: ${count}_" >> "$TMP_SECTION"
    echo "" >> "$TMP_SECTION"
    printf '%s\n' "$commits" >> "$TMP_SECTION"
  fi
  echo "" >> "$TMP_SECTION"
}

{
  echo "<!-- AUTO-COMMITS:START -->"
  echo "## Automated Commit Ledger (Generated via \`scripts/worklog.sh\`)"
  echo ""
  echo "> Last generated: $(date '+%Y-%m-%d %H:%M %Z') from \`git log HEAD --no-merges --author=...\`"
  echo ""
} > "$TMP_SECTION"

append_member_commits "Nithin Kumar (\`@Nithinkumaru777\`) — Front-End Lead" "Nithinkumaru777|Nithin Kumar"
append_member_commits "Shakeer S (\`@smshakeer2007\`) — Back-End Lead" "Shakeer S|smshakeer2007"
append_member_commits "Sheshadri S (\`@Sheshadri4433\`) — Scrum Master" "Sheshadri S|Sheshadri4433"
append_member_commits "@PRAJWAL-GS77 — Pre-Development Lead" "PRAJWAL-GS77|Prajwal G|Pre-Dev|predev"
append_member_commits "@prajwalart — QA & Testing / Deployer" "QueueLess QA|prajwalart|Prajwal R|Tester|QA"

echo "<!-- AUTO-COMMITS:END -->" >> "$TMP_SECTION"

if grep -q "<!-- AUTO-COMMITS:START -->" "$WORKLOG_FILE"; then
  awk -v section_file="$TMP_SECTION" '
    BEGIN { in_block = 0 }
    /<!-- AUTO-COMMITS:START -->/ {
      while ((getline line < section_file) > 0) print line
      close(section_file)
      in_block = 1
      next
    }
    /<!-- AUTO-COMMITS:END -->/ {
      in_block = 0
      next
    }
    !in_block { print }
  ' "$WORKLOG_FILE" > "$TMP_OUT"
  mv "$TMP_OUT" "$WORKLOG_FILE"
else
  printf '\n' >> "$WORKLOG_FILE"
  cat "$TMP_SECTION" >> "$WORKLOG_FILE"
fi

echo "Updated commit ledger in $WORKLOG_FILE"
