#!/usr/bin/env bash
# Vercel ignored-build-step gate.
#
# Vercel runs this from the repo root before each deployment. Convention:
#   exit 0 = SKIP build (no deployment created)
#   exit 1 = PROCEED with build
#
# Logic: only build when files that actually affect the production bundle
# changed since the branch diverged from main. Pure docs/planning/scripts
# edits skip the build entirely.
#
# IMPORTANT: this gate must agree with .github/workflows/ci.yml — both must
# use the same baseline (branch divergence from main) and the same path list.
# A previous version diffed against VERCEL_GIT_PREVIOUS_SHA (the last commit
# Vercel built on this branch), but CI's pre-check diffs against the PR base
# (main). The mismatch caused CI to wait 15 min for a Vercel deployment that
# Vercel deliberately skipped whenever a docs-only commit landed on top of a
# branch with pending src/ changes.

set -euo pipefail

# Production branch: always build.
if [[ "${VERCEL_GIT_COMMIT_REF:-}" == "main" ]]; then
  echo "[ignore] main branch — proceeding with build"
  exit 1
fi

# Make sure origin/main is fetched into the shallow clone Vercel checked out.
# Without this, git merge-base will fail and we'd fall through to the safety
# net below. Best-effort: ignore errors.
git fetch --no-tags --depth=50 origin main 2>/dev/null || true

# Compute the branch-divergence point. If we can't, build defensively.
BASE_SHA="$(git merge-base origin/main HEAD 2>/dev/null || true)"
if [[ -z "${BASE_SHA}" ]]; then
  echo "[ignore] could not resolve merge-base with origin/main — proceeding with build"
  exit 1
fi

# Paths that meaningfully affect the production bundle. Anything outside this
# set (docs/, .planning/, .claude/, scripts/, reports/, README, etc.) is safe
# to skip. Keep in sync with .github/workflows/ci.yml.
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

if git diff --quiet "${BASE_SHA}" HEAD -- "${PATHS[@]}"; then
  echo "[ignore] no build-relevant changes since ${BASE_SHA:0:7} (branch point) — skipping build"
  exit 0
fi

echo "[ignore] build-relevant changes since ${BASE_SHA:0:7} — proceeding with build"
exit 1
