# Hero Lab: WebGPU Hero Section Prototypes

## Context

The Lantern Route website needs a new hero section that prioritizes brand storytelling — making visitors *feel* Vietnam before they act. The current hero (parchment background + masked video + guided selector) works functionally but lacks the immersive, distinctive quality the brand deserves.

Rather than picking one direction and committing, we're building a **Hero Lab** — a standalone prototype page (`/hero-lab`) with multiple WebGPU-powered hero variations rendered at full viewport scale with real copy and the guided selector overlaid. This lets us evaluate each direction as an actual hero, not just eye candy, then promote the winner to production.

## Tech Stack for the Lab

- **Three.js + WebGPU renderer** via the `webgpu-threejs-tsl` skill (GPU shaders in JS, not GLSL)
- **React Three Fiber** (`@react-three/fiber`) v9+ — React bindings for Three.js (experimental WebGPU support via custom renderer)
- **@react-three/drei** — React-level helpers ONLY (Html overlay, useTexture). **Do NOT use GPU-specific drei helpers** (Environment, ContactShadows, etc.) — they assume WebGL internally.
- **@react-three/postprocessing** — bloom, color grading, vignette
- **Existing stack** — Framer Motion for UI transitions, Tailwind for layout, next-intl for copy
- **Tiered fallback:**
  - Tier 1: WebGPU (primary, ~85% of browsers)
  - Tier 2: WebGL2 via `WebGLRenderer` (swap one line in R3F, covers ~98% total)
  - Tier 3: Static image + CSS gradient (~2% remaining)

## Critical Technical Constraints

### SSR / Hydration
All scene components must be loaded via `next/dynamic` with `ssr: false`. The hero-lab page is `"use client"`. R3F hydration mismatches in Next.js App Router SSR are a known pain point — avoid by never server-rendering the canvas.

### CSP Headers
Current `next.config.ts` has strict CSP. WebGPU shaders compile from strings at runtime — Three.js WebGPU renderer likely needs `blob:` or `wasm-unsafe-eval` in `script-src`. **Add a relaxed CSP override for the `/hero-lab` route** using the existing per-route `source` pattern.

### Bundle Splitting
Three.js (~150KB) + R3F (~30KB) + drei (~50KB) + postprocessing (~40KB) = **~270KB gzip minimum**. This must be code-split via dynamic import so it does NOT count against the 4MB main bundle size-limit. Add a separate size-limit entry for the hero-lab chunk, or exclude it.

### WebGPU Detection
`navigator.gpu` existing is NOT enough — `requestAdapter()` can return `null` even when the API is present (software rendering disabled, GPU blocklisted). The `use-webgpu` hook must be async, call `requestAdapter()`, and handle null adapter → fall back to WebGL2.

### Resource Disposal
Three.js scenes must be explicitly disposed (geometries, materials, textures, render targets). R3F handles some cleanup on unmount, but post-processing passes and custom shaders do NOT auto-dispose. Each scene component needs a cleanup function on unmount.

### Accessibility
- `aria-hidden="true"` on the canvas element
- All meaningful content (h1, p, guided selector) in the HTML overlay, not in the canvas
- `prefers-reduced-motion` → show static snapshot, no animation
- Verify text contrast against animated background (test with paused mid-frame)

## Performance Budgets (per scene, desktop)

| Metric | Budget |
|---|---|
| Triangle count | < 100K |
| Draw calls | < 50 |
| Texture memory | < 64MB VRAM |
| JS bundle (3D stack) | < 300KB gzip, dynamically loaded |
| Frame time | < 16.6ms (60fps) |
| First meaningful paint | Canvas rendering within 1s of mount |

## The Four Variations

### 1. Lantern Nightscape — Shader difficulty: 2/5
**Emotion:** Wonder & warmth
- Procedural evening sky (gradient + noise-based clouds)
- Silk lanterns: instanced geometry + **DALL-E 3 lantern surface texture** for detail (silk fabric, glow patterns)
- Water surface: procedural reflection shader (screenUV + FBM noise distortion)
- **DALL-E 3**: Hoi An building silhouettes texture for background depth
- Time-of-day awareness: detect user's local time → golden hour / dusk / deep night via uniform color grading
- Camera slowly drifts (subtle dolly, ~0.1 units/sec)
- **Assessment:** Well-trodden territory. Dozens of Three.js particle + reflection examples exist.

### 2. Living Map — Shader difficulty: 2/5
**Emotion:** Adventure & discovery
- Vietnam terrain: **DALL-E 3 landscape reference → Sobel filter → heightmap + normal map** for realistic displacement
- Golden light traces a route between 4-5 key destinations (Ha Long, Hanoi, Hoi An, Ho Chi Minh, Mekong)
- Lanterns mark each destination: instanced geometry, pulse gently (oscSine on emissive intensity)
- Cloud/mist layer: GPU compute particles with noise-based density
- Bird's-eye camera with gentle rotation (~15° arc)
- Route animates on loop: light travels the path, each lantern ignites as it arrives
- **Assessment:** Straightforward. Displacement + animated uniforms along a spline.

### 3. Karst & Water — Shader difficulty: 3.5/5
**Emotion:** Awe & serenity
- Limestone karsts: procedural geometry + **DALL-E 3 rock normal map** for surface detail
- Water: procedural reflections + Gerstner wave displacement
- Volumetric fog: raymarched in TSL fragment shader + god ray post-processing
- Single lantern-lit boat: simple geometry + **DALL-E 3 boat detail texture**
- Dawn → morning light transition (slow color shift uniform over 30s)
- Most cinematic, most visually impactful, narrowest scope (Ha Long only)
- **Assessment:** Water reflections and god rays are well-documented. Volumetric fog raymarching in TSL has thin examples — expect research time.

### 4. Watercolor Reveal — Shader difficulty: 4.5/5
**Emotion:** Artistry & craft
- **DALL-E 3 watercolor wash textures** (3-4 progressive stages: ink outline → light wash → full color) as the base imagery
- Custom TSL shader pipeline: edge detection → animated mask reveals each watercolor stage
- Color palette grounded in brand tokens (emerald-bay, golden-hour, warm-sand)
- Lanterns are the brightest color spots — first things that "paint in"
- Once fully revealed, gentle parallax on mouse move
- Most unique, most brand-differentiated, hardest to get right
- **Assessment: Research-level** for the shader, but DALL-E 3 textures de-risk the visual quality. If the animated reveal shader isn't convincing, we can still ship with a simpler crossfade between the watercolor stages. Hard time-box: 1 session.

## Hero Lab Page Structure

**Route:** `src/app/[locale]/(site)/hero-lab/page.tsx` (`"use client"`)

```
/hero-lab
├── Full-viewport hero slot (one variation at a time)
│   ├── WebGPU/WebGL canvas (background, full bleed, aria-hidden)
│   ├── Real headline + subheadline overlay (from constants.ts brand config)
│   ├── Guided selector widget (existing component)
│   └── Quick links footer (existing)
├── Navigation bar (fixed bottom)
│   ├── [1] Nightscape  [2] Living Map  [3] Karst  [4] Watercolor
│   └── Arrow keys / swipe to switch
└── Debug panel (toggle with 'd' key)
    ├── FPS counter
    ├── GPU memory
    └── WebGPU/WebGL status
```

Each variation is a separate React component, dynamically imported:
- `src/components/hero-lab/nightscape-scene.tsx`
- `src/components/hero-lab/living-map-scene.tsx`
- `src/components/hero-lab/karst-scene.tsx`
- `src/components/hero-lab/watercolor-scene.tsx`
- `src/components/hero-lab/hero-lab-shell.tsx` (layout, nav, debug)
- `src/components/hero-lab/webgpu-fallback.tsx` (static fallback)
- `src/components/hero-lab/scene-wrapper.tsx` (canvas setup, resize, renderer selection, disposal, reduced-motion)

## Shared Infrastructure

- **`use-webgpu.ts`** — async hook: calls `requestAdapter()`, returns `{ tier: 'webgpu' | 'webgl2' | 'none', gpu: GPU | null }`
- **`use-time-of-day.ts`** — returns `'dawn' | 'morning' | 'afternoon' | 'golden' | 'dusk' | 'night'`
- **Scene wrapper** — handles canvas setup, renderer selection (WebGPU → WebGL2 → static), resize, disposal on unmount, reduced-motion detection
- **Shared post-processing** — bloom, color grading, vignette (reusable across scenes)

## Dependencies to Add

```
pnpm add three @react-three/fiber @react-three/drei @react-three/postprocessing
pnpm add -D @types/three
```

## Hybrid Approach: Procedural Shaders + DALL-E 3 Textures

**Shaders handle lighting, water, fog, particles. DALL-E 3 provides richness textures where procedural alone looks too "tech demo."**

- **Procedural** (no textures): sky gradients, water reflections, fog/god rays, particle systems, displacement terrain, color grading, bloom
- **DALL-E 3 textures**: lantern surface detail, karst rock normal maps, watercolor wash stages, Hoi An building silhouettes, boat detail
- **Pipeline**: `scripts/generate-hero-textures.ts` (OpenAI SDK, already in devDeps) → auto-resize via sharp → `public/images/hero-lab/`
- **Heightmaps/normal maps**: DALL-E 3 landscape reference → sharp Sobel filter in same script
- Budget: ~20-30 generations × $0.04 = **~$1 total**
- Textures are code-split with the scenes — zero impact on main bundle

## Build Order

### Phase 0: DALL-E 3 Asset Generation (automated, parallel with Phase 1)
Script: `scripts/generate-hero-textures.ts` — uses existing `openai` SDK to generate all textures in one run.
1. **Nightscape** — silk lantern surface textures (3-4 color variants), Hoi An building silhouettes panorama
2. **Living Map** — stylized Vietnam aerial landscape → post-process via `sharp` Sobel filter → heightmap + normal map
3. **Karst** — limestone rock normal map (tileable), wooden boat detail texture
4. **Watercolor** — Vietnam landscape in 3-4 progressive watercolor stages (ink outline → light wash → medium wash → full color)
5. Auto-resize all to 2048x2048 PNG via sharp, save to `public/images/hero-lab/`
6. ~20-30 DALL-E 3 generations at $0.04/img = **~$0.80-1.20 total**
7. Script is idempotent — skip assets that already exist on disk

### Phase 1: Scaffold (1 session)
1. Install deps (`three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`)
2. Add relaxed CSP header override for `/hero-lab` route in `next.config.ts`
3. Create `/hero-lab` page (`"use client"`) with shell + nav + debug panel
4. Create `use-webgpu` hook (async, `requestAdapter()`, tiered fallback)
5. Create scene-wrapper with renderer selection (WebGPU → WebGL2 → static) + disposal
6. Get one blank Three.js canvas rendering in the shell (verify both WebGPU and WebGL2 paths)
7. Overlay existing guided selector on the canvas
8. Set up dynamic imports (`next/dynamic`, `ssr: false`) for scene components
9. Configure size-limit exclusion for hero-lab chunk

### Phase 2: Nightscape (1 session)
1. Procedural sky gradient + noise clouds
2. Lantern instanced geometry + DALL-E 3 silk surface texture + GPU particle system
3. Hoi An silhouette backdrop (DALL-E 3 panorama texture on plane)
4. Procedural water plane (FBM noise reflection/distortion)
5. Bloom post-processing for lantern glow
6. Time-of-day color grading (uniform-driven)
7. Camera drift animation
8. Disposal cleanup on unmount

### Phase 3: Living Map (1 session)
1. Vietnam terrain mesh from DALL-E 3-derived heightmap + normal map (displacement shader)
2. Route path animation (golden light traveling a spline)
3. Lantern markers at destinations (instanced, pulsing)
4. Cloud/mist GPU compute particles
5. Camera orbit

### Phase 4: Karst & Water (1 session)
1. Procedural karst geometry + DALL-E 3 rock normal map for surface detail
2. Procedural water shader (Gerstner waves + reflections)
3. Raymarched fog + god ray post-processing
4. Boat on spline path (DALL-E 3 boat texture)
5. Dawn light transition (uniform color shift)

### Phase 5: Watercolor Reveal (1 session, hard time-boxed)
1. Load DALL-E 3 watercolor stage textures (ink → wash → full color)
2. Sobel edge detection → ink outline pass
3. Animated mask crossfading between watercolor stages
4. Brand palette color grading (emerald-bay, golden-hour, warm-sand)
5. Mouse parallax after reveal
6. **If animated shader not convincing → simpler crossfade between DALL-E 3 stages (still looks great)**

### Phase 6: Polish & Evaluate
1. Reduced-motion variants (static scene snapshots)
2. Accessibility audit (contrast, aria-hidden, semantic HTML)
3. Screenshot each variation for comparison outside browser
4. Pick winner or hybrid

## Verification

1. `pnpm exec tsc --noEmit` — type check
2. `pnpm dev` → navigate to `/hero-lab`
3. All 4 variations render without console errors
4. Debug panel shows stable 60fps on desktop
5. WebGL2 fallback works (test by blocking WebGPU in browser flags)
6. Static fallback renders on browsers without WebGPU or WebGL2
7. `prefers-reduced-motion` shows static image
8. Guided selector works identically to current homepage
9. Real brand copy renders correctly in all 5 locales
10. No memory leaks (mount/unmount scenes repeatedly, check heap)

## Out of Scope

- Replacing the production homepage hero (separate decision after evaluation)
- Remotion integration (evaluate after WebGPU results)
- Mobile-specific 3D optimizations (lab is desktop-first)
- Safari WebGPU quirks (use WebGL2 fallback for Safari until their WebGPU stabilizes)
