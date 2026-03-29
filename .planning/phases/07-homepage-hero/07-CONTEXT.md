# Phase 7: Homepage Hero + Visual Polish - Context

**Gathered:** 2026-03-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Build a watercolor-style animated hero for the homepage featuring a motorbike tracing a route across an illustrated Vietnam map (10 landmark stops). GSAP + SVG animation with raster watercolor artwork. Includes a moderate polish pass (hero integration + visual spot-check, not a full-site audit).

</domain>

<decisions>
## Implementation Decisions

### Hero Layout (D-01 through D-03)
- **D-01:** Desktop/tablet: split layout — watercolor map left (~40%), tagline + CTA right. Mobile: map as pinned dimmed background (50-60% opacity), text/CTA layered on top. Matches the existing combined prototype (`src/app/prototype/hero-combined/page.tsx`).
- **D-02:** Auto-play animation on load, ~30s loop. No scroll-driven motion — scroll-driven is a potential v2 enhancement.
- **D-03:** `prefers-reduced-motion`: pause GSAP timeline, show static map with all landmarks visible. Already designed in prototype.

### Artwork Pipeline (D-04 through D-07)
- **D-04:** Hybrid architecture — raster watercolor map (WebP, target <200KB) as background, SVG overlay for route path, motorbike, and landmark markers that GSAP animates.
- **D-05:** Separate pieces composited in code — Vietnam map, 10 landmark vignettes, motorbike icon generated individually. Positioned via CSS/SVG coordinates for flexibility.
- **D-06:** Use Google Gemini image generation (`gemini-3.1-flash-image-preview`) — same provider and prompt style as existing region artwork in `scripts/generate-map-assets.ts`. NOT Midjourney.
- **D-07:** Style must match existing explore page watercolor assets (`public/images/map/regions/*.webp`): ink outlines, transparent washes, cream paper texture, muted-but-warm palette.

### Homepage Composition (D-08 through D-12)
- **D-08:** Tagline: emotion-focused, 2-5 words. Direction: "Fall in love with Vietnam" vibe. Final copy TBD — must work in all 5 locales. Add to translation files.
- **D-09:** Primary CTA: "Explore tours" → /tours. Low-pressure, matches brand voice. Separate from search bar intent.
- **D-10:** Search bar placement: inside hero section, below CTA. If search bar feature isn't built yet in this phase, leave space/stub for it. Analyze the existing combined prototype for integration reference.
- **D-11:** Transition to content below (featured cruises section): Claude's discretion — pick what works best with final artwork and layout.
- **D-12:** Mobile: CTA must be above the fold. Tagline + CTA visible immediately on pinned background map.

### Polish Pass (D-13 through D-14)
- **D-13:** Moderate scope — hero integration + visual spot-check of other pages for obvious regressions. Spot-check i18n on 2-3 locales. Verify existing JSON-LD still valid.
- **D-14:** NOT a full-site audit. Skip comprehensive accessibility review, full 5-locale i18n check, and animation audit beyond the hero.

### Claude's Discretion
- Hero-to-content transition style (clean edge vs watercolor fade-out vs other)
- Landmark prominence level (small icons vs scene reveals during animation)
- Loop reset method (fade out vs ride off-screen)
- Exact mobile landmark subset (5-6 of the 10 stops)
- Search bar stub design if search feature isn't ready

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Design & Concept
- `.planning/phases/07-homepage-hero/DESIGN-BRIEF.md` — Full grill-me session output: animation spec, route details, 10 landmarks, layout variants, tech decisions, open questions
- `docs/DESIGN.md` — Brand personality, aesthetic direction, color palette, typography, design principles

### Existing Prototype Code
- `src/components/hero/hero-route-animation.tsx` — GSAP MotionPath prototype with placeholder SVG, 10 landmarks, variable speed segments, route path
- `src/components/hero/hero-scroll-driven.tsx` — Scroll-driven variant (reference only, not shipping this)
- `src/app/prototype/hero-combined/page.tsx` — Combined responsive layout: split desktop + pinned bg mobile — THIS IS THE LAYOUT TO SHIP
- `src/app/prototype/hero/page.tsx` — All layout variants side by side (reference)

### Artwork Pipeline
- `scripts/generate-map-assets.ts` — Existing Gemini image generation script for region watercolor artwork. Use same provider, similar prompts, matching style.
- `public/images/map/regions/*.webp` — Existing watercolor region assets for style reference

### Homepage
- `src/app/[locale]/(site)/page.tsx` — Current homepage (hero will replace the existing static hero section)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `hero-route-animation.tsx`: Full GSAP MotionPath prototype with 10 landmarks, variable speed segments, hand-tuned SVG route path. Needs artwork swap but motion mechanics are built.
- `hero-combined` prototype page: Responsive layout (split desktop, pinned bg mobile) with `bgOpacity` prop. Foundation for production hero.
- `generate-map-assets.ts`: Gemini image generation pipeline with sharp post-processing. Extend for hero assets.
- `src/components/animations/fade-in.tsx`, `stagger-children.tsx`: Framer Motion animation components (hero uses GSAP separately).

### Established Patterns
- GSAP + `@gsap/react` with `useGSAP` hook already integrated (installed as dependencies)
- `MotionPathPlugin` registered globally in hero component
- Image optimization: `next/image` with WebP/AVIF, `sharp` for processing
- i18n: `useTranslations` for client components, `getTranslations` for server — hero tagline/CTA need both

### Integration Points
- Replace existing static hero in `src/app/[locale]/(site)/page.tsx`
- Hero component will be a client component (`"use client"`) due to GSAP
- Tagline and CTA text need entries in all 5 `messages/{locale}.json` files
- Prototype pages (`src/app/prototype/`) should be removed before production

</code_context>

<specifics>
## Specific Ideas

- The motorbike tracing route across Vietnam = brand statement "we cover all of Vietnam" — emotional hook, not functional/interactive
- Vietnam's tall narrow shape naturally fits mobile portrait viewport
- Variable speed: slow in mountains (Sapa, Ha Giang), faster on coast/plains — already implemented in prototype
- 10 stops are Tier 1-2 popularity destinations cross-referenced with Touropia, Lonely Planet 2025, VNAT
- Motorbike is culturally iconic in Vietnam (50M bikes, Ha Giang Loop is global bucket list)
- Research showed: split layouts outperform full-bleed for conversion, scroll-driven adds 20-30% dwell time but accessibility risk, subtle animations convert better than dramatic ones
- Watercolor art fundamentally raster — SVG watercolor balloons to 500KB+. Hybrid (raster bg + SVG overlay) is the right architecture.

</specifics>

<deferred>
## Deferred Ideas

- **Scroll-driven animation variant** — higher engagement but more complex. Could be a v2 enhancement after the auto-play hero ships.
- **Search bar feature** — separate phase. Hero should leave space/stub for it inside the hero section below CTA.
- **Full-site polish audit** — comprehensive i18n, accessibility, JSON-LD, animation audit across all pages. Separate phase if needed.

</deferred>

---

*Phase: 07-homepage-hero*
*Context gathered: 2026-03-29*
