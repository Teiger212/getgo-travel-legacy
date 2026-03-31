# Phase 7: Homepage Hero + Visual Polish - Research

**Researched:** 2026-03-29
**Domain:** GSAP SVG animation, Gemini image generation, Next.js client component integration
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Hero Layout**
- D-01: Desktop/tablet: split layout — watercolor map left (~40%), tagline + CTA right. Mobile: map as pinned dimmed background (50-60% opacity), text/CTA layered on top. Matches existing combined prototype (`src/app/prototype/hero-combined/page.tsx`).
- D-02: Auto-play animation on load, ~30s loop. No scroll-driven motion — scroll-driven is a potential v2 enhancement.
- D-03: `prefers-reduced-motion`: pause GSAP timeline, show static map with all landmarks visible. Already designed in prototype.

**Artwork Pipeline**
- D-04: Hybrid architecture — raster watercolor map (WebP, target <200KB) as background, SVG overlay for route path, motorbike, and landmark markers that GSAP animates.
- D-05: Separate pieces composited in code — Vietnam map, 10 landmark vignettes, motorbike icon generated individually. Positioned via CSS/SVG coordinates for flexibility.
- D-06: Use Google Gemini image generation (`gemini-3.1-flash-image-preview`) — same provider and prompt style as existing region artwork in `scripts/generate-map-assets.ts`. NOT Midjourney.
- D-07: Style must match existing explore page watercolor assets (`public/images/map/regions/*.webp`): ink outlines, transparent washes, cream paper texture, muted-but-warm palette.

**Homepage Composition**
- D-08: Tagline: emotion-focused, 2-5 words. "Fall in love with Vietnam" vibe. Final copy TBD — must work in all 5 locales. Add to translation files.
- D-09: Primary CTA: "Explore tours" → /tours. Low-pressure, matches brand voice.
- D-10: Search bar placement: inside hero section, below CTA. If search bar feature isn't built yet in this phase, leave space/stub for it.
- D-11: Transition to content below (featured cruises section): Claude's discretion.
- D-12: Mobile: CTA must be above the fold. Tagline + CTA visible immediately on pinned background map.

**Polish Pass**
- D-13: Moderate scope — hero integration + visual spot-check of other pages for obvious regressions. Spot-check i18n on 2-3 locales. Verify existing JSON-LD still valid.
- D-14: NOT a full-site audit. Skip comprehensive accessibility review, full 5-locale i18n check, and animation audit beyond the hero.

### Claude's Discretion
- Hero-to-content transition style (clean edge vs watercolor fade-out vs other)
- Landmark prominence level (small icons vs scene reveals during animation)
- Loop reset method (fade out vs ride off-screen)
- Exact mobile landmark subset (5-6 of the 10 stops)
- Search bar stub design if search feature isn't ready

### Deferred Ideas (OUT OF SCOPE)
- Scroll-driven animation variant — higher engagement but more complex. Could be a v2 enhancement after the auto-play hero ships.
- Search bar feature — separate phase. Hero should leave space/stub for it inside the hero section below CTA.
- Full-site polish audit — comprehensive i18n, accessibility, JSON-LD, animation audit across all pages. Separate phase if needed.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| DSGN-05 | Animated hero on homepage showcasing Vietnam | GSAP MotionPath prototype already built; artwork pipeline maps to generate-map-assets.ts; layout validated in prototype page |
</phase_requirements>

---

## Summary

Phase 7 is heavily prototyped — the hard engineering work is done. The GSAP `MotionPathPlugin` animation (`hero-route-animation.tsx`) exists with the full 10-landmark route, variable speed segments, trail drawing, landmark reveals, and `prefers-reduced-motion` handling. The responsive layout (split desktop, pinned-bg mobile) exists in `src/app/prototype/hero-combined/page.tsx`. The image generation pipeline in `scripts/generate-map-assets.ts` handles the Gemini API with `sharp` post-processing and can be extended directly.

The remaining work breaks into three tracks: (1) generate watercolor artwork assets for the full Vietnam map, 10 landmark vignettes, and motorbike icon using the existing Gemini pipeline, (2) skin the prototype with final artwork replacing the placeholder SVG outline and dot-motorbike, and (3) integrate the finished hero into the production homepage page (`src/app/[locale]/(site)/page.tsx`) replacing the static Sanity-driven hero section.

**Primary recommendation:** Extend `generate-map-assets.ts` for hero assets first, then skin `hero-route-animation.tsx` with the raster background + landmark vignettes, then swap into the production homepage. The prototype layout is production-ready modulo: hardcoded inline styles need Tailwind tokens, `teal-700` references need to be replaced with `emerald-bay` token, and i18n strings need extracting to `messages/{locale}.json`.

---

## Standard Stack

### Core (all already installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| gsap | 3.14.2 | Animation engine — timeline, MotionPath, trail | Only library with MotionPathPlugin for SVG path-following |
| @gsap/react | 2.1.2 | `useGSAP` hook — SSR-safe, auto-cleanup | Official React integration; handles strict mode double-invoke |
| @google/genai | 1.47.0 | Gemini image generation API | Already used in generate-map-assets.ts; same pipeline |
| sharp | 0.34.5 | Post-processing: resize, convert PNG→WebP, optimize | Already used in generate-map-assets.ts |
| next/image | (Next.js 16) | Rendering raster watercolor assets with LQIP, lazy load | Required for all static images in project |

### Supporting (already installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| framer-motion | 12.36.0 | Rest-of-site animations — do NOT use in hero | Hero is GSAP-only; Framer stays for fade-in/stagger elsewhere |
| @svg-maps/vietnam | 2.0.0 | Vietnam outline paths (provinces) | Used in placeholder; replaced by watercolor raster in final |
| next-intl | 4.8.3 | i18n for tagline/CTA text in hero | `useTranslations` in client hero component |

**No new dependencies required** — everything is already in `package.json`.

**Version verification (confirmed from package.json):**
- gsap: `^3.14.2` — confirmed installed
- @gsap/react: `^2.1.2` — confirmed installed
- @google/genai: `^1.47.0` — confirmed installed

---

## Architecture Patterns

### Recommended File Structure
```
src/components/hero/
├── hero-animation.tsx          # Production hero (rename from hero-route-animation.tsx)
│                               # Accepts watercolor assets as props
├── hero-route-animation.tsx    # Keep as prototype reference until hero-animation ships
└── hero-scroll-driven.tsx      # Reference only, not shipping

src/app/[locale]/(site)/
└── page.tsx                    # Replace <section> hero block with <HeroAnimation>

scripts/
├── generate-map-assets.ts      # Extend with HERO_ASSETS section
└── generate-hero-assets.ts     # OR separate script for hero assets (preferred for isolation)

public/images/hero/
├── vietnam-map.webp            # Full Vietnam watercolor map ~200KB target
├── motorbike.png               # Motorbike icon with transparency (PNG, not WebP — needs alpha)
└── landmarks/
    ├── sapa.webp
    ├── hagiang.webp
    ├── hanoi.webp
    ├── halong.webp
    ├── ninhbinh.webp
    ├── phongnha.webp
    ├── hue.webp
    ├── hoian.webp
    ├── hochiminh.webp
    └── mekong.webp
```

### Pattern 1: GSAP `useGSAP` Hook with MotionPathPlugin

**What:** Client component, registers plugins once at module level, uses `useGSAP` for SSR-safe lifecycle and auto-cleanup.

**When to use:** Any component using GSAP animations in Next.js App Router.

**Verified pattern (from existing prototype + GSAP docs):**
```typescript
// Source: src/components/hero/hero-route-animation.tsx (working prototype)
"use client"

import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { MotionPathPlugin } from "gsap/MotionPathPlugin"
import { useRef, useState } from "react"

// Register ONCE at module level (not inside component)
gsap.registerPlugin(MotionPathPlugin)

export function HeroAnimation({ className }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const routeRef = useRef<SVGPathElement>(null)
  const bikeRef = useRef<SVGGElement>(null)

  useGSAP(
    () => {
      const route = routeRef.current
      const bike = bikeRef.current
      if (!route || !bike) return

      // prefers-reduced-motion check
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      if (prefersReducedMotion) {
        // Show static state — all landmarks visible, bike at end
        return
      }

      const tl = gsap.timeline({ repeat: -1, repeatDelay: 1 })
      tl.to(bike, {
        motionPath: {
          path: route,
          align: route,
          alignOrigin: [0.5, 0.5],
          autoRotate: true,
        },
        duration: 30,
        ease: "none",
      })
    },
    { scope: containerRef },
  )

  return <div ref={containerRef} className={className}>...</div>
}
```

**Key facts (HIGH confidence — verified from working prototype):**
- `gsap.registerPlugin()` must be at module level, not inside the hook
- `{ scope: containerRef }` scopes GSAP selectors to the component's DOM subtree
- `useGSAP` is SSR-safe: falls back to `useEffect` when `window` is undefined
- The hook auto-reverts all animations on unmount — no manual cleanup needed
- `repeat: -1` creates infinite loop; `repeatDelay` adds pause between loops

### Pattern 2: Hybrid Raster + SVG Composition

**What:** Raster WebP as background layer (GSAP cannot animate it), SVG overlay for all animated elements (route path, motorbike, landmark markers). SVG `viewBox` must match the coordinate system the route path was hand-tuned against.

**The constraint:** The existing `ROUTE_PATH` in `hero-route-animation.tsx` uses `viewBox="10 -20 380 860"`. The full-Vietnam watercolor map asset must be generated at the same aspect ratio so landmark coordinates remain accurate.

```typescript
// Source: src/components/hero/hero-route-animation.tsx
// The SVG viewBox is 380 wide × 860 tall (approx 0.44:1 aspect ratio)
// Vietnam's geographic aspect ratio is roughly 1:3.5 (width:height)
// The route path landmarks were hand-tuned to this viewBox
<svg viewBox="10 -20 380 860" className="h-full w-full">
  {/* Layer 1: Watercolor map as <image> element or CSS background */}
  <image href="/images/hero/vietnam-map.webp" x="0" y="-20" width="380" height="860" />

  {/* Layer 2: Route trail */}
  <path ref={trailRef} d={ROUTE_PATH} fill="none" stroke="#c05a30" strokeWidth="3" />

  {/* Layer 3: Landmark vignettes positioned at their coordinates */}
  {LANDMARKS.map((lm) => (
    <image
      key={lm.name}
      href={`/images/hero/landmarks/${lm.id}.webp`}
      x={lm.x - 20}
      y={lm.y - 20}
      width="40"
      height="40"
      opacity={visibleLandmarks.has(i) ? 1 : 0}
    />
  ))}

  {/* Layer 4: Motorbike icon */}
  <image ref={bikeRef} href="/images/hero/motorbike.png" width="24" height="24" />
</svg>
```

**Alternative approach (CSS background instead of SVG `<image>`):**
Using the raster map as a CSS `background-image` on the container div with the SVG overlaid via absolute positioning is cleaner for responsive scaling — the SVG with `preserveAspectRatio="xMidYMid meet"` handles coordinate mapping automatically.

### Pattern 3: Gemini Image Generation for Hero Assets

**What:** Extend the existing `generate-map-assets.ts` pattern (or create a parallel `generate-hero-assets.ts`) to generate: (1) full Vietnam watercolor map, (2) 10 landmark vignettes, (3) motorbike icon.

**Verified pattern (from existing `generate-map-assets.ts`, HIGH confidence):**
```typescript
// Source: scripts/generate-map-assets.ts (existing, working)
import { GoogleGenAI } from "@google/genai"
import sharp from "sharp"

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY })
const STYLE_SUFFIX = "Hand-painted watercolor illustration... [existing style definition]"

async function generateImage(prompt: string, outputPath: string, targetWidth: number) {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-image-preview",
    contents: prompt,
    config: { responseModalities: ["TEXT", "IMAGE"] },
  })

  for (const part of response.candidates?.[0]?.content?.parts ?? []) {
    if (part.inlineData?.mimeType?.startsWith("image/")) {
      const buffer = Buffer.from(part.inlineData.data, "base64")
      // Post-process with sharp: resize, convert to WebP
      await sharp(buffer)
        .resize(targetWidth, null, { fit: "inside" })
        .webp({ quality: 85 })
        .toFile(outputPath)
    }
  }
}
```

**Key facts about the existing pipeline:**
- Uses `@google/genai` v1.47.0 (SDK updated from `@google/generative-ai`) — import path is `@google/genai`
- `STYLE_SUFFIX` in generate-map-assets.ts contains the complete watercolor style spec — MUST be reused verbatim for style consistency
- Model: `gemini-3.1-flash-image-preview` (confirmed working in existing script)
- `DELAY_MS = 1500` between API calls to avoid rate limiting — keep this
- Sharp pipeline: PNG (raw output) → resize → `.webp({ quality: 85 })` → save

**Hero-specific asset specs:**
| Asset | Dimensions | Format | Target size | Notes |
|-------|-----------|--------|-------------|-------|
| Vietnam map | ~760×1720px (2x of viewBox) | WebP | <200KB | Full country, all 10 stops subtly indicated |
| Landmark vignettes | 120×120px (3x display) | WebP | <15KB each | Circular-crop-ready; square composition |
| Motorbike icon | 96×96px | PNG | <10KB | Must have transparent background — WebP alpha is lossy, use PNG |

**Motorbike prompt strategy:** The existing `REGION_THUMBNAILS` prompts follow the "small watercolor vignette of X" format. For the motorbike: "A small iconic watercolor illustration of a Vietnamese motorbike (Honda Win or similar classic 110cc bike) seen from a three-quarter front-left angle, rendered in the travel journal style: loose ink linework for the frame and wheels, warm burnt sienna and raw umber washes for the body, tiny warm cream paper showing through. No rider. Transparent background. Square composition, centered subject with generous padding. [STYLE_SUFFIX without the paper texture reference since we need transparency]"

### Pattern 4: Production Homepage Integration

**What:** Replace the static photo hero in `page.tsx` with `<HeroAnimation>` component. The current hero is a server-rendered `<section>` that loads a Sanity hero image. The new hero is a client component.

**Integration approach:**
```typescript
// src/app/[locale]/(site)/page.tsx (server component)
import { Suspense } from "react"
import { HeroAnimation } from "@/components/hero/hero-animation"

// Hero section replaces:
// <section className="relative flex min-h-screen items-center justify-center px-4">
//   <Image src={...heroImage} ... />
//   ...
// </section>

// With:
<Suspense fallback={<HeroFallback />}>
  <HeroAnimation
    tagline={t("heroTagline")}
    ctaLabel={t("heroCtaLabel")}
    ctaHref="/tours"
  />
</Suspense>
```

**i18n keys to add to all 5 locale files:**
```json
// messages/en.json — home namespace additions
{
  "home": {
    "heroTagline": "Fall in love with Vietnam",   // 2-5 words per D-08
    "heroCtaLabel": "Explore tours",               // per D-09
    "heroSubLabel": "Cruises, tours, and experiences across Vietnam"
  }
}
```

The hero component itself is `"use client"` — it uses `useTranslations("home")` directly.

### Anti-Patterns to Avoid

- **Registering GSAP plugins inside the component or `useGSAP` hook** — must be at module top level; causes double-registration in strict mode
- **Using `useEffect` directly instead of `useGSAP`** — `useGSAP` handles strict mode double-invoke; `useEffect` does not auto-revert GSAP contexts
- **Generating motorbike icon as WebP** — WebP alpha channel is lossy in some browsers; use PNG for transparency-dependent assets
- **Hand-coding a new `generate-hero-assets.ts` from scratch** — reuse `STYLE_SUFFIX` and the existing API call pattern from `generate-map-assets.ts` verbatim for style consistency
- **Using `next/image` inside SVG** — SVG `<image>` elements cannot use `next/image`; use absolute path strings as `href`
- **Importing `Link` from next/link** — always use `@/i18n/navigation`
- **Using `teal-700`** — prototype uses raw Tailwind color; production must use `emerald-bay` token

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| SVG path-following animation | Custom requestAnimationFrame + path math | `gsap` MotionPathPlugin | GSAP handles autoRotate, autoRotateOrigin, path segment timing |
| Trail drawing effect | CSS stroke animation | GSAP `strokeDashoffset` tween | Synced to motorbike position with timeline; CSS can't sync |
| Viewport intersection detection | IntersectionObserver + useState | GSAP ScrollTrigger (if needed) or simple visibility | ScrollTrigger is now free post-Webflow acquisition |
| Image generation script | New Gemini SDK integration | Extend `scripts/generate-map-assets.ts` | Auth, rate limiting, sharp pipeline already built |
| Animation cleanup | Manual `tl.kill()` in useEffect cleanup | `useGSAP` auto-cleanup via `gsap.context()` | Prevents memory leaks and strict-mode double-invoke issues |

---

## Common Pitfalls

### Pitfall 1: SVG viewBox coordinate mismatch between artwork and route path
**What goes wrong:** The watercolor Vietnam map is generated at an aspect ratio that doesn't match the SVG viewBox (`10 -20 380 860`), causing landmark dots to float off their depicted locations on the artwork.
**Why it happens:** Gemini generates images at whatever aspect ratio produces the best composition; the SVG coordinate system was hand-tuned to the province outline, not to the raster art.
**How to avoid:** Generate the watercolor map at exactly the same aspect ratio as the SVG viewBox (380×880px or 2x at 760×1760px). Alternatively, generate the map at a standard ratio and re-tune a small number of landmark coordinates to match.
**Warning signs:** During integration, check each landmark dot against the corresponding artwork feature in the browser.

### Pitfall 2: GSAP timeline state leaking across React strict-mode double-mount
**What goes wrong:** In development, React 18 strict mode mounts → unmounts → remounts components. If GSAP animations aren't properly cleaned up, the second mount creates a second timeline running alongside the first.
**Why it happens:** Using `useEffect` instead of `useGSAP`, or creating timeline outside the hook scope.
**How to avoid:** Use `useGSAP({ scope: containerRef })` — it wraps in `gsap.context()` and auto-reverts on unmount. Do not use `useEffect` for GSAP.
**Warning signs:** Animation running at 2x speed in development; console warnings about duplicate animations.

### Pitfall 3: `window` not defined SSR error from GSAP plugins
**What goes wrong:** `MotionPathPlugin` or `matchMedia` called during SSR where `window` is undefined.
**Why it happens:** Even with `"use client"`, some module-level code runs during SSR in Next.js App Router RSC builds.
**How to avoid:** Register plugins at module level (safe — GSAP checks for `window` internally). Put `window.matchMedia()` calls inside `useGSAP` callback (client-only). The existing prototype already does this correctly.
**Warning signs:** Build error: `window is not defined`.

### Pitfall 4: Gemini API rate limiting during bulk asset generation
**What goes wrong:** Generating 12 assets (1 map + 10 landmarks + 1 motorbike) in rapid succession hits the free tier rate limit and some requests fail silently.
**Why it happens:** Free tier is ~500 req/day but rate-limited per minute.
**How to avoid:** Keep `DELAY_MS = 1500` between requests (already in existing script). Run with `--force` flag only for regeneration. Add retry logic or at minimum check if file exists before calling API (`--skip-existing` is default behavior).
**Warning signs:** Empty output files or API 429 errors in console.

### Pitfall 5: Hero component blocking LCP (Largest Contentful Paint)
**What goes wrong:** Hero animation requires JS to render; without a fallback the hero area is blank until JS hydrates, hurting LCP scores.
**Why it happens:** GSAP is client-only; the server renders nothing for the hero.
**How to avoid:** Render a static fallback `<img>` of the Vietnam watercolor map (the raster background asset) as an SSR-safe placeholder. GSAP then takes over on hydration. Use `next/image` with `priority` for the static fallback image.
**Warning signs:** PageSpeed Insights showing hero as LCP with very late render time.

### Pitfall 6: Mobile pinned background hero leaking into subsequent sections
**What goes wrong:** `position: fixed` on the mobile map background causes it to show through all subsequent page sections, not just the hero.
**Why it happens:** The prototype uses `fixed inset-0` on the background div. Without a solid-background element covering the map after the hero, it shows everywhere.
**How to avoid:** Ensure all sections below the hero have `background-color` set (not transparent). The existing prototype's `<div className="relative z-10 bg-[#f5f0e8]">` pattern handles this — carry it into production using `bg-background` token.
**Warning signs:** The watercolor map bleeding through the Featured Cruises section on mobile.

---

## Code Examples

### Landmark data structure for production
```typescript
// Source: src/components/hero/hero-route-animation.tsx (verified working)
const LANDMARKS = [
  { id: "sapa",      name: "Sapa",         x: 120, y: 55  },
  { id: "hagiang",   name: "Ha Giang",     x: 185, y: 25  },
  { id: "hanoi",     name: "Hanoi",        x: 210, y: 135 },
  { id: "halong",    name: "Ha Long Bay",  x: 290, y: 115 },
  { id: "ninhbinh",  name: "Ninh Binh",    x: 195, y: 175 },
  { id: "phongnha",  name: "Phong Nha",    x: 210, y: 310 },
  { id: "hue",       name: "Hue",          x: 250, y: 355 },
  { id: "hoian",     name: "Hoi An",       x: 280, y: 395 },
  { id: "hochiminh", name: "HCMC",         x: 235, y: 680 },
  { id: "mekong",    name: "Mekong Delta", x: 185, y: 730 },
] as const
// NOTE: add 'id' field to enable landmark vignette image paths
// e.g. `/images/hero/landmarks/${lm.id}.webp`
```

### prefers-reduced-motion handling (from prototype, confirmed working)
```typescript
// Source: src/components/hero/hero-route-animation.tsx
useGSAP(
  () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (prefersReducedMotion) {
      setVisibleLandmarks(new Set(LANDMARKS.map((_, i) => i)))
      const length = route.getTotalLength()
      trail.style.strokeDasharray = `${length}`
      trail.style.strokeDashoffset = "0"
      const endPoint = route.getPointAtLength(length)
      bike.setAttribute("transform", `translate(${endPoint.x}, ${endPoint.y})`)
      return
    }
    // ... animation continues ...
  },
  { scope: containerRef },
)
```

### Gemini image generation call (from existing script, confirmed API)
```typescript
// Source: scripts/generate-map-assets.ts (working production script)
const response = await ai.models.generateContent({
  model: "gemini-3.1-flash-image-preview",
  contents: prompt,
  config: { responseModalities: ["TEXT", "IMAGE"] },
})

for (const part of response.candidates?.[0]?.content?.parts ?? []) {
  if (part.inlineData?.mimeType?.startsWith("image/")) {
    const imageBuffer = Buffer.from(part.inlineData.data ?? "", "base64")
    // Convert to WebP for most assets; PNG for transparency-needed assets
    await sharp(imageBuffer).resize(800).webp({ quality: 85 }).toFile(outputPath)
  }
}
```

### Mobile pinned background pattern (from prototype)
```tsx
// Source: src/app/prototype/hero-combined/page.tsx
{/* MOBILE: Map as pinned background */}
<div className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center md:hidden">
  <HeroAnimation className="max-h-full max-w-full" showLabels={false} bgOpacity={0.5} />
</div>

{/* MOBILE: Scrollable content over pinned map */}
<div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 py-20 md:hidden">
  <h1 ...>{tagline}</h1>
  <Button asChild><Link href="/tours">{ctaLabel}</Link></Button>
</div>

{/* DESKTOP: Side-by-side */}
<div className="relative mx-auto hidden max-w-7xl px-8 py-12 md:block">
  <div className="w-[38%]"><HeroAnimation className="w-full" /></div>
  <div className="absolute top-[42%] right-8 left-[42%] flex flex-col gap-5">
    {/* tagline + CTA */}
  </div>
</div>

{/* Content below hero — MUST have background to cover pinned map on mobile */}
<div className="relative z-10 bg-background">
  {/* Featured Cruises, Why Choose Us, etc. */}
</div>
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@google/generative-ai` | `@google/genai` | 2025 | Import path changed; existing script already uses new SDK |
| GSAP paid Club membership for MotionPath | Free with standard GSAP 3.x | Post-Webflow acquisition (late 2024) | No license concern — MotionPathPlugin is fully free |
| SVG watercolor attempts | Hybrid raster + SVG overlay | Known limitation | SVG watercolor inflates to 500KB+; raster bg + SVG overlay is the right approach |

**Deprecated/outdated:**
- `@google/generative-ai`: superseded by `@google/genai` v1.x — project already uses new SDK
- `gsap/dist/gsap.min.js` direct imports: use named imports `from "gsap"` and `from "gsap/MotionPathPlugin"` instead

---

## Open Questions

1. **Tagline copy for all 5 locales**
   - What we know: English direction is "Fall in love with Vietnam" vibe, 2-5 words (D-08)
   - What's unclear: The actual translations for vi/zh/ko/ja — these need to be culturally appropriate, not machine-translated
   - Recommendation: Plan task should flag this for human review; provide machine translation placeholder and mark as `// TODO: human review` in locale files

2. **Landmark vignette rendering — inline SVG vs `<image>` tag**
   - What we know: SVG `<image>` href works but is not lazy-loaded; GSAP controls visibility via opacity
   - What's unclear: Whether all 10 landmark vignettes should be in the DOM from load (hidden via opacity) or conditionally rendered as GSAP reveals them
   - Recommendation: All in DOM from load with `opacity: 0` initial state; GSAP tweens opacity up. This avoids a DOM mutation during animation that could cause jank.

3. **Watercolor map generation quality**
   - What we know: Gemini generates consistent style when `STYLE_SUFFIX` is reused; existing region art proves the pipeline works
   - What's unclear: Whether `gemini-3.1-flash-image-preview` will generate a full-country Vietnam map at the narrow aspect ratio the viewBox needs, or whether it will crop/recompose undesirably
   - Recommendation: Generate at square first, test, then adjust prompts if needed. The route coordinates can be slightly re-tuned after seeing the artwork — this is a 1-2 hour iteration task.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| GOOGLE_API_KEY | Asset generation script | Must check `.env.local` | — | Cannot generate art without key |
| gsap | Hero animation | ✓ | ^3.14.2 in package.json | — |
| @gsap/react | `useGSAP` hook | ✓ | ^2.1.2 in package.json | — |
| @google/genai | Image generation | ✓ | ^1.47.0 in package.json | — |
| sharp | Image post-processing | ✓ | ^0.34.5 in package.json | — |
| pnpm tsx | Script runner | ✓ | v4.21.0 (in package.json) | — |

**Missing dependencies with no fallback:**
- `GOOGLE_API_KEY` env var: required for asset generation. Script already handles graceful error if missing. Must be set before running generation script.

**Missing dependencies with fallback:**
- None — all required packages are installed.

**Note on pnpm workspace/worktree:** The worktree at `.claude/worktrees/agent-ab2cc8ef/` may not have `node_modules` symlinked. Scripts should be run from the project root `/Users/eyal/Dev/getgo-travel/` or after `pnpm install`.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.x |
| Config file | `vitest.config.ts` |
| Quick run command | `pnpm vitest run --reporter=verbose` |
| Full suite command | `pnpm vitest run` |

### E2E Tests (Playwright)
| Property | Value |
|----------|-------|
| Framework | Playwright 1.58.2 |
| Quick run command | `pnpm exec playwright test tests/homepage.spec.ts` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DSGN-05 | Hero section renders on homepage | E2E smoke | `pnpm exec playwright test tests/homepage.spec.ts` | ✅ (homepage tests exist) |
| DSGN-05 | Hero has correct heading text | E2E | `pnpm exec playwright test tests/homepage.spec.ts` | ✅ |
| DSGN-05 | Animation canvas/SVG element present | E2E | `pnpm exec playwright test tests/homepage.spec.ts` | ❌ Wave 0 |
| DSGN-05 | CTA link points to /tours | E2E | `pnpm exec playwright test tests/homepage.spec.ts` | ❌ Wave 0 |
| DSGN-05 | prefers-reduced-motion: static state renders | manual-only | n/a | Manual |

### Sampling Rate
- **Per task commit:** `pnpm exec tsc --noEmit` (type check)
- **Per wave merge:** `pnpm vitest run && pnpm exec playwright test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/homepage.spec.ts` — add assertions: SVG/animation element present, CTA href="/tours", hero tagline text visible
- [ ] No new test files needed — existing homepage spec file covers the integration; extend it with 2-3 new assertions

---

## Project Constraints (from CLAUDE.md)

All directives from `CLAUDE.md` applicable to this phase:

| Constraint | Impact on Phase |
|-----------|----------------|
| Use `Link` from `@/i18n/navigation` | Hero CTA must use i18n Link, not next/link |
| Hero is `"use client"` — must use `useTranslations`, not `getTranslations` | CTA label + tagline via `useTranslations("home")` |
| No dark mode styles | Hero uses light background (`bg-[#f5f0e8]` → `bg-warm-sand` or similar) |
| Mobile-first, 44px touch targets | CTA button must meet minimum touch target |
| `biome check --write` (not `--unsafe`) | Pre-commit hook; no unsafe auto-fixes |
| `pnpm exec tsc --noEmit` before commit | Type check the hero component and updated page.tsx |
| "Ha Long" two words | Landmark label in hero — must be "Ha Long Bay" not "Halong Bay" |
| No `export const metadata` | page.tsx metadata already uses `export async function generateMetadata` — no change needed |
| Use `emerald-bay` token | Prototype uses raw `teal-700` — must be converted to design token in production |

---

## Sources

### Primary (HIGH confidence)
- `src/components/hero/hero-route-animation.tsx` — Working GSAP prototype with all 10 landmarks, variable speed, trail, prefers-reduced-motion. 317 lines, fully functional.
- `src/app/prototype/hero-combined/page.tsx` — Responsive layout prototype: split desktop, pinned-bg mobile.
- `scripts/generate-map-assets.ts` — Gemini generation pipeline with sharp post-processing, `STYLE_SUFFIX`, rate limiting, force/skip-existing flags.
- `package.json` (worktree) — gsap: `^3.14.2`, @gsap/react: `^2.1.2`, @google/genai: `^1.47.0` all confirmed installed.
- [GSAP React Docs](https://gsap.com/resources/React/) — `useGSAP` SSR safety, plugin registration, contextSafe patterns.
- [Gemini Image Generation API](https://ai.google.dev/gemini-api/docs/image-generation) — `generateContent()` with `responseModalities: ["IMAGE"]`, current model IDs.

### Secondary (MEDIUM confidence)
- GSAP community forums — Next.js App Router integration patterns, "use client" requirement
- Gemini API Node.js Medium post — Confirmed `@google/genai` v1.x import pattern

### Tertiary (LOW confidence — needs validation at execution time)
- Gemini model ID `gemini-3.1-flash-image-preview` — listed in existing script and confirmed in 2025 API docs; verify still active before running generation

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages verified installed, prototype confirmed working
- Architecture: HIGH — prototype is 90% of the production component; patterns are proven
- Artwork pipeline: HIGH — existing `generate-map-assets.ts` is the template; same API, same style
- Integration: HIGH — `page.tsx` structure is understood; clear swap point for existing static hero
- Pitfalls: HIGH — sourced from working prototype code and confirmed GSAP behavior

**Research date:** 2026-03-29
**Valid until:** 2026-04-29 (30 days; GSAP and Gemini API are stable)
