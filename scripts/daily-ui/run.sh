#!/usr/bin/env bash
# Daily UI health check — runs Claude Code headless against staging + key routes.
# Uses the `browse` gstack skill (CDP via chrome-cdp) — no MCP dependency.
# Output: reports/ui-daily-YYYY-MM-DD.md (gitignored).
# Schedule via launchd (see com.eyal.getgo-daily-ui.plist).

set -euo pipefail

REPO="/Users/eyal/Dev/getgo-travel"
cd "$REPO"

DATE="$(date +%Y-%m-%d)"
REPORT="reports/ui-daily-${DATE}.md"
TARGET_URL="${GETGO_DAILY_TARGET:-https://getgo-travel.vercel.app}"
LOG="reports/.run-${DATE}.log"

mkdir -p reports

PROMPT_FILE="$(mktemp -t getgo-daily-ui-prompt.XXXXXX)"
trap 'rm -f "$PROMPT_FILE"' EXIT
cat > "$PROMPT_FILE" <<PROMPT_EOF
Daily UI health check for GetGo Travel against ${TARGET_URL}.

STEP 1 — Invoke the Skill tool with skill="browse". This loads the gstack browse skill
which uses chrome-cdp via Bash. Follow its preamble.

STEP 2 — For each route below, visit it on ${TARGET_URL}, then capture:
  - Console errors and warnings
  - Network failures (HTTP >= 400)
  - Visible content bugs: Halong, Ha long (lowercase), tourists, customers, undefined,
    raw translation keys like "cruises.title"
  - Broken images (naturalWidth === 0 after load)
  - Missing H1 or primary CTA

Routes (EN only for this first run — we will add VI once EN is stable):
  1. /
  2. /cruises
  3. The first cruise detail page (click first card on /cruises, or read its href first)
  4. /tours
  5. /contact

Use targeted JS evaluation for content checks. Do NOT dump the full DOM.

STEP 3 — Write findings to ${REPORT}:

# UI Daily — ${DATE}

**Target:** ${TARGET_URL}
**Routes checked:** N en

## P0 — Broken
- route — one-line description

## P1 — Regressions / risks
- ...

## P2 — Polish
- ...

## All green
(routes that passed cleanly)

Rules:
- Be terse. One bullet per issue. No preamble, no apologies.
- If nothing is wrong, write "All green across N routes" and stop.
- Do NOT edit any source files. Do NOT run git. Report file only.
- Budget yourself: no more than 8 chrome-cdp commands per route.

Hard limit: under 50 turns total.
PROMPT_EOF

# Headless run. Uses gstack `browse` skill — needs broad Bash for chrome-cdp,
# but Write is still locked to reports/ so the agent can't touch source files.
cat "$PROMPT_FILE" | claude \
  --print \
  --max-turns 50 \
  --allowed-tools "Read,Grep,Glob,Bash,Write,Edit,Skill" \
  --disallowed-tools "Bash(git *),Bash(rm *),Bash(sudo *)" \
  2>&1 | tee "$LOG"

if [ -f "$REPORT" ]; then
  echo ""
  echo "=== Report written: $REPORT ==="
  head -60 "$REPORT"
else
  echo "WARN: Report not written. See $LOG"
  exit 1
fi
