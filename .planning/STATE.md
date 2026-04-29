---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: human_verification_required
stopped_at: Phase 27 Plan 03 Tasks 1-3 complete (T3 @ 64b1a15); Resend subdomain verified, ready for end-to-end smoke test
last_updated: "2026-04-14T04:00:00.000Z"
progress:
  total_phases: 5
  completed_phases: 2
  total_plans: 7
  completed_plans: 3
  percent: 43
---

# STATE.md — GetGo Travel

**Project:** GetGo Travel v1
**Last updated:** 2026-04-14
**Session:** Phase 27 Plan 02 tasks 1-3 shipped via `--interactive`; now paused for human walkthrough (task 4)
**Stopped at:** `b0d4017` — SUMMARY.md written; reviewer needs to sign off on dev-server walkthrough before plan 02 closes

---

## Current Position

Phase: 27 (shortlist-capture-nurture) — EXECUTING
Plan: 3 of 4 (Wave 2 — 3/3 tasks complete, SUMMARY pending)
Phase branch HEAD: `64b1a15`

**Wave 2 plan 27-02 state:**
- Task 1 (useShortlist + SaveButton + ProductCard): complete — `caa594a`, `443cdba`
- Task 2 (ShortlistDrawer + Badge + header + detail CTAs + resolve API): complete — `4056393`, `846df45`
- Task 3 (ShortlistEmailForm + 8 behavior tests): complete — `7068aea`
- Task 4 (human verification + SUMMARY): SUMMARY committed as `b0d4017`; human walkthrough still required

**Wave 2 plan 27-03 state:**
- Task 1 (contact action → Resend SDK): complete — `3505a24`
- Task 2 (React Email templates + shortlist-email builder): complete — `d27f85b`
- Task 3 (sendShortlistEmailAction with retry/schedule/idempotency): complete — `64b1a15`; 12/12 vitest green, tsc + build clean
- SUMMARY (27-03-SUMMARY.md): not written
- Env: both envs now carry RESEND_API_KEY + RESEND_FROM_EMAIL=`Lantern Route <hello@hello.lanternroute.com>` (encrypted via dotenvx). Both API keys burned in chat — rotate before go-live.

**Resend DNS state (2026-04-14, verified):**
- Apex `lanternroute.com` — verified in Resend (id `ecbaa109-5223-4249-bd56-954abb174c0f`). Kept as dormant optionality; not used for sending.
- Subdomain `hello.lanternroute.com` — verified in Resend (id `37b1423a-194c-46a7-bba2-81f9154ef209`). This is the production sender. DKIM+SPF+MX all in Namecheap.
- Reputation hedge: all real traffic sends from subdomain; apex reputation stays neutral.
- See memory: `project_resend_domain.md`

**Resume command:** `/gsd-execute-phase 27 --interactive`
  - Next: run end-to-end smoke test (form submit → inbox + Resend dashboard + Sanity nurtureJob), then write 27-03-SUMMARY.md, then start plan 27-04 (cancellation + unsubscribe + DMARC checkpoint)

Next up after phase 27: Phase 25 — Decision Engine Completion

## Phase Status

| # | Phase | Status | Plans Done |
|---|-------|--------|-----------|
| 0 | Code Quality Sweep | Complete | 3/3 |
| 1 | CI/CD + Infrastructure Foundation | Complete | 3/3 |
| 2 | Repositioning + Design Consistency Pass | Complete | 4/4 |
| 2.1 | Component Foundation + Design System Normalization | Complete | 3/3 |
| 2.2 | SEO + Performance + Code Quality | Complete | 3/3 |
| 2.3 | UX Fixes + Contact Form + UI Polish | Complete | 4/4 |
| 3 | Explore / Interactive Map | Complete | 2/2 |
| 4 | Product Enhancements | Complete | 4/4 |
| 5+6 | Content Sourcing + Blog Migration | Complete | melded scope |
| 7 | Homepage Hero + Visual Polish | Complete | 3/3 |
| 8 | Blog Infrastructure | Complete | — |
| 9 | Page Polish: Homepage | Complete | ad-hoc |
| 9.5 | Cross-Page Design Consistency | Complete | ad-hoc |
| 10 | Page Polish: Cruises | Complete | 1/1 |
| 11 | Page Polish: Tours | Complete | 2/2 |
| 12 | Page Polish: Explore | Complete | ad-hoc |
| 13 | Page Polish: Blog | Complete | ad-hoc |
| 14 | Page Polish: About | Complete | ad-hoc |
| 15 | Page Polish: Contact | Complete | via quick task |
| 16 | Cross-Site Design Verification | Complete | 2/2 |
| 18 | Contact Page Functional Fixes | Complete | 1/1 |
| 19 | Translation Quality | Complete | 1/1 |
| 20 | E2E Test Coverage | Complete | 2/2 |
| 21 | CI/CD Research + Improvement | Complete | 1/1 |
| 22 | Real Social Proof | Complete | 2/2 |
| 24 | Content Cleanup: Markdown Artifacts | Complete | 2/2 |
| 17 | Conversational Search | Complete | via quick task (HeroGuidedSelector typeform-style flow) |
| 23 | Cruise + Cabin Type Booking | Not Started | — |
| 25 | Decision Engine Completion | Not Started | — |
| 26 | Analytics & Tracking | Not Started | — |
| 27 | Email Collection | Not Started | — |
| 28 | Social Proof Patterns | Not Started | — |
| 29 | Content Quality Audit & Cleanup | Not Started | — |

---

## Decisions Needed Before Next Phase

| Decision | Blocks | Status |
|----------|--------|--------|
| Email service selection (Zoho SMTP / nodemailer) | Contact form transport | Pending — Resend removed, stub in place |
| Booking/conversion model (inquiry form vs external) | v2 BOOK-01 | Pending — deferred to v2 |
| Packages pricing model (fixed vs from-price variants) | v2 PKG-01 | Pending client input |

---

## Accumulated Context

### Roadmap Evolution

- Phase 25 removed: Payment Processing (2C2P) — vendor undecided, may use local fulfillment company instead. Removed from ROADMAP on 2026-04-11.
- Phase 5+6 melded: Phases 5 and 6 executed together in `05+06-content-sourcing-blog-migration/` due to a branching error. Phase 6 is not outstanding.
- Phases 25-28 added (2026-04-11): Decision Engine Completion, Analytics & Tracking, Email Collection, Social Proof Patterns — derived from PMF-GTM-STRATEGY.md.

---

## Session Notes

**2026-03-22 — Roadmap creation session**

- Research completed (HIGH confidence)
- Requirements defined: 18 v1 requirements, 5 v2 requirements
- ROADMAP.md created: 6 phases, 18 plans, 100% requirement coverage
- STATE.md initialized
- REQUIREMENTS.md traceability table to be updated

**2026-03-22 — Phase 01 Plan 01 execution**

- Installed Vitest 4.x with @testing-library/react, jsdom, v8 coverage
- Wrote 36 unit tests across 6 files: cn(), getIcon(), getAlternateLanguages(), JSON-LD generators, sanityFetch (mocked), i18n config
- Decision: Vitest 4.x requires @vitest/coverage-v8 as explicit peer dependency (differs from 3.x)
- Decision: Mutable mock state pattern for vi.mock() factories to avoid hoisting issues
- lcov.info produced in ./coverage/ — ready for Plan 02 CI integration
- Plan counter: 1 of 3 complete in Phase 01

**2026-03-22 — Roadmap revision session**

- Phase 2 repositioning clarified: broadening identity from Ha Long Bay cruise agency to Vietnam travel agency; Ha Long Bay content preserved
- Phase 3 plan 3.3 scoped to SEO-relevant markup and performance only (no keyboard nav / ARIA requirements)
- Phase 4 reframed: cruise content completeness audit + booking stub replace full cabin selection implementation
- Phase 5 renamed to "Blog Schema Migration" — scoped to schema migration only (1 plan)
- Phase 6 unchanged
- New Phase 7 "Blog Infrastructure" added: categories, reading time, JSON-LD (moved from old Phase 5)
- REQUIREMENTS.md: PROD-03 description updated to booking stub + content audit; INFR-01 phase label updated
- Total phases: 7

**2026-03-23 — Phase 02.3 Plan 03 execution**

- StickyMobileCTA: client component with IntersectionObserver, lg:hidden, pb-safe for iOS
- RelatedProducts: server component fetching 3 related products with sanityFetch + cache tags
- RELATED_CRUISES_QUERY and RELATED_TOURS_QUERY added to queries.ts
- Hero sentinel div added to cruise and tour detail pages
- Null guards: reviews only render when reviewCount > 0 and rating != null
- Accordion auto-expand: defaultValue set when itinerary.length === 1
- Tour price dedup (D-45): removed PriceDisplay from hero area — sidebar + sticky bar cover all viewports
- InquirySidebar top-20 pre-resolved — already consistent, no change needed (D-42)
- pb-20 lg:pb-0 on main to prevent sticky bar overlapping RelatedProducts on mobile
- Decision: InquirySidebar top-20 already consistent (D-42 pre-resolved)
- Decision: Tour hero price removed entirely — sidebar + StickyMobileCTA cover all viewports (D-45)
- Task 1 commit: 98ab499
- Task 2 commit: d9608f0

**2026-03-23 — Phase 02.3 Plan 04 execution**

- Added pt-6 to testimonial CardContent for proper top padding (D-43)
- Removed inline marginLeft from cruise sort select; uses parent gap-4 now (D-44)
- Replaced hardcoded hero image alt text with t("heroImageAlt") (D-47)
- Added heroImageAlt translation key to all 5 locale files (D-47)
- Replaced TripAdvisor: MapPin with TripAdvisor: Award in footer (D-48)
- D-40 and D-51 were pre-resolved: RegionCards already had lg:hidden; header uses text logo
- Decision: D-40 pre-resolved — RegionCards already had lg:hidden on root div
- Decision: TripAdvisor icon: Award chosen over MapPin (semantic: review platform, not location)
- Task 1 commit: 51f0fc8
- Task 2 commit: 16898f1

**2026-03-23 — Phase 02 Plan 03 execution**

- Fixed P0 usePathname import violation: header.tsx + mobile-nav.tsx now import from @/i18n/navigation
- Added CJK font fallback in globals.css via :lang(zh/ko/ja) selectors (system fonts, no bandwidth overhead)
- Added :lang(ko) word-break: keep-all to prevent Korean mid-syllable line breaks
- Added latin-ext subset to Plus Jakarta Sans for Vietnamese diacritics (ắ, ề, ộ, ụ)
- Added viewport-fit=cover to locale layout.tsx for iOS safe-area inset support
- Fixed Button lg size: h-10 -> h-11 (40px -> 44px touch target)
- Fixed hamburger button: size-9 -> size-11 (36px -> 44px touch target)
- Fixed footer social icons: size-9 -> size-11 (36px -> 44px touch target)
- Standardized tour filter sheet to rounded-t-2xl (matches cruise filter)
- Added apply/close button to tour filter sheet with results count
- Removed uppercase tracking-wide from cruise filter labels for CJK readability
- Fixed hero H1 leading-tight -> leading-snug for CJK line clearance
- Decision: CJK font via CSS :lang() selectors (system fonts, no Google Noto CJK bandwidth overhead)
- Decision: Filter labels — remove uppercase tracking-wide globally (simpler than locale-conditional)
- DSGN-03 requirement marked complete
- Task 1 commit: 1de2a01
- Task 2 commit: ab16555

**2026-03-23 — Phase 02 Plan 01 execution**

- Updated JSON-LD structured data: TravelAgency + WebSite descriptions now frame as Vietnam travel agency
- Updated TDD tests: new assertions for Vietnam framing in both JSON-LD generators
- Updated manifest: "GetGo Travel - Vietnam Travel Agency"
- Updated all 5 locale files: Vietnam identity, nav.talkToUs (removed bookNow), hero subheadline, ctaTitle, testimonialsDescription, common.viewDetails, imageGallery keys (4), about.ctaButton
- Fixed P0 location: standardized on Hanoi (not Ha Long) in contact/about/privacyNote across all locales
- Fixed P0 diacritics: "Tiếng Việt" (was "Tieng Viet") in ko.json and ja.json
- Fixed P1 #45: allRightsReserved now translated in ko.json ("모든 권리 보유.") and ja.json ("全著作権所有。")
- Fixed audit #1: about/page.tsx Button uses t("ctaButton") — distinct from t("ctaTitle") heading
- Added imageGallery i18n keys to all 5 locales (audit #21 and #33 prep — gallery component wiring in later plan)
- Updated CLAUDE.md: Vietnam travel agency positioning
- Updated docs/DESIGN.md: Users section Vietnam travel experiences
- Decision: zh.json tours.day stays "第" (suffix fix needs component change — deferred)
- REPO-01, REPO-02 requirements marked complete
- Task 1 commit: 6a80f6f
- Task 2 commit: [pending — sandbox blocked git commit, files staged]

**2026-03-23 — Phase 02.3 Plan 01 execution**

- ProductCard: removed "use client", removed Button, full-card Link wrapper, fromLabel/perGuestLabel props, highlights/locationLabel on ProductCardData
- EmptyState: new component with SearchX icon, wired into CruiseGrid and TourGrid
- ListingPageLayout: new shared component with headerClassName prop
- Cruises + Tours pages: warm-sand/50 tinted header div
- Blog page: h-full flex-col cards for consistent grid row heights
- Tour card: highlights mapped through GROQ → actions.ts → TourCardData; locationLabel from region name via t()
- queries.ts: highlights added to TOURS_LIST_FIELDS and TOURS_PAGINATED_FIELDS
- Homepage CTA: findYourCruise → Explore Vietnam, watchOurStory → About Us
- Blog detail CTA: readyToPlan → Ready to Explore Vietnam?
- Contact description: updated to mention cruise, tour, or travel experience
- All 5 locale files: added common.emptyStateBody, clearFilters, youMightAlsoLike, inquireNow
- Footer: privacy/terms spans → Link href=/privacy and /terms
- Token fixes: error.tsx, not-found.tsx x2, loading.tsx, region-cards.tsx, map-detail-view.tsx, contact/page.tsx
- Decision: ProductCard as server component — fromLabel/perGuestLabel props replace useTranslations hook
- Decision: locationLabel on ProductCardData (not separate prop) — tour grids set via item spread
- Decision: noResults unified to English placeholder across all 5 locales
- Task 1 commit: 2548cc3
- Task 2 commit: 8ba593e

**2026-03-23 — Phase 02.1 Plan 03 execution**

- Replaced ~121 raw text-neutral-900/700/600/500 tokens with semantic text-foreground/text-muted-foreground
- Normalized 8 page files + header + portable-text.tsx
- Header: bg-white/bg-white/95 -> bg-background/bg-background/95
- Header CTA: inline bg-golden-hour classes -> variant="golden-hour" (CVA-driven)
- Contact: bg-amber-50/50 -> bg-warm-sand/50
- Tour sub-headings: text-2xl font-bold -> text-xl font-semibold (matches cruise detail)
- Stars: fill-current text-golden-hour -> fill-golden-hour text-golden-hour
- Deviation: portable-text.tsx normalized (Rule 2) — acceptance criteria covers src/components/shared/ directory
- DSGN-06 already marked complete
- Task 1 commit: 77f2313
- Task 2 commit: 45d7e30
- Deviation commit: 56038fb

**2026-03-23 — Phase 02.1 Plan 02 execution**

- Updated 10 page files to use 5 shared components from Plan 01
- 5 listing pages use ListingPageLayout (cruises, tours, blog, explore, contact)
- Homepage: 3 SectionHeader replacements; About: 3 SectionHeader; Explore: 2 SectionHeader with label+icon variant
- 4 pages use CtaSection (homepage, about, explore, blog detail)
- Cruise + tour detail sidebars use InquirySidebar (top-20 normalized)
- Homepage featured cruises use ProductCard + ProductCardData mapping
- PriceDisplay used for cabin prices and tour above-fold price
- Decision: blog detail CTA uses blogDetail namespace keys, not common.ctaTitle (preserves specific content)
- Decision: explore CTA uses CtaSection className for rounded card wrapper
- DSGN-01, DSGN-02, DSGN-06 already marked complete from phase 02
- Task 1 commit: 8cc727f
- Task 2 commit: 5e221bc

**2026-03-23 — Phase 02 Plan 02 execution**

- Removed @custom-variant dark from globals.css (dead code, light mode only)
- Replaced all emerald-600 with text-primary/border-t-primary token
- Fixed homepage image priority: priority={i < 3} → priority={i === 0} (LCP fix)
- Replaced all amber-500 star ratings with text-golden-hour across all files
- Replaced bg-amber-50/50 testimonial background with bg-warm-sand token
- Replaced all teal-* classes with emerald-bay tokens (explore, cruise-filters, map components)
- Replaced bespoke link-buttons on explore CTA with Button component (P0 #7)
- Fixed cruise detail sticky sidebar top-8 → top-20 (P0 #8)
- urlFor() now enforces .auto("format").quality(80) defaults (P1 #38)
- Added LQIP/placeholder="blur" to gallery lightbox (P1 #40)
- Added useReducedMotion to FadeIn, StaggerChildren, StaggerItem (P1 #34)
- Added sr-only h2 to stats section (audit #2 — semantic heading for IA)
- StaggerGrid default breakpoint md: → sm: (mobile-first, P1 #30)
- Filter bar double padding removed: cruise-filters + tour-grid (P1 #29)
- Decision: urlFor() double .auto("format") calls are idempotent — harmless for existing callers
- Decision: Stats section bg-neutral-900 kept (not midnight-karst) — needed for white text contrast
- DSGN-01, DSGN-02, DSGN-06 requirements marked complete
- Task 1 commit: 9b5fcc6
- Task 2 commit: 1d4ae7d

**2026-03-23 — Phase 01 Plan 03 execution**

- Created locale-aware 404 page at `src/app/[locale]/not-found.tsx` with header-based locale detection
- Added catch-all `[locale]/(site)/[...slug]/page.tsx` to trigger locale not-found boundary for unmatched routes
- Fixed pre-existing bug: root `not-found.tsx` used `@/i18n/navigation` Link (requires IntlContext) — changed to `next/link`
- Added notFound translations to all 5 locale files (en, vi, zh, ko, ja)
- 4 E2E tests passing: English/Vietnamese/Korean 404 content + homepage navigation
- Decision: not-found.tsx at `[locale]/` level (not inside route group) — App Router boundary scope requires this
- Decision: special files (not-found.tsx) must read locale from X-NEXT-INTL-LOCALE header, params unavailable
- INFR-04 requirement marked complete

**2026-03-24 — Phase 03 Plan 01 execution**

- Changed halong region href from /cruises to /tours?region=halong (D-02)
- Added seeTours and regionsCarouselLabel i18n keys to all 5 locale files
- Wrapped VietnamMap in Suspense boundary on explore/page.tsx (required for useSearchParams)
- Refactored VietnamMap to URL-driven state via useSearchParams + router.replace
- Section selection updates ?section=north|central|south param; back button clears it
- Added useReducedMotion from framer-motion; MasterView and DetailView use transition duration 0 when active
- RegionCard "See tours" CTA added with arrow icon using t("seeTours")
- All region links are crawlable <a href> to /tours?region={id}
- Decision: useSearchParams imported from next/navigation (permitted exception — not in @/i18n/navigation)
- Decision: halong routes to /tours?region=halong — single link per region per D-02
- EXPL-01, EXPL-02 requirements marked complete
- Task 1 commit: 8c9db37
- Task 2 commit: eb999d1

**2026-03-24 — Phase 03 Plan 02 execution**

- Created RegionCarousel (Embla) replacing static RegionCards grid on mobile explore page
- Carousel uses flex-[0_0_72vw] cards with partial overflow to signal scrollability
- Dot pagination via emblaApi.scrollSnapList() + on("select") listener
- region-carousel.tsx: role="region", aria-label, lg:hidden, placeholder="blur", bg-emerald-bay dots
- explore/page.tsx: RegionCards → RegionCarousel + Suspense boundary for VietnamMap
- Fix: vietnam-map.tsx router.replace → router.push for section selection (browser back requires push)
- Added 4 new E2E tests: URL state, browser back, deep-link, mobile carousel (all pass)
- Updated existing mobile test: removed /cruises selector (all links now /tours?region=)
- Decision: router.push for section selection (Plan 01 used replace — browser back didn't work)
- Decision: raw useEmblaCarousel over shadcn wrapper (direct scroll snap control)
- EXPL-03 requirement marked complete
- Task 1 commit: 76e5724
- Task 2 commit: ad458b7
- Awaiting: checkpoint:human-verify (Task 3)

**2026-03-24 — Phase 04 Plan 01 execution**

- Added inclusions, exclusions, bestFor fields to cruise-translation.ts schema
- Added bestFor field to tour-translation.ts schema (tours already have includes/excludes)
- Updated GROQ queries: cruiseListTranslation, cruiseFullTranslation, tourTranslationFields, TOURS_LIST_FIELDS, TOURS_PAGINATED_FIELDS
- Added inclusions?, exclusions?, bestFor? to SanityCruise in types.ts
- Added bestFor? to SanityTour in types.ts
- Regenerated types.generated.ts via sanity typegen generate
- Created InclusionsExclusions shared component (Check/X icon lists, returns null when empty)
- Created BestForBadge shared component (jade-mist styled, non-interactive display badge)
- Extended ProductCard with bestFor? on ProductCardData and bestForLabels? on props
- Added 10 bestFor_ keys + booking + listing + cruiseDetail keys to all 5 locales
- Decision: ProductCard server component pattern — bestForLabels prop (Record<string,string>) avoids useTranslations hook
- Decision: InclusionsExclusions uses includes/excludes naming (matches tour schema), callers map cruise.inclusions at call site
- PROD-01, PROD-02 requirements marked complete
- Task 1 commit: 0779f0c
- Task 2 commit: 48fff55
- Task 3 commit: f8e8671

**2026-03-24 — Phase 04 Plan 02 execution**

- Wired BestForBadge into cruise detail page hero metadata area (full set, no slice)
- Added InclusionsExclusions section to cruise detail page (after itinerary, before cabin types)
- Wired BestForBadge into tour detail page hero metadata area
- Replaced inline includes/excludes rendering in tour detail with shared InclusionsExclusions component
- Added bestFor to cruiseCards mapping in cruises/page.tsx
- Added bestFor to TourCardData mapping in tours/actions.ts
- Added bestForLabels to CruiseGrid and TourGrid client components (using useTranslations)
- Added bestForLabels and bestFor to homepage featuredCruiseCards
- Decision: Client components (CruiseGrid, TourGrid) build bestForLabels internally using useTranslations — avoids prop drilling
- Decision: Homepage (server component) builds bestForLabels via getTranslations for direct ProductCard usage
- Task 1 commit: c152ae9
- Task 2 commit: 02cb1eb

**2026-03-24 — Phase 04 Plan 03 execution**

- Created BookingStub client component (date picker, guest counter, cabin selector)
- URL state via useSearchParams + router.replace({ scroll: false }) for cabin, checkin, guests params
- ARIA: aria-label on decrease/increase buttons, aria-live="polite" on count, role="radiogroup" on cabin list
- Book Now navigates to /contact with product, type, cabin, checkin, guests pre-filled
- BookingStub: hidden lg:block (desktop only) — mobile continues using StickyMobileCTA
- Wrapped BookingStub in Suspense on cruise detail page (required for useSearchParams in RSC)
- Replaced InquirySidebar import with BookingStub, removed bookingFeatureIcons array
- Added getTranslations("booking") as tb to cruise detail page
- Created scripts/audit-cruise-content.ts: queries all cruises, checks 8 content fields
- Per-cabin checks: image, description, price > 0
- Markdown report output to scripts/output/cruise-content-audit.md (now gitignored)
- Decision: BookingStub desktop-only (hidden lg:block) — mobile uses StickyMobileCTA per plan spec
- Decision: scripts/output/ gitignored — generated audit data excluded from VCS
- PROD-03 requirement marked complete
- Task 1 commit: 7579fd5
- Task 2 commit: 9449ade

---

### Quick Tasks Completed

| # | Description | Date | Commit | Status | Directory |
|---|-------------|------|--------|--------|-----------|
| 260322-v6d | Phase 0 follow-up: Biome warnings + typegen fix | 2026-03-22 | fe0e12d, 65de7c5 |  | [260322-v6d](./quick/260322-v6d-phase-0-follow-up-fix-biome-warnings-ret/) |
| 260322-whq | Establish Playwright E2E baseline tests (22 tests) | 2026-03-22 | 21ca49a |  | [260322-whq](./quick/260322-whq-establish-playwright-e2e-baseline-tests-/) |
| 260322-wvq | Update README for developer onboarding | 2026-03-22 | 595bb26 |  | [260322-wvq](./quick/260322-wvq-update-readme-for-developer-onboarding-r/) |
| 260323-nso | Expand E2E test coverage (22 new tests: filters, gallery, contact, legal) | 2026-03-23 | f2ce76d, ea16402 |  | [260323-nso](./quick/260323-nso-expand-e2e-test-coverage-for-phase-2-3-u/) |
| 260324-gej | Fix husky pre-commit hook (chmod +x) | 2026-03-24 | 57003c7 |  | [260324-gej](./quick/260324-gej-set-up-husky-pre-commit-hooks-with-biome/) |
| 260324-hc0 | Optimize CI pipeline: parallelize jobs, merge build+e2e | 2026-03-24 | e08bd07 |  | [260324-hc0](./quick/260324-hc0-optimize-ci-pipeline-parallelize-jobs-me/) |
| 260328-0jx | Fix audit v2 findings: mechanical cleanups + substantive fixes | 2026-03-28 | 741139f, 6531cad |  | [260328-0jx](./quick/260328-0jx-fix-audit-v2-findings-mechanical-quick-w/) |
| 260328-1sa | Fix critical audit findings: XSS, sitemap _updatedAt, not-found Link | 2026-03-28 | 964dd60, 86382e8 |  | [260328-1sa](./quick/260328-1sa-fix-critical-audit-findings-xss-sanityfe/) |
| 260328-23c | SEO structured data: @graph, @id, inLanguage, listing JSON-LD, Article schema | 2026-03-28 | e9b5c52 |  | [260328-23c](./quick/260328-23c-seo-structured-data-batch-json-ld-graph-/) |
| 260328-qut | Merge region/destinations into regions array | 2026-03-28 | bb33086, 0a838a1 |  | [260328-qut](./quick/260328-qut-merge-region-destinations-into-regions-a/) |
| 260329-b42 | Migrate 78 cruise-as-tour products: schema + migration script | 2026-03-29 | 10c72a2, 263adfa |  | [260329-b42](./quick/260329-b42-migrate-78-cruise-as-tour-products-delet/) |
| 260404-soy | Extend content cleanup: tour translations + cruise table/image/br markdown | 2026-04-04 | 113b9b1 |  | [260404-soy](./quick/260404-soy-extend-content-cleanup-tour-translations/) |
| 260406-eql | Dynamic brand name based on domain (GetGo Travel / Lantern Route) | 2026-04-06 | 5fe771e |  | [260406-eql](./quick/260406-eql-dynamic-brand-name-based-on-domain-getgo/) |
| 260411-w0d | Encrypt .env.local with dotenvx, remove from gitignore | 2026-04-11 | 2bc8b63 |  | [260411-w0d](./quick/260411-w0d-migrate-plaintext-env-local-secrets-to-d/) |
| 260412-2jh | Extract ProductDetailHeader + 4 detail page components (tour/cruise/blog) | 2026-04-12 | 93f18e1, ea3dd6b, 4d03fdb, a2460f8 |  | [260412-2jh](./quick/260412-2jh-extract-productdetailheader-shared-compo/) |
| 260412-57l | Refactor hero-section to single responsive layout, remove duplicate HeroGuidedSelector | 2026-04-12 | 1d799c3, 336f972 |  | [260412-57l](./quick/260412-57l-refactor-hero-section-to-single-responsi/) |
| 260412-5t1 | Move catalogue filtering to server-side, CruiseGrid+TourGrid now server components | 2026-04-12 | 9a6a8cf, 5cd1d70, 4966f1b, 1b3e956, d971b13 |  | [260412-5t1](./quick/260412-5t1-move-catalogue-filtering-to-server-side-/) |
| 260429-n1o | Sanity i18n extraction + LLM translation pipeline (3 CLIs, Opus 4.7 default, two-step patch-then-apply) | 2026-04-29 | 405ec7f, e762800, 20dc965, 43a4558 | Needs Review | [260429-n1o](./quick/260429-n1o-build-sanity-i18n-extraction-llm-transla/) |
| 260429-p28 | Multi-provider translation (Anthropic+Google+OpenAI) + automated benchmark harness (rules + Opus judge) | 2026-04-29 | 78ef7bf, 5d9100b, fc8631e, a82316a, cfe3bc3, 53bd86d, a8a8b30, 85352e6 | Needs Review | [260429-p28](./quick/260429-p28-multi-provider-translation-automated-ben/) |

**2026-03-30 — Phase 07 Plans 01+02 execution (worktree: agent-ab2cc8ef, branch: feat/phase-7)**

- Generated watercolor Vietnam map artwork via AI (cutout version, transparent bg via sharp)
- Built GSAP MotionPath animation: motorbike follows hand-tuned route across 10 landmarks
- Generated 8-angle motorbike sprites via Gemini 2.5 Flash Image, processed with sharp (128x128 webp, ~3-8KB each)
- Sprite-swap system: GSAP heading angle → nearest 45° sprite, counter-rotated to stay upright
- HeroSection client component: desktop side-by-side (map left, text+search right), mobile stacked
- Headline/subheadline from Sanity siteSettings with i18n fallback
- Integrated HeroSection into homepage, replacing full-bleed hero image
- Header: removed transparent mode (solid always, box-shadow always)
- Listing page padding reduced: py-16 sm:py-20 → py-6 sm:py-9 (listing-page-layout.tsx)
- Desktop hero: bottom padding only; Mobile hero: map scrolls with content
- Red landmark dots removed from production (dev mode only, draggable for position tuning)
- Commit 78bf664: sprite swap + cutout map
- Commit 5c8ad5a: homepage integration + nav/spacing fixes
- Branch: feat/phase-7 (worktree, not merged to main yet)
- Remaining: Plan 03 (visual polish / remaining hero refinements)
- Known issues: Mekong Delta label missing from map image (9 of 10 landmarks labeled), motorbike angle slightly off between Phong Nha→Hoi An

**2026-04-01 — Phase 10 Plan 01 execution (worktree: agent-af764449, branch: perf/en-only-ssg)**

- Added results count text ("N cruises" / "N of M cruises") above product grids on /cruises and /tours listing pages (D-06)
- CruiseGridInner and TourGridInner: compute and render resultsText inline using existing cruisesCount/toursCount/cruisesFiltered/toursFiltered i18n keys
- BookingStub: added decreaseGuests/increaseGuests to BookingStubLabels interface; replaced hardcoded English aria-labels with i18n labels prop values (D-08)
- BookingStub typography: text-xs → text-sm for checkInDate, guests, cabinType labels and noPaymentNote (D-11)
- booking.bookNow: "Book Now" → "Request to Book" across all 5 locale files (lower-pressure CTA per DESIGN.md)
- booking.decreaseGuests and booking.increaseGuests added to all 5 locale files
- Cruise filter sections reordered: price → duration → location → rating → bestFor (was duration → location → rating → price → bestFor) to match tours pattern (D-05)
- Decision: cruise filter section ordering: price first aligns with tours
- Decision: results count rendered inline in grid inner component (FilterBar's resultsText only visible in mobile sheet button, not above grid)
- Decision: bookNow "Request to Book" wording — lower-pressure per DESIGN.md
- Task 1 commit: ef31daf
- Task 2 commit: 8358337
- Task 3 commit: cfdf797

**2026-04-01 — Phase 11 Plan 01 execution**

- Moved ImageGallery from src/components/cruise/image-gallery.tsx to src/components/shared/image-gallery.tsx (zero logic changes)
- Updated cruise detail page import to @/components/shared/image-gallery
- Wired ImageGallery into tour detail page with gallery-or-single-hero conditional
- galleryImages: mainImage first, then gallery[] entries (consistent with cruise pattern)
- Render condition: tour.gallery?.length > 0 (source Sanity data, not derived array)
- hero-sentinel div preserved after gallery/fallback block
- Removed pre-existing unused locales import from tours/[slug]/page.tsx (Rule 1 auto-fix)
- Decision: Check tour.gallery?.length > 0 (source data), not galleryImages.length (derived array always has mainImage)
- Task 1 commit: 605cb46
- Task 2 commit: 61ae448

**2026-04-01 — Phase 11 Plan 02 execution**

- Reordered TourFilters sections array: price moved from index 2 to index 0 (region moved from 0 to 2)
- New order: price → duration → region → bestFor (matches Phase 10 cruise filter order)
- Normalized tour detail grid: lg:grid-cols-3 + lg:col-span-2 → lg:grid-cols-[1fr_340px], mt-12 → mt-8, gap-12 → gap-8
- H1 changed from font-bold to font-semibold — enforces Phase 10 two-weight rule (400 body / 600 semibold)
- Visual QA checkpoint approved: filters price-first, 340px sidebar correct, H1 semibold, mobile single-column correct
- CJK locale tours not yet translated (N/A for locale rendering checks)
- Pre-existing duplicate React key in cruise grid (halong-bay-luxury-cruise) noted, out of Phase 11 scope
- Decision: Filter order: price → duration → region → bestFor — aligns tours with Phase 10 cruise pattern
- Decision: Fixed 340px sidebar via named column template — prevents CJK reflow on long strings
- Decision: font-semibold H1 — Phase 10 two-weight rule enforced across both product types
- Task 1 commit: 1bfe523
- Task 2 commit: aa98b8b
- Phase 11 complete (2/2 plans done)

## Continuity Notes

- **Next up:** Execute types.ts migration (260328-2kf) — plan + research ready at `.planning/quick/260328-2kf-migrate-hand-written-sanity-types-ts-to-/`
- **Also done this session (not tracked as quick tasks):** defineQuery migration for all GROQ queries, global-error.tsx improvement, Suspense fallback skeletons on detail pages (A2)
- **Remaining audit items:** See updated list in conversation — biggest are #23 (webhook HMAC), #25 (filter duplication), #19 (amber stars), plus ~15 medium items
- The `feature/explore-interactive-map` branch is active and has real work in progress. Do not abandon or rebase carelessly.
- 11 regions exist (expanded from 9 on 2026-03-22): includes `northeast` and `southCoast`.
- Blog migration (INFR-01 / Phase 5.1) must be done before blog content volume exceeds ~10 posts — currently low risk.
- `bestFor` tags (PROD-02) require translations in all 5 locale files — set aside time for translation coordination.
- Blog detail E2E test skipped (2026-03-23): 0 blog posts → SSG page never pre-rendered → `sanityFetch`'s `draftMode()` call triggers static-to-dynamic error at runtime. Fix tracked as Plan 7.0 in ROADMAP.md. Research: `.planning/quick/260323-blog-static-dynamic/RESEARCH.md`.
- Contact form resolver fixed (2026-03-23): Schema was in `"use server"` file, losing methods during serialization. Extracted to `src/lib/schemas/contact.ts` shared module. Using `zodResolver` from `@hookform/resolvers/zod` (v5 supports both zod v3 and v4 natively). All 7 validation tests pass.

**2026-04-02 — Phase 14 Plan 01 execution (Tasks 1+2)**

- Added `generatePersonJsonLd` to structured-data.ts: Person schema with name + jobTitle only (no worksFor/image per user decision)
- Restructured About page: removed stats row + values card grid; added WhyChooseSection reused from homepage
- Rebuilt team section as alternating editorial layout: photo-left/right at lg+, single-column mobile, large rectangular photos (lg:aspect-[3/4])
- Person JSON-LD wired into @graph with team member data
- Content robustness: photo fallback placeholder, role guard for missing roles
- Decision: Person JSON-LD keeps name + jobTitle only -- no worksFor/image (keep simple per user decision)
- Decision: WhyChooseSection reused verbatim -- wrapping div provides only py-16 sm:py-24
- Decision: FadeIn direction=up for all team members (not alternating L/R) -- avoids mobile confusion per RESEARCH.md Pitfall 4
- Task 1 commit: 2c90373
- Task 2 commit: 6cc8543
- Task 3 (checkpoint:human-verify) pending visual QA approval

**2026-04-03 — Phase 15 Plan 02 execution (Task 1 complete)**

- Scaffolded Collapsible component manually from radix-ui (shadcn CLI fails in pnpm workspace worktree)
- Added officeDetails i18n key to all 5 locale files
- Channel buttons (Email, Call, WhatsApp, Zalo) now appear above the form on mobile (block lg:hidden)
- Sidebar channels desktop-only (hidden lg:block) via duplicate-render pattern
- Sidebar Card wrapper removed — channels as bare div
- Office details collapsible on mobile (Collapsible), always visible on desktop
- Google Maps embed always visible (outside Collapsible)
- Sidebar FadeIn: space-y-6 -> flex flex-col gap-6 (D-08 pattern)
- Decision: Duplicate-render pattern for channels (not CSS order) — simpler, DOM order matches visual
- Decision: Collapsible manually scaffolded from radix-ui (shadcn CLI pnpm workspace issue)
- Task 1 commit: 62821be
- Task 2 (checkpoint:human-verify) pending visual QA approval

**2026-04-03 — Phase 21 Plan 01 execution**

- Fixed Next.js build cache key: scope to next.config.ts + pnpm-lock.yaml only (was src/**)
- Added size-limit@12.0.1 + @size-limit/file@12.0.1 as devDependencies
- Added size-limit config in package.json: 3.5 MB gzip threshold for total JS chunks
- Added pnpm run size script; wired into build-and-e2e CI job after pnpm run build
- Re-enabled Playwright E2E in CI: replaced 21-line commented cache block with 3 clean steps
- Playwright install strategy: unconditional --with-deps (no browser cache) per official docs
- Decision: size-limit threshold 3.5 MB gzip (+25% over 2.8 MB baseline) for growth headroom
- Decision: No Playwright browser cache -- cache restore time ≈ download time for Chromium
- Decision: Cache key scoped to next.config.ts only -- src/** was busting 19 MB incremental cache on every PR
- Task 1 commit: 9f13c72 (ci.yml: cache key + E2E re-enable)
- Task 2 commit: 7bc8610 (package.json: size-limit dependency + config)

---
*STATE.md initialized: 2026-03-22*
