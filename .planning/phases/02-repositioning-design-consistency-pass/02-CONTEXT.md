# Phase 2: Repositioning + UI/UX Overhaul - Context

**Gathered:** 2026-03-23 (updated)
**Status:** Ready for planning (plans 02-05+ pending)

<domain>
## Phase Boundary

Plans 02-01 through 02-04 (repositioning, visual consistency, mobile responsiveness, logo) are complete. This updated context covers the **remaining 62-finding audit remediation** — a comprehensive UI/UX overhaul addressing findings from 6 specialist agents (UI Designer, UX Architect, Performance Benchmarker, SEO Specialist, Code Reviewer, Brand Guardian).

Scope: UX flow fixes, SEO/structured data completeness, UI polish via impeccable skills, performance fixes, and residual brand copy corrections. Does NOT include homepage revamp (deferred to new phase) or FAQ schema (deferred).

</domain>

<decisions>
## Implementation Decisions

### UX Flow Fixes
- **D-15:** Sticky bottom bar CTA on mobile detail pages (cruise + tour). Fixed bar with price + "Inquire Now" button, appears after scrolling past hero. Standard travel site pattern.
- **D-16:** CTA links to `/contact?product={slug}&type={cruise|tour}` — contact page reads URL params and displays "You're inquiring about: {product name}". Pre-fills hidden field for future CRM integration.
- **D-17:** ProductCard — make entire card a clickable link, remove the redundant button. Cleaner, avoids nested interactive elements (a11y).
- **D-18:** Add empty states with "Clear filters" button on cruise grid, tour grid, and blog listing when filters return 0 results.
- **D-19:** Homepage CTA text fixes only — change "Find Your Cruise" to broader wording, fix "Watch Our Story" to "About Us". NO homepage layout changes (deferred to Homepage Revamp phase).
- **D-20:** Blog detail CTA — change "Ready to Plan Your Ha Long Bay Cruise?" to broader Vietnam travel framing.
- **D-21:** Contact form description — update from "help you find the perfect cruise" to include tours.
- **D-22:** Mobile language switcher already exists next to hamburger — no changes needed. Auto-detect system language deferred.

### Contact Form
- **D-23:** Wire contact form to email via Resend (free tier, 100 emails/day) to `info.getgotravel@gmail.com`. Server action with validation, success toast. Includes product pre-fill from URL params.
- **D-24:** Zoho CRM integration deferred — when ready, swap email send for Zoho API call. Form UI/validation stays the same.

### SEO & Structured Data (fix all 13 findings)
- **D-25:** Add JSON-LD `TouristTrip` structured data to tour detail pages (matching cruise detail pattern).
- **D-26:** Fix blog OG image URL from relative to absolute (`BASE_URL` prefix).
- **D-27:** Fix sitemap to include all locales as primary entries (not just English).
- **D-28:** Add title template `%s | GetGo Travel` to layout metadata.
- **D-29:** Fix breadcrumb JSON-LD — last item URL should be current page, not homepage.
- **D-30:** Add `noindex` on tour/cruise 404 branches (when slug doesn't match).
- **D-31:** Fix `not-found.tsx` — replace `next/link` with `@/i18n/navigation`, replace `export const metadata` with `generateMetadata()`.
- **D-32:** Fix blog `generateStaticParams` to cross-product locales x slugs.
- **D-33:** Fix explore page — add OG image.
- **D-34:** Fix WebSite SearchAction — either point to a functional search URL or remove it.
- **D-35:** Add `TouristDestination` location to `TouristTrip` schema for Ha Long Bay.
- **D-36:** Fix "Watch Our Story" anchor text (misleading — implies video, links to text page).
- **D-37:** Skip FAQ schema — deferred to future phase when FAQ content exists.

### UI Polish (impeccable full pass)
- **D-38:** Run `/impeccable:audit` first to get baseline, then `/impeccable:polish` + `/impeccable:harden` for systematic fixes.
- **D-39:** Footer privacy/terms — change `<span>` to `<Link>` pointing to `/privacy` and `/terms` placeholder pages. Create basic placeholder pages for both.
- **D-40:** Explore page — add `lg:hidden` to `RegionCards` when map is visible (layout conflict fix).
- **D-41:** Fix blog card heights — add `h-full flex flex-col` for consistent height.
- **D-42:** Fix cruise/tour detail sticky sidebar offset inconsistency (`top-20` vs `top-24`).
- **D-43:** Fix testimonial card padding — add `pt-*` to `CardContent`.
- **D-44:** Fix cruise filters sort select spacing (`ml-6` → consistent).
- **D-45:** Fix tour detail price duplication — hero and sidebar both show `text-3xl` price.
- **D-46:** About page team photos — FALSE POSITIVE. Photos load from Sanity correctly. No action.
- **D-47:** Fix homepage hero alt text — make locale-aware via translations.
- **D-48:** Fix TripAdvisor icon mapping — uses MapPin instead of proper icon.

### Performance Fixes (all 9 findings)
- **D-49:** Fix `lazy.tsx` — animation components using `ssr: false` hurt LCP and cause CLS. Render a static fallback server-side.
- **D-50:** Fix `sanityFetch` default — add time-based `revalidate: 3600` as fallback when webhook-based revalidation fails.
- **D-51:** Fix dual `priority` logo images — only the visible one should have `priority`.
- **D-52:** Fix cruise detail double-fetch — wrap query in `React.cache()` so `generateMetadata` and page body share the result.
- **D-53:** Fix `StaggerGridItem` — add `prefers-reduced-motion` check (motion-safe prefix).
- **D-54:** Evaluate `ProductCard` as server component — currently client-only for `useTranslations`. Consider passing translations as props.
- **D-55:** Fix header scroll handler — debounce or throttle to avoid re-renders every tick.
- **D-56:** Remove unused sidebar CSS variables.
- **D-57:** Remove unused `Counter` component from animation chunk.

### Residual Code Quality
- **D-58:** Fix `revalidateTag` signature — remove silent second argument.
- **D-59:** Add try/catch around `request.json()` parse in revalidate route.
- **D-60:** Fix unsafe `lqip as string` cast in explore page.
- **D-61:** Fix array index used as `key` in image-gallery and inclusion/exclusion lists.
- **D-62:** Fix `useSearchParams` — wrap cruise filters in Suspense boundary.
- **D-63:** Fix contact page JSON-LD email mismatch (`info@getgotravel.com` vs `info.getgotravel@gmail.com`).

### Claude's Discretion
- Impeccable audit/polish execution details
- Specific spacing values for testimonial padding, sidebar offsets
- Server action implementation details for contact form (Resend config)
- How to handle WebSite SearchAction (remove vs point to functional URL)
- Privacy/terms placeholder page content
- Exact debounce/throttle approach for header scroll handler

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Audit Source (primary input for plans 02-05+)
- `.planning/phases/02-repositioning-design-consistency-pass/02-6-AGENT-AUDIT.md` — 62 findings from 6-agent quality audit, categorized by severity

### Phase Scope
- `.planning/ROADMAP.md` — Phase 2 original scope (plans 2.1-2.4 complete) + success criteria
- `.planning/REQUIREMENTS.md` — DSGN-01 through DSGN-06, REPO-01, REPO-02

### Design Direction
- `docs/DESIGN.md` — Brand personality, aesthetic direction, color palette, design principles

### Key Files to Fix
- `src/components/shared/product-card.tsx` — Make clickable, remove button
- `src/components/layout/footer.tsx` — Fix dead spans to links
- `src/app/[locale]/(site)/contact/page.tsx` — Wire form, read URL params
- `src/app/[locale]/(site)/tours/[slug]/page.tsx` — Add JSON-LD, fix Twitter card
- `src/app/[locale]/(site)/blog/page.tsx` — Fix OG image URL
- `src/app/[locale]/(site)/explore/page.tsx` — Fix layout conflict, OG image
- `src/app/[locale]/layout.tsx` — Add title template
- `src/app/api/revalidate/route.ts` — Fix revalidateTag signature, add error handling
- `src/lib/structured-data.ts` — Fix breadcrumb URL, add tour JSON-LD
- `src/components/animations/lazy.tsx` — Fix SSR rendering
- `src/sanity/lib/fetch.ts` — Add revalidate fallback
- `src/components/layout/header.tsx` — Fix scroll handler, logo priority
- `messages/en.json` — CTA text fixes (+ all locale files)

### Completed Plans (DO NOT re-do)
- `.planning/phases/02-repositioning-design-consistency-pass/02-01-PLAN.md` — Repositioning done
- `.planning/phases/02-repositioning-design-consistency-pass/02-02-PLAN.md` — Visual consistency done
- `.planning/phases/02-repositioning-design-consistency-pass/02-03-PLAN.md` — Mobile responsiveness done
- `.planning/phases/02-repositioning-design-consistency-pass/02-04-PLAN.md` — Logo done

### Prior Phase Context
- `.planning/phases/00-code-quality-sweep/00-CONTEXT.md` — Phase 0 decisions (Product abstraction, ISR strategy)
- `.planning/phases/01-ci-cd-infrastructure-foundation/01-CONTEXT.md` — Phase 1 decisions (CI pipeline)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/structured-data.ts` — Central JSON-LD generation; extend for tour `TouristTrip` schema
- `src/components/ui/` — shadcn/ui primitives for consistent UI fixes
- `cn()` utility — class merging with tailwind-merge
- `src/lib/constants.ts` — `BASE_URL` constant for absolute URL fixes
- `src/lib/i18n-metadata.ts` — `getAlternateLanguages()` for sitemap locale fixes

### Established Patterns
- Container: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`
- Color system: OKLch-based Tailwind 4 colors
- i18n: `getTranslations("namespace")` server-side, `useTranslations("namespace")` client-side
- Metadata: async `generateMetadata()` with `setRequestLocale(locale)`
- Server actions: `src/app/[locale]/(site)/tours/actions.ts` — existing pattern to follow for contact form

### Integration Points
- `messages/{locale}.json` — CTA text updates across all 5 locales
- Resend API — new dependency for contact form email
- `next/image` priority — only one logo variant should have `priority`
- `React.cache()` — wrap shared queries to deduplicate fetches

</code_context>

<specifics>
## Specific Ideas

- User confirmed team photos load from Sanity correctly — audit false positive
- User wants Zoho CRM integration eventually — build contact form with email now, swap to CRM API later
- User wants homepage revamp as separate phase with NLP search filter — not Phase 2 scope
- Mobile language switcher already exists — auto-detect system language deferred
- Impeccable skills should be used in tandem with GSD for systematic UI audit and fix pass
- FAQ schema deferred until real FAQ content exists

</specifics>

<deferred>
## Deferred Ideas

### Homepage Revamp (new phase)
Client wants complete homepage redesign with natural language search filter (LLM-powered) and possibly moving region cards from explore page to homepage. Needs its own UX/design research phase.

### Zoho CRM Integration
Wire contact form submissions to Zoho CRM API (`POST /crm/v2/Leads`) when CRM is set up. Current email-based approach is the interim solution.

### Auto-Detect System Language
Instead of adding another language switcher, detect browser/system language and auto-redirect on first visit. i18n infrastructure enhancement.

### FAQ Schema + Content
Add FAQ structured data (JSON-LD `FAQPage`) to key pages when real FAQ content is written. Needs Sanity schema type for editor-managed FAQs.

### Reviewed Todos (not folded)
None — no matching todos found for Phase 2.

</deferred>

---

*Phase: 02-repositioning-design-consistency-pass*
*Context gathered: 2026-03-23 (updated with audit findings)*
