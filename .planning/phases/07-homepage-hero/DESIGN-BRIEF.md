# Phase 7: Homepage Hero — Design Brief

*From grill-me session 2026-03-29*

## Concept

A watercolor-style motorbike traces a route across an illustrated Vietnam map. Brand statement — "we cover all of Vietnam." Emotional hook, not functional/interactive.

## Animation Spec

### Style
- Watercolor illustration matching existing explore page artwork (ink outlines, transparent washes, cream paper texture, muted-but-warm palette)
- Consistent with existing assets: `public/images/map/regions/*.webp` and `public/images/map/vietnam-{north,central,south}.webp`

### Vehicle
- Motorbike — minimal/iconic with watercolor texture
- Not a full illustration, not a plain silhouette — enough personality to feel crafted

### Route (10 stops)
1. Sapa — terraced rice paddies
2. Ha Giang — Ma Pi Leng Pass switchbacks
3. Hanoi — Hoan Kiem Lake + red The Huc Bridge
4. Ha Long Bay — limestone karsts + junk boat
5. Ninh Binh — Tam Coc / Trang An karsts on river
6. Phong Nha — Son Doong cave entrance
7. Hue — Imperial Citadel
8. Hoi An — yellow walls + silk lanterns
9. Ho Chi Minh City — Notre Dame Cathedral
10. Mekong Delta — Cai Rang floating market

### Motion
- **Speed:** Variable — slow in mountains (Sapa, Ha Giang), faster on coast/plains
- **Trail:** Fading brushstroke behind the motorbike — dissolves after a few seconds
- **Duration:** ~30 seconds per loop
- **Loop reset:** Fade out or ride off-screen (decide after prototype)
- **Landmarks:** Appear/bloom as bike passes each stop

### Tech
- **GSAP + SVG** — MotionPathPlugin for path-following, DrawSVG/stroke-dashoffset for route line
- **`@gsap/react`** with `useGSAP` hook for React integration
- **New dependencies:** `gsap` + `@gsap/react` (~38KB gzipped)
- **NOT Remotion** — GSAP wins on route-tracing, scroll-driven, interactivity, bundle size, dev speed
- **Framer Motion stays** for rest of site — GSAP is hero-only

### Artwork
- AI-generated (same pipeline as existing map assets via `scripts/generate-map-assets.ts`)
- New single Vietnam map piece (not composited from existing segments)
- 10 landmark vignettes in matching style
- Motorbike icon in matching style

## Hero Composition

### Resolved
- **Purpose:** Emotion first — animation is the star
- **Tagline:** Short (2-5 words), copy TBD, must work in 5 locales
- **CTA:** Visible immediately, "Browse tours" → /tours (or similar)
- **Search bar:** Separate feature/phase, lives below the hero unless a layout variant proves coexistence works

### Accessibility
- `prefers-reduced-motion`: Pause GSAP timeline via `matchMedia`
- Static state: full map visible with all landmarks placed, no motion

### Mobile (60% of traffic)
- Simplified landmark set (5-6 key stops) — finalize after prototype
- Vietnam's tall narrow shape naturally fits portrait viewport

## Layout — Needs Visual Exploration

Multiple alternatives to prototype and compare:

### Variant A: Map Side + Text
- Map occupies left or right ~60% of hero
- Tagline + CTA in remaining space
- Vietnam's narrow shape works well for this split

### Variant B: Full-Bleed Map
- Watercolor map fills entire hero viewport
- Text overlaid directly on map
- Requires careful contrast management

### Variant C: Scroll-Driven Journey
- Map pinned on one side as user scrolls
- Motorbike advances through route based on scroll position
- Content sections pass on the other side
- Open questions:
  - Text readability over watercolor background
  - Semi-transparent wash/fade where text overlaps?
  - Solid background cards floating over map?
  - Map fade/dim as scroll deepens into content?
  - Mobile translation — horizontal strip? Pinned background?

### Variant D: Tall Hero + Search Bar
- Taller hero section accommodating both animation and search bar
- Risk: attention competition
- Probably the hardest to pull off well

## Open Questions
- Loop reset method (fade vs ride off-screen)
- Landmark prominence level (small icons vs scene reveals)
- Exact mobile landmark subset
- Tagline copy
- CTA copy and destination
- Search bar placement (own section vs hero integration)
- Scroll-driven feasibility and mobile adaptation

## Research Sources
- Visual styles: Codrops Storytelling Map, Stamen Watercolor Maps, Dribbble map-animation tag
- Tech: GSAP MotionPathPlugin + DrawSVG + ScrollTrigger (all free post-Webflow acquisition)
- Marketing: 15-20s sweet spot for hero animations (SVG allows 30s due to zero bandwidth cost), no major travel competitor uses illustrated route maps
- Destinations: Cross-referenced Touropia, Lonely Planet 2025, VNAT official — all 10 stops are Tier 1-2 popularity
- Motorbike: Culturally iconic in Vietnam (50M bikes, Ha Giang Loop is global bucket list)

## Next Steps
1. Build GSAP proof-of-concept — placeholder SVG, dot as motorbike, test motion mechanics and layout variants
2. Generate AI watercolor artwork once layout is chosen
3. Skin the prototype with final artwork
