#!/usr/bin/env bash
# Creates GitHub Project "QueueLess Board" (Todo / In Progress / Review / Done),
# Milestones Sprint 1-3, role labels, 18 user-story issues, adds them to the project,
# moves completed work to Done, and opens the Scrum PR into dev.
#
# Prerequisites:
#   gh auth login -s project,read:project,repo
#
# Usage: bash scripts/setup-github-board.sh

set -eu

if [ -d /usr/bin ]; then
  PATH="/usr/bin:/bin:$PATH"
fi
if [ -d "/c/Program Files/GitHub CLI" ]; then
  PATH="$PATH:/c/Program Files/GitHub CLI"
fi

REPO="Nithinkumaru777/queueless"
DEFAULT_PROJECT_OWNER="Nithinkumaru777"

echo "==> Checking gh authentication..."
gh auth status
CURRENT_USER="$(gh api user --jq '.login')"
echo "Authenticated as: $CURRENT_USER"

echo "==> Creating role labels..."
create_label() {
  gh label create "$1" --repo "$REPO" --color "$2" --description "$3" --force >/dev/null
}
create_label "role:public" "0F4C4A" "Public directory & TV waiting-hall board"
create_label "role:patient" "F2B33D" "Patient token slip & booking portal"
create_label "role:staff" "E8462B" "Hospital-scoped staff OPD console"
create_label "role:admin" "141414" "Admin analytics & CRUD management"
create_label "role:pre-dev" "5319E7" "Pre-development architecture, ERD & SRS"
create_label "role:scrum" "0E8A16" "Scrum planning, worklogs & documentation"
create_label "role:testing" "1D76DB" "QA test suite & deployment"
create_label "role:system" "BFDADC" "API contract, Socket.io & core infrastructure"

echo "==> Creating Milestones Sprint 1-3..."
ensure_milestone() {
  local title="$1"
  local due="$2"
  local desc="$3"
  local existing
  existing="$(gh api "repos/$REPO/milestones?state=all" --jq ".[] | select(.title==\"$title\") | .number" || true)"
  if [[ -z "$existing" ]]; then
    gh api "repos/$REPO/milestones" -X POST \
      -f title="$title" \
      -f due_on="$due" \
      -f description="$desc" >/dev/null
    echo "Created milestone: $title"
  else
    echo "Exists  milestone: $title (#$existing)"
  fi
}
ensure_milestone "Sprint 1" "2026-12-06T23:59:59Z" "Requirements, design system, React frontend (/client), mock adapter & API contract"
ensure_milestone "Sprint 2" "2026-12-07T23:59:59Z" "Backend Express/MongoDB APIs (/server), JWT/RBAC, Socket.io rooms & integration"
ensure_milestone "Sprint 3" "2026-12-08T23:59:59Z" "Pre-Dev docs, QA testing (/tests), deployment, Scrum docs & final demo"

echo "==> Creating or locating GitHub Project 'QueueLess Board'..."
PROJECT_OWNER="$DEFAULT_PROJECT_OWNER"
PROJECT_NUM="$(gh project list --owner "$PROJECT_OWNER" --format json --jq '.projects[] | select(.title=="QueueLess Board") | .number' 2>/dev/null || true)"
if [[ -z "$PROJECT_NUM" ]]; then
  if PROJECT_NUM="$(gh project create --owner "$PROJECT_OWNER" --title "QueueLess Board" --format json --jq '.number' 2>/dev/null)"; then
    echo "Created project under $PROJECT_OWNER (#$PROJECT_NUM)"
  else
    PROJECT_OWNER="$CURRENT_USER"
    PROJECT_NUM="$(gh project list --owner "$PROJECT_OWNER" --format json --jq '.projects[] | select(.title=="QueueLess Board") | .number' 2>/dev/null || true)"
    if [[ -z "$PROJECT_NUM" ]]; then
      PROJECT_NUM="$(gh project create --owner "$PROJECT_OWNER" --title "QueueLess Board" --format json --jq '.number')"
    fi
    echo "Using project under $PROJECT_OWNER (#$PROJECT_NUM)"
  fi
fi

gh project link "$PROJECT_NUM" --owner "$PROJECT_OWNER" --repo "$REPO" >/dev/null 2>&1 || true
PROJECT_ID="$(gh project view "$PROJECT_NUM" --owner "$PROJECT_OWNER" --format json --jq '.id')"

echo "==> Configuring Status columns (Todo / In Progress / Review / Done)..."
STATUS_FIELD_JSON="$(gh project field-list "$PROJECT_NUM" --owner "$PROJECT_OWNER" --format json --jq '.fields[] | select(.name=="Status")')"
STATUS_FIELD_ID="$(printf '%s' "$STATUS_FIELD_JSON" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.id);")"

HAS_REVIEW="$(printf '%s' "$STATUS_FIELD_JSON" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log((d.options||[]).some(o=>o.name==='Review') ? 'yes' : 'no');")"
if [[ "$HAS_REVIEW" != "yes" ]]; then
  gh api graphql -f query='
    mutation($fieldId: ID!) {
      updateProjectV2Field(input: {
        fieldId: $fieldId,
        singleSelectOptions: [
          { name: "Todo", color: GREEN, description: "Planned for sprint" },
          { name: "In Progress", color: YELLOW, description: "Actively being built" },
          { name: "Review", color: PURPLE, description: "PR open / awaiting review" },
          { name: "Done", color: BLUE, description: "Merged into dev" }
        ]
      }) {
        projectV2Field { ... on ProjectV2SingleSelectField { id } }
      }
    }' -f fieldId="$STATUS_FIELD_ID" >/dev/null || true
  STATUS_FIELD_JSON="$(gh project field-list "$PROJECT_NUM" --owner "$PROJECT_OWNER" --format json --jq '.fields[] | select(.name=="Status")')"
fi

create_and_add_issue() {
  local id="$1"
  local title="$2"
  local body="$3"
  local label="$4"
  local milestone="$5"
  local assignee="$6"
  local target_status="$7"

  local existing_url
  existing_url="$(gh issue list --repo "$REPO" --state all --search "\"[$id]\" in:title" --json url,title --jq ".[0].url // empty")"

  local issue_url="$existing_url"
  if [[ -z "$issue_url" ]]; then
    local args=(--repo "$REPO" --title "[$id] $title" --body "$body" --label "$label" --milestone "$milestone")
    if [[ -n "$assignee" ]]; then
      args+=(--assignee "$assignee")
    fi
    issue_url="$(gh issue create "${args[@]}")"
    echo "Created $issue_url ($target_status)"
  else
    echo "Exists  $issue_url"
  fi

  local item_id
  item_id="$(gh project item-add "$PROJECT_NUM" --owner "$PROJECT_OWNER" --url "$issue_url" --format json --jq '.id' 2>/dev/null || true)"

  if [[ "$target_status" == "Done" ]]; then
    gh issue close "$issue_url" --repo "$REPO" --reason completed >/dev/null || true
  fi

  if [[ -n "$item_id" ]]; then
    local opt_id
    opt_id="$(printf '%s' "$STATUS_FIELD_JSON" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); const o=(d.options||[]).find(x=>x.name==='$target_status'); console.log(o?o.id:'');")"
    if [[ -n "$opt_id" ]]; then
      gh project item-edit --project-id "$PROJECT_ID" --id "$item_id" --field-id "$STATUS_FIELD_ID" --single-select-option-id "$opt_id" >/dev/null || true
    fi
  fi
}

# Sprint 1 (Completed)
create_and_add_issue "US-01" "Browse Bengaluru hospitals directory with area filters" "See docs/scrum/PRODUCT_BACKLOG.md#us-01 (3 SP, Must Have)." "role:public" "Sprint 1" "Nithinkumaru777" "Done"
create_and_add_issue "US-02" "Zero-login fullscreen TV Waiting-Hall Split-Flap Board" "See docs/scrum/PRODUCT_BACKLOG.md#us-02 (5 SP, Must Have)." "role:public" "Sprint 1" "Nithinkumaru777" "Done"
create_and_add_issue "US-03" "Multilingual interface (English / Kannada / Hindi)" "See docs/scrum/PRODUCT_BACKLOG.md#us-03 (3 SP, Should Have)." "role:public" "Sprint 1" "Nithinkumaru777" "Done"
create_and_add_issue "US-04" "Patient registration, JWT login & demo quick-fill" "See docs/scrum/PRODUCT_BACKLOG.md#us-04 (5 SP, Must Have)." "role:patient" "Sprint 1" "Nithinkumaru777" "Done"
create_and_add_issue "US-05" "3-step OPD token booking, LiveWaitRing & Leave Home Now alert" "See docs/scrum/PRODUCT_BACKLOG.md#us-05 (8 SP, Must Have)." "role:patient" "Sprint 1" "Nithinkumaru777" "Done"
create_and_add_issue "US-06" "API Contract, Token Slip design system & mock adapter" "See docs/scrum/PRODUCT_BACKLOG.md#us-06 (5 SP, Must Have)." "role:system" "Sprint 1" "Nithinkumaru777" "Done"

# Sprint 2 (Completed via PR #2)
create_and_add_issue "US-07" "Hospital-scoped staff authentication & queue snapshot" "See docs/scrum/PRODUCT_BACKLOG.md#us-07 (5 SP, Must Have)." "role:staff" "Sprint 2" "smshakeer2007" "Done"
create_and_add_issue "US-08" "Staff counter ops: Call Next (Space), Skip, Recall & Pause" "See docs/scrum/PRODUCT_BACKLOG.md#us-08 (8 SP, Must Have)." "role:staff" "Sprint 2" "smshakeer2007" "Done"
create_and_add_issue "US-09" "Atomic token numbering & one-active-token-per-department rule" "See docs/scrum/PRODUCT_BACKLOG.md#us-09 (5 SP, Must Have)." "role:patient" "Sprint 2" "smshakeer2007" "Done"
create_and_add_issue "US-10" "Real-time Socket.io room engine & rolling 10-sample ETA" "See docs/scrum/PRODUCT_BACKLOG.md#us-10 (8 SP, Must Have)." "role:system" "Sprint 2" "smshakeer2007" "Done"
create_and_add_issue "US-11" "Admin citywide analytics dashboard & IST aggregation" "See docs/scrum/PRODUCT_BACKLOG.md#us-11 (5 SP, Must Have)." "role:admin" "Sprint 2" "Nithinkumaru777" "Done"
create_and_add_issue "US-12" "Admin Hospitals CRUD, Departments CRUD & Staff provisioning" "See docs/scrum/PRODUCT_BACKLOG.md#us-12 (5 SP, Must Have)." "role:admin" "Sprint 2" "smshakeer2007" "Done"

# Sprint 3 (In Progress / Todo)
create_and_add_issue "US-13" "Scrum governance, worklogs, viva notes & GitHub board" "See docs/scrum/PRODUCT_BACKLOG.md#us-13 (5 SP, Must Have)." "role:scrum" "Sprint 3" "Sheshadri4433" "Review"
create_and_add_issue "US-14" "3-minute live demo script & FINAL_DOCUMENTATION.md" "See docs/scrum/PRODUCT_BACKLOG.md#us-14 (3 SP, Must Have)." "role:scrum" "Sprint 3" "Sheshadri4433" "Review"
create_and_add_issue "US-15" "Pre-Dev architecture diagrams, ER diagram, DFD & SRS" "See docs/scrum/PRODUCT_BACKLOG.md#us-15 (5 SP, Must Have)." "role:pre-dev" "Sprint 3" "PRAJWAL-GS77" "Todo"
create_and_add_issue "US-16" "Automated API contract & role-guard test suite (/tests)" "See docs/scrum/PRODUCT_BACKLOG.md#us-16 (5 SP, Must Have)." "role:testing" "Sprint 3" "prajwalart" "Todo"
create_and_add_issue "US-17" "Cloud deployment (Client, Server & MongoDB Atlas)" "See docs/scrum/PRODUCT_BACKLOG.md#us-17 (3 SP, Should Have)." "role:testing" "Sprint 3" "prajwalart" "Todo"
create_and_add_issue "US-18" "Future: SMS/WhatsApp turn alerts & walk-in QR kiosk" "See docs/scrum/PRODUCT_BACKLOG.md#us-18 (2 SP, Deferred)." "role:patient" "Sprint 3" "" "Todo"

echo "==> Opening Pull Request from docs/scrum-process into dev..."
gh pr create --repo "$REPO" \
  --base dev \
  --head docs/scrum-process \
  --title "docs(scrum): add Sprint 0-3 Scrum artifacts, worklog script, demo script & final documentation" \
  --body "Adds complete Scrum Master deliverables under docs/scrum/, scripts/worklog.sh, scripts/setup-github-board.sh, and docs/FINAL_DOCUMENTATION.md targeting dev." || true

echo "==> Done! Project URL: https://github.com/users/$PROJECT_OWNER/projects/$PROJECT_NUM"
