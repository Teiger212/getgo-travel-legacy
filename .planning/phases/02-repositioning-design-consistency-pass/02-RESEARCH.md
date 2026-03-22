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
| REPO-01 | Site copy, structured data (JSON-LD), Open Graph tags, and hreflang updated from "Ha Long Bay cruise agency" to "Vietnam travel agency" across all 5 locales | Complete string inventory documented below; all 5 locale files confirmed to contain Ha Long Bay identity strings |
| REPO-02 | CLAUDE.md and DESIGN.md updated to reflect broader Vietnam travel positioning | File locations confirmed; CLAUDE.md line 3 + DESIGN.md Users section identified as targets |
| DSGN-01 | Consistent spacing, visual hierarchy, and layout flow across all pages | Container pattern `max-w-7xl px-4 sm:px-6 lg:px-8` established; card spacing inconsistency found on homepage cards |
| DSGN-02 | Component quality (cards, buttons, forms) refined to launch-grade polish | shadcn/ui baseline solid; `pt-0 gap-0` + `mt-4` card pattern is an inconsistency; testimonial color uses raw `amber-50/50` vs `warm-sand` token |
| DSGN-03 | Mobile experience polished — responsive layouts, 44px touch targets, proper breakpoint behavior | Hamburger button confirmed at 36px (non-compliant); safe-area insets absent from codebase; mobile-nav touch targets compliant |
| DSGN-04 | Site logo added to header/navigation | Header line 69 has text-only logo; `next/image` swap pattern fully documented; two PNG files needed |
| DSGN-06 | Overall look and feel is cohesive and reflects editorial + organic aesthetic from DESIGN.md | `bg-neutral-900` stats section vs `midnight-karst` token inconsistency; no unintentional gradients found; animation approach is compliant |

</phase_requirements>

---

## Summary

Phase 2 is predominantly a content/copy/CSS phase — no new dependencies, no schema changes, no infrastructure work. The work falls into four plans: repositioning identity strings (Plan 2.1), visual consistency polish (Plan 2.2), mobile responsiveness audit (Plan 2.3), and logo placeholder (Plan 2.4).

The repositioning scope is well-bounded. The "Ha Long Bay cruise agency" framing appears in exactly 11 identity touchpoints: `structured-data.ts` (2 functions), `manifest.ts` (name + description), `CLAUDE.md` (line 3), `docs/DESIGN.md` (Users section), and specific keys in all 5 locale message files. Product-level copy — cruise page titles like "Ha Long Bay Cruises", tour descriptions mentioning Ha Long Bay as a destination, blog descriptions — stays unchanged per D-01.

The visual consistency pass works within the established Tailwind/shadcn/ui system. No new libraries. The container pattern (`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`) and section padding (`py-16 sm:py-24`) are already correctly used in most sections. Minor inconsistencies found: homepage cruise card uses `pt-0 gap-0` reset + manual `mt-4`, testimonial section uses `bg-amber-50/50` instead of the `warm-sand` token, and the stats section uses `bg-neutral-900` where `bg-midnight-karst` is available. The mobile audit has one confirmed non-compliance: the hamburger button uses `size="icon"` (36px < 44px). Safe-area insets are completely absent and need to be added.

**Primary recommendation:** Execute plans sequentially — 2.1 (repositioning) first because CLAUDE.md and DESIGN.md changes affect all subsequent decisions; then 2.2/2.3/2.4 independently.

---

## Project Constraints (from CLAUDE.md)

All directives below are mandatory. The planner must not recommend approaches that contradict these.

| Directive | Constraint |
|-----------|------------|
| Navigation imports | `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` — NEVER from `next/link` or `next/navigation` |
| Page locale setup | Every page component must call `setRequestLocale(locale)` before rendering |
| Metadata | `export async function generateMetadata()` — never `export const metadata` |
| Proxy file | Use `proxy.ts`, never `middleware.ts` |
| Dark mode | No dark mode styles — light mode only at launch |
| Content terminology | "Ha Long" (two words, capitalized), "travelers/guests" |
| Code style | Biome 2.4.8; 2-space indent; 100-char line width; double quotes; semicolons as needed; trailing commas |
| Import types | `import type` for type-only imports (Biome enforces) |

---

## Standard Stack

### Core (already installed — no new packages needed)

| Library | Version | Purpose | Notes |
|---------|---------|---------|-------|
| Next.js | 16.1.6 | App Router, `next/image` for logo | `next/image` used for logo per D-13 |
| Tailwind CSS | 4.x | All CSS/spacing work | Existing utility classes only — no new tokens |
| shadcn/ui | via Radix | Component polish | Button, Card, Badge are the primary targets |
| next-intl | 4.8.3 | 5-locale message updates | `getTranslations` / `useTranslations` |
| sharp | 0.34.5 | Can generate logo-placeholder.png if needed | Already installed for LQIP |

### No New Dependencies

This phase requires zero `npm install` calls. All work is:
- TypeScript edits to `structured-data.ts`, `manifest.ts`, page metadata functions
- JSON edits to all 5 `messages/*.json` files
- Tailwind class additions/corrections in page and component files
- PNG image assets at `/public/images/logo-placeholder.png` and `/public/images/logo-white.png`
- `next/image` component usage in existing `header.tsx` and `mobile-nav.tsx`

---

## Architecture Patterns

### Repositioning Pattern: Site-Level vs. Product-Level Copy

The distinction between "site identity" copy and "product" copy is the critical design decision for REPO-01.

**The reframe rule:** If the string describes what GetGo Travel *is*, update it. If it describes a *product they sell or a destination they serve*, leave it.

**Site identity strings (update these):**
- `src/lib/structured-data.ts` — `generateOrganizationJsonLd().description` and `generateWebSiteJsonLd().description`
- `src/app/manifest.ts` — `name` and `description`
- `messages/{locale}.json` — `metadata.homeTitle`, `metadata.homeDescription`, `metadata.aboutDescription`, `home.heroSubheadlineFallback`, `home.ctaTitle`, `home.testimonialsDescription`
- `CLAUDE.md` line 3 and `docs/DESIGN.md` Users section

**Product strings (leave unchanged):**
- `messages/en.json cruises.pageTitle` = "Ha Long Bay Cruises" — product category name
- `messages/en.json blog.pageDescription` — factually about Ha Long Bay content
- `messages/en.json contact.pageDescription` — "Have a question about Ha Long Bay cruises?" — product context
- `messages/en.json cruiseDetail.*` — cruise product content
- All `region_*` keys — destination names, not agency identity

### Complete Identity String Inventory (REPO-01)

All strings confirmed by source code audit:

| File | Key / Location | Current Value (en) | Action |
|------|----------------|--------------------|--------|
| `messages/{locale}.json` | `metadata.homeTitle` | "GetGo Travel \| Ha Long Bay Cruises — Verified & Trusted" | Update all 5 locales |
| `messages/{locale}.json` | `metadata.homeDescription` | "Find your perfect Ha Long Bay cruise with GetGo Travel..." | Update all 5 locales |
| `messages/{locale}.json` | `metadata.aboutDescription` | "...help travelers find the right Ha Long Bay experience..." | Update all 5 locales |
| `messages/{locale}.json` | `home.heroSubheadlineFallback` | "Discover Ha Long Bay with a cruise handpicked by locals..." | Update all 5 locales |
| `messages/{locale}.json` | `home.ctaTitle` | "Ready to Explore Ha Long Bay?" | Update all 5 locales |
| `messages/{locale}.json` | `home.testimonialsDescription` | "Real stories from real travelers who explored Ha Long Bay with us." | Update all 5 locales |
| `src/lib/structured-data.ts` | `generateOrganizationJsonLd().description` | "Trusted Ha Long Bay cruise booking agency..." | Update |
| `src/lib/structured-data.ts` | `generateWebSiteJsonLd().description` | "Find and book personally vetted Ha Long Bay cruises..." | Update |
| `src/app/manifest.ts` | `name` | "GetGo Travel - Ha Long Bay Cruises" | Update |
| `src/app/manifest.ts` | `description` | "Discover and book personally vetted Ha Long Bay cruises..." | Update |
| `CLAUDE.md` | Line 3 | "Ha Long Bay cruise travel agency website." | Update |
| `docs/DESIGN.md` | Users section | "researching and booking Ha Long Bay cruise experiences" | Update |

**Borderline (resolve by rule):** `metadata.blogDescription` currently reads "Honest travel stories...to help you get the most out of your Ha Long Bay experience." The blog content IS about Ha Long Bay — this describes product content, not agency identity. Leave unchanged.

### Logo Pattern: next/image with Two Variants

The header currently renders a `<Link>` with text "GetGo Travel" (line 62–70 of `header.tsx`). The replacement swaps text for `<Image>`:

```tsx
// In header.tsx
import Image from "next/image"  // next/image is not @/i18n/navigation, this is correct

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

The `isTransparent` boolean is already computed at header.tsx line 31 — use it to conditionally select the logo src. Key details:
- `width`/`height` are required by `next/image` for layout reservation; `h-9 w-auto` via Tailwind controls actual display size
- `priority` is correct — logo is above the fold on every page
- `alt="GetGo Travel"` satisfies Biome's `useAltText` requirement (error-level rule)
- `aria-label` on the `<Link>` satisfies D-14 accessibility requirement

For `mobile-nav.tsx`: always use the dark/colored logo (`/images/logo-placeholder.png`) — the Sheet component has a white background, no transparent state.

**PNG placeholder creation:** The existing `/public/images/` directory contains `cruise-placeholder.jpg` and `hero-fallback.jpg`. Add `logo-placeholder.png` (dark, colored version) and `logo-white.png` (white version for transparent header). Recommended dimensions: 280×72px at 2x (renders at 140×36px). Content: minimal — "GetGo Travel" text in brand font or a geometric placeholder.

### Container + Spacing Standard (DSGN-01, DSGN-07)

The established pattern — confirmed correct in most sections — is:

```
Container: mx-auto max-w-7xl px-4 sm:px-6 lg:px-8
Section vertical: py-16 sm:py-24
Section heading margin: mt-4 (subtitle under heading)
Grid gap: gap-8
Card inner padding: p-6 (CardHeader/CardContent defaults)
```

**Known inconsistency found on homepage (line 265):**
```tsx
// CURRENT — problematic: resets gap/padding then uses manual margin
<Card className="flex flex-col overflow-hidden pt-0 gap-0 h-full">
  ...
  <CardHeader className="mt-4">
```

This should be cleaned up to use consistent Card defaults or explicit gap on the Card. The `pt-0 gap-0` override plus the `mt-4` workaround creates fragile spacing.

**Token consistency issues found:**
- Testimonial section (homepage line 377): `bg-amber-50/50` — should use `bg-warm-sand` (token available in globals.css)
- Stats section (homepage line 402): `bg-neutral-900` — `bg-midnight-karst` token exists; verify color match before swapping

### Mobile Safe-Area Pattern (DSGN-11)

Safe-area insets are **entirely absent** from the current codebase. Required for sticky CTAs and bottom-fixed elements on modern iPhones (Dynamic Island, notch).

**Prerequisite check:** Verify `src/app/[locale]/layout.tsx` viewport meta includes `viewport-fit=cover`. Without it, `env(safe-area-inset-bottom)` evaluates to 0 on all devices.

```css
/* Tailwind 4 — use arbitrary value for one-off use */
pb-[env(safe-area-inset-bottom)]

/* Or add to globals.css for reuse */
.pb-safe {
  padding-bottom: env(safe-area-inset-bottom);
}
```

This pattern is only needed for sticky/fixed bottom elements (sticky CTAs on detail pages), not regular sections.

### Touch Target Standard (DSGN-10)

Minimum 44px effective height for interactive elements.

**Non-compliance found in codebase:**
- `header.tsx` line 119: `<Button variant="ghost" size="icon" ...>` — `size="icon"` = 36px (< 44px threshold)
- Fix: add `className="md:hidden size-11"` to override shadcn size to 44px

**Compliant elements (verified):**
- Mobile nav links: `py-3` on `text-base` = ~48px effective height
- CTA buttons: `size="lg"` = `h-11` (44px)
- Desktop nav links: `h-9` (36px) — acceptable because hidden on mobile via `hidden md:flex`

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Logo placeholder image | Custom canvas pipeline, SVG-to-PNG script | Static PNG files in `/public/images/` | One-time placeholder; complex generation is waste |
| Safe area insets | JS viewport detection | `env(safe-area-inset-bottom)` CSS variable | Browser-native, zero JS |
| Logo state switching | Extra JS state or CSS vars | Conditional `src` prop based on existing `isTransparent` | Pattern already in header |
| i18n string migrations | Script or migration tooling | Direct JSON file edits | 5 files, ~6 keys each — manual is faster |
| Class merging | Inline ternary chains | `cn()` utility from `@/lib/utils` | Standard codebase pattern; handles tailwind-merge |

---

## Common Pitfalls

### Pitfall 1: Over-Updating Ha Long Bay References
**What goes wrong:** Developer updates ALL "Ha Long Bay" mentions including product pages, cruise page titles, and content descriptions — which corrupts the product catalog identity.
**Why it happens:** The scope rule is nuanced — "Ha Long Bay" is a product, not a problem.
**How to avoid:** Apply the identity rule: "Does this string describe what GetGo Travel *is*? Or what it *sells*?" Only update the former. `cruises.pageTitle` = "Ha Long Bay Cruises" stays.
**Warning signs:** Any changed string in the `cruises.*`, `tours.*`, `cruiseDetail.*`, or `region_*` namespaces.

### Pitfall 2: Breaking the Existing structured-data.ts Test
**What goes wrong:** `src/lib/__tests__/structured-data.test.ts` asserts `@type`, `@context`, and `name`. The `description` field is NOT currently tested — it can change freely. But if a developer accidentally touches `name` or `@type`, tests break.
**Why it happens:** Inattentive editing of the ORGANIZATION constant.
**How to avoid:** Run `pnpm exec vitest run src/lib/__tests__/structured-data.test.ts` after editing `structured-data.ts`. Consider adding description assertions for the new Vietnam framing.
**Warning signs:** Test failures mentioning `@type` or `name` in structured-data tests.

### Pitfall 3: Logo next/image Requires Static Dimensions
**What goes wrong:** Developer wraps logo in `<Image>` without explicit `width`/`height` props and gets a build error or layout shift.
**Why it happens:** `next/image` requires explicit dimensions for non-fill mode images.
**How to avoid:** Always provide `width={140} height={36}` (or similar) and use `className="h-9 w-auto"` via Tailwind for display control. The `priority` prop prevents LCP penalty.
**Warning signs:** "Image with src ... missing 'width' and 'height'" build error.

### Pitfall 4: Locale Files Out of Sync
**What goes wrong:** Only `en.json` is updated; the other 4 locale files keep Ha Long Bay framing. Confirmed — all 5 locale files contain Ha Long Bay-framed `metadata.homeTitle`, `homeDescription`, `aboutDescription`.
**How to avoid:** Update all 5 locale files in the same commit. For machine-translated vi/zh/ko/ja: flag for human review in commit message.
**Warning signs:** `metadata.homeTitle` in vi/zh/ko/ja still contains locale-equivalent "Ha Long Bay" references.

### Pitfall 5: Using next/link Instead of @/i18n/navigation for Logo Link
**What goes wrong:** Developer imports `Link` from `next/link` for the logo anchor — CLAUDE.md explicitly forbids this.
**Why it happens:** It's the natural import to reach for.
**How to avoid:** `header.tsx` already correctly imports `Link` from `@/i18n/navigation` — preserve this when adding the Image.
**Warning signs:** `import { Link } from 'next/link'` or `import Link from 'next/link'` appearing in a diff.

### Pitfall 6: CSS Specificity with Tailwind 4 + shadcn/ui
**What goes wrong:** Adding Tailwind classes to shadcn/ui components doesn't override defaults due to specificity/injection order.
**Why it happens:** shadcn/ui uses Tailwind internally — class conflicts must be resolved at merge time.
**How to avoid:** Always use the `cn()` utility from `@/lib/utils` when adding custom classes to shadcn components. `tailwind-merge` inside `cn()` handles Tailwind conflicts.
**Warning signs:** Spacing or color overrides that appear in code but don't render.

### Pitfall 7: Missing viewport-fit=cover for Safe-Area Insets
**What goes wrong:** Adding `env(safe-area-inset-bottom)` CSS has no effect because `viewport-fit=cover` is absent from the HTML `<meta name="viewport">` tag.
**Why it happens:** The inset variables return 0 without this viewport setting.
**How to avoid:** Before implementing safe-area padding in Plan 2.3, verify `src/app/[locale]/layout.tsx` viewport meta includes `viewport-fit=cover`. If absent, add it first.
**Warning signs:** Safe-area padding renders as 0 on iPhone hardware; elements still obscured by home indicator bar.

---

## Code Examples

### Repositioning: structured-data.ts description update
```typescript
// Source: existing file at src/lib/structured-data.ts
// generateOrganizationJsonLd() — BEFORE:
description: "Trusted Ha Long Bay cruise booking agency. Personally vetted cruises, transparent pricing, and local expertise since 2023."

// AFTER (example — exact wording is Claude's discretion):
description: "Vietnam travel agency based in Hanoi. Curated Ha Long Bay cruises, guided tours, and travel experiences across Vietnam — personally vetted by a local team since 2023."

// generateWebSiteJsonLd() — BEFORE:
description: "Find and book personally vetted Ha Long Bay cruises with transparent pricing and local expertise."

// AFTER:
description: "Discover Vietnam with GetGo Travel — curated Ha Long Bay cruises, guided tours, and multi-destination experiences with transparent pricing and local expertise."
```

### Repositioning: manifest.ts name update
```typescript
// BEFORE:
name: "GetGo Travel - Ha Long Bay Cruises",
description: "Discover and book personally vetted Ha Long Bay cruises with transparent pricing and local expertise."

// AFTER:
name: "GetGo Travel - Vietnam Travel Agency",
description: "Discover Vietnam with GetGo Travel — curated cruises, guided tours, and travel experiences with transparent pricing."
```

### Logo: next/image in header.tsx
```tsx
// Replace lines 62–70 in src/components/layout/header.tsx
// Keep existing Link import from @/i18n/navigation
import Image from "next/image"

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
// In sticky CTA components on cruise/tour detail pages
<div className="sticky bottom-0 bg-white pb-[env(safe-area-inset-bottom)] pt-4 shadow-[0_-1px_0_0_theme(colors.neutral.200)]">
  <Button size="lg" className="w-full">Inquire Now</Button>
</div>
```

### Mobile: hamburger touch target fix
```tsx
// header.tsx line 119 — BEFORE:
<Button
  variant="ghost"
  size="icon"
  className={cn("md:hidden", ...)}
  ...
>

// AFTER: override size to meet 44px minimum
<Button
  variant="ghost"
  size="icon"
  className={cn(
    "md:hidden size-11",  // 44px override
    isTransparent ? "text-white hover:bg-white/10" : "text-foreground hover:bg-secondary",
  )}
  ...
>
```

### Spacing consistency standard
```tsx
// Every section should follow this pattern:
<section className="py-16 sm:py-24">
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    {/* content */}
  </div>
</section>
```

---

## Design Consistency Findings

Specific inconsistencies found by source code audit (homepage `page.tsx` and `about/page.tsx`):

| Location | Issue | Fix |
|----------|-------|-----|
| Homepage line 265 | `<Card className="flex flex-col overflow-hidden pt-0 gap-0 h-full">` then `<CardHeader className="mt-4">` | Remove `pt-0 gap-0` override; use card default or `gap-4` |
| Homepage line 377 | `<Card className="bg-amber-50/50 h-full">` | Use `bg-warm-sand` token for consistency with design system |
| Homepage line 402 | `<section className="bg-neutral-900 py-16 sm:py-24">` | Consider `bg-midnight-karst` — verify color match first (both are dark teal-ish) |
| All pages | Section padding — most sections correctly use `py-16 sm:py-24` | Audit detail pages (cruise/tour) for compliance |

Other pages (contact, blog, explore, cruise detail, tour detail) need visual audit during Plan 2.2 execution — they were not fully audited during research.

---

## State of the Art

| Area | Current State | Target State |
|------|---------------|-------------|
| Header logo | Text-only `<Link>` with color-conditional class | `next/image` in `<Link>` with two PNG variants |
| OG/metadata framing | Ha Long Bay cruise agency | Vietnam travel agency, Ha Long Bay as specialty |
| PWA manifest | "GetGo Travel - Ha Long Bay Cruises" | "GetGo Travel - Vietnam Travel Agency" |
| Safe-area insets | Not implemented | `env(safe-area-inset-bottom)` on sticky elements |
| Hamburger touch target | 36px (`size="icon"`) | 44px (`size-11` override) |
| Brand token consistency | Mix of semantic tokens + raw Tailwind colors | Semantic tokens throughout (`warm-sand`, `midnight-karst`) |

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
| REPO-01 | TravelAgency JSON-LD description no longer mentions "Ha Long Bay cruise booking agency" | unit | `pnpm exec vitest run src/lib/__tests__/structured-data.test.ts` | ✅ exists; needs new assertion |
| REPO-01 | WebSite JSON-LD description updated to Vietnam framing | unit | same | ✅ exists; needs new assertion |
| REPO-01 | Homepage meta description reflects Vietnam travel agency | E2E | `pnpm exec playwright test e2e/seo.spec.ts` | ✅ tests existence, not content |
| REPO-02 | CLAUDE.md line 3 updated | manual review | — | N/A |
| DSGN-03 | 375px viewport renders without overflow | E2E | `pnpm exec playwright test --project=chromium` with custom viewport | ❌ Wave 0 gap |
| DSGN-04 | Logo `<img>` element renders in header (not text "GetGo Travel") | E2E | Could add to `e2e/smoke.spec.ts` | ❌ Wave 0 gap |
| DSGN-04 | Logo `alt` text is "GetGo Travel" | E2E | Same | ❌ Wave 0 gap |

### Sampling Rate

- **Per task commit:** `pnpm exec vitest run` (< 5 seconds for 36 unit tests)
- **Per wave merge:** `pnpm build` (type check + static generation)
- **Phase gate:** Full Vitest suite + Playwright E2E green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/lib/__tests__/structured-data.test.ts` — add assertion that `generateOrganizationJsonLd().description` does NOT contain "Ha Long Bay cruise booking agency"
- [ ] Same file — add assertion that `generateWebSiteJsonLd().description` references "Vietnam" or does not contain "Ha Long Bay cruises"
- [ ] `e2e/smoke.spec.ts` — add logo render check: `expect(page.locator('header img[alt="GetGo Travel"]')).toBeVisible()` (Plan 2.4)
- [ ] Optional: Playwright mobile viewport test at 375px for homepage (Plan 2.3)

---

## Open Questions

1. **Translation quality for non-English locale updates**
   - What we know: All 5 locale files confirmed to contain Ha Long Bay-framed identity strings in zh/ko/ja/vi
   - What's unclear: Who verifies new machine-translated copy?
   - Recommendation: Claude writes translations as best-effort; flag for human review in commit message. Acceptable tradeoff for v1 launch.

2. **Logo placeholder dimensions and visual content**
   - What we know: Two PNGs needed; approximate display size 140×36px
   - What's unclear: Text-only vs. icon + text; exact proportions
   - Recommendation: A simple placeholder with "GetGo Travel" text baked in as PNG is more useful than a blank box — visually validates layout. An optional simple SVG icon (compass or boat) alongside is Claude's discretion per CONTEXT.md.

3. **`viewport-fit=cover` presence in layout.tsx**
   - What we know: Required for safe-area insets to function; not verified in codebase during research
   - Recommendation: Plan 2.3 first task should check `src/app/[locale]/layout.tsx` viewport meta and add `viewport-fit=cover` if absent.

4. **`bg-neutral-900` vs `bg-midnight-karst` on stats section**
   - What we know: Both exist; `midnight-karst` token = `oklch(0.34 0.06 176)` (dark teal), `neutral-900` = near-black grey
   - What's unclear: Whether the intended design calls for neutral dark or the teal dark background
   - Recommendation: Keep `bg-neutral-900` for the stats section unless DESIGN.md explicitly specifies the midnight-karst brand color there. These are visually distinct colors.

---

## Sources

### Primary (HIGH confidence)
- Direct source code audit: `src/lib/structured-data.ts`, `src/app/manifest.ts`, `messages/{en,vi,zh,ko,ja}.json`, `src/components/layout/header.tsx`, `src/components/layout/mobile-nav.tsx`, `src/app/[locale]/(site)/page.tsx`, `src/app/[locale]/(site)/about/page.tsx`
- `src/lib/__tests__/structured-data.test.ts` — confirmed existing test coverage and gaps
- `vitest.config.ts`, `e2e/smoke.spec.ts`, `e2e/seo.spec.ts` — confirmed test runner and E2E coverage
- `.planning/config.json` — confirmed `nyquist_validation: true`, `commit_docs: true`
- `CLAUDE.md` + `docs/DESIGN.md` — confirmed design constraints and conventions
- `src/app/globals.css` — confirmed brand token definitions (`warm-sand`, `midnight-karst`, `emerald-bay`)

### Secondary (MEDIUM confidence)
- Next.js 16 `next/image` — requires `width`/`height` for non-fill images; `priority` prop for above-fold
- Tailwind 4 `env(safe-area-inset-bottom)` arbitrary value syntax
- `viewport-fit=cover` requirement for safe-area CSS variables (standard iOS web behavior)

### Tertiary (LOW confidence)
- Translation quality of machine-generated vi/zh/ko/ja copy — not natively verified

---

## Metadata

**Confidence breakdown:**
- Repositioning scope: HIGH — complete string inventory from direct source audit
- Logo implementation: HIGH — next/image pattern well-established; header code fully read
- Visual consistency: MEDIUM — homepage and about page audited; contact/blog/explore/detail pages need visual runtime audit in Plan 2.2
- Mobile audit: MEDIUM — one confirmed non-compliance found in code; full viewport testing happens at runtime in Plan 2.3
- Translations: LOW — machine translation quality unverified

**Research date:** 2026-03-23
**Valid until:** 2026-04-23 (stable codebase, no fast-moving dependencies in scope)
