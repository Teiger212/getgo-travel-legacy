---
phase: quick
plan: 260322-wvq
subsystem: documentation
tags: [readme, onboarding, developer-experience]
dependency_graph:
  requires: []
  provides: [developer-onboarding-docs]
  affects: []
tech_stack:
  added: []
  patterns: []
key_files:
  created: []
  modified:
    - README.md
decisions:
  - Reference CLAUDE.md for conventions rather than duplicating content in README
  - Organize tech stack as single categorized table instead of split current/planned
  - Include Zoho env vars as "deferred" rather than removing them (they exist in .env.example)
metrics:
  duration: 2m
  completed: 2026-03-22T16:55:05Z
  tasks_completed: 1
  tasks_total: 1
  files_changed: 1
---

# Quick Task 260322-wvq: Update README for Developer Onboarding Summary

Rewrote README.md from outdated project scaffold into accurate developer onboarding document reflecting current tech stack, tooling, and project structure.

## What Changed

### README.md (complete rewrite)

**Removed:**
- "Planned Integrations" section listing Sanity, Remotion, Zoho as upcoming
- "Planned Features" checklist with i18n, booking flow, etc. listed as TODO
- Outdated project structure showing flat `src/app/` without locale routing
- `npm run lint` referencing ESLint

**Added:**
- Comprehensive tech stack table with 17 technologies organized by category
- Accurate project structure reflecting `[locale]/(site)/` routing, Sanity schemas, i18n config
- Complete commands table with all npm scripts plus Playwright and tsc commands
- Environment variables reference table with required/optional flags
- Development workflow section pointing to CLAUDE.md, docs/DESIGN.md, and .planning/
- Architecture decisions for Biome and next-intl (joining existing Next.js, shadcn/ui, mobile-first)
- Key conventions section with the 6 most common gotchas for new developers
- Updated Sanity architecture decision from "Planned" to current reality

## Commits

| Task | Commit | Message |
|------|--------|---------|
| 1 | 595bb26 | docs(260322-wvq): rewrite README for developer onboarding |

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED
