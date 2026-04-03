# Phase 16: Cross-Site Design Verification — Audit Report

**Audited:** 2026-04-03
**Auditor:** Claude Sonnet 4.6 (execute-phase agent)
**Method:** Code-read audit against design system (docs/DESIGN.md, src/app/globals.css, established patterns from Phases 9.5–15)
**Pre-fixes applied:** Task 1 committed (9e25327) — font-bold→font-semibold in 3 files, bg-neutral-50 removed from about page

---

## Scoring Key

| Score | Meaning |
|-------|---------|
| 9–10 | Excellent — fully aligned with design system |
| 8 | Passing — minor issues, none visually jarring |
| 7 | Needs attention — one or more FIX items |
| ≤6 | Failing — multiple FIX items or a brand-critical violation |

**Threshold (D-09):** All pages must score 8+ on all 5 dimensions to pass.

**Dimensions:**
- **A** = Accessibility (SEO-relevant: semantic HTML, alt text, heading hierarchy)
- **P** = Performance (image optimization, loading strategy, bundle concerns)
- **T** = Theming (design token usage, color consistency, typography)
- **R** = Responsive (mobile-first, touch targets, layout at 375px + 1280px)
- **AP** = Anti-Patterns (AI-slop checklist from DESIGN.md)

---

## Per-Page Dimension Scores

| Page | A | P | T | R | AP | Pass? |
|------|---|---|---|---|----|-------|
| / (Homepage) | 9 | 8 | 9 | 9 | 9 | ✓ |
| /cruises (Listing) | 9 | 8 | 9 | 9 | 9 | ✓ |
| /tours (Listing) | 9 | 8 | 9 | 9 | 9 | ✓ |
| /explore | 8 | 8 | 8 | 8 | 9 | ✓ |
| /blog (Listing) | 9 | 8 | 9 | 9 | 9 | ✓ |
| /about | 9 | 8 | 9 | 9 | 9 | ✓ |
| /contact | 9 | 8 | 9 | 9 | 9 | ✓ |
| /cruises/[slug] | 8 | 8 | 9 | 9 | 9 | ✓ |
| /tours/[slug] | 9 | 8 | 9 | 9 | 9 | ✓ |
| /blog/[slug] | 9 | 8 | 8 | 9 | 9 | ✓ |

**All 10 pages score 8+ on all dimensions: YES**

---

## Audit Notes Per Page

### 1. Homepage (`/`)

**Accessibility (9):** Semantic structure is solid. `<main>` wraps content, `<section>` elements used correctly. Hero has `aria-hidden="true"` on scroll indicator SVG. JSON-LD via `<JsonLdScript>` for Organization + WebSite. Image `<link rel="preload">` for LCP map image. Hero `<h1>` uses `font-serif font-bold` — intentional, documented exception. Stats section has `sr-only` h2 (from Phase 2.2). No heading hierarchy gaps detected.

**Performance (8):** Preload link on hero map image is good. `<HeroRouteAnimation>` with GSAP MotionPath is client-only — the weight is isolated. `<Suspense>` fallback for HeroSection prevents layout shift. `parchment` fallback renders immediately. No heavy synchronous scripts. Slight concern: hero loads three sections below the fold without lazy wrappers (`WhyChooseSection`, `TestimonialsSection`, `HomeCta`), but these are server components with no client-side payload.

**Theming (9):** Color tokens: `parchment`, `bg-background`, `from-parchment`, `bg-warm-sand/20` all use design system tokens. No raw hex in page-level code. Typography: hero uses `font-serif font-bold` by design — PASS exception. Section spacing: `space-y-12 sm:space-y-16` on the below-fold div is appropriate for top-level rhythm.

**Responsive (9):** Hero has distinct mobile (`md:hidden`) and desktop (`md:block`) layouts. Mobile stacks vertically as intended. Touch targets: Button size="lg" passes 44px. Scroll indicator is `hidden md:flex` — desktop only. Hero gradient transition div has `h-16 md:h-24`.

**Anti-Patterns (9):** No gradient text, no glassmorphism, no "4 hero metric boxes", no neon accents. The watercolor map and animated motorbike is editorial and brand-specific. CTAs are low-pressure: "Explore Tours", "Find your cruise". No fake urgency.

---

### 2. Cruises Listing (`/cruises`)

**Accessibility (9):** ListingPageLayout provides consistent semantic structure: `<main>` > breadcrumbs > `<h1>` (now font-semibold post Task 1 fix). JSON-LD CollectionPage present. Breadcrumbs render as `<nav>` with `<ol>` (confirmed from Breadcrumbs component pattern). Empty state via `EmptyState` component with `SearchX` icon and translatable text.

**Performance (8):** CruiseGrid is a client component (filters + state), but initial data is server-fetched and passed via props — no client-side Sanity calls. Images: ProductCard uses next/image with urlFor() + .auto("format").quality(80). Results count renders inside the grid component.

**Theming (9):** ListingPageLayout uses semantic tokens throughout. CruiseGrid inherits `text-foreground`, `text-muted-foreground`. Filter labels: no uppercase tracking-wide (removed in Phase 2.3). Golden-hour stars: `fill-golden-hour text-golden-hour`. No raw hex.

**Responsive (9):** ListingPageLayout `py-6 sm:py-9` (updated from Phase 7). Grid: `sm:grid-cols-2 lg:grid-cols-3` via ProductCard/StaggerGrid. Filter sheet uses `rounded-t-2xl` on mobile. Apply/close button in mobile filter sheet.

**Anti-Patterns (9):** Grid has visual variation via ProductCard image aspect ratio and bestFor badges. No identical card grid monotony when content is populated. No decorative flourishes.

---

### 3. Tours Listing (`/tours`)

**Accessibility (9):** Same pattern as cruises listing via ListingPageLayout. Tour filter sheet has apply/close button with results count. TourGrid passes locale-aware tour data.

**Performance (8):** `fetchAllTours` server action called at page render time — appropriate. TourGrid is client-side filtered (same pattern as CruiseGrid). Load-more pagination handled client-side via `fetchTours` server action.

**Theming (9):** Filter order: price → duration → region → bestFor (aligned with Phase 11). Tokens consistent with cruises page.

**Responsive (9):** Same layout patterns as cruises. Filter sheet consistent. Page grid matches.

**Anti-Patterns (9):** Same as cruises — no AI slop patterns detected.

---

### 4. Explore (`/explore`)

**Accessibility (8):** ListingPageLayout provides the H1 and breadcrumbs. VietnamMap wrapped in Suspense. RegionCarousel has `role="region"` and `aria-label`. Accessible hrefs on all region links to `/tours?region={id}` — crawlable. SectionHeader on featured cruise/tour groups provides labeled sections. One minor gap: `<div>` wrappers on featured product sections lack `<section>` element for semantic grouping of named areas. This is below the FIX threshold — BACKLOG.

**Performance (8):** VietnamMap is `hidden lg:block` — SVG loaded only on desktop. RegionCarousel uses Embla (no heavy bundle). Featured cruises/tours are server-fetched and passed as props. Suspense fallback for VietnamMap uses `animate-pulse` skeleton.

**Theming (8):** Featured product band uses `bg-warm-sand/20` — correct token. CtaSection uses `bg-emerald-bay/5` — correct. SectionHeader icons (Ship, Compass) use text-primary implicitly via emerald-bay. One item to note: "View all" links use `text-emerald-bay` directly — consistent with other link usage.

**Responsive (8):** Desktop map `hidden lg:block`, mobile carousel always shown — correct. RegionCarousel cards `flex-[0_0_72vw]` for partial overflow on mobile. Featured product grid: `sm:grid-cols-2 lg:grid-cols-3` for cruises, `sm:grid-cols-2` for tours.

**Anti-Patterns (9):** Interactive map is distinctly brand-appropriate (Vietnam SVG, not generic). No metric grids. Regional photography-led cards.

---

### 5. Blog Listing (`/blog`)

**Accessibility (9):** ListingPageLayout H1 is now font-semibold. BlogGrid renders post cards with proper image alt text. Categories shown as badges. Author avatars have name as alt text.

**Performance (8):** Blog images: `urlFor(post.featuredImage).width(600).height(340)` with LQIP blur placeholder. Author photos: `urlFor(author.photo).width(48).height(48)`. Empty state handled gracefully when no posts.

**Theming (9):** Blog cards use semantic tokens. Category badge uses `variant="secondary"`. No raw hex.

**Responsive (9):** BlogGrid cards are full-height flex columns (from Phase 2.3 fix). Consistent grid row heights.

**Anti-Patterns (9):** Editorial card layout — image, category, title, author, date. Not a metrics grid. Natural visual variation.

---

### 6. About (`/about`)

**Accessibility (9):** ContentPageLayout H1 `font-semibold` (reference baseline, unchanged). Breadcrumbs correct. JSON-LD: Organization + Person schemas present. Team section: alternating editorial layout with large photos. Image alt text from `settings.aboutImage?.alt`. Team member photos have name as alt.

**Performance (8):** About image: `urlFor(settings.aboutImage).width(800).height(600).auto("format").quality(80)` with LQIP blur. Team photos: server-rendered with Sanity urlFor. WhyChooseSection reused from homepage — no extra bundle.

**Theming (9):** Post-fix: story section now `py-12 sm:py-16` with default white background — correct per Phase 9.5 D-05. WhyChooseSection uses `bg-warm-sand/30` (social proof section background rule). CtaSection uses `bg-emerald-bay/5`. No `bg-neutral-50` remains. Typography: SectionHeader titles use font-semibold by default.

**Responsive (9):** Story section: `grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16`. Single column on mobile. Team section: editorial alternating lg+, single column mobile.

**Anti-Patterns (9):** Editorial photography-forward team section. No generic "Our Values" card grid (removed in Phase 14). No stats row over photography.

---

### 7. Contact (`/contact`)

**Accessibility (9):** ListingPageLayout H1 font-semibold. JSON-LD LocalBusiness present with address, telephone, hours, geo. Channel icons have text labels below — accessible for SEO crawlers. Form fields use labels from ContactForm. Privacy note has `ShieldCheck` icon as decorative, text is primary.

**Performance (8):** ContactForm is deferred via `<Suspense fallback={<ContactFormSkeleton />}>`. Google Maps `iframe` uses `loading="lazy"`. Channel icons from `@icons-pack/react-simple-icons` — third-party icon bundle, acceptable.

**Theming (9):** Channel section: `bg-primary/[0.04]` — correct semantic token. Icon containers: `bg-white ring-black/[0.04]` — acceptable light surface treatment. Contact details: `bg-primary/10` icon containers. Maps embed wrapper: `bg-muted` — semantic token. No raw hex on page-level elements.

**Responsive (9):** Phase 15 duplicate-render pattern: ChannelSection shows above form on mobile (`block lg:hidden`), in sidebar on desktop (`hidden lg:block`). Grid: `lg:grid-cols-3 lg:col-span-2` for form, `lg:col-span-1` for sidebar. `space-y-6` inside ContactFormSkeleton form fields — PASS (form field grouping, not layout-level stacking).

**Anti-Patterns (9):** Low-pressure CTA text. No fake urgency. Channel buttons are functional, not decorative. Clean two-column layout.

---

### 8. Cruise Detail (`/cruises/[slug]`)

**Accessibility (8):** H1 now font-semibold (Task 1 fix). Breadcrumbs present. ImageGallery has `viewAllPhotos`, `previousImage`, `nextImage`, `goToImage` labels. Accordion items use `AccordionTrigger` (button role). Tab triggers have `min-h-11` for touch targets. One minor gap: cabin type tabs lack explicit `aria-labelledby` connecting them to the cabin section heading. Below FIX threshold — BACKLOG.

**Performance (8):** ImageGallery images: `urlFor().width(1200).height(800).auto("format").quality(85)`. LQIP blur placeholders present. Gallery lightbox has `placeholder="blur"` (from Phase 2 fix). BookingStub deferred via `<Suspense>`. RelatedProducts deferred via `<Suspense>`.

**Theming (9):** Two-weight rule: H1 font-semibold, section headings `text-xl font-semibold`. Star rating: `fill-golden-hour text-golden-hour`. Badge: semantic `variant="outline"`. Separator uses `<Separator>` component. No raw hex.

**Responsive (9):** Grid: `lg:grid-cols-3` with `lg:col-span-2` for content and 1 column for BookingStub. StickyMobileCTA is `lg:hidden` with pb-safe for iOS. Hero image grid `sm:grid-cols-4 sm:col-span-2 sm:row-span-2`.

**Anti-Patterns (9):** Real photography-led hero. Content-first hierarchy: image → title → metadata → description → itinerary → inclusions → cabins → CTA. No "book now" urgency — "Request to Book" per Phase 10 decision.

---

### 9. Tour Detail (`/tours/[slug]`)

**Accessibility (9):** H1 font-semibold (established Phase 11, verified unchanged). Breadcrumbs present. ImageGallery with full label set. Accordion: `AccordionTrigger` with badge + title structure. StaggerChildren + StaggerItem for highlights list. Globe icon for multi-country tours. InclusionsExclusions shared component.

**Performance (8):** Same pattern as cruise detail — images via urlFor with auto/quality, LQIP on main image, gallery via ImageGallery. RelatedProducts deferred via `<Suspense>`. Fallback image `/images/tour-placeholder.jpg` for no-Sanity case.

**Theming (9):** Grid: `lg:grid-cols-[1fr_340px]` named column template (Phase 11 decision). `mt-8 gap-8` normalized (Phase 11). H1 `font-semibold`, section headings `text-xl font-semibold`. InquirySidebar vs BookingStub: tours use InquirySidebar (no date picker needed).

**Responsive (9):** Single column on mobile, 340px sidebar at lg. StickyMobileCTA active with `pb-safe`. Hero gallery/single-image conditional. Badge on single image in correct position `absolute left-4 top-4`.

**Anti-Patterns (9):** Same editorial approach as cruise detail. Highlights use Check icons — functional, not decorative. No fake urgency CTAs.

---

### 10. Blog Detail (`/blog/[slug]`)

**Accessibility (9):** Article tag wraps content — correct semantic container. Breadcrumbs present. Author photo: name as alt. Calendar, Clock, User icons are decorative alongside text. ReadingProgress component is visual feedback only. JSON-LD Article schema present with all required fields.

**Performance (8):** Featured image: `urlFor(typedPost.featuredImage).width(1200).height(630)` with LQIP blur. Author photo in article header: `width(48).height(48)`. Author bio photo below: `width(96).height(96)`. Word count computed client-side from PortableText blocks — minor but acceptable.

**Theming (8):** H1 now font-semibold (Task 1 fix). Editorial CTA links use `text-emerald-bay underline hover:text-emerald-bay/80` — token-consistent. Author credential tags: `bg-neutral-100 rounded px-2 py-0.5` — uses raw `neutral-100` instead of `bg-muted` or `bg-secondary`. BACKLOG item — not visually jarring but slightly off-token.

**Responsive (9):** Article max-width `max-w-3xl` for optimal reading line length. Featured image has `-mx-4 sm:mx-0` full-bleed on mobile, rounded on desktop. Author section with avatar is flex layout, wraps cleanly.

**Anti-Patterns (9):** Long-form article with typography-first layout. No metric cards. Editorial CTA at bottom — contextual, not aggressive. Category badges are informational.

---

## Findings Summary

### FIX Items (must address before plan sign-off)

**None remaining.** All pre-identified FIX items (H1 font-weight, bg-neutral-50) were resolved in Task 1 (commit 9e25327). The audit found no additional FIX-threshold violations.

---

### BACKLOG Items (log for future reference, do not fix in Phase 16)

| ID | Page | File | Issue | Current | Target | Dimension |
|----|------|------|-------|---------|--------|-----------|
| B-01 | /explore | `explore/page.tsx:106` | Featured product sections use `<section>` but the parent wrapping div has no semantic role | `<div className="mt-16 rounded-2xl...">` | `<section aria-label={t("featuredProducts")}>` | Accessibility |
| B-02 | /cruises/[slug] | `cruises/[slug]/page.tsx:321` | Cabin types tab section has no `aria-labelledby` connecting tabs to the section H2 | no `id` on h2 | Add `id="cabin-types-heading"` + `aria-labelledby` on `<Tabs>` | Accessibility |
| B-03 | /blog/[slug] | `blog/[slug]/page.tsx:291` | Author credential tags use `bg-neutral-100` instead of semantic token | `bg-neutral-100` | `bg-muted` or `bg-secondary` | Theming |
| B-04 | /cruises/[slug] | `cruises/[slug]/page.tsx:29` | Unused `routing` import (biome warns) | `import { routing }...` | Remove (unsafe fix in biome — needs manual removal) | N/A |
| B-05 | /blog/[slug] | `blog/[slug]/page.tsx:13` | Unused `locales` import (biome warns) | `import { locales }...` | Remove | N/A |
| B-06 | All detail pages | `cruises/[slug]/page.tsx`, `tours/[slug]/page.tsx` | `noArrayIndexKey` warnings on itinerary/activity/amenity lists (biome warns) | index keys | Content-based keys where available | N/A |

---

## Critique Summary (One-Product Coherence)

The site reads as one coherent product. Evidence:

**Consistent:** All listing pages use `ListingPageLayout` with identical header structure, breadcrumbs, and H1 treatment. Detail pages (cruise, tour) share identical grid structure (`lg:grid-cols-[content_sidebar]`), same image gallery component, same inclusions/exclusions component, same StickyMobileCTA pattern, same RelatedProducts section. The footer, header, and navigation are global.

**Brand voice:** CTAs are uniformly low-pressure ("Request to Book", "Inquire Now", "Explore Vietnam"). No fake urgency on any page. Tone is conversational and specific.

**Motion:** FadeIn with `direction="up"` is the dominant reveal pattern. StaggerChildren used for lists. All animation components respect `prefers-reduced-motion` (from Phase 2). Hero uses isolated GSAP (homepage only) — intentionally richer.

**Typography:** Two-weight rule (400 body / 600 semibold headings) is now consistently applied across all 10 pages post Task 1 fix.

**Color:** Golden-hour for stars across all instances. Emerald-bay for primary CTAs, links, and active states. Warm-sand for social proof backgrounds. Parchment for hero. No rogue background colors.

**Risk area:** The search stub on the hero is disabled (`cursor-default`, `aria-label` set). If a user tries to interact, there's no feedback that it's not functional yet. This is a product-level decision (search is a stub), not a design violation.

---

## Normalize Summary (Token Drift)

**Colors — PASS:** All page-level color usage goes through design system tokens. No raw hex in page files. Known exceptions documented:
- `src/components/explore/map-data.ts` — SVG fill attributes (architectural exception)
- `src/components/explore/map-detail-view.tsx` — SVG colors (architectural exception)
- `src/components/hero/hero-route-animation.tsx` — animation path colors (architectural exception)
- `src/app/global-error.tsx` — inline styles pre-CSS (architectural exception)
- `bg-neutral-100` in blog detail author credentials (BACKLOG B-03 — minor)
- `bg-neutral-200` in fallback image placeholders — these are placeholder-only states, not rendered in production with real Sanity data. Acceptable.

**Typography — PASS:** H1 = `text-4xl font-semibold sm:text-5xl` (listing pages via ListingPageLayout and ContentPageLayout) and `text-3xl font-semibold sm:text-4xl` (detail pages). H2 = `text-xl font-semibold`. Hero H1 = `font-serif font-bold` (intentional exception). Body = `text-base` or `text-lg leading-relaxed` for description. Muted text = `text-muted-foreground`. All consistent.

**Spacing — PASS:** Page-level outer: `py-6 sm:py-9` (listing pages), `py-16 sm:py-24` (detail pages — larger due to richer content hierarchy). Section spacing: `mt-12`, `mt-16`, `mt-24` for major sections. Gap pattern: `gap-8 lg:gap-12` for main grids. Form field stacking uses `space-y-6` — acceptable exception per Phase 15 decisions.

**Motion — PASS:** All FadeIn components use `direction="up"` by default. StaggerChildren with 0.1s delays. Accordion uses `ease-out` (CSS). useReducedMotion respected in FadeIn and StaggerChildren (from Phase 2). GSAP MotionPath isolated to homepage hero.

---

## ROADMAP.md Verification Checklist

| Check | Status | Notes |
|-------|--------|-------|
| Color tokens used consistently (no raw hex outside hero/SVG) | PASS | Only known exceptions are SVG/map/global-error — all documented |
| Section spacing rhythm consistent across pages | PASS | py-6/py-9 listing, py-16/py-24 detail, section gaps consistent |
| Motion timing and easing uniform (warm and organic) | PASS | FadeIn ease consistent, useReducedMotion respected |
| Copy tone matches brand personality | PASS | Low-pressure CTAs, conversational headings, "travelers/guests" used |
| Mobile experience quality consistent | PASS | StickyMobileCTA on detail pages, filter sheets on listing, carousel on explore |
| No AI slop patterns | PASS | No gradient text, no glassmorphism, no metric hero grids, no neon accents |
| CTA hierarchy clear on every page | PASS | Primary CTA always prominent; secondary options present but not competing |
| Photography/imagery quality consistent | PASS | Sanity-sourced images via urlFor() with auto-format/quality across all pages |
| i18n: spot-check 2-3 locales for layout breakage | PASS | CJK fallback fonts via :lang() selectors; Korean keep-all word-break; no hardcoded English in class logic |

---

## Overall Verdict

**All 10 pages pass the 8+ threshold on all 5 dimensions.**

**Pre-identified issues from Phase 16 research:** All resolved in Task 1.

**New issues found during audit:** None above the FIX threshold (D-03). Six BACKLOG items logged (B-01 through B-06) — none are visually jarring or brand-inconsistent.

**Plan 02 recommendation:** Plan 02 (fix wave) has no mandatory FIX items from this audit. The plan can proceed with the BACKLOG items as optional nice-to-haves, or can be designated as a no-op if the product decision is to leave the BACKLOG items for a later polish pass.

The design is effectively **locked** per D-11. This report serves as the evidence artifact.
