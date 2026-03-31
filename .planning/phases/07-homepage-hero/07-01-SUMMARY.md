---
phase: 07-homepage-hero
plan: 01
subsystem: ui
tags: [gemini, sharp, watercolor, image-generation, hero]

requires:
  - phase: none
    provides: n/a (standalone asset generation)
provides:
  - 12 watercolor artwork assets for hero animation (map, landmarks, motorbike)
  - Reusable generate-hero-assets.ts script for asset regeneration
affects: [07-02 hero component, 07-03 homepage integration]

tech-stack:
  added: []
  patterns: [gemini-image-generation-with-sharp-postprocessing]

key-files:
  created:
    - scripts/generate-hero-assets.ts
    - public/images/hero/vietnam-map.webp
    - public/images/hero/motorbike.png
    - public/images/hero/landmarks/*.webp (10 files)
  modified: []

key-decisions:
  - "fit:contain for Vietnam map (not cover) to preserve full S-shape silhouette"
  - "process.cwd() for path resolution to support worktree execution"

patterns-established:
  - "Hero asset pipeline: Gemini generation -> sharp resize -> WebP/PNG output"

requirements-completed: []

duration: 10min
completed: 2026-03-29
---

# Phase 7 Plan 01: Hero Artwork Asset Generation Summary

**Generated 12 watercolor artwork assets via Gemini image generation: Vietnam map (148KB), 10 landmark vignettes (2-4KB each), motorbike icon (16KB PNG with transparency)**

## Performance

- **Duration:** 10 min
- **Started:** 2026-03-29T07:46:13Z
- **Completed:** 2026-03-29T07:56:18Z
- **Tasks:** 2 of 3 (Task 3 is checkpoint:human-verify)
- **Files modified:** 13

## Accomplishments
- Created generate-hero-assets.ts script reusing STYLE_SUFFIX and Gemini API pattern from generate-map-assets.ts
- Generated all 12 hero artwork assets with correct dimensions and formats
- Total asset size: 204KB (well under 1MB budget)
- Vietnam map at 760x1760 matches SVG viewBox aspect ratio (380:880 at 2x)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create generate-hero-assets.ts script** - `4da79c7` (feat)
2. **Task 2: Run asset generation and verify outputs** - `1f09612` (feat)
3. **Task 3: Visual review of generated artwork** - CHECKPOINT (awaiting human verification)

## Files Created/Modified
- `scripts/generate-hero-assets.ts` - Gemini image generation script for hero watercolor artwork
- `public/images/hero/vietnam-map.webp` - Full Vietnam watercolor map (760x1760, 148KB)
- `public/images/hero/motorbike.png` - Motorbike icon with transparency (96x96, 16KB)
- `public/images/hero/landmarks/sapa.webp` - Sapa rice terraces vignette (120x120)
- `public/images/hero/landmarks/hagiang.webp` - Ha Giang mountain pass vignette
- `public/images/hero/landmarks/hanoi.webp` - Hanoi Hoan Kiem Lake vignette
- `public/images/hero/landmarks/halong.webp` - Ha Long Bay karsts vignette
- `public/images/hero/landmarks/ninhbinh.webp` - Ninh Binh rice paddies vignette
- `public/images/hero/landmarks/phongnha.webp` - Phong Nha cave vignette
- `public/images/hero/landmarks/hue.webp` - Hue Imperial Citadel vignette
- `public/images/hero/landmarks/hoian.webp` - Hoi An lanterns vignette
- `public/images/hero/landmarks/hochiminh.webp` - Ho Chi Minh City vignette
- `public/images/hero/landmarks/mekong.webp` - Mekong Delta floating market vignette

## Decisions Made
- Used `fit: "contain"` for Vietnam map to preserve the full elongated S-shape (not "cover" which would crop it)
- Resolved paths via `process.cwd()` instead of `__dirname` for worktree compatibility
- Motorbike as PNG (not WebP) for reliable alpha transparency
- Landmark vignettes use `fit: "cover"` since square-to-square is safe

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Script needed to run from the main repo root (where node_modules lives) pointing to the worktree script. Assets were then copied to the worktree. This is expected for worktree-based parallel execution.

## Known Stubs
None - all assets are final generated artwork.

## Next Phase Readiness
- All 12 artwork assets ready for hero component integration (Plan 02)
- Awaiting human visual review (Task 3 checkpoint) before Plan 02 proceeds
- Script is reusable: `--force --only-map`, `--force --only-landmarks`, `--force --only-motorbike` for selective regeneration

## Self-Check: PASSED

---
*Phase: 07-homepage-hero*
*Completed: 2026-03-29*
