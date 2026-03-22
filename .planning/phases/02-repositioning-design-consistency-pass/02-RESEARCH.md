# Phase 2: Repositioning + Design Consistency Pass - Research

**Researched:** 2026-03-23
**Domain:** Content/copy updates, structured data, i18n, CSS polish, mobile responsiveness, image/logo
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**D-01:** Update site-level identity strings only — JSON-LD descriptions in `structured-data.ts`, OG descriptions in page `generateMetadata()`, `manifest.ts`, homepage hero tagline, about page intro copy. Product-level copy (cruise descriptions, tour descriptions) stays unchanged.

**D-02:** JSON-LD `TravelAgency` description changes from "Trusted Ha Long Bay cruise booking agency..." to Vietnam travel agency framing. Keep Ha Long Bay as a mentioned specialty, not the identity.

**D-03:** `manifest.ts` name changes from "GetGo Travel - Ha Long Bay Cruises" to broader Vietnam travel framing.

**D-04:** Update `CLAUDE.md` and `DESIGN.md` to reflect Vietnam travel agency positioning (REPO-02). The memory file `project_vietnam_positioning.md` already captures this decision.

**D-05:** All 5 locale message files must have updated site-level identity strings. Translate the new framing for vi, zh, ko, ja.

**D-06:** Systematic audit of all pages, homepage and listing pages (cruises, tours) prioritized as highest-traffic. Fix spacing inconsistencies, heading hierarchy issues, and layout regressions.

**D-07:** Standardize section padding and card spacing using existing Tailwind spacing scale — no custom design tokens. Ensure consistent use of `max-w-7xl`, `px-4 sm:px-6 lg:px-8` container pattern.

**D-08:** Refine button, badge, and form component styles. Ensure editorial + organic aesthetic from DESIGN.md is consistent — remove any unintentional gradients or decorative elements.

**D-09:** Audit all pages at 375px (iPhone SE), 390px (iPhone 14), and 428px (iPhone 14 Plus) viewports as specified in roadmap.

**D-10:** All interactive targets must meet 44px minimum (buttons, links, filter chips). Fix sticky CTA behavior on detail pages.

**D-11:** Ensure safe-area insets work for modern iPhone notches.

**D-12:** Logo is TBD — use a PNG placeholder image (not text). This establishes correct layout (image sizing, aspect ratio, spacing) so the real logo is a one-file swap later. Place placeholder at `/public/images/logo-placeholder.png` (and a white variant for transparent header).

**D-13:** Logo must work in both transparent (white version over hero) and solid (dark/colored version) header states. Use `next/image` for the logo element. Wire to home route via `Link` from `@/i18n/navigation` (already done).

**D-14:** Add appropriate `alt` text and `aria-label` for the nav landmark.

### Claude's Discretion

- Specific spacing values and section padding standardization
- Which heading hierarchy issues to fix and how
- Component refinement details (border radius, shadows, hover states)
- Mobile breakpoint fix specifics beyond the audited viewports
- How to refine the text logo styling (font weight, letter spacing, size)
- Whether to add a simple SVG icon alongside the text logo placeholder

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| REPO-01 | Site copy, structured data (JSON-LD), Open Graph tags, and hreflang updated from "Ha Long Bay cruise agency" to "Vietnam travel agency" across all 5 locales | Inventory of all Ha Long Bay identity strings documented below; all 5 locale files identified |
| REPO-02 | CLAUDE.md and DESIGN.md updated to reflect broader Vietnam travel positioning | File locations confirmed; sections to update identified |
| DSGN-01 | Consistent spacing, visual hierarchy, and layout flow across all pages | Container pattern and Tailwind spacing scale documented; pages to audit listed |
| DSGN-02 | Component quality (cards, buttons, forms) refined to launch-grade polish | shadcn/ui component inventory documented; refinement areas identified |
| DSGN-03 | Mobile experience polished — responsive layouts, 44px touch targets, proper breakpoint behavior | Viewport targets, CSS safe-area pattern, and touch-target approach documented |
| DSGN-04 | Site logo added to header/navigation | Header component analyzed; both transparent/solid states documented; next/image pattern confirmed |
| DSGN-06 | Overall look and feel is cohesive and reflects editorial + organic aesthetic from DESIGN.md | Anti-pattern list and design principles from DESIGN.md mapped to actionable checks |

</phase_requirements>

---

## Summary

Phase 2 is predominantly a content/copy/CSS phase — no new dependencies, no schema changes, no infrastructure work. The work falls into four plans: repositioning identity strings (Plan 2.1), visual consistency polish (Plan 2.2), mobile responsiveness audit (Plan 2.3), and logo placeholder (Plan 2.4).

The repositioning scope is well-bounded. The "Ha Long Bay cruise agency" framing appears in exactly 6 identity locations: `structured-data.ts` (2 functions), `manifest.ts` (name + description), and the `metadata` namespace of all 5 locale files (`homeTitle`, `homeDescription`, and supporting strings like `ctaTitle`, `heroSubheadlineFallback`, `testimonialsDescription`). Product-level copy — cruise page titles like "Ha Long Bay Cruises", tour descriptions mentioning Ha Long Bay as a destination, blog post content — stays unchanged per D-01.

The visual consistency pass works within the established Tailwind/shadcn/ui system. No new libraries. The container pattern (`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`) and spacing scale are already consistently used on most sections; the audit will find and fix regressions. Mobile audit targets three iPhone widths (375/390/428px). The existing test infrastructure (Vitest unit tests, Playwright E2E) covers structured-data functions and will need a test update when descriptions change.

**Primary recommendation:** Execute plans sequentially — 2.1 (repositioning) first because CLAUDE.md and DESIGN.md changes affect all subsequent decisions, then 2.2/2.3/2.4 independently.

---

## Standard Stack

### Core (already installed — no new packages needed)

| Library | Version | Purpose | Notes |
|---------|---------|---------|-------|
| Next.js | 16.1.6 | App Router, `next/image` for logo | `next/image` used for logo per D-13 |
| Tailwind CSS | 4.x | All CSS/spacing work | Existing utility classes only — no new tokens |
| shadcn/ui | via Radix | Component polish | Button, Card, Badge are the primary targets |
| next-intl | 4.8.3 | 5-locale message updates | `getTranslations` / `useTranslations` |
| sharp | 0.34.5 | Generate logo-placeholder.png | Already installed for LQIP |

### No New Dependencies

This phase requires zero `npm install` calls. All work is:
- TypeScript edits to `structured-data.ts`, `manifest.ts`, page metadata functions
- JSON edits to all 5 `messages/*.json` files
- Tailwind class additions/corrections in page and component files
- A PNG image asset at `/public/images/logo-placeholder.png`
- Next.js `Image` component usage in existing header/mobile-nav

---

## Architecture Patterns

### Repositioning Pattern: Site-Level vs. Product-Level Copy

The distinction between "site identity" copy and "product" copy is the critical design decision for REPO-01.

**Site identity strings (update these):**
- `src/lib/structured-data.ts` — `generateOrganizationJsonLd().description` and `generateWebSiteJsonLd().description`
- `src/app/manifest.ts` — `name` and `description`
- `messages/{locale}.json` — `metadata.homeTitle`, `metadata.homeDescription`, `home.heroSubheadlineFallback`, `home.ctaTitle`, `home.testimonialsDescription`
- `CLAUDE.md` and `docs/DESIGN.md` — repositioning narrative

**Product strings (leave unchanged):**
- `messages/en.json cruises.pageTitle` = "Ha Long Bay Cruises" — this is a product category name, not identity
- `messages/en.json blog.pageDescription` — mentions Ha Long Bay as the subject of the blog
- `messages/en.json contact.pageDescription` — "Have a question about Ha Long Bay cruises?" — product context
- Cruise detail page alt text, cruise descriptions — product content

**The reframe rule:** If the string describes what GetGo Travel *is*, update it. If it describes a *product they sell*, leave it.

### Current Ha Long Bay Identity Strings (complete inventory)

These are the specific strings that need updating across all 5 locale files:

| File | Key | Current Value (en) | Must Update |
|------|-----|--------------------|-------------|
| `messages/en.json` | `metadata.homeTitle` | "GetGo Travel \| Ha Long Bay Cruises — Verified & Trusted" | YES |
| `messages/en.json` | `metadata.homeDescription` | "Find your perfect Ha Long Bay cruise with GetGo Travel..." | YES |
| `messages/en.json` | `home.heroSubheadlineFallback` | "Discover Ha Long Bay with a cruise handpicked by locals..." | YES |
| `messages/en.json` | `home.ctaTitle` | "Ready to Explore Ha Long Bay?" | YES |
| `messages/en.json` | `home.testimonialsDescription` | "Real stories from real travelers who explored Ha Long Bay with us." | YES |
| `src/lib/structured-data.ts` | `generateOrganizationJsonLd().description` | "Trusted Ha Long Bay cruise booking agency..." | YES |
| `src/lib/structured-data.ts` | `generateWebSiteJsonLd().description` | "Find and book personally vetted Ha Long Bay cruises..." | YES |
| `src/app/manifest.ts` | `name` | "GetGo Travel - Ha Long Bay Cruises" | YES |
| `src/app/manifest.ts` | `description` | "Discover and book personally vetted Ha Long Bay cruises..." | YES |
| `CLAUDE.md` | Project description | "Ha Long Bay cruise travel agency website." | YES |
| `docs/DESIGN.md` | Users section | "Ha Long Bay cruise experiences" framing | YES |

Note: `metadata.aboutDescription`, `metadata.blogDescription`, `metadata.contactDescription` mention Ha Long Bay in context of specific pages/products — treat as borderline. `aboutDescription` ("help travelers find the right Ha Long Bay experience") should update since it's describing the company mission, not a product. `blogDescription` can stay since the blog is factually about Ha Long Bay content currently.

### Logo Pattern: next/image with Two Variants

The header currently renders a `<Link>` with text "GetGo Travel". The replacement swaps text for `<Image>`:

```tsx
// In header.tsx — transparent state (hero pages)
<Image
  src="/images/logo-white.png"
  alt="GetGo Travel"
  width={140}
  height={36}
  priority
  className="h-9 w-auto"
/>

// In header.tsx — solid state (interior pages + scrolled)
<Image
  src="/images/logo-placeholder.png"
  alt="GetGo Travel"
  width={140}
  height={36}
  priority
  className="h-9 w-auto"
/>
```

The `isTransparent` boolean already drives state in the header — use it to conditionally select the logo src. Dimensions: `h-9` (36px) is standard for header logos, `w-auto` maintains aspect ratio. Both image files are PNG — `sharp` can generate placeholders if needed during development.

The `<Link>` wrapper stays, now wrapping `<Image>` instead of text. The `aria-label` on the `<nav>` landmark (already at header level) satisfies D-14 — ensure the Link `href="/"` has accessible content via the `alt` on the image.

### Container + Spacing Standard (DSGN-01, DSGN-07)

The established pattern — already used correctly in most sections — is:

```
Container: mx-auto max-w-7xl px-4 sm:px-6 lg:px-8
Section vertical: py-16 sm:py-24
Section heading margin: mt-4 (subtitle under heading)
Grid gap: gap-8
Card inner padding: p-6 (CardHeader/CardContent defaults)
```

The visual audit should check each page section confirms to this pattern. Known deviation risk: detail pages (cruise/tour) which have more complex layouts.

### Mobile Safe-Area Pattern (DSGN-11)

For sticky CTAs on detail pages and bottom-fixed elements:

```css
/* Tailwind 4 approach — use padding-bottom safe area */
pb-[env(safe-area-inset-bottom)]
/* Or via CSS custom properties in globals.css */
```

Next.js 16 with modern iOS Safari requires `env(safe-area-inset-bottom)` on fixed/sticky bottom bars. This is not needed on standard page sections — only on sticky CTA components.

### Touch Target Pattern (DSGN-10)

Minimum 44px touch target. The existing shadcn/ui Button with `size="lg"` delivers `h-11` (44px). The issue is interactive elements that use custom sizing — filter chips, inline links, nav items.

```tsx
// Filter chips — ensure min-h-11 or py-2.5
<Badge className="min-h-11 cursor-pointer px-4 py-2.5" />

// Nav links — existing h-9 is 36px, below threshold for mobile
// On mobile, nav items in SheetContent should use py-3 (already done in mobile-nav.tsx)
```

The mobile-nav.tsx already uses `py-3` for nav items — that's 48px+ with text. The desktop nav uses `h-9` (36px) — acceptable because it's desktop-only (hidden md:flex).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Logo placeholder image | Custom SVG or canvas | Plain PNG generated with sharp or any tool | Placeholder just needs correct dimensions — content is irrelevant |
| Safe area insets | Custom JS to detect notch | `env(safe-area-inset-bottom)` CSS variable | Browser-native, no JS needed |
| Touch target enforcement | Custom min-size utilities | Existing Tailwind `min-h-11`, `py-3`, shadcn/ui `size="lg"` | Already in the design system |
| Translation of new copy | Machine translation without review | Provide English copy + notes; translation done by or verified with fluent speakers | Auto-translations of marketing copy create quality issues — flag for human review |
| Class merging for conditional logos | Inline ternary explosion | `cn()` utility already in `@/lib/utils` | Standard pattern for this codebase |

---

## Common Pitfalls

### Pitfall 1: Over-Updating Ha Long Bay References
**What goes wrong:** Developer updates ALL "Ha Long Bay" mentions including product pages, cruise page titles, and content descriptions — which breaks the actual product identity.
**Why it happens:** The scope rule is nuanced — "Ha Long Bay" is the product, not the problem.
**How to avoid:** Apply the identity rule: "Does this string describe what GetGo Travel *is*? Or what it *sells*?" Only update the former. The cruises page is titled "Ha Long Bay Cruises" — that stays.
**Warning signs:** If a changed string is in the `cruises.*`, `tours.*`, or `cruiseDetail.*` namespace, it's probably a product string.

### Pitfall 2: Breaking the Existing structured-data.ts Test
**What goes wrong:** The Vitest test at `src/lib/__tests__/structured-data.test.ts` asserts specific values — changing `description` fields won't break tests, but the test does assert `@type === "TravelAgency"` and `name === "GetGo Travel"`. If a developer accidentally changes the `name` or `@type`, tests will break.
**Why it happens:** Inattentive editing of the ORGANIZATION constant.
**How to avoid:** Run `pnpm exec vitest run src/lib/__tests__/structured-data.test.ts` after editing `structured-data.ts`. The `description` field is not tested — it can change freely.
**Warning signs:** Red test output mentioning structured-data tests.

### Pitfall 3: Logo next/image Requires Static Dimensions
**What goes wrong:** Developer wraps logo in `<Image>` without explicit `width`/`height` props and gets a build error or layout shift.
**Why it happens:** `next/image` requires explicit dimensions for non-fill images.
**How to avoid:** Always provide `width={140} height={36}` (or similar) and use `h-9 w-auto` via Tailwind to let CSS override while Next.js optimizes correctly. The `priority` prop prevents LCP penalty since the logo is above-fold.
**Warning signs:** "Image with src ... missing 'width' and 'height'" build error.

### Pitfall 4: Locale Files Out of Sync
**What goes wrong:** Only `en.json` is updated; the other 4 locale files keep Ha Long Bay framing in their `metadata.homeTitle` etc. Google sees inconsistent hreflang content.
**Why it happens:** It's easy to forget to update all 5 files.
**How to avoid:** Update all 5 locale files in the same commit. The non-English translations need new copy — provide English target and notes (the existing translations are professional quality, so machine-translating is a risk; flag for review if quality is uncertain).
**Warning signs:** `metadata.homeTitle` in vi/zh/ko/ja still contains "Ha Long Bay" references.

### Pitfall 5: Using next/link Instead of @/i18n/navigation for Logo Link
**What goes wrong:** Developer imports `Link` from `next/link` for the logo anchor.
**Why it happens:** It's a natural import to reach for.
**How to avoid:** All `<Link>` usage must import from `@/i18n/navigation`. CLAUDE.md explicitly forbids `next/link`. The header already correctly imports from `@/i18n/navigation`.
**Warning signs:** `import { Link } from 'next/link'` appearing in a diff.

### Pitfall 6: CSS Specificity with Tailwind 4 vs shadcn/ui
**What goes wrong:** Adding Tailwind classes to shadcn/ui components doesn't override the component's default styles due to specificity order.
**Why it happens:** shadcn/ui components use Tailwind internally — the order CSS is injected matters in Tailwind 4.
**How to avoid:** Always use the `cn()` utility to merge classes — it applies `tailwind-merge` which handles Tailwind class conflicts correctly. Never pass raw class strings to shadcn components without `cn()`.
**Warning signs:** Spacing or color overrides that visually don't apply.

---

## Code Examples

### Repositioning: structured-data.ts description update
```typescript
// Source: existing file at src/lib/structured-data.ts
// BEFORE:
description: "Trusted Ha Long Bay cruise booking agency. Personally vetted cruises, transparent pricing, and local expertise since 2023."

// AFTER (example — exact wording is Claude's discretion):
description: "Vietnam travel agency based in Hanoi. Curated cruises, tours, and travel experiences across Vietnam and Cambodia — personally vetted by a local team since 2023."
```

### Repositioning: manifest.ts name update
```typescript
// BEFORE:
name: "GetGo Travel - Ha Long Bay Cruises"

// AFTER:
name: "GetGo Travel - Vietnam Travel Agency"
```

### Logo: next/image in header.tsx
```tsx
// Source: Next.js Image docs + existing header.tsx pattern
import Image from "next/image"

// Inside the Link that currently has text "GetGo Travel":
<Link
  href="/"
  aria-label="GetGo Travel — home"
  className="flex items-center"
>
  <Image
    src={isTransparent ? "/images/logo-white.png" : "/images/logo-placeholder.png"}
    alt="GetGo Travel"
    width={140}
    height={36}
    priority
    className="h-9 w-auto"
  />
</Link>
```

### Mobile: safe-area insets for sticky CTAs
```tsx
// In sticky CTA components on detail pages
<div className="sticky bottom-0 bg-white pb-[env(safe-area-inset-bottom)] pt-4 shadow-up">
  <Button size="lg" className="w-full">Inquire Now</Button>
</div>
```

### Spacing consistency check pattern
```tsx
// Standard section wrapper — verify every section uses this:
<section className="py-16 sm:py-24">
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    {/* content */}
  </div>
</section>
```

---

## State of the Art

| Area | Current Approach | Status |
|------|-----------------|--------|
| Header logo | Text-only "GetGo Travel" span | Functional but not launch-grade; replacing with image |
| OG/metadata framing | Ha Long Bay cruise agency | Needs Vietnam travel agency update |
| PWA manifest | "GetGo Travel - Ha Long Bay Cruises" | Needs update |
| Safe-area insets | Not explicitly handled | Needs `env(safe-area-inset-bottom)` on sticky elements |
| Touch targets | Mixed — some elements at 36px | Needs audit and remediation |

---

## Environment Availability

Step 2.6: SKIPPED — This phase is entirely code/content/CSS changes. No external services, databases, or CLI tools beyond the standard `pnpm` toolchain are required. No new installs needed.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 4.x + jsdom |
| Config file | `vitest.config.ts` |
| Quick run command | `pnpm exec vitest run --reporter=verbose` |
| Full suite command | `pnpm exec vitest run` |
| E2E command | `pnpm exec playwright test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| REPO-01 | TravelAgency JSON-LD description no longer mentions "Ha Long Bay cruise agency" | unit | `pnpm exec vitest run src/lib/__tests__/structured-data.test.ts` | Needs new assertion added |
| REPO-01 | WebSite JSON-LD description updated | unit | same | Needs new assertion added |
| REPO-01 | Manifest name updated | manual/build | `pnpm build && curl /manifest.webmanifest` | N/A |
| REPO-02 | CLAUDE.md updated | manual review | — | N/A |
| DSGN-01 | Visual layout consistency | manual | Playwright screenshot + visual review | N/A |
| DSGN-02 | Component quality | manual | Playwright screenshot | N/A |
| DSGN-03 | 375px viewport renders without overflow | E2E | `pnpm exec playwright test --project=chromium` (custom viewport) | Needs new test |
| DSGN-04 | Logo renders in header (both states) | E2E | Playwright screenshot homepage | Could add to existing homepage test |
| DSGN-06 | No unintentional gradients or decoration | manual visual review | — | N/A |

### Sampling Rate

- **Per task commit:** `pnpm exec vitest run` (< 5 seconds for 36 unit tests)
- **Per wave merge:** `pnpm build` (type check + static generation)
- **Phase gate:** Full suite green + Playwright E2E passing before `/gsd:verify-work`

### Wave 0 Gaps

The existing `structured-data.test.ts` does NOT assert on the `description` field. Two assertions should be added when REPO-01 is implemented:

- [ ] Add to `src/lib/__tests__/structured-data.test.ts`: assert `generateOrganizationJsonLd().description` does NOT contain "Ha Long Bay cruise booking agency"
- [ ] Add to same file: assert `generateWebSiteJsonLd().description` does NOT contain "Ha Long Bay cruises"
- [ ] Optional: Playwright viewport test at 375px for key pages (Plan 2.3)

---

## Open Questions

1. **Translation quality for non-English locale updates**
   - What we know: All 5 locale files need updated `metadata.homeTitle`, `homeDescription`, `home.heroSubheadlineFallback`, `home.ctaTitle`, `home.testimonialsDescription`
   - What's unclear: The existing translations are professional quality — who verifies new copy? Claude can machine-translate but marketing copy quality matters.
   - Recommendation: Claude writes translations as best-effort; flag for human review in commit message. This is the right tradeoff given project stage.

2. **Logo placeholder dimensions and style**
   - What we know: PNG placeholder at `/public/images/logo-placeholder.png` and `/public/images/logo-white.png`
   - What's unclear: Should the placeholder be a minimal branded image (text "GetGo" in the brand font rendered to PNG) or a generic grey box?
   - Recommendation: A simple grey rounded-rect with "GetGo Travel" text baked in as PNG is more useful than a blank box — visually validates the layout. Claude's discretion per CONTEXT.md.

3. **`metadata.aboutDescription` — product or identity?**
   - Current value: "...help travelers find the right Ha Long Bay experience with honesty and care."
   - The "Ha Long Bay experience" here describes the agency's mission, not a product
   - Recommendation: Update it — it describes what GetGo Travel does, not what it sells.

---

## Sources

### Primary (HIGH confidence)
- Direct source code audit: `src/lib/structured-data.ts`, `src/app/manifest.ts`, `messages/*.json`, `src/components/layout/header.tsx`, `src/components/layout/mobile-nav.tsx`
- `src/lib/__tests__/structured-data.test.ts` — confirmed existing test coverage (and gaps)
- `vitest.config.ts` — confirmed test runner configuration
- `.planning/config.json` — confirmed `nyquist_validation: true`
- CLAUDE.md + docs/DESIGN.md — confirmed design constraints and conventions

### Secondary (MEDIUM confidence)
- Next.js 16 `next/image` docs pattern — image requires width/height for non-fill layout
- Tailwind 4 `env(safe-area-inset-bottom)` CSS variable — standard iOS notch handling

### Tertiary (LOW confidence)
- Translation quality assessment — based on reading existing locale files; no native speaker verification

---

## Metadata

**Confidence breakdown:**
- Repositioning scope: HIGH — complete inventory of all strings from source code audit
- Logo implementation: HIGH — next/image pattern is well-established, header code fully read
- Visual consistency: MEDIUM — what exists is clear; what needs fixing requires visual audit at runtime
- Mobile audit: MEDIUM — issues identified by reading code; actual viewport testing at runtime
- Translations: LOW — machine translation quality unverified

**Research date:** 2026-03-23
**Valid until:** 2026-04-23 (stable codebase, no fast-moving dependencies)
