# Project Research Summary

**Project:** GetGo Travel — Vietnam travel agency website
**Domain:** Editorial travel agency (cruise + tour + packages) — launch-ready additions to existing Next.js 16 + Sanity v3 app
**Researched:** 2026-03-22
**Confidence:** HIGH

## Executive Summary

GetGo Travel is more complete than a typical travel agency site at this stage — cruise/tour/blog pages are built, 5-locale i18n works, SEO is wired — but three critical gaps block launch: the contact form submits to nothing, there is no inquiry/booking flow, and the Packages product type doesn't exist yet. The site looks done but isn't. Scam anxiety is the #1 conversion barrier for this audience, and dead CTAs and a non-functional contact form are exactly the signals that trigger it.

The recommended approach is to ship in dependency order: CI/CD gate first (so regressions are caught), then the contact form backend + inquiry flow (the conversion foundation everything else builds on), then the Packages product type (extending the established tour pattern), then the interactive explore map (currently in progress, with accessibility and performance work required). Content population must run in parallel from the beginning — the editorial, photography-heavy design collapses without real content.

The main risks are deferring the booking model decision (which gates all conversion UI work), i18n drift as new features ship, and the explore/map page accumulating accessibility and performance debt. All three have concrete mitigation steps and can be addressed proactively if the build order and PR checklist enforce them.

## Key Findings

### Recommended Stack

The existing stack (Next.js 16, Sanity v5, next-intl, react-hook-form + zod, Framer Motion, Biome) is already well-chosen and should not be augmented casually. The only justified additions at launch are a testing foundation and an email sending service. See [STACK.md](STACK.md) for full detail.

**Core technology additions:**
- **Vitest + @testing-library/react v16 + msw**: Unit/integration test runner — native ESM, React 19 compatible, no babel config overhead. Use instead of Jest.
- **@playwright/test**: E2E smoke tests for critical paths (contact form, locale switching, detail page loads). Run on main only, not PRs.
- **Resend + react-email**: Transactional email for contact form — first-class Next.js App Router integration, JSX templates, generous free tier. Alternative: Zoho Mail SMTP via nodemailer if Zoho Mail is already provisioned.
- **Zoho CRM v7 REST API (no SDK)**: Zoho env vars are already configured. Wire via fetch with OAuth2 refresh token pattern — the official SDK is outdated and poorly typed.

**What not to add:** Stripe, Storybook, Sentry, tRPC, Prisma, Auth.js, Redis, Zustand. None are in scope for v1.

### Expected Features

See [FEATURES.md](FEATURES.md) for full detail, dependency tree, and competitor analysis.

**Must have — table stakes (P1, launch blockers):**
- Working contact form — email delivery to agency inbox. Dead form = broken business signal.
- Inquiry CTA on cruise/tour detail pages — links to contact with product name pre-filled via query param.
- WhatsApp deep-link button — floating on mobile. Universal in SE Asian travel; trivial to add.
- Privacy policy page — required before any form collects user data (GDPR, Western audience).
- Google Maps embed on contact page — replace current grey placeholder.
- Packages product type — Sanity schema + listing + detail pages. Core product expansion.
- Inclusions/exclusions section on cruise detail — tours have it; cruises need parity.
- Locale-aware 404 within `[locale]` segment.

**Should have — competitive differentiators (P2, post-launch):**
- Zoho CRM lead creation on form submission.
- Contextual inquiry sheet/modal on product pages (upgrade from query-param link).
- "Best for" traveler type tags on product cards.
- Availability notes field in CMS (honest urgency — no fake countdown timers).
- Blog inline product CTAs.
- Locale-specific messenger links (KakaoTalk for ko, LINE for ja).
- Video embeds on product detail pages.

**Defer — v2+:**
- Cruise comparison feature (side-by-side cabin/price/duration).
- Browser-local favorites (localStorage, no auth).
- Itinerary route map visualization.
- Structured availability calendar.

**Anti-features to explicitly avoid:** Live chat widgets, fake urgency/countdown timers, on-site payment, aggregator-style price comparison, TripAdvisor API scraping, multi-language AI chat.

### Architecture Approach

New features follow three established patterns already in the codebase: (1) parent+child Sanity schema for all locale-aware content types, (2) server action for paginated listing fetches, (3) Route Handler for form submission with Zod validation → email → non-blocking CRM. Packages mirror the tour implementation almost exactly — reuse `ProductCard`, `StaggerGrid`, and the GROQ coalesce translation pattern. See [ARCHITECTURE.md](ARCHITECTURE.md) for build order and data flow diagrams.

**Major components to build:**
1. `api/contact/route.ts` — POST handler: Zod validate → Resend/nodemailer email → non-blocking Zoho CRM push.
2. `ContactForm` client component — extracted from `contact/page.tsx`; handles loading/toast state via sonner.
3. `inquiry-form.tsx` (shared) — reusable inline inquiry form for cruise, tour, and package detail pages; accepts `{ productName, productSlug, productType }` props.
4. `sanity/schemas/package.ts` + `package-translation.ts` — parent+child, mirrors tour schema.
5. `packages/page.tsx` + `packages/[slug]/page.tsx` + `packages/actions.ts` — listing and detail pages following tour pattern exactly.
6. `.github/workflows/ci.yml` — lint → typecheck → test → build (→ e2e on main only).

### Critical Pitfalls

See [PITFALLS.md](PITFALLS.md) for full detail, warning signs, and recovery strategies.

1. **Non-functional contact form at launch** — Wire to email + CRM before launch, not as a follow-up. Trust damage from a dead form is unrecoverable with a 14–60 day decision cycle.
2. **i18n drift as features ship** — Every new page must update all 5 `messages/{locale}.json` files before merging. Enforce in PR checklist. `tsc --noEmit` in CI catches missing key types.
3. **Explore/map accessibility and performance debt** — SVG regions need `role="button"`, `aria-label`, and `onKeyDown` handlers. Region images must use `next/image` with LQIP. Defer loading region detail imagery until selection. Address during implementation, not in a separate a11y pass.
4. **Packages diverging from tour pattern** — Schema design review against `tour.ts` before writing any UI. Reuse `ProductCard`. Add `package` + `packageTranslation` to `typeToPath` in `src/app/api/revalidate/route.ts` at schema creation time.
5. **No CI gate allows regressions into main** — `.github/workflows/ci.yml` must exist before packages or booking features land. Even without tests, `tsc --noEmit + npm run build` catches most regressions.
6. **Content population bottleneck** — Treat content as a parallel workstream. Define a launch minimum (e.g., 6 cruises, 10 tours, 4 blog posts in EN + VI). The parent+child schema requires 5x the document creation — start early.
7. **blogPost migration deferred too long** — blogPost is still on the legacy per-locale pattern. Migrate to parent+child before blog content exceeds ~10 posts. Migration complexity scales with volume.

## Implications for Roadmap

Based on research, the following phase structure is suggested:

### Phase 1: CI/CD Foundation
**Rationale:** No other feature should land in main without type-check + lint gates. One bad deploy is enough motivation — better to never have one.
**Delivers:** `.github/workflows/ci.yml` (lint → typecheck → build), optional Vitest setup for utils/i18n/fetch, Playwright smoke scaffold.
**Avoids:** Pitfall 6 (no CI gate), regressions from packages/booking work.

### Phase 2: Contact Form Backend + Inquiry Flow
**Rationale:** The contact form is the conversion foundation. Inquiry CTAs, Zoho CRM, contextual pre-fill — all require a working POST handler first. This is the highest-value, lowest-risk unblocking action.
**Delivers:** `api/contact/route.ts`, `ContactForm` client component, `inquiry-form.tsx` (shared), WhatsApp deep-link button, privacy policy page, Google Maps embed.
**Uses:** Resend (or Zoho SMTP), react-email, Zoho CRM v7 REST API.
**Avoids:** Pitfall 2 (booking model undecided), Pitfall "non-functional form at launch."

### Phase 3: Packages Product Type
**Rationale:** Core product expansion the client needs. Schema must stabilize before content can be populated — start early to maximize content lead time. Follows established tour pattern exactly.
**Delivers:** `package.ts` + `package-translation.ts` schemas, `packages/page.tsx`, `packages/[slug]/page.tsx`, `packages/actions.ts`, `package-grid.tsx`, translation namespace in all 5 locale files, `typeToPath` update in revalidate route.
**Implements:** Parent+child Sanity pattern, server action pagination, `ProductCard` reuse.
**Avoids:** Pitfall 7 (packages diverges from tour pattern), Pitfall 3 (content bottleneck — schema unlocks content population).

### Phase 4: Explore / Interactive Map (Complete)
**Rationale:** Already in progress on this branch. Needs accessibility and performance hardening before merge to main. Region → product deep-link must work end-to-end.
**Delivers:** Keyboard-navigable SVG map, `next/image` LQIP for region images, `prefers-reduced-motion` fallback, lazy region detail loading, deep-link from region to filtered tour/cruise listing.
**Avoids:** Pitfall 5 (explore map a11y + performance debt).

### Phase 5: Content Population + Polish
**Rationale:** Once schemas are stable and form flows are wired, the editorial design needs real content to work. This phase closes the gap between technical completeness and launch readiness.
**Delivers:** Populated Sanity content (cruises, tours, packages, blog), blogPost migration to parent+child, cruise inclusions/exclusions parity, trust signals on detail pages, locale-aware 404.
**Avoids:** Pitfall 3 (content bottleneck), Pitfall 4 (repositioning copy misses touchpoints — run `grep -r "Ha Long Bay" src/` audit).

### Phase 6: Post-Launch Enhancements (v1.x)
**Rationale:** Add after core flows are validated and conversion patterns are understood.
**Delivers:** Zoho CRM lead creation, contextual inquiry modal/sheet, "best for" tags, availability notes field, blog inline CTAs, locale-specific messenger links (KakaoTalk/LINE), video embeds, terms of service page.

### Phase Ordering Rationale

- CI/CD before everything else — catches regressions during the high-velocity features phases.
- Contact form before Packages — the inquiry flow wiring is the dependency for all CTAs; packages needs a working inquiry form to be useful.
- Schema before UI in all phases — parent+child schemas must be registered before content can be added; content population time is the longest lead in the project.
- Explore map completion now — it's in progress on this branch; resolve it before the branch grows stale.
- Content and Polish after schema stability — populating content against a schema that's still changing wastes effort.

### Research Flags

Phases likely needing review during planning:
- **Phase 2 (Contact form):** Email service selection (Resend vs. Zoho SMTP) requires client input — do they already have Zoho Mail provisioned? Booking model decision must be made before inquiry form UI is finalized.
- **Phase 4 (Explore map):** SVG region keyboard navigation patterns may require iteration; ARIA roles for interactive SVG are non-trivial.

Phases with standard patterns (research phase can be skipped):
- **Phase 1 (CI/CD):** GitHub Actions with Next.js is well-documented; Biome + tsc patterns are already used locally.
- **Phase 3 (Packages):** Directly mirrors the tour implementation; no novel patterns required.
- **Phase 5 (Content/Polish):** CMS population and copy audits are execution work, not architecture decisions.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Verified against current `package.json`; Vitest/React 19/Resend compatibility confirmed in research |
| Features | HIGH | Based on direct codebase analysis + domain knowledge of travel agency conversion patterns |
| Architecture | HIGH | Based on direct codebase analysis of tour/cruise patterns; new features extend existing, not invent new |
| Pitfalls | HIGH | Derived from known codebase debt (CONCERNS.md, active branch state) + domain pattern analysis |

**Overall confidence:** HIGH

### Gaps to Address

- **Email service selection**: Resend is recommended but Zoho SMTP is viable if Zoho Mail is already provisioned. Requires client input before Phase 2 begins.
- **Booking model decision**: Inquiry form (recommended for launch) vs. external booking link (Bokun/FareHarbor). Must be documented in PROJECT.md Key Decisions before any booking UI is built. This decision gates Phase 2 scope.
- **Packages pricing model**: Multi-product bundle pricing (fixed price vs. from-price with variants) needs client decision before schema is finalized.
- **blogPost migration timing**: Currently deferred. Must be resolved before blog content publishing ramps up. Recommend as part of Phase 5 (Content + Polish).

## Sources

### Primary (HIGH confidence)
- `src/` codebase direct analysis — existing patterns (tour, cruise, contact, i18n routing, Sanity schemas)
- `package.json` — exact installed versions verified
- `.planning/codebase/ARCHITECTURE.md`, `CONCERNS.md`, `INTEGRATIONS.md`, `TESTING.md`
- `.planning/PROJECT.md` — scope boundaries, Zoho CRM status, booking model TBD

### Secondary (MEDIUM confidence)
- Vitest docs (vitest.dev) — React 19 + Next.js App Router compatibility
- @testing-library/react changelog — v16 confirmed as React 19 release
- Resend docs (resend.com/docs) — Next.js App Router integration pattern
- Playwright docs — `webServer` config for Next.js

### Tertiary (LOW confidence)
- Travel agency conversion pattern analysis — industry norms inferred from DESIGN.md anti-references and domain knowledge; not empirically validated against GetGo analytics

---
*Research completed: 2026-03-22*
*Ready for roadmap: yes*
