# Phase 7: Homepage Hero + Visual Polish - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-29
**Phase:** 07-homepage-hero
**Areas discussed:** Hero layout variant, Artwork pipeline, Homepage composition, Polish pass scope
**Mode:** --research (web research before each area)

---

## Hero Layout Variant

**Research presented:** Split layouts outperform full-bleed for conversion (clear CTA space). Scroll-driven animations increase dwell time 20-30% but must be restrained. Mobile must stack vertically. Vietnam's narrow shape suits split layout.

| Option | Description | Selected |
|--------|-------------|----------|
| Split (Variant A) | Map left ~40%, tagline + CTA right. Desktop split, mobile stacks vertically. | |
| Scroll-driven (Variant C) | Map pinned, motorbike advances on scroll, content sections alongside. | |
| Full-bleed (Variant B) | Map fills entire hero viewport, text overlaid. | |

**User's choice:** Hybrid — split for tablet+, pinned background on mobile (title/CTA on top). Matches the combined prototype approach.
**Notes:** User clarified mobile should have pinned background with content layered on top, not a simple vertical stack.

### Motion Mode

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-play on load | 30s loop starts automatically when hero is in viewport. | ✓ |
| Scroll-driven | Motorbike advances as user scrolls. | |
| Auto-play + scroll pause | Auto-plays by default, scroll pauses and becomes scroll-driven. | |

**User's choice:** Auto-play on load
**Notes:** None — straightforward selection.

### Mobile Map Interaction

| Option | Description | Selected |
|--------|-------------|----------|
| Dimmed map (50-60% opacity) | Map visible but faded behind text. | ✓ |
| Map fades as you scroll | Full opacity at top, gradually dims. | |
| Map in own section above | Map gets own viewport section, text below. | |

**User's choice:** Dimmed map (50-60% opacity)
**Notes:** Matches existing prototype's `bgOpacity={0.5}`.

---

## Artwork Pipeline

**Research presented:** Watercolor art fundamentally raster (SVG balloons to 500KB+). Midjourney excels at watercolor; DALL-E 3 more polished. Layered SVG enables animation. Target <200KB for hero raster.

### Art Architecture

| Option | Description | Selected |
|--------|-------------|----------|
| Hybrid: raster map + SVG overlay | Watercolor map as WebP + SVG overlay for route/animation. | ✓ |
| Full SVG with texture filters | Everything in SVG including watercolor effects. | |
| Raster-only with CSS animations | Pre-rendered frames or sprite sheet. | |

**User's choice:** Hybrid: raster map + SVG overlay

### AI Generation Tool

| Option | Description | Selected |
|--------|-------------|----------|
| Midjourney | Best watercolor aesthetics per research. | |
| DALL-E 3 / ChatGPT | More polished output, easier API access. | |
| You decide | Claude picks based on results. | |

**User's choice:** Initially selected Midjourney, then corrected — existing artwork uses Google Gemini, should stay consistent.
**Notes:** User pointed out `scripts/generate-map-assets.ts` already uses `gemini-3.1-flash-image-preview`. Decision updated to use same provider/prompts for style consistency.

### Composition Method

| Option | Description | Selected |
|--------|-------------|----------|
| Separate pieces, composited in code | Map, landmarks, motorbike generated individually. | ✓ |
| Single pre-composed scene | Full map with all landmarks as one image. | |
| Map base + landmark sprites | Map background, landmarks as separate small images. | |

**User's choice:** Separate pieces, composited in code

---

## Homepage Composition

### Tagline Vibe

| Option | Description | Selected |
|--------|-------------|----------|
| Discovery-focused | "Discover all of Vietnam" — emphasizes breadth. | |
| Confidence-focused | "Travel Vietnam confidently" — trust positioning. | |
| Emotion-focused | "Fall in love with Vietnam" — aspirational. | ✓ |
| Decide later | Defer to copywriting phase. | |

**User's choice:** Emotion-focused

### Primary CTA

| Option | Description | Selected |
|--------|-------------|----------|
| "Explore tours" → /tours | Broadest catalog, low-pressure. | ✓ |
| "Find your trip" → /tours | More personal, matchmaking vibe. | |
| "Start planning" → /contact | Higher intent, drives to contact. | |

**User's choice:** "Explore tours" → /tours
**Notes:** User noted the search bar handles "find your trip" intent, so CTA should be the broader "Explore tours" to avoid overlap.

### Search Bar Placement

| Option | Description | Selected |
|--------|-------------|----------|
| Below hero, own section | Dedicated section between hero and featured cruises. | |
| Inside hero, below CTA | Embedded in hero section below tagline + CTA. | ✓ |
| Not in Phase 7 | Search bar deferred to separate phase. | |

**User's choice:** Inside hero, below CTA
**Notes:** User said to analyze the existing combined prototype for integration reference.

### Hero-to-Content Transition

| Option | Description | Selected |
|--------|-------------|----------|
| Clean edge with whitespace | Simple editorial feel. | |
| Watercolor fade-out | Bottom edge fades into white/cream. | |
| You decide | Claude picks based on final artwork. | ✓ |

**User's choice:** You decide (Claude's discretion)

---

## Polish Pass Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Focused: hero integration only | Only verify hero works with existing pages. | |
| Moderate: hero + visual spot-check | Hero integration + quick visual scan, i18n spot-check, JSON-LD verify. | ✓ |
| Full audit | End-to-end review of all pages, locales, structured data. | |
| Skip entirely | Polish deferred to separate phase. | |

**User's choice:** Moderate: hero + visual spot-check
**Notes:** None.

---

## Claude's Discretion

- Hero-to-content transition style
- Landmark prominence level (small icons vs scene reveals)
- Loop reset method (fade vs ride off-screen)
- Exact mobile landmark subset (5-6 of 10 stops)
- Search bar stub design if search feature isn't ready

## Deferred Ideas

- Scroll-driven animation variant (v2 enhancement)
- Search bar feature (separate phase, hero leaves space for it)
- Full-site polish audit (separate phase if needed)
