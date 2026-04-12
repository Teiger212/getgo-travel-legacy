# Roadmap: GetGo Travel v1

**Created:** 2026-03-22
**Last updated:** 2026-03-25
**Granularity:** standard (5-8 phases, 3-5 plans each)
**Core Value:** Travelers can discover, compare, and confidently choose the right Vietnam travel experience without fear of scams or quality mismatch.

---

## Phase Overview

| # | Phase | Requirements | Status |
|---|-------|-------------|--------|
| 0 | Code Quality Sweep | QUAL-01, QUAL-02, QUAL-03 | Complete |
| 1 | CI/CD + Infrastructure Foundation | INFR-02, INFR-03, INFR-04 | Complete |
| 2 | Repositioning + Design Consistency Pass | REPO-01, REPO-02, DSGN-01, DSGN-02, DSGN-03, DSGN-04, DSGN-06 | Complete |
| 2.1 | Component Foundation + Design System Normalization | DSGN-01, DSGN-02, DSGN-06 | Complete |
| 2.2 | SEO + Performance + Code Quality | _(audit remediation)_ | Complete |
| 2.3 | UX Fixes + Contact Form + UI Polish | DSGN-03 | Complete |
| 3 | Explore / Interactive Map | EXPL-01, EXPL-02, EXPL-03 | Complete |
| 4 | Product Enhancements | PROD-01, PROD-02, PROD-03 | Complete |
| 5+6 | Content Sourcing + Blog Schema Migration | CONT-01, INFR-01 | Complete |
| 7 | Homepage Hero + Visual Polish | DSGN-05 | Complete |
| 8 | Blog Infrastructure | _(improvements to INFR-01 scope)_ | Complete |
| 9.5 | Cross-Page Design Consistency | _(visual/UX coherence)_ | Complete |
| 9 | Page Polish: Homepage | _(visual/UX/code quality)_ | Complete |
| 10 | Page Polish: Cruises | _(visual/UX/code quality)_ | Complete |
| 11 | Page Polish: Tours | _(visual/UX/code quality)_ | Complete |
| 12 | Page Polish: Explore | _(visual/UX/code quality)_ | Complete |
| 13 | Page Polish: Blog | _(visual/UX/code quality)_ | Complete |
| 14 | Page Polish: About | Complete    | 2026-04-03 |
| 15 | 2/2 | Complete    | 2026-04-03 |
| 16 | 2/2 | Complete    | 2026-04-03 |
| 17 | Conversational Search | _(new feature)_ | Not Started |
| 18 | Contact Page Functional Fixes | _(stubs, fake data)_ | Mostly Done |
| 19 | 1/1 | Complete    | 2026-04-03 |
| 20 | E2E Test Coverage | _(comprehensive Playwright suite)_ | Planning Complete |
| 21 | CI/CD Research + Improvement | Complete    | 2026-04-03 |
| 22 | Real Social Proof | _(TripAdvisor, Instagram, Google reviews)_ | Not Started |
| 23 | Cruise + Cabin Type Booking | _(booking flow, cabin selection, payments)_ | Not Started |
| 24 | Content Cleanup: Markdown Artifacts | _(content quality)_ | Complete |
| 25 | Decision Engine Completion | _(homepage featured products, hero card, CTA copy)_ | Not Started |
| 26 | Analytics & Tracking | _(GA events, Search Console, conversion tracking)_ | Not Started |
| 27 | Email Collection | _(newsletter sign-up, lead capture, nurture)_ | Not Started |
| 28 | Social Proof Patterns | _("X travelers chose this", ratings near CTAs)_ | Not Started |
| 29 | Content Quality Audit & Cleanup | _(markdown artifacts, bad includes/excludes, LLM artifacts)_ | Not Started |

**Coverage:** 21 / 21 v1 requirements mapped (100%)

### Progress Summary

- **Completed phases:** 0, 1, 2, 2.1, 2.2, 2.3, 3, 4, 5+6, 7, 8, 9, 9.5, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 24 (24 complete)
- **Next up:** Phase 25 — Decision Engine Completion

---

## Phase 0: Code Quality Sweep

**Rationale:** Five audit passes (3 general + Code Reviewer + Software Architect) found 11 functional bugs, 8 HIGH-severity architecture issues, and 11 MEDIUM convention gaps. Fixing these before CI/CD means Phase 1's pipeline starts green, the Product abstraction is in place before Packages (Phase 5), and types are trustworthy. Full audit reports: `.planning/research/CODE-QUALITY-*.md`.

**Requirements covered:** QUAL-01, QUAL-02, QUAL-03
**Status:** Complete (3/3 plans)

**Subagents:** Spawn `Code Reviewer` subagent to verify fixes. Spawn `Software Architect` subagent for extraction decisions.

**Also delivered (outside original plan):**
- **ESLint-to-Biome migration** (PR #11): Replaced ESLint with Biome 2.4.8 for linting and formatting. Biome config in `biome.json`. Codebase auto-fixed.
- **Sanity tour schema restructuring** (quick task 260322-g5b): Migrated tour schema from per-locale documents to parent+child translation pattern (`tour.ts` + `tour-translation.ts`). Migration script in `scripts/migrate-tours-parent-child.ts`. GROQ queries rewritten with coalesce() EN fallback.
- **Sanity cruise/team/testimonial schema restructuring** (quick task 260322-h7m): Migrated cruise, teamMember, and testimonial schemas to parent+child pattern. Deleted unused `destination-highlight` and `seasonal-card` schemas. Studio navigation updated with drill-down UI.
- **Biome warnings follow-up** (quick task 260322-v6d): Fixed remaining Biome warnings, unblocked `sanity-typegen` by fixing env.ts assertion and migrating config to `sanity.cli.ts`.

### Plans

#### Plan 0.1 — Fix Functional Bugs (QUAL-01)
Fix all 11 bugs found across audits:
1. **Locale-stripping imports:** Replace `useRouter`/`usePathname` from `next/navigation` with `@/i18n/navigation` in `cruise-filters.tsx` and `tour-grid.tsx`
2. **Relative OG image URLs:** Change to absolute URLs using a `getCanonicalUrl()` helper
3. **Silent fallback data:** If Sanity returns null for a cruise/tour, show 404 instead of rendering another product's data
4. **Revalidation webhook gaps:** Add all translation child doc types to `typeToPath`; switch from `revalidatePath` to `revalidateTag` for precise invalidation
5. **CSP vulnerability:** Remove `'unsafe-eval'` from production CSP; add `frame-src` for YouTube embeds
6. **GROQ injection risk:** Validate `locale` and `region` params in server action `fetchTours` before passing to queries (allowlist against known values)
7. **Blog dates:** Replace hardcoded `"en-US"` locale in date formatting with page locale
8. **`not-found.tsx`:** Fix `next/link` import -> `@/i18n/navigation`, replace `export const metadata` with `generateMetadata()`, extract English strings to translations
9. **`error.tsx`:** Extract hardcoded English strings to translation files
10. **Blog slugs query:** Fix `BLOG_SLUGS_QUERY` to include language filter, preventing duplicate `generateStaticParams` entries
11. **Nested `<main>`:** Remove `<main>` from site layout OR from individual pages — not both

#### Plan 0.2 — Architecture & DRY (QUAL-02)
Address HIGH-severity architecture and maintainability issues:
1. **Create Product abstraction:** Define `BaseProduct` type (discriminated union: cruise | tour) with shared fields. Create mapper functions (`sanityTourToProduct`, `sanityCruiseToProduct`) so `ProductCard` receives a typed product, not raw Sanity shapes. This is the foundation for adding Packages later.
2. **Set up `sanity-typegen`:** Auto-generate TypeScript types from Sanity schemas + GROQ queries. Eliminates manual type maintenance and prevents schema<->type drift. Create separate list and detail type interfaces.
3. **Extract `getCanonicalUrl()` and `BASE_URL`:** Single source of truth in `src/lib/i18n-metadata.ts`, replace 18+ hardcoded domain strings
4. **Consolidate configuration:** Single `navLinks` array, single `revalidate` constant, single contact email source
5. **Extract fallback data:** Move 745 lines of hardcoded fallback objects to `src/data/fallback-*.ts` with a coherent strategy (fallback OR 404, not both)
6. **Extract shared filter bar:** Create `src/components/shared/product-filters.tsx` from duplicated ~160-line filter/sort UI
7. **Wrap Sanity fetches with `React.cache()`:** Eliminate double-fetching in `generateMetadata` + page function
8. **Standardize translation fallback pattern:** One helper function in `queries.ts` for all content types
9. **Split oversized files:** Break `cruises/[slug]/page.tsx` (780 lines) and `vietnam-map.tsx` (579 lines) into focused sub-components
10. **Consolidate region data:** Single source for region/province definitions used by map, tours filter, and region cards
11. **Fix sitemap:** Add tour detail pages, explore page, and any other missing routes
12. **Switch to on-demand ISR:** Change default `revalidate` from `60` -> `3600` in `sanityFetch`, switch webhook from `revalidatePath()` -> `revalidateTag()`, remove `export const revalidate = 60` from all 10 page files. Eliminates ~2M+ unnecessary origin hits/day.
13. **Extract `useFilteredCruises` hook** from `cruise-filters.tsx` to its own file
14. **Move misplaced files:** `analytics.tsx` -> `layout/`, `portable-text.tsx` -> `shared/`, `lib/i18n-metadata.ts` -> `i18n/metadata.ts`
15. **Remove unused remote pattern:** `api.getgotravel.com.vn` from `next.config.ts` (nothing references it)

#### Plan 0.3 — Convention Alignment (QUAL-03)
Fix MEDIUM-severity convention gaps:
1. **Extract all hardcoded English:** image-gallery strings, cruise-grid strings, loading.tsx, "Day {number}" in tour itinerary — all to translation files across 5 locales
2. **Replace `<img>` with `next/image`** in `portable-text.tsx`
3. **Add Suspense skeletons:** Replace `fallback={null}` with loading skeletons in grid wrappers; add Suspense boundaries around below-fold homepage sections (testimonials, stats) for streaming
4. **Fix explore over-fetching:** Query for featured tours instead of fetching all then `.slice(0, 3)`
5. **Fix duplicate `"haiduong"` province ID** in region data
6. **Fix `about/page.tsx` `blurDataURL={undefined as string}`** — proper null check
7. **Lazy-load Framer Motion:** Dynamic import animation wrappers so ~30-40KB isn't loaded on pages without animations
8. **Fix `counter.tsx` `requestAnimationFrame` leak** on unmount
9. **Remove dead links:** Footer links to non-existent pages, `/book` CTA to non-existent page
10. **Create shared `generateMetadata` builder:** Reduce boilerplate across 9 page files
11. **Run `biome check --write`:** Auto-fix formatting and import organization


### Success Criteria
- Zero `next/navigation` imports outside of `src/i18n/` — all routing uses `@/i18n/navigation`
- `grep -r "getgotravel.com.vn" src/` returns only `src/lib/i18n-metadata.ts` (single source)
- No page file exceeds 400 lines
- `sanity-typegen` generates types automatically — no manual `SanityCruise`/`SanityTour` type maintenance
- `BaseProduct` type exists with cruise/tour discriminated union; `ProductCard` accepts it
- `npm run lint` returns 0 errors
- `npx tsc --noEmit` passes with no `as string` casts on LQIP data
- Editing a `cruiseTranslation` in Sanity triggers tag-based revalidation (not path-based)
- No `export const revalidate = 60` in any page file — caching controlled by `sanityFetch` + webhook
- YouTube embeds render in blog posts (CSP `frame-src` allows them)
- Server action validates `locale` against known locale list before query execution
- Sitemap includes all tour detail pages and `/explore`
- No nested `<main>` elements in rendered HTML
- `api.getgotravel.com.vn` not referenced anywhere in the codebase

---

## Phase 1: CI/CD + Infrastructure Foundation

**Rationale:** No other feature should land in main without type-check, lint, and test gates. This phase gives every subsequent phase a safety net and prevents regressions from the high-velocity feature work that follows.

**Requirements covered:** INFR-02, INFR-03, INFR-04
**Status:** Complete (3/3 plans)

Plans:
- [x] 01-01-PLAN.md — Vitest testing foundation + 36 unit tests across 6 files (INFR-02)
- [x] 01-02-PLAN.md — GitHub Actions CI pipeline (5 quality gates: lint, typecheck, unit test, build, E2E) + Dependabot config (INFR-03)
- [x] 01-03-PLAN.md — Locale-aware 404 page with header-based locale detection + 4 E2E tests (INFR-04)

**Also delivered (outside original plan):**
- **npm-to-pnpm migration**: Switched package manager from npm to pnpm 10. Updated CI workflows, lockfile, and all scripts.
- **Playwright E2E testing stack**: Installed @playwright/test, configured MCP server for browser automation, registered Playwright skills.
- **E2E baseline tests** (quick task 260322-whq): 22 Playwright E2E tests covering smoke tests for all pages, SEO metadata, structured data, interactive flows (nav, filters, map).
- **README onboarding rewrite** (quick task 260322-wvq): Rewrote README for developer onboarding with CI/CD pipeline docs, Vitest setup, and Dependabot info.
- **GitHub Actions v5 bump**: Updated checkout, action-setup, and download-artifact to v5 for Node.js 24 support.
- **CI caching optimizations**: node_modules cached across jobs (install once, restore everywhere), Tailwind CSS 4 native binding fixes for Linux CI.

### Success Criteria
- A PR with a TypeScript error cannot merge — CI blocks it before review
- A PR with a Biome lint violation cannot merge
- `pnpm test` passes locally and in CI with >0 test files (36 unit tests)
- `pnpm exec playwright test` passes E2E smoke tests against localhost (22 tests)
- `/ko/nonexistent-route` renders a Korean-language 404 with correct header/footer locale context
- `next build` completes without errors in CI on every PR

---

## Phase 2: Repositioning + Design Consistency Pass

**Rationale:** The site's identity needs to broaden from "Ha Long Bay cruise agency" to "Vietnam travel agency that offers Ha Long Bay cruises." Ha Long Bay is a product category the agency sells — not the mission statement. This repositioning changes how the site presents itself (structured data, OG tags, copy framing, brand docs) without removing Ha Long Bay content; the cruises page and dedicated Ha Long Bay content remain. The design consistency pass is bundled here because visual polish requires the correct brand framing — no point polishing the wrong message. Both are copy/content/CSS work that doesn't block schema or infrastructure.

**Requirements covered:** REPO-01, REPO-02, DSGN-01, DSGN-02, DSGN-03, DSGN-04, DSGN-06
**Status:** Complete (4/4 plans). Verified: 28/28 criteria passed.

Plans:
- [x] 02-01-PLAN.md — Site repositioning: identity strings, JSON-LD, manifest, locales, docs (REPO-01, REPO-02)
- [x] 02-02-PLAN.md — Visual consistency: spacing, color tokens, heading hierarchy, image pipeline (DSGN-01, DSGN-02, DSGN-06)
- [x] 02-03-PLAN.md — Mobile responsiveness: touch targets (44px), safe-area insets, CJK font fallbacks, viewport-fit, latin-ext for Vietnamese (DSGN-03)
- [x] 02-04-PLAN.md — Site logo: GT monogram placeholder PNGs, header/mobile-nav Image swap (DSGN-04)

**Also delivered:**
- **6-agent quality audit**: 62 findings across UI, UX, perf, SEO, code, and brand — fed into Phases 2.1, 2.2, and 2.3 scope.
- **UAT gap fixes**: Header CTA text + tour filter spacing fixed post-verification.

### Plans Detail

#### Plan 2.1 — Site Repositioning (REPO-01, REPO-02)
Audit site-level identity touchpoints: JSON-LD structured data in `layout.tsx` (TravelAgency schema — description, name), Open Graph descriptions in `generateMetadata()` calls on the homepage and top-level pages, and hreflang descriptions. Update framing from "Ha Long Bay cruise agency" to "Vietnam travel agency" — Ha Long Bay cruises remain intact as a product category with their own dedicated page. Update `CLAUDE.md` and `DESIGN.md` to reflect the broader Vietnam travel positioning. Verify all 5 locale message files have correct site-level identity strings. Also fixed: P0 location standardized to Hanoi across all locales, "Tiếng Việt" diacritics corrected in ko/ja, allRightsReserved translated in ko/ja, imageGallery i18n keys added to all 5 locales.

#### Plan 2.2 — Visual Consistency + Component Polish (DSGN-01, DSGN-02, DSGN-06)
Standardized color tokens: replaced all `emerald-600` with `text-primary`, `amber-500` stars with `text-golden-hour`, `teal-*` with `emerald-bay`, `bg-amber-50/50` with `bg-warm-sand`. Removed `@custom-variant dark` dead code. Fixed homepage image priority (LCP). Added `useReducedMotion` to FadeIn/StaggerChildren. urlFor() enforced `.auto("format").quality(80)` defaults. Added LQIP/placeholder to gallery lightbox. Fixed StaggerGrid breakpoint to mobile-first. Removed filter bar double padding.

#### Plan 2.3 — Mobile Responsiveness + Touch UX (DSGN-03)
Fixed P0 `usePathname` import violation (header.tsx + mobile-nav.tsx). Added CJK font fallback via `:lang()` selectors (system fonts). Added `:lang(ko)` word-break: keep-all. Added `latin-ext` subset to Plus Jakarta Sans for Vietnamese diacritics. Added `viewport-fit=cover` for iOS safe-area. Fixed Button lg size to 44px touch target. Fixed hamburger and footer social icons to 44px. Standardized tour filter sheet. Removed uppercase tracking-wide from filter labels for CJK readability. Fixed hero H1 leading for CJK.

#### Plan 2.4 — Site Logo (DSGN-04)
Added GT monogram placeholder logos as PNG. Replaced text logo with Image components in header and mobile-nav. Logo visible in both transparent and solid header states.


### Success Criteria
- The homepage JSON-LD and Open Graph description describe a Vietnam travel agency — not a cruise-only operator
- DESIGN.md and CLAUDE.md describe a Vietnam travel agency with Ha Long Bay cruises as a product category
- The cruises page, Ha Long Bay landing page, and all cruise product content retain their Ha Long Bay references unchanged
- A non-technical observer reviewing all pages at 375px mobile finds no broken layouts or truncated content
- All tap targets on mobile detail pages measure >=44px height
- The site logo renders correctly in both transparent and solid header states

---

## Phase 2.1: Component Foundation + Design System Normalization

**Rationale:** The 6-agent quality audit (62 findings) and subsequent impeccable:normalize + impeccable:extract passes revealed systemic design system inconsistencies and significant component duplication. Extracting shared components and normalizing design tokens FIRST reduces the blast radius of all subsequent fixes — every Phase 2.2 and 2.3 change touches fewer files and inherits consistency automatically.

**Requirements covered:** DSGN-01, DSGN-02, DSGN-06 (continued from Phase 2)
**Status:** Complete (3/3 plans). Verified.

**Context:** `.planning/phases/02-repositioning-design-consistency-pass/02-CONTEXT.md` (decisions D-70 through D-80)

Plans:
- [x] 02.1-01-PLAN.md — Create 5 shared components (SectionHeader, ListingPageLayout, InquirySidebar, CtaSection, PriceDisplay) + golden-hour button variant
- [x] 02.1-02-PLAN.md — Replace duplicated page patterns with shared components across 10 pages (5 listing pages, homepage, about, explore, cruise detail, tour detail)
- [x] 02.1-03-PLAN.md — Normalize design tokens: ~121 raw `text-neutral-*` replaced with semantic `text-foreground`/`text-muted-foreground`, header bg tokens, sub-heading sizes, star fills. Also normalized `portable-text.tsx` (deviation from scope).

### Scope (Decisions)

**Component Extraction:**
- D-70: Extract `SectionHeader` component (10+ occurrences across pages)
- D-71: Extract `ListingPageLayout` component (5 listing pages)
- D-72: Extract `InquirySidebar` component (cruise + tour detail pages)
- D-73: Homepage — use `ProductCard` instead of inline cruise cards
- D-74: Extract `CtaSection` component (4 pages)
- D-75: Extract `PriceDisplay` component (6 locations)

**Design System Normalization:**
- D-76: Replace raw `text-neutral-*` with semantic `text-foreground` / `text-muted-foreground`
- D-77: Replace raw `bg-white` / `bg-amber-50` with design tokens
- D-78: Add `golden-hour` button variant to `button.tsx`
- D-79: Normalize detail page sub-heading sizes
- D-80: Fix star rating fill inconsistency


### Success Criteria
- `SectionHeader`, `ListingPageLayout`, `InquirySidebar`, `CtaSection`, `PriceDisplay` components exist in `src/components/shared/`
- `grep -rn "text-neutral-900" src/app/ src/components/` returns 0 results (all replaced with `text-foreground`)
- `grep -rn "text-neutral-600" src/app/ src/components/` returns 0 results (all replaced with `text-muted-foreground`)
- Homepage cruise cards render via `ProductCard` — no inline card markup in `page.tsx`
- Header CTA uses `variant="golden"` — no inline `bg-golden-hour` override
- Cruise and tour detail sidebars use the same `InquirySidebar` component with identical sticky offset
- `pnpm exec tsc --noEmit` passes
- All pages render correctly at 1440px and 390px (visual regression check)

---

## Phase 2.2: SEO + Performance + Code Quality

**Rationale:** These are independent, non-visual fixes that improve search ranking, page speed, and code correctness. Separated from UI work because they can be verified with automated tools (Lighthouse, tsc, grep) and don't require visual review. Depends on Phase 2.1 components being in place for consistent page structure.

**Requirements covered:** _(audit remediation — no new requirement IDs)_
**Status:** Complete (3/3 plans). Verified: 7/8 automated criteria passed (1 needs human Lighthouse check). LQIP gap fixed post-verification.

**Context:** `.planning/phases/02-repositioning-design-consistency-pass/02-CONTEXT.md` (decisions D-25 through D-37, D-49 through D-63)

Plans:
- [x] 02.2-01-PLAN.md — SEO & structured data: TouristTrip JSON-LD for tours, TouristDestination on cruise schema, site-wide title template `%s | GetGo Travel`, blog staticParams cross-product fix, OG absolute URLs, noindex 404 branches, removed SearchAction, explore OG image
- [x] 02.2-02-PLAN.md — Performance: animation SSR fix (lazy.tsx pure re-exports), sanityFetch revalidate default 3600, React.cache() query dedup (getCachedCruise/getCachedTour), header rAF-throttled scroll handler, conditional logo priority
- [x] 02.2-03-PLAN.md — Code quality: removed sidebar CSS vars, revalidate route error handling, image gallery key={img.url}, useSearchParams Suspense boundary, contact JSON-LD dynamic email

**Post-verification fix:**
- LQIP `as string` casts replaced with type-safe `getLqip()` helper across 5 files (commit 7bcd267). This gap was flagged during verification — the item fell through planning (not assigned an audit number).

### Scope (Decisions)

**SEO & Structured Data (D-25 to D-37):**
- Tour detail JSON-LD TouristTrip schema
- Blog OG image absolute URLs
- Sitemap locale completeness
- Title template `%s | GetGo Travel`
- Breadcrumb JSON-LD fix
- noindex on 404 branches
- not-found.tsx fixes
- Blog generateStaticParams cross-product
- Explore page OG image
- WebSite SearchAction fix/removal
- TouristDestination location schema

**Performance (D-49 to D-57):**
- lazy.tsx SSR rendering fix
- sanityFetch revalidate fallback
- Dual priority logo fix
- React.cache() query deduplication
- prefers-reduced-motion on StaggerGridItem
- ProductCard server component evaluation
- Header scroll handler debounce
- Remove unused CSS variables and Counter component

**Code Quality (D-58 to D-63):**
- revalidateTag signature fix
- Revalidate route error handling
- LQIP cast fix
- Array index key fixes
- useSearchParams Suspense boundary
- Contact page JSON-LD email fix


### Success Criteria
- Tour detail pages have valid `TouristTrip` JSON-LD (Google Rich Results Test passes)
- `pnpm build` produces 0 warnings about OG image URLs
- Sitemap includes all 5 locale variants for every page
- Every page title follows `{Page} | GetGo Travel` pattern
- Lighthouse Performance score >= 90 on cruise detail page (mobile)
- `React.cache()` wraps shared queries — no double-fetch in generateMetadata + page
- `pnpm exec tsc --noEmit` passes
- No `as string` casts on LQIP data remain

---

## Phase 2.3: UX Fixes + Contact Form + UI Polish

**Rationale:** User-facing UX improvements and the contact form wiring. These are the changes travelers will notice — sticky mobile CTAs, clickable cards, empty states, and a working contact form. Depends on Phase 2.1 components (InquirySidebar, ListingPageLayout) and Phase 2.2 fixes being in place.

**Requirements covered:** DSGN-03 (continued)
**Status:** Complete (4/4 plans). Verified: 9/11 criteria passed; 2 gaps fixed post-verification (warm-sand header tint + bg-white token).

**Context:** `.planning/phases/02-repositioning-design-consistency-pass/02-CONTEXT.md` (decisions D-15 through D-24, D-38 through D-48, D-64 through D-69)

### Scope (Decisions)

**UX Flow Fixes (D-15 to D-22):**
- Sticky bottom bar CTA on mobile detail pages
- CTA pre-fill via URL params (`/contact?product=...&type=...`)
- ProductCard — entire card clickable, remove redundant button
- Empty states with "Clear filters" on all listing pages
- Homepage CTA text fixes (broader wording)
- Blog detail CTA broader framing + visual polish (currently plain muted text, needs more presence)
- Hero section: merge mobile/desktop into single responsive layout — currently both are in the DOM (CSS hidden), causes duplicate interactive state and test complexity
- Contact form description update

**Contact Form (D-23 to D-24):**
- Wire to email via Resend
- Server action with validation + success toast

**UI Polish (D-38 to D-48):**
- Impeccable audit/polish/harden pass
- Footer privacy/terms placeholder pages
- Explore page layout fix
- Blog card heights
- Testimonial card padding
- Cruise filter spacing
- Tour detail price duplication fix
- Homepage hero alt text i18n
- TripAdvisor icon fix

**UI/UX Design Improvements (D-64 to D-69):**
- Fix null/empty data rendering on detail pages
- Tour card — price to top, highlights instead of description
- Tour card — show city/region name
- Auto-expand single-day itinerary
- Related products section on detail pages
- Warm header treatment on listing pages

**Phase 2.1 UI Audit Carryover:**
- Replace raw `text-neutral-900/600/500` with semantic tokens in `error.tsx`, `not-found.tsx` (x2), `loading.tsx`
- Replace `bg-white` with `bg-background` in `region-cards.tsx` and `map-detail-view.tsx`

**Plans:** 4/4 plans complete

Plans:
- [x] 02.3-01-PLAN.md — ProductCard (server component, full-card Link), EmptyState component, ListingPageLayout warm header, tour card improvements (highlights, locationLabel), CTA copy fixes, footer privacy/terms Links, token carryovers from 2.1
- [x] 02.3-02-PLAN.md — Contact form wired to Resend with server action + zod validation + success toast + pre-fill via URL params. Privacy and terms placeholder pages created.
- [x] 02.3-03-PLAN.md — StickyMobileCTA (IntersectionObserver, lg:hidden, pb-safe), RelatedProducts (3 related products via new GROQ queries), detail page null guards (reviews only when reviewCount > 0), accordion auto-expand for single-day itinerary, tour hero price dedup removed
- [x] 02.3-04-PLAN.md — Testimonial card padding, cruise filter spacing, hero alt text i18n, TripAdvisor icon fix (MapPin -> Award), D-40/D-51 pre-resolved

**Post-verification fixes:**
- Warm-sand header tint applied to listing pages (commit 0cec9fa)
- bg-white token replaced in map-detail-view.tsx (commit 0cec9fa)

**Also delivered (outside original plan):**
- **Contact form schema fix**: Extracted zod schema from `"use server"` file to shared `src/lib/schemas/contact.ts` (methods lost during serialization). zodResolver from @hookform/resolvers/zod v5 supports both zod v3 and v4.
- **E2E test expansion** (quick task 260323-nso): 22 new Playwright E2E tests — contact form, cruise filters, tour grid, image gallery lightbox, privacy/terms smoke tests.
- **Dependency updates** (PR #22): Bumped dependencies and GH Actions versions. Reverted @vitejs/plugin-react to v5 (v6 requires vite internals). Removed unused @mendable/firecrawl-js.
- **Husky + lint-staged** (PR #23): Pre-commit hook runs lint-staged (Biome on staged files) + tsc --noEmit. Pre-push hook available for heavier checks.


### Success Criteria
- Mobile cruise/tour detail pages show sticky bottom CTA bar with price + "Inquire Now" after scrolling past hero
- Clicking "Inquire Now" navigates to `/contact?product={slug}&type={cruise|tour}` with product name displayed
- Contact form submission sends email via Resend and shows success toast
- ProductCard is fully clickable — no separate "View Details" button
- Cruise/tour/blog listing pages show friendly empty state when filters return 0 results
- Footer privacy/terms links navigate to placeholder pages (not dead spans)
- Tour cards show price near top and city/region name instead of "1 destinations"
- Cruise detail pages with null reviews/price hide those sections instead of showing broken text
- Each detail page shows 3 related products at the bottom
- `pnpm exec tsc --noEmit` passes
- All pages render correctly at 390px mobile (visual check)

---

## Phase 3: Explore / Interactive Map (Complete)

**Rationale:** Already in progress on the current branch (`feature/phase-3-explore-map`). The core map interaction (SVG sections, region drill-down) is already built. This phase completes it to launch quality: URL-driven state for shareable links, single link per region to `/tours?region=X`, high-polish map visuals (gradients, animations), mobile horizontal scroll carousel, and SEO-relevant accessibility hardening. No Sanity existence queries or conditional link hiding needed — regions with zero products are already greyed out and excluded from cards.

**Requirements covered:** EXPL-01, EXPL-02, EXPL-03
**Status:** In Progress (planning complete, UI-SPEC approved, execution not started)

**Context:** `.planning/phases/03-explore-interactive-map-complete/03-CONTEXT.md` (decisions D-01 through D-17)

**Simplification (2026-03-23):** Reduced from 3 plans to 2. Key simplification: single link per region to `/tours?region=X` instead of separate tour/cruise links. No existence queries against Sanity needed. No conditional link hiding. Regions with zero products are already greyed out on the map.

**Plans:** 1/2 plans executed

Plans:
- [x] 03-01-PLAN.md — URL-driven map state + single region link to `/tours?region=X` + high-polish map visuals + accessibility (EXPL-01, EXPL-02)
- [ ] 03-02-PLAN.md — Mobile region carousel (Embla) + E2E tests + visual verification (EXPL-03)

### Scope (Decisions)

**Region Data & Links (D-01 to D-05):**
- No tour/cruise counts displayed anywhere — clean UI with region name, description, and image
- Single link per region to `/tours?region={regionId}` — no separate tour/cruise links
- URL-driven region selection state (`/explore?region=haLongBay`) — shareable, browser back/forward works
- Deep-links as crawlable `<a href>` elements
- E2E test: click region, navigate to `/tours?region=X`, verify filter active

**Map Interaction Polish (D-08 to D-11):**
- High visual polish via impeccable skills (frontend-design, animate)
- Subtle gradient fills per region matching emerald/golden-hour palette
- Labels in sidebar (current pattern), not overlaid on SVG
- Keep existing province hover tooltip, optionally enhance

**Accessibility (D-12 to D-14):**
- ARIA labels on interactive SVG path elements
- Tab-focusable sections, Enter to select
- `prefers-reduced-motion` fallback for AnimatePresence transitions

**Mobile (D-15 to D-17):**
- SVG map hidden below `lg` breakpoint
- Horizontal scroll carousel (Embla) with rich region cards: thumbnail + name + description
- Cards link to `/tours?region={regionId}` (same single-link pattern)

### Success Criteria
- URL-driven map state: selecting a region updates URL to `?region={regionId}`, browser back/forward works
- Each region has a single crawlable `<a href>` link to `/tours?region={regionId}`
- No existence queries against Sanity — regions with zero products are already greyed out on the map
- `/tours?region=sapa` shows region filter with active "Sapa" value
- Map has high visual polish: gradient fills, smooth transitions, editorial quality
- Mobile horizontal swipe carousel replaces static grid below `lg` breakpoint
- `prefers-reduced-motion` disables AnimatePresence transitions
- ARIA labels on SVG path elements, tab-focusable sections
- All E2E tests pass: URL state, back nav, region deep-link, carousel navigation


---

## Phase 4: Product Enhancements

**Rationale:** Product detail page completeness directly addresses the #1 conversion barrier — scam anxiety and quality uncertainty. The priority is ensuring cruise CMS content is complete (many cruises are missing photos, cabin photos, and descriptions) before focusing on UI additions. Inclusions/exclusions (cruise parity with tours), "Best for" tags (quick traveler-type matching), and a booking stub complete the information architecture for this phase. These are self-contained CMS + UI additions that don't block other phases.

**Requirements covered:** PROD-01, PROD-02, PROD-03

### Plans

#### Plan 4.1 — Cruise Inclusions/Exclusions Section (PROD-01)
Add `inclusions` and `exclusions` fields (array of strings) to the `cruiseTranslation` Sanity schema, mirroring the existing tour detail implementation. Create the `InclusionsExclusions` UI component (green checkmarks / red Xs) and render it in the cruise detail page after the itinerary section. Add CMS fields to the studio with helpful placeholder text. Update GROQ query to include new fields.

#### Plan 4.2 — "Best For" Traveler Type Tags (PROD-02)
Define a `bestFor` field (array of predefined string options) on both `tourTranslation` and `cruiseTranslation` schemas. Options: `couples`, `families`, `solo`, `groups`, `adventure`, `luxury`. Add `BestForBadge` component styled with the Jade Mist tag color from the design system. Render badges on product cards and at the top of detail pages. Update GROQ queries and TypeScript types. Add translations for all 6 tag labels in all 5 locale message files.

#### Plan 4.3 — Cruise Content Completeness + Booking Stub (PROD-03)
**Content completeness:** Audit all cruise documents in Sanity for missing content (hero photo, gallery photos, cabin photos, cabin descriptions, itinerary, inclusions/exclusions). Document the gaps and create a CMS checklist/guide for the content editor to fill them. Ensure the `cabin` schema supports photos and descriptions so editors can add missing cabin imagery without developer help.

**Booking stub:** Implement a placeholder booking UI on cruise detail pages — date picker, guest count selector, and cabin type selector rendered as UI components that do not submit anywhere yet. The stub establishes the page layout and UX for the future booking flow (BOOK-01 in v2) without committing to a backend implementation. Cabin types live in a `cabins` array on the `cruise` parent schema (name, capacity, price range, description, images). Persist stub state in URL params (`?cabin=deluxe&guests=2`) for shareable links.


### Success Criteria
- A traveler on a cruise detail page can see exactly what is and isn't included — no ambiguity about meals, transfers, or equipment
- "Best for couples" or "Best for families" badges appear on product cards in both listing and detail pages in all 5 locales
- A content audit document lists every cruise with missing photos or descriptions — the CMS editor can work through it without developer involvement
- The booking stub renders on cruise detail pages: date picker, guest count, cabin selector — all interactive UI, no backend wiring
- The CMS editor can add cabin photos and descriptions to any cruise in Sanity Studio without developer changes
- All new schema fields appear in the Sanity Studio with helpful placeholder text

---

## Phase 5+6: Content Sourcing + Blog Schema Migration

**Rationale:** Combined phase — content sourcing and blog schema migration are both data/schema work that benefits from a single branch. The original plan assumed a match/merge workflow (Plans 5.2–5.3), but in practice we re-scraped sources, seeded tours directly into Sanity, and built migration scripts for data corrections (e.g., 78 cruises misclassified as tours). Blog schema migration (parent+child pattern) rounds out the content infrastructure.

**Requirements covered:** CONT-01, INFR-01

**Branch:** `feat/phase-5+6`

**Plans:** Updated to reflect actual execution

Plans:
- [x] 05-01-PLAN.md — Scrape 3 content sources with Firecrawl SDK + Playwright validation (CONT-01)
- [x] Tour seeding — Scraped tours transformed and pushed to Sanity via `push-scraped-text-to-sanity.ts` (CONT-01)
- [x] Region audit — 5-script pipeline to verify/fix tour region assignments (CONT-01)
- [x] Cruise migration (quick-260329-b42) — Delete 78 cruise-as-tours, re-scrape via Jina, LLM-enrich with Gemini Flash, import as proper cruise docs (CONT-01)
- [ ] Cruise enrichment verification — Spot-check imported cruises for data completeness, fill gaps in Sanity Studio
- [ ] 06-01-PLAN.md — blogPost schema migration to parent+child pattern (INFR-01)

### Success Criteria — Content Sourcing (CONT-01)
- Tours from indochinatodaytravel.com and vietnamescapetours.com are live on /tours listing page
- 78 misclassified cruise-as-tour products migrated to proper cruise documents with enriched data
- Cruise schema supports Mekong Delta as a location option
- Region filtering includes new tours where applicable
- Import scripts are idempotent (safe to re-run)

### Success Criteria — Blog Schema Migration (INFR-01)
- All existing blog posts render correctly after migration — no broken detail pages or 404s
- A content editor can create a new blog post in Sanity using the new parent+child pattern and it appears on the site without developer changes
- ISR webhook revalidation triggers correctly when a `blogPost` or `blogPostTranslation` document is published
- No `blogPost_en` or `blogPost_vi` legacy schema types remain in the codebase

---

## Phase 7: Homepage Hero + Visual Polish

**Rationale:** The Remotion-powered homepage hero video/animation is the highest-impact visual differentiator — it immediately signals "this is not a cheap Vietnamese tour site." Placed late because it's a self-contained creative addition that doesn't block any other feature, requires the most design iteration, and benefits from all other pages being in their final state so the homepage tone can be set last.

**Requirements covered:** DSGN-05

### Plans

#### Plan 7.1 — Remotion Hero Integration (DSGN-05)
Set up Remotion in the project. Design and build a homepage hero composition showcasing Vietnam landscapes (Ha Long Bay, Hoi An, Sapa, Mekong Delta) — still frames or short clips with animated typography. Export as a video file (WebM + MP4 fallback) using `remotion render`. Embed in the homepage hero section as an `<video autoPlay muted loop playsInline>` with a static image fallback for `prefers-reduced-motion`. Ensure the video doesn't delay LCP — load below the fold or use a poster frame as the initial visible state.

#### Plan 7.2 — Hero Performance + Fallback
Optimize the rendered video for web: WebM under 2MB, MP4 under 3MB. Add `prefers-reduced-motion` detection — show the static hero image instead of video when motion is reduced. Implement a graceful loading state (static image shown until video can play). Verify Core Web Vitals aren't degraded: LCP should remain under 2.5s on a 4G mobile connection.

#### Plan 7.3 — Final Polish Pass
End-to-end review of all pages in production-like build. Fix any visual regressions introduced during previous phases. Verify all animations have `prefers-reduced-motion` fallbacks. Spot-check all 5 locales for i18n completeness. Confirm JSON-LD structured data is valid (Google Rich Results Test). Final accessibility audit — keyboard nav, ARIA, contrast ratios on all new components.


### Success Criteria
- The homepage hero video plays automatically on desktop and mobile without user interaction
- The static hero image is shown immediately (no blank space) before the video loads
- Selecting `prefers-reduced-motion: reduce` shows the static image — video does not play
- LCP on the homepage measures under 2.5s on a simulated 4G connection (Lighthouse)
- Google Rich Results Test returns no errors for structured data on home, cruise detail, and tour detail pages

---

## Phase 8: Blog Infrastructure

**Rationale:** Blog infrastructure improvements (category filtering, reading time, JSON-LD structured data) deferred to keep the Phase 6 schema migration focused. These require the parent+child schema to be in place first. JSON-LD for blog posts has SEO value and is included here as the natural follow-on.

**Requirements covered:** _(no new v1 requirements — improvements to INFR-01 scope)_

### Plans

#### Plan 7.0 — Blog Rendering Fix (static-to-dynamic error)
Fix blog `[slug]` page "Page changed from static to dynamic at runtime, reason: headers" error. Root cause: `sanityFetch()` calls `draftMode()`/`headers()` unconditionally, but blog pages are SSG. With 0 blog posts, `generateStaticParams` returns empty, so on-demand runtime rendering triggers the conflict. Fix: create `sanityFetchStatic()` (no `draftMode()` call) for SSG pages, or add `export const dynamic = 'force-dynamic'` to blog `[slug]/page.tsx`. Re-enable skipped E2E test `smoke.spec.ts:103` ("blog post page loads via navigation"). Research: `.planning/quick/260323-blog-static-dynamic/RESEARCH.md`.

#### Plan 7.3 — Empty-State Handling for Sanity-Backed Pages
Add consistent "no results found" empty states for all Sanity-backed listing and detail pages. Currently, pages with 0 CMS results either show broken layouts, hardcoded fallback content, or crash (blog detail). Surfaced by the blog static-to-dynamic error (Plan 7.0) but applies to all content types. Audit all pages that call `sanityFetch`: cruises listing, tours listing, blog listing, blog detail, cruise detail, tour detail, explore. For listings: show a friendly empty state with illustration/message. For detail pages: return `notFound()` gracefully when slug doesn't match any content.

#### Plan 7.1 — Blog Categories + Region Filtering
Add `categories` array field to the `blogPost` parent schema. Add `region` field (reference to existing region IDs) so blog posts can be associated with destinations. Implement category and region filters on the blog listing page (matching the region filter pattern on tours). Wire region deep-links from the explore map to `/blog?region=X`. Update GROQ queries to support category-filtered and region-filtered listing.

#### Plan 7.2 — Reading Time + JSON-LD
Add `readingTime` computed field (word count / 200, rounded) — computed at query time or render time, not stored in CMS. Ensure blog detail pages have correct JSON-LD (`BlogPosting` schema) for SEO: `headline`, `datePublished`, `dateModified`, `author`, `image`. Verify ISR revalidation works for `blogPostTranslation` documents after Phase 5 migration.


### Success Criteria
- Blog detail page renders without static-to-dynamic runtime error (with or without blog posts in Sanity)
- E2E test "blog post page loads via navigation" passes (currently skipped)
- All listing pages (cruises, tours, blog) show a user-friendly empty state when Sanity returns 0 results
- All detail pages return 404 gracefully when a slug doesn't match any CMS content
- Blog listing page shows category filters that correctly filter posts
- Each blog post detail page displays an estimated reading time
- Google Rich Results Test returns valid `BlogPosting` structured data on blog detail pages
- ISR webhook revalidation triggers correctly when a `blogPost` or `blogPostTranslation` document is published

---

## Requirement Traceability

| Requirement | Phase | Plan |
|-------------|-------|------|
| QUAL-01 | 0 | 0.1 |
| QUAL-02 | 0 | 0.2 |
| QUAL-03 | 0 | 0.3 |
| INFR-02 | 1 | 01-01 |
| INFR-03 | 1 | 01-02 |
| INFR-04 | 1 | 01-03 |
| REPO-01 | 2 | 02-01 |
| REPO-02 | 2 | 02-01 |
| DSGN-01 | 2, 2.1 | 02-02, 2.1 |
| DSGN-02 | 2, 2.1 | 02-02, 2.1 |
| DSGN-03 | 2, 2.3 | 02-03, 2.3 |
| DSGN-04 | 2 | 02-04 |
| DSGN-06 | 2, 2.1 | 02-02, 2.1 |
| EXPL-01 | 3 | 03-01 |
| EXPL-02 | 3 | 03-01 |
| EXPL-03 | 3 | 03-02 |
| PROD-01 | 4 | 4.1 |
| PROD-02 | 4 | 4.2 |
| PROD-03 | 4 | 4.3 |
| CONT-01 | 5 | 05-01, 05-02, 05-03 |
| INFR-01 | 6 | 6.1 |
| DSGN-05 | 7 | 7.1 |

**Coverage:** 21 / 21 (100%)

---

## Quick Tasks (Outside Phases)

Work completed via `/gsd:quick` that falls outside formal phase execution. These are documented in `.planning/quick/` and STATE.md.

| # | Task | Date | Key Deliverables |
|---|------|------|-----------------|
| 260322-g5b | Sanity tour schema restructuring | 2026-03-22 | Parent+child pattern for tours, migration script, GROQ query rewrites |
| 260322-h7m | Sanity cruise/team/testimonial restructuring | 2026-03-22 | Parent+child for 3 more types, deleted unused schemas, Studio drill-down UI |
| 260322-v6d | Phase 0 follow-up: Biome warnings + typegen | 2026-03-22 | Fixed Biome warnings, unblocked sanity-typegen |
| 260322-whq | Playwright E2E baseline tests | 2026-03-22 | 22 Playwright E2E tests across smoke, SEO, interactive flows |
| 260322-wvq | README onboarding rewrite | 2026-03-22 | Developer onboarding docs with CI/CD, Vitest, Dependabot info |
| 260323-nso | E2E test expansion | 2026-03-23 | 22 new tests: contact form, cruise filters, tour grid, gallery, legal pages |
| 260323-ok8 | Husky + lint-staged setup | 2026-03-23 | Pre-commit hooks with Biome + tsc (PR #23) |

**Infrastructure changes not tracked in any phase:**
- ESLint-to-Biome migration (PR #11)
- npm-to-pnpm migration (Phase 1 timeframe)
- Dependency updates + GH Actions version bumps (PR #22)
- Blog static-to-dynamic error research (`.planning/quick/260323-blog-static-dynamic/RESEARCH.md`)
- pnpm research (`.planning/quick/260323-pnpm-research/RESEARCH.md`)

---

## Phase 9: Page Polish: Homepage

**Rationale:** The homepage is the highest-traffic entry point. The watercolor hero is distinctive but the sections below (USPs, testimonials, stats, CTA) follow a generic SaaS stripe pattern. This pass carries the editorial warmth of the hero into the content sections and sharpens the conversion funnel.

**Pages:** `/`
**Scope:** Visual/UX polish, section rhythm, trust signal placement, CTA alignment, responsive fine-tuning
**Requirements covered:** _(polish pass — no new v1 requirements)_
**Status:** Not Started
**UI hint:** yes

**Impeccable workflow:**
1. `/impeccable:critique` — evaluate page flow, hierarchy, emotional resonance
2. `/impeccable:bolder` — break visual monotony in content sections below hero
3. `/impeccable:clarify` — align CTAs (hero → content → bottom), sharpen copy
4. `/impeccable:delight` — scroll reveal moments, section transitions that reward scrolling
5. `/impeccable:polish` — spacing rhythm, alignment, section transitions
6. `/impeccable:adapt` — mobile responsiveness, touch targets, sticky CTA behavior

**Key critique findings (from phase 7 session):**
- Content sections below hero are visually monotonous (alternating white/gray stripes)
- Stats section feels disconnected (floating numbers, no narrative context)
- Trust signals (USPs) should appear higher — before product browsing
- Hero-to-content warmth doesn't carry through

**Plans:** 1/1 plans complete

---

## Phase 10: Page Polish: Cruises

**Rationale:** Cruise listing and detail pages are the primary conversion path. Polish the filter UX, image gallery, itinerary accordion, sidebar, and booking flow stub. Focus on comparison confidence — users need to quickly distinguish between similar cruises.

**Pages:** `/cruises`, `/cruises/[slug]`
**Scope:** Visual/UX polish, filter interactions, gallery experience, pricing presentation, comparison clarity
**Requirements covered:** _(polish pass — no new v1 requirements)_
**Status:** Not Started
**UI hint:** yes

**Impeccable workflow:**
1. `/impeccable:critique` — evaluate listing comparison UX, detail page hierarchy
2. `/impeccable:clarify` — pricing clarity, inclusion/exclusion wording, cabin descriptions
3. `/impeccable:animate` — gallery transitions, filter state changes, accordion reveals
4. `/impeccable:delight` — gallery interactions, itinerary reveals, "great choice" micro-moments
5. `/impeccable:adapt` — mobile gallery, filter sheet, booking stub responsive
6. `/impeccable:polish` — card differentiation, image quality, spacing consistency

**Plans:** 2/2 plans complete

Plans:
- [ ] 10-01-PLAN.md — Results count above grids (D-06) + BookingStub polish (D-08)
- [ ] 10-02-PLAN.md — Gallery lightbox swipe + cross-fade transitions (D-03)

---

## Phase 11: Page Polish: Tours

**Rationale:** Tours listing and detail pages mirror cruises as a conversion path. Polish the grid layout, detail page highlights, includes/excludes, pricing, and region filtering. Tours have more diversity (multi-day, multi-region) so the grid needs stronger visual differentiation.

**Pages:** `/tours`, `/tours/[slug]`
**Scope:** Visual/UX polish, grid layout, detail typography, pricing clarity, region filter UX
**Requirements covered:** _(polish pass — no new v1 requirements)_
**Status:** Not Started
**UI hint:** yes

**Impeccable workflow:**
1. `/impeccable:critique` — evaluate grid scannability, detail page flow
2. `/impeccable:clarify` — tour type labels, duration/pricing, bestFor tags
3. `/impeccable:delight` — itinerary unfolds, highlight reveals, region discovery moments
4. `/impeccable:adapt` — grid responsive breakpoints, filter sheet, pagination
5. `/impeccable:polish` — card variety, highlight presentation, spacing
6. `/impeccable:harden` — empty state for filtered results, long tour names, CJK text overflow

**Plans:** 2/2 plans complete

Plans:
- [x] 11-01-PLAN.md — Move ImageGallery to shared/ + wire gallery into tour detail page
- [x] 11-02-PLAN.md — Filter reorder (price first) + detail page grid/typography normalization
---

## Phase 12: Page Polish: Explore

**Rationale:** The explore page is the discovery entry point with the interactive Vietnam map. Polish map interactions, carousel, region drill-down, and transitions. TBD whether explore stays standalone or merges into homepage.

**Pages:** `/explore` (may merge into homepage — TBD)
**Scope:** Visual/UX polish, map interactions, carousel refinement, responsive behavior
**Requirements covered:** _(polish pass — no new v1 requirements)_
**Status:** Planned
**UI hint:** yes

**Impeccable workflow:**
1. `/impeccable:critique` — evaluate map discoverability, region drill-down flow
2. `/impeccable:animate` — map hover/select transitions, region reveal, carousel snap
3. `/impeccable:delight` — map discovery moments, finding a region, landmark reveals
4. `/impeccable:adapt` — mobile carousel, map touch interactions, orientation handling
5. `/impeccable:bolder` — make the map feel more like an invitation to explore, less like a utility
6. `/impeccable:polish` — region card consistency, spacing, transition smoothness

**Plans:** 2/2 plans complete

Plans:
- [x] 12-01-PLAN.md — Map interaction polish: tooltip repositioning, card scale, sticky offset, H3 semibold
- [x] 12-02-PLAN.md — Page layout: tinted product band, tours grid differentiation, visual QA

---

## Phase 13: Page Polish: Blog

**Rationale:** Blog listing and detail pages drive organic SEO traffic. Polish card layout, article typography, reading experience, and related content. The reading experience should feel editorial — like a travel magazine, not a generic blog template.

**Pages:** `/blog`, `/blog/[slug]`
**Scope:** Visual/UX polish, reading experience, typography, content presentation, related articles
**Requirements covered:** _(polish pass — no new v1 requirements)_
**Status:** Not Started
**UI hint:** yes

**Impeccable workflow:**
1. `/impeccable:critique` — evaluate reading experience, article typography, content hierarchy
2. `/impeccable:clarify` — article metadata, author attribution, reading time presentation
3. `/impeccable:bolder` — elevate from generic blog to editorial travel magazine feel
4. `/impeccable:delight` — article pull-quotes, image reveals, "read next" transitions
5. `/impeccable:adapt` — reading experience on mobile, image sizing, line length
6. `/impeccable:polish` — typography refinement, image placement, related content section

**Plans:** 2/2 plans complete

- [x] 13-01-PLAN.md — Editorial typography, reading progress bar, hero image bleed, article layout restructure
- [x] 13-02-PLAN.md — Contextual editorial CTA, featured card horizontal layout, i18n keys
---

## Phase 14: Page Polish: About

**Rationale:** About page is the trust-building page — "meet the team behind the recommendations." Polish team section, story narrative, and trust signals. Should feel personal and authentic, not corporate.

**Pages:** `/about`
**Scope:** Visual/UX polish, brand storytelling, team presentation, trust signals
**Requirements covered:** _(polish pass — no new v1 requirements)_
**Status:** Not Started
**UI hint:** yes

**Impeccable workflow:**
1. `/impeccable:critique` — evaluate storytelling flow, emotional resonance, trust building
2. `/impeccable:clarify` — team bios, company story copy, CTA wording
3. `/impeccable:bolder` — make team section feel personal (not stock photo grid)
4. `/impeccable:delight` — team personality moments, story reveals, trust-building touches
5. `/impeccable:polish` — section flow, image treatment, spacing
6. `/impeccable:colorize` — warm tones for storytelling sections, visual differentiation

**Plans:** 1/0 plans complete

Plans:
- [ ] 10-01-PLAN.md — Results count above grids (D-06) + BookingStub polish (D-08)
- [ ] 10-02-PLAN.md — Gallery lightbox swipe + cross-fade transitions (D-03)

---

## Phase 15: Page Polish: Contact

**Rationale:** Contact page is the final conversion step — where browsing becomes action. Polish form UX, validation states, success/error handling. Should feel low-pressure and approachable, not like a corporate inquiry form.

**Pages:** `/contact`
**Scope:** Visual/UX polish, form interactions, validation UX, loading/success/error states
**Requirements covered:** _(polish pass — no new v1 requirements)_
**Status:** Complete
**UI hint:** yes

**Completed via quick task 260331-hm0 + follow-up commits on feat/phase-7:**
1. `/impeccable:critique` — full design critique identifying 5 priority issues
2. Copy polish — warmer conversational tone across all 5 locales
3. Sidebar restructure — channel icons with labels inside warm-sand card, reordered (channels first)
4. Fix doubled metadata titles across all pages (SEO bug)
5. Real address + Google Maps embed pointing to GETGO TRAVEL place
6. Design agent audit (UI Designer + Brand Guardian) — simplified color palette
7. `/impeccable:delight` — inline success state, channel icon hover lift, submit button press feedback
8. Deduplicated sidebar contact methods

---

## Phase 16: Cross-Site Design Verification

**Rationale:** After all per-page polish phases, run a final cross-site sweep to verify design coherence across all pages. Individual page polish can drift — spacing, color usage, motion timing, and copy tone may diverge. This phase catches inconsistencies and ensures the site feels like one product, not 7 independently polished pages.

**Pages:** All (`/`, `/cruises`, `/cruises/[slug]`, `/tours`, `/tours/[slug]`, `/explore`, `/blog`, `/blog/[slug]`, `/about`, `/contact`)
**Scope:** Cross-page consistency, design system coherence, final quality gate
**Requirements covered:** _(verification pass — no new v1 requirements)_
**Status:** Not Started

**Impeccable workflow (run across ALL pages):**
1. `/impeccable:audit` — comprehensive multi-dimension check: accessibility, performance, theming, responsive, anti-patterns. Produces scored report per page.
2. `/impeccable:critique` — evaluate if the site feels like one product. Does the editorial warmth carry from homepage through to contact? Does the "knowledgeable friend" personality come through consistently?
3. `/impeccable:normalize` — check design token consistency across pages. Catch drift in spacing, color usage, typography, component patterns.

**Verification checklist:**
- Color tokens used consistently (no raw hex outside hero/SVG)
- Section spacing rhythm consistent across pages
- Motion timing and easing feels uniform (warm & organic everywhere)
- Copy tone matches brand personality on every page
- Mobile experience quality consistent (not just "works" but "delights")
- No AI slop patterns introduced during polish (check anti-slop list in DESIGN.md)
- CTA hierarchy clear: every page has one obvious next step
- Photography/imagery quality consistent
- i18n: all 5 locales spot-checked for layout breakage

**Plans:** 2/2 plans complete

---

## Phase 17: Conversational Search

**Rationale:** The hero search bar stub ("Where do you want to go?") is the most prominent interactive element on the homepage. Making it functional with conversational AI transforms it from decoration into the site's signature feature — a "knowledgeable friend" you can talk to. Natural language queries like "family cruise under $200 for 3 days" or "hiking in Sapa" map to filtered results across cruises and tours.

**Pages:** `/` (hero search bar), search results (new page or overlay)
**Scope:** Conversational search across Sanity content (cruises, tours, blog). Three-tier cost strategy: local first → LLM cache → API call as last resort. Needs `/gsd:discuss-phase --research` to explore what works best.
**Requirements covered:** _(new feature — no existing v1 requirement)_
**Status:** Not Started

**Cost strategy (three tiers, cheapest first):**
1. **Local**: keyword/fuzzy match against pre-built search index (zero cost, instant)
2. **LLM cache**: pre-computed embeddings or cached LLM responses for common queries (near-zero marginal cost)
3. **API call**: live LLM call only when local + cache miss — cheapest model that works, rate-limited

**Key decisions (TBD during discuss + research):**
- Search UI: inline results below hero, overlay panel, or dedicated `/search` page?
- Content scope: cruises + tours only, or also blog posts and destinations?
- Local tier: Fuse.js fuzzy search? MiniSearch? Pre-built at build time from Sanity data?
- Cache tier: pre-embed all products at build time? Cache frequent query→result mappings? Edge KV store?
- API tier: which model? Haiku for classification, structured output to map to Sanity filters?
- i18n: search in user's locale, cross-locale results?

**Plans:** 2 plans

Plans:
- [ ] 10-01-PLAN.md — Results count above grids (D-06) + BookingStub polish (D-08)
- [ ] 10-02-PLAN.md — Gallery lightbox swipe + cross-fade transitions (D-03)

---

## Phase 18: Contact Page Functional Fixes

**Rationale:** The contact page has stubs and inaccurate content that erode the trust positioning. Map placeholder is a gray box. Social links point to generic platform URLs where the company has no presence. Aggregate rating may be fabricated. These aren't polish issues — they're functional gaps that undermine credibility.

**Pages:** `/contact`, footer (social links appear site-wide)
**Scope:** Remove or replace non-functional stubs, fix inaccurate data, clean up footer social links
**Requirements covered:** _(functional fix — no existing v1 requirement)_
**Status:** Mostly Done (resolved in Phase 15 session)

**Resolved:**
- ~~Map placeholder~~ → Real Google Maps embed with GETGO TRAVEL place pin
- ~~Email mismatch~~ → Standardized to info.getgotravel@gmail.com in Sanity + code fallbacks
- Real address (17D P. Hàng Da) and phone (+84 862 522 029) in Sanity + fallbacks
- Resend removed, contact action stubbed pending Zoho/SMTP decision

**Remaining:**
- Social links in footer: still generic URLs — need real accounts or removal
- `aggregateRating: { ratingCount: 500 }` in JSON-LD — verify or remove

**Plans:** 2 plans

Plans:
- [ ] 10-01-PLAN.md — Results count above grids (D-06) + BookingStub polish (D-08)
- [ ] 10-02-PLAN.md — Gallery lightbox swipe + cross-fade transitions (D-03)

---

## Phase 19: Translation Quality

**Rationale:** The site currently has 5 locales (en, vi, zh, ko, ja) but only English and Vietnamese are business-relevant at launch. Korean, Chinese, and Japanese translations are machine-quality and the company has no market presence there yet. Shipping bad translations is worse than shipping no translations — it erodes trust. This phase disables the non-essential locales from the UI and rewrites Vietnamese to be natural, engaging, and culturally appropriate.

**Scope:**
1. **Disable ko/zh/ja from language selector** — keep locale files and routing intact for future use, but hide from the UI switcher so users can't select them
2. **Rewrite Vietnamese translations** — use Codex CLI for a thorough, natural rewrite of `messages/vi.json`. The current Vietnamese reads like Google Translate — stiff, literal, and impersonal. The rewrite should match the brand voice: conversational, warm, specific, never salesy. A Vietnamese speaker should read it and think "a local wrote this."

**Requirements covered:** _(quality fix — no existing v1 requirement)_
**Status:** Not Started

**Approach:**
- Language selector: filter visible locales to `["en", "vi"]` while keeping `i18n/config.ts` locales unchanged (URLs still work for ko/zh/ja, just not discoverable)
- Vietnamese rewrite: use `/codex` consult mode with native Vietnamese language context. Review namespace by namespace (nav, home, metadata, contact, etc.). Focus on natural phrasing, local idioms, and brand voice consistency.

**Plans:** 1/1 plans complete

Plans:
- [x] 19-01-PLAN.md — Disable ko/zh/ja from language switcher + rewrite Vietnamese translations via Gemini API


---

## Phase 20: E2E Test Coverage

**Rationale:** The site has baseline Playwright tests from phase 1 (smoke tests, navigation, filters, gallery, contact form, SEO) but coverage gaps exist for newer features: hero animation, booking stub, explore map, tour pagination, locale switching, and edge cases. Comprehensive E2E coverage prevents regressions as polish phases reshape pages and the search feature adds new interactions.

**Scope:** Expand Playwright test suite with comprehensive coverage across all pages and key user flows.
**Requirements covered:** _(quality — no existing v1 requirement)_
**Status:** In Progress (1/2 plans complete)

**Coverage targets:**
- Hero: animation renders, CTA links, quick-link buttons, search stub present
- Cruises: filter combinations, sort, detail page navigation, booking stub interaction, cabin selector
- Tours: pagination, region filter, detail page, includes/excludes display
- Explore: map section selection, URL state, browser back, region carousel (mobile)
- Blog: listing loads, article navigation (when posts exist)
- Contact: form validation, submission, pre-filled params from booking stub
- i18n: locale switching, Vietnamese content renders, disabled locales not in switcher
- Cross-page: header navigation, footer links, breadcrumbs, 404 handling

**Plans:** 2 plans

Plans:
- [x] 20-01-PLAN.md — Config + i18n locale tests + BookingStub functional tests (`5652874`, `aca077d`)
- [ ] 20-02-PLAN.md — Mobile viewport tests + visual regression baselines + CI E2E re-enable

---

## Phase 21: CI/CD Research + Improvement

**Rationale:** The current CI pipeline (phase 1) covers lint, typecheck, build, and E2E. As the site matures, the pipeline needs evaluation: are builds fast enough? Is caching optimal? Should we add visual regression testing, Lighthouse CI, bundle size tracking, or preview deployments? This phase researches what's worth adding and implements improvements.

**Scope:** Research current pipeline gaps, benchmark build times, implement high-value improvements.
**Requirements covered:** _(infrastructure — no existing v1 requirement)_
**Status:** Not Started

**Research areas (TBD during discuss):**
- Build performance: Turbopack vs webpack, caching strategy, parallel jobs
- Preview deployments: PR previews for visual review before merge
- Visual regression: Playwright screenshot comparison, Chromatic, or Percy
- Performance gates: Lighthouse CI thresholds, bundle size limits
- Security scanning: dependency audit automation, secret detection
- Deployment strategy: Vercel vs self-hosted (Hetzner VPS research exists)
- Monitoring: error tracking, uptime, Core Web Vitals in production

**Plans:** 1/1 plans complete

---

## Phase 22: Real Social Proof

**Rationale:** The homepage testimonials are currently hardcoded fallback data ("Sarah & James from Melbourne"). Real reviews from TripAdvisor, Google, and Instagram mentions are the strongest trust signal for travelers worried about scams. Showing verified external reviews with platform badges (TripAdvisor logo, Google stars) is dramatically more convincing than anonymous quotes on your own site.

**Scope:** Aggregate and display real user reviews from external platforms. Research API availability, scraping legality, and caching strategy.
**Requirements covered:** _(trust enhancement — no existing v1 requirement)_
**Status:** Not Started

**Research areas (TBD during discuss + research):**
- **TripAdvisor**: Official Content API (requires partnership), or widget embed, or periodic scrape with attribution
- **Google Reviews**: Google Places API (Business Profile), or Google review widget
- **Instagram**: mentions/tags via Instagram Basic Display API or oEmbed for UGC photos
- **Aggregation strategy**: pull reviews into Sanity at build time? Edge function? Client-side widget?
- **Display**: replace hardcoded testimonials with real reviews + platform badge, or add a dedicated "Reviews" section/page
- **Legal**: TripAdvisor ToS on review display, Google review guidelines, Instagram embedding rights
- **Freshness**: how often to sync? Webhook, cron, or build-time only?

**Plans:** TBD — scope during `/gsd:discuss-phase --research`

---

## Phase 24: Content Cleanup: Markdown Artifacts

**Rationale:** 68 English cruise translations contain raw markdown artifacts (`**bold**`, `[link](url)`, `## headers`, `- lists`) from the scrape-and-import pipeline that render as literal text on the live site.

**Goal:** Strip all markdown syntax from plain text fields in English cruise translations via a one-time Sanity batch migration script.
**Requirements covered:** _(content quality — no existing v1 requirement)_
**Status:** Planning Complete
**Plans:** 1/2 plans complete

Plans:
- [ ] 24-01-PLAN.md — TDD stripMarkdown function + Sanity batch migration script with dry-run/confirm modes
---

## Phase 23: Cruise + Cabin Type Booking

**Rationale:** The BookingStub is currently a stub that redirects to the contact form. This phase replaces it with a real booking flow — cabin type selection, date/guest confirmation, and payment integration. Converts the site from an inquiry-only funnel to direct bookings.

**Scope:** End-to-end booking flow for cruises with cabin type selection. Research payment providers, build booking confirmation UI, integrate with backend/CMS.
**Requirements covered:** _(booking conversion — extends PROD-01 booking stub)_
**Status:** Not Started

**Research areas (TBD during discuss + research):**
- **Payment provider**: Stripe, PayOS (Vietnam), or inquiry-only with manual confirmation?
- **Booking model**: instant confirmation vs. request-to-book with operator approval?
- **Cabin availability**: real-time from operator API, manual in Sanity, or hybrid?
- **Pricing**: per-cabin fixed price, dynamic by date, or seasonal tiers?
- **Confirmation flow**: email confirmation, booking reference, guest dashboard?
- **Cancellation policy**: refund rules, modification window
- **Mobile UX**: bottom-sheet booking on mobile, sticky summary bar

**Plans:** TBD — scope during `/gsd:discuss-phase --research`

---

## Phase Sequencing Rationale

0. **Code quality sweep first (Phase 0)** — Fixed bugs, cleaned architecture, aligned conventions. Also: ESLint-to-Biome migration and Sanity schema restructuring (tour, cruise, team, testimonial) to parent+child pattern. Phase 1's pipeline started green.
1. **CI/CD second (Phase 1)** — CI gates (lint, typecheck, test, build, E2E) prevent regressions. Also: npm-to-pnpm migration, Playwright E2E stack (22 baseline tests), README rewrite, Dependabot.
2. **Repositioning + design third (Phase 2)** — Brand identity broadened from Ha Long Bay to Vietnam travel agency. Visual consistency pass with 6-agent quality audit (62 findings). 4 plans complete.
2.1. **Component foundation (Phase 2.1)** — Extracted 5 shared components, replaced duplicates across 10 pages, normalized ~121 design tokens. Reduced blast radius of all subsequent fixes.
2.2. **SEO + performance (Phase 2.2)** — TouristTrip JSON-LD, title template, React.cache() dedup, rAF scroll throttle, LQIP type-safe helper. All 3 plans complete.
2.3. **UX + contact form (Phase 2.3)** — StickyMobileCTA, RelatedProducts, contact form via Resend, EmptyState component, privacy/terms pages. Also: 22 new E2E tests, Husky pre-commit hooks, dependency updates. 4 plans complete.
3. **Explore map fourth (Phase 3)** — In progress on `feature/phase-3-explore-map`. Simplified to single link per region (no existence queries), 2 plans. UI-SPEC approved, execution not started.
4. **Product enhancements fifth (Phase 4)** — Self-contained CMS + UI additions. Builds on stable pages from Phases 0-3.
5. **Content sourcing sixth (Phase 5)** — Ingest new tours/destinations from external source. Schema is stable after Phase 4. Details TBD when user provides source.
6. **Blog schema migration seventh (Phase 6)** — Last legacy content type. Benefits from stable CI. Scoped to migration only.
7. **Homepage hero eighth (Phase 7)** — Creative/visual work benefits from all other pages being in final state. Highest design iteration risk.
8. **Blog infrastructure last (Phase 8)** — Depends on Phase 6 schema migration. Lower urgency; deferred so blog improvements don't gate launch.
9-15. **Page-by-page polish (Phases 9-15)** — After all functional phases are complete, review each page individually to make the site stand out vs. competition. Covers UX/UI, code quality, and engineering. Homepage first (highest traffic), then conversion pages (cruises, tours), then discovery (explore, blog), then trust/support pages (about, contact). Phase 12 (Explore) is TBD — may merge into homepage.
16. **Cross-site verification (Phase 16)** — Final coherence check after all per-page polish. Ensures the site feels like one product. Audit + critique + normalize across all pages.
17. **Conversational search (Phase 17)** — LLM-powered hero search bar. After design is finalized so the search UI integrates with the polished homepage. Hybrid local/LLM, cheapest model that works.
18. **Contact page functional fixes (Phase 18)** — Remove stubs (map, fake social links), fix inaccurate data. Last because it's low-traffic and the issues don't block other work.
19. **Translation quality (Phase 19)** — Disable ko/zh/ja from language selector (keep locale files for future). Rewrite Vietnamese translations to be natural and engaging, not machine-translated.
20. **E2E test coverage (Phase 20)** — Comprehensive Playwright suite covering all pages, user flows, and edge cases. Prevents regressions as polish and feature phases reshape the site.
21. **CI/CD improvement (Phase 21)** — Research and implement pipeline improvements: build performance, preview deployments, visual regression, performance gates, deployment strategy.
22. **Real social proof (Phase 22)** — Replace hardcoded testimonials with live reviews from TripAdvisor, Instagram mentions, Google reviews. Real social proof is the strongest trust signal.

---

## Skill Integration Guide

External skills augment the GSD workflow at specific points. Use these during `/gsd:discuss-phase`, `/gsd:plan-phase`, and `/gsd:execute-phase`.

### Pocock Skills (`~/.claude/skills/`)

| Skill | When to invoke | Phases |
|-------|----------------|--------|
| `/grill-me` | Before planning any phase with open PM decisions or ambiguous scope. Use to stress-test approach before committing. | Phase 4 (booking stub UX, cabin selection design), Phase 5 (content source evaluation), Phase 7 (hero creative direction) |
| `/write-prd` | After `/grill-me` reaches shared understanding. Formalizes the phase scope as a GitHub issue. | Any phase with scope that emerged from discussion |
| `/prd-to-issues` | After PRD is written. Breaks phase into vertical-slice implementation issues with dependencies. | Phase 2 (multi-plan), Phase 4 (multi-plan) |
| `/plan` | During `/gsd:plan-phase`. Creates file-level implementation plan grounded in actual codebase. | All phases |
| `/tdd` | During `/gsd:execute-phase` for features with clear testable behavior. Write failing test first, then implement. | Phase 1 (testing foundation — use TDD to write the initial tests themselves), Phase 3 (map interaction logic), Phase 4 (cabin selector state), Phase 6 (migration script verification) |
| `playwright-best-practices` | When writing Playwright E2E tests. Provides Currents.dev best practices for test structure, selectors, and reliability. | Phase 1 (E2E foundation), Phase 3 (map E2E), Phase 7 (final E2E pass) |
| `playwright-cli` | When running or debugging Playwright tests via CLI. Microsoft's official CLI workflow. | Phase 1 (E2E setup), any phase with E2E test work |
| `/improve-architecture` | When codebase complexity reveals shallow modules or repeated patterns. Produces an RFC as a GitHub issue. | After Phase 4 (shared product patterns across cruises/tours), after Phase 8 (content type patterns) |

### Impeccable Skills (`impeccable` plugin)

| Skill | When to invoke | Phases |
|-------|----------------|--------|
| `/impeccable:critique` | Before starting design changes. Evaluate current design effectiveness to identify highest-impact fixes. | Phase 2 (before 2.2 visual consistency), Phase 7 (before 7.3 final polish) |
| `/impeccable:frontend-design` | When building new UI components or pages that need high design quality. | Phase 3 (map region panel), Phase 4 (cabin selector, booking stub), Phase 7 (hero section) |
| `/impeccable:polish` | After feature implementation. Fix alignment, spacing, consistency, and detail issues. | Phase 2 (after 2.2), Phase 4 (after 4.3), Phase 7 (7.3 final pass) |
| `/impeccable:normalize` | Ensure new components match existing design system. | Phase 3 (explore components), Phase 4 (new product components) |
| `/impeccable:adapt` | After building desktop UI. Verify and fix responsive behavior across breakpoints. | Phase 2 (2.3 mobile audit), Phase 3 (map on mobile), Phase 4 (booking stub on mobile) |
| `/impeccable:clarify` | When UX copy, labels, or microcopy needs improvement. | Phase 2 (repositioned copy), Phase 4 (booking stub labels, inclusion/exclusion wording) |
| `/impeccable:audit` | Comprehensive quality audit before milestone completion. | Phase 7 (7.3 — final audit before launch milestone) |
| `/impeccable:animate` | Add purposeful micro-interactions to enhance usability. | Phase 3 (map hover/select transitions), Phase 7 (hero entry animation) |
| `/impeccable:harden` | Improve resilience: text overflow, i18n edge cases, error states. | Phase 2 (5-locale text overflow), Phase 4 (empty cabin data handling) |
| `/impeccable:distill` | Strip unnecessary complexity from overbuilt UI. | Phase 7 (7.3 — simplify before shipping) |

### Skill Pipeline Per Phase

The recommended skill sequence during each phase:

```
Discussion:    /grill-me -> /write-prd -> /prd-to-issues
Planning:      /gsd:plan-phase (uses /plan internally)
Before build:  /impeccable:critique (evaluate current state)
Execution:     /gsd:execute-phase (uses /tdd where applicable)
               /impeccable:frontend-design (new components)
After build:   /impeccable:normalize -> /impeccable:adapt -> /impeccable:polish
               /impeccable:clarify (copy review)
               /impeccable:harden (edge cases)
Phase end:     /impeccable:audit (comprehensive check on final phase only)
Architecture:  /improve-architecture (when patterns emerge across phases)
```

---

## Phase 25: Decision Engine Completion

**Rationale:** The decision engine components are partially live (`feat/decision-engine` branch). The remaining gaps — homepage featured products, featured hero card above grids, CTA copy upgrade, social proof framing — are the highest-leverage conversion improvements before launch. Source: PMF-GTM §2.5.1.

**Status:** Not Started

**Plans:**
- 25-01: Homepage featured products section (FEATURED_CRUISES_QUERY + FEATURED_TOURS_QUERY wired into homepage; reuse ProductCard; respect three-signal editorial model — no "featured" in user-visible copy)
- 25-02: Featured hero card above /cruises and /tours grids (single editorially-curated product, badge eyebrow, social-proof framing "Most travelers choose this")
- 25-03: CTA copy upgrade across site ("See tours" → "View best options", "Compare top cruises", etc.) + merge `feat/decision-engine` branch

---

## Phase 26: Analytics & Tracking

**Rationale:** Launch without analytics is flying blind. GA goals, conversion events, and Search Console must be wired before launch so Day 1 data is clean. Source: PMF-GTM §2.4 Phase A.

**Status:** Not Started

**Plans:**
- 26-01: GA4 goal events (contact form submit, product page view, CTA click, inquiry intent signals); verify Google Search Console sitemap submission; set up basic conversion funnel tracking

---

## Phase 27: Email Collection

**Rationale:** Travelers research over 14-60 days. Capturing email before they're ready to book lets us nurture them back. Currently no collection mechanism exists. Source: PMF-GTM §2.2 Tier 3 / Part 3 gap 12.

**Status:** Not Started

**Plans:**
- 27-01: Newsletter/lead capture UI (blog subscription, exit-intent or inline CTA); integrate with email provider (TBD — Resend list or Zoho); confirmation email flow

---

## Phase 28: Social Proof Patterns

**Rationale:** Surfacing phrases like "Highest rated by 200+ travelers" or "Booked 15 times this month" near CTAs borrows other travelers' judgment and directly reduces decision friction and scam anxiety. Source: PMF-GTM §2.5.1 item 5-6.

**Status:** Not Started

**Plans:**
- 28-01: Social proof component near product CTAs (review count + rating, booking frequency signals); wire into cruise/tour detail pages and product cards where data exists

---

## Phase 29: Content Quality Audit & Cleanup

**Rationale:** LLM-generated product content is inconsistent and contains artifacts that damage credibility: markdown syntax in plain-text fields, irrelevant text in includes/excludes, hallucinated details, off-brand copy, duplicate/redundant information. A systematic audit pass across all cruises and tours is needed before launch. Source: founder observation post-import.

**Status:** Not Started

**Plans:**
- 29-01: Audit pipeline — script to flag suspect content patterns (markdown in plain-text fields, overlong includes/excludes items, suspicious characters, placeholder text); output report per product
- 29-02: Bulk cleanup pass — fix flagged items in Sanity Studio or via migration script; normalize includes/excludes to clean bullet-point lists; remove off-topic content
- 29-03: Spot-check review — manual review of high-visibility products (isFeatured, top-rated) to catch anything the script missed; verify brand voice consistency

---
*Roadmap created: 2026-03-22*
*Last updated: 2026-03-24 — Added Phases 9-15 (page-by-page polish pass); Phase 3 updated to simplified approach (single link per region, 2 plans); Phases 0, 2.1, 2.3 marked complete*
