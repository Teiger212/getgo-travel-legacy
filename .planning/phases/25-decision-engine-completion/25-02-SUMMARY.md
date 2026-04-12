---
phase: 25-decision-engine-completion
plan: "02"
subsystem: i18n
tags: [cta-copy, i18n, translations, branch-cleanup]
dependency_graph:
  requires: []
  provides: [updated-cta-copy-all-locales]
  affects: [home, hero, about, blog, blogDetail, explore, notFound, decisionShortcuts, common]
tech_stack:
  added: []
  patterns: [EN-fallback-for-non-EN-locales]
key_files:
  created: []
  modified:
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
decisions:
  - Non-EN locales receive EN fallback values for changed CTA keys (translations done separately in post-launch pass)
  - feat/decision-engine branch confirmed already deleted — no action needed
metrics:
  duration: ~35min
  completed: 2026-04-12
  tasks: 2
  files: 5
---

# Phase 25 Plan 02: CTA Copy Upgrade Summary

**One-liner:** 17 CTA keys upgraded to active/specific voice ("Compare Ha Long Bay cruises", "Browse Vietnam tours", "Ask about this trip") across all 5 locale files with EN fallbacks.

## What Was Built

Site-wide CTA copy audit and upgrade. All button and link label text shifted from passive/generic ("Explore Cruises", "View All Cruises", "Inquire Now") to active and specific ("Compare Ha Long Bay cruises", "Compare all cruises", "Ask about this trip"). Changes applied to all 5 locale files — non-EN locales receive EN values as fallbacks pending native-speaker translation pass.

## Tasks

| # | Task | Status | Commit |
|---|------|--------|--------|
| 1 | Update CTA copy in all 5 locale files | Done | 8613467 |
| 2 | Delete feat/decision-engine branch | Done | n/a — branch already non-existent |

## Keys Changed

| Namespace | Key | Old | New |
|-----------|-----|-----|-----|
| home | exploreCruises | "Explore Cruises" | "Compare Ha Long Bay cruises" |
| home | findYourCruise | "Explore Vietnam" | "Start planning your trip" |
| home | exploreTheMap | "Explore the Map" | "Browse destinations" |
| home | viewAllCruises | "View All Cruises" | "Compare all cruises" |
| hero | exploreTours | "Explore tours" | "Browse Vietnam tours" |
| decisionShortcuts | cta | "View options" | "Compare options" |
| common | inquireNow | "Inquire Now" | "Ask about this trip" |
| about | browseCruises | "Browse Cruises" | "Compare cruises" |
| blog | ctaCruises | "Browse Cruises" | "Compare cruises" |
| blog | ctaTours | "Explore Tours" | "Browse Vietnam tours" |
| blogDetail | browseCruises | "Browse Cruises" | "Compare cruises" |
| blogDetail | browseCruisesLink | "Browse cruises" | "Compare cruises" |
| blogDetail | browseToursLink | "Browse tours" | "Explore Vietnam tours" |
| explore | viewAll | "View all →" | "See all options →" |
| explore | seeTours | "See tours" | "Browse tours in this region" |
| explore | ctaCruises | "Browse cruises" | "Compare cruises" |
| explore | ctaTours | "Browse tours" | "Browse Vietnam tours" |
| notFound | browseCruises | "Browse Cruises" | "Compare cruises" |

## Deviations from Plan

None — plan executed exactly as written.

Note: Task 2 (delete feat/decision-engine branch) required no git action — the branch was already non-existent both locally and remotely.

## Known Stubs

None. No UI components modified — translation key values only.

## Threat Flags

None — translation file edits only, no new trust boundaries.

## Self-Check: PASSED

- messages/en.json: FOUND, node verification PASS
- messages/vi.json: FOUND
- messages/zh.json: FOUND
- messages/ko.json: FOUND
- messages/ja.json: FOUND
- Commit 8613467: FOUND
- tsc --noEmit: PASS
