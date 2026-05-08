#!/usr/bin/env bash
# Vercel ignored-build-step gate.
#
# Vercel runs this from the repo root before each deployment. Convention:
#   exit 0 = SKIP build (no deployment created)
#   exit 1 = PROCEED with build
#
# Logic: only build when files that actually affect the production bundle
# changed. Pure docs/planning/scripts/agent edits skip the build entirely.
#
# This mirrors the gate already used in .github/workflows/ci.yml for E2E.
# Keep the two path lists in sync.

set -euo pipefail

# Production branch: always build. Catches the case where main was force-updated
# or where VERCEL_GIT_PREVIOUS_SHA points at a commit older than the diff range.
if [[ "${VERCEL_GIT_COMMIT_REF:-}" == "main" ]]; then
  echo "[ignore] main branch — proceeding with build"
  exit 1
fi

# First deploy on a branch (no previous SHA): build, can't compute a diff.
if [[ -z "${VERCEL_GIT_PREVIOUS_SHA:-}" ]]; then
  echo "[ignore] no previous SHA — proceeding with build"
  exit 1
fi

# If the previous SHA isn't reachable in the shallow clone Vercel checked out,
# fall back to building rather than risking a false skip.
if ! git cat-file -e "${VERCEL_GIT_PREVIOUS_SHA}^{commit}" 2>/dev/null; then
  echo "[ignore] previous SHA ${VERCEL_GIT_PREVIOUS_SHA} not in shallow clone — proceeding with build"
  exit 1
fi

# Paths that meaningfully affect the production bundle. Anything outside this
# set (docs/, .planning/, .claude/, scripts/, reports/, README, etc.) is safe
# to skip.
PATHS=(
  "src/"
  "public/"
  "messages/"
  "package.json"
  "pnpm-lock.yaml"
  "next.config.ts"
  "postcss.config.mjs"
  "tsconfig.json"
  "sanity.config.ts"
  "sanity.cli.ts"
  "instrumentation.ts"
  "instrumentation-client.ts"
  "sentry.edge.config.ts"
  "sentry.server.config.ts"
  "vercel.json"
  "scripts/vercel-ignore-build.sh"
)

if git diff --quiet "${VERCEL_GIT_PREVIOUS_SHA}" HEAD -- "${PATHS[@]}"; then
  echo "[ignore] no build-relevant changes since ${VERCEL_GIT_PREVIOUS_SHA:0:7} — skipping build"
  exit 0
fi

echo "[ignore] build-relevant changes detected — proceeding with build"
exit 1
