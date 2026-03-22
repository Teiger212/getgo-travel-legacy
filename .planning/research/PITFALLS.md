# Pitfalls Research

**Domain:** Vietnam travel agency website — MVP to launch-ready scaling
**Researched:** 2026-03-22
**Confidence:** HIGH

---

## Critical Pitfalls

### Pitfall 1: i18n Drift — New Features Skip Locale Coverage

**What goes wrong:**
A new page, component, or content type ships with English hardcoded. Works fine in en, breaks or shows raw keys in vi/zh/ko/ja. Discovered weeks later when a stakeholder switches languages or SEO tooling flags it.

**Why it happens:**
Developers test in English. Translation keys are an afterthought. The 5-locale generateStaticParams cross-product is boilerplate that gets copy-pasted without verifying every locale actually resolves. Sanity content is added for English only and the coalesce() fallback silently returns English data to all locales — which "works" but defeats the purpose.

**How to avoid:**
- Every new page must call `setRequestLocale(locale)` and have a corresponding namespace in all 5 `messages/{locale}.json` files before merging
- CI type-check (`npx tsc --noEmit`) catches missing translation key types; run this in the GitHub Actions pipeline
- New Sanity content types must follow the parent+child pattern (not per-locale) — the blogPost exception is already a known debt to resolve
- Manually switch locale in the browser before marking any page complete

**Warning signs:**
- A new page only appears in English in the messages files
- `generateStaticParams` doesn't cross-product `locales × slugs`
- `getTranslations` call references a namespace that doesn't exist in all 5 locale JSON files
- Sanity Studio has content in English only with no translation child documents

**Phase to address:** Every feature phase — this is a standing rule, not a one-time fix. Enforce in PR checklist.

---

### Pitfall 2: Booking/Conversion Model Left Undecided Until Too Late

**What goes wrong:**
The team defers the booking model decision (inquiry form vs. external link vs. on-site) until "later." Late in the project, the pressure to ship forces a hasty implementation — likely a raw `mailto:` link or broken form wired to nothing. Trust is the #1 conversion barrier for this audience; a broken or non-functional CTA destroys it.

**Why it happens:**
The decision involves business logic (commission structures, Zoho CRM integration, third-party booking APIs) that requires client sign-off. Tech work fills the gap with placeholder CTAs.

**How to avoid:**
- Decide the conversion model before any booking UI is built — this decision gates the entire conversion flow
- Even if full booking is out of scope for v1, the contact form must actually submit (wired to email or Zoho CRM) before launch — it is currently a dead UI element
- If model is "inquiry form," wire it to Zoho CRM (env vars already present) and email before UI polish
- If model is "external booking link," add tracking parameters so attribution is measurable

**Warning signs:**
- CTAs on cruise/tour pages link to `#` or a non-functional form
- Contact form submits but no email or CRM record is created
- `ZOHO_*` env vars exist but no integration code exists in `src/`

**Phase to address:** Must be resolved in the conversion/booking phase — before UI polish, not after.

---

### Pitfall 3: Content Population Bottleneck Blocks Launch

**What goes wrong:**
The site reaches technical completion but Sanity CMS is sparsely populated — a handful of cruises, no package content, placeholder blog posts, missing translations. The site launches looking thin. Photography-heavy editorial design falls apart without real content.

**Why it happens:**
Content and development timelines run in parallel but content always takes longer. The parent+child Sanity pattern requires creating both a parent doc and translation docs per language — 5x the work of a simple single-document CMS. Blog migration (still on per-locale pattern) adds friction.

**How to avoid:**
- Treat content population as a parallel workstream from the start, not a post-feature task
- Migrate blogPost to parent+child before populating new blog content — the migration cost grows with content volume
- Define a content minimum for launch: e.g., 6 cruises fully populated in EN + VI, 10 tours across 4 regions, 4 blog posts
- Create a Sanity bulk-import script for repeatable content seeding
- Update `typeToPath` in `src/app/api/revalidate/route.ts` whenever adding new content types (packages, etc.) — omitting this breaks ISR revalidation silently

**Warning signs:**
- Sanity Studio shows fewer than 5 published cruises/tours in English
- No `packageTranslation` type registered when packages feature ships
- `typeToPath` in revalidate route doesn't include the new `package` type
- Blog listing page shows only 1–2 posts

**Phase to address:** Content population should begin once schema is stable — run in parallel with UI polish and testing phases.

---

### Pitfall 4: Repositioning Copy Misses Secondary Touchpoints

**What goes wrong:**
The site is repositioned from "Ha Long Bay cruise agency" to "Vietnam travel agency" — homepage, hero, nav updated. But structured data (JSON-LD), Open Graph meta descriptions, hreflang tags, Sanity siteSettings, translation strings in all 5 locale files, and the Sanity Studio description fields still reference Ha Long Bay only. Search engines index the old framing. Social shares show stale OG cards.

**Why it happens:**
Copy repositioning feels like a find-and-replace task but the content is distributed across: TSX files, translation JSON files, Sanity documents, and dynamic metadata functions. It's easy to update what's visible and miss what's machine-readable.

**How to avoid:**
- Create a comprehensive repositioning checklist covering: all 5 `messages/*.json` files, all `generateMetadata()` functions, JSON-LD structured data in page files, Open Graph fallback strings, Sanity siteSettings document content, CLAUDE.md and DESIGN.md brand language
- Run `grep -r "Halong\|Ha Long Bay" src/` as a validation step — the rule is "Ha Long" (no "Bay" for general agency framing, unless describing the specific destination)
- Audit all `<title>` and `<meta description>` content across pages before marking repositioning complete

**Warning signs:**
- `grep -r "Ha Long Bay" src/` returns hits in metadata functions or JSON-LD files
- Social share preview for the homepage still shows "Ha Long Bay" in description
- Sanity siteSettings title/description document not updated

**Phase to address:** Dedicated repositioning task, completed and verified before any SEO work or link building.

---

### Pitfall 5: Explore/Map Page SVG Complexity Creates Accessibility and Performance Debt

**What goes wrong:**
The interactive Vietnam SVG map (currently in progress on `feature/explore-interactive-map`) ships with click/hover only — no keyboard navigation, no screen reader labels, no `prefers-reduced-motion` fallback for hover animations. It also loads heavy region imagery synchronously, causing layout shift and slow LCP on mobile (60% of traffic).

**Why it happens:**
Interactive maps feel "done" when they work with mouse. Keyboard, ARIA, and motion concerns are easy to skip when demoing on desktop. Region images are added as `<img>` without `loading="lazy"` or blur placeholders.

**How to avoid:**
- SVG regions must have `role="button"`, `aria-label`, and keyboard event handlers (`onKeyDown`) — not just `onClick`
- All animations on the map must check `prefers-reduced-motion` (the project already has this pattern in Framer Motion animations — follow it)
- Region images must use `next/image` with LQIP placeholders (pattern established in cruise/tour pages)
- Defer loading region detail panel imagery until a region is selected

**Warning signs:**
- SVG path/region elements have `onClick` but no `onKeyDown` or `tabIndex`
- Region images are raw `<img>` tags instead of `next/image`
- No `aria-label` on interactive SVG elements
- Map component doesn't import `useReducedMotion` from Framer Motion

**Phase to address:** Explore page feature — address during implementation, not in a separate a11y pass.

---

### Pitfall 6: No CI Gate Allows Type Errors and Lint Failures Into Main

**What goes wrong:**
Without GitHub Actions running `tsc --noEmit` and Biome lint on every PR, type errors and code style violations accumulate in main. The codebase currently has no tests and no CI pipeline. As the team adds packages, booking, and i18n features, the risk of a type error silently shipping increases.

**Why it happens:**
CI feels like "later" work when building fast. But the longer it's deferred, the more the team learns to tolerate red flags locally.

**How to avoid:**
- Add GitHub Actions pipeline (`lint → typecheck → build`) before any booking or packages feature merges to main
- Even without tests, `tsc --noEmit + npm run build` catches most regressions
- Add Vitest for at minimum: `src/lib/utils`, `src/i18n/routing`, and `src/sanity/lib/fetch` — these are pure enough to test without heavy mocking

**Warning signs:**
- No `.github/workflows/` directory
- PRs merged to main without build verification
- `npm run build` not run locally before push

**Phase to address:** CI/CD phase — must complete before packages or booking features land in main.

---

### Pitfall 7: Packages Product Type Diverges From Tour Pattern

**What goes wrong:**
The Packages feature is built as a one-off — custom schema, custom queries, custom listing page — instead of reusing the tour pattern. Two months later, filtering, pagination, i18n fallback, and ISR revalidation are all implemented twice with subtle inconsistencies.

**Why it happens:**
Packages "seem different" (multi-product bundles vs. single tours). The temptation is a new schema from scratch. But the parent+child translation pattern, GROQ query shape, listing page structure, `ProductCard` component, and `typeToPath` mapping are all reusable.

**How to avoid:**
- Before building Packages: explicitly document which parts of the Tour implementation will be reused vs. extended vs. replaced
- Share `ProductCard` component; extend the schema only for package-specific fields (multi-product refs, bundle pricing)
- Add `package` and `packageTranslation` to `typeToPath` in revalidate route at schema creation time
- Verify `generateStaticParams` for package detail pages follows the same locale × slug cross-product pattern

**Warning signs:**
- A new Sanity schema is created for packages without reviewing `src/sanity/schemas/tour.ts` as the reference
- A new listing page component is created that doesn't use `ProductCard`
- `typeToPath` still doesn't include `package` after the packages feature ships

**Phase to address:** Packages schema design phase — before writing any UI.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| blogPost on per-locale pattern (not parent+child) | No migration effort now | Blog queries use workaround `langFilter`; blog content 5x harder to manage as posts grow | Acceptable until blog content >10 posts; migrate before active blog publishing |
| Hardcoded `typeToPath` in revalidate route | Simple, explicit | ISR silently doesn't fire when new content types are added | Only acceptable if documented and checked at every new schema addition |
| No tests | Ship faster now | Regression risk grows with each new feature; booking/form flows are impossible to test manually at scale | Acceptable for pure UI pages; not acceptable for data-critical paths (Sanity fetch, i18n routing, contact form) |
| LQIP `as string` type assertion | Unblocks Sanity type inference gap | Silently breaks if LQIP schema changes | Acceptable as documented workaround; reassess if Sanity SDK improves inference |
| Zoho CRM env vars configured but no integration | No effort spent on CRM yet | Contact form appears to work but generates zero leads | Never acceptable post-launch — integrate before launch |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Sanity ISR revalidation | Adding a new content type without updating `typeToPath` | Always update `src/app/api/revalidate/route.ts:4` at schema creation time |
| Sanity parent+child pattern | Querying child translation docs directly instead of from the parent | Always query `*[_type == "cruise"]` and spread translations via `coalesce()` — never query `*[_type == "cruiseTranslation"]` directly in pages |
| next-intl navigation | Importing `Link` from `next/link` instead of `@/i18n/navigation` | Always use `@/i18n/navigation` — `next/link` links break locale routing |
| next-intl server components | Using `useTranslations` in a server component | Server components: `getTranslations()`; client components: `useTranslations()` |
| Sanity GROQ + hreflang | hreflang alternate URLs generated without considering all 5 locales | `generateMetadata` must enumerate all locales for `alternates.languages` |
| Zoho CRM | Using Zoho REST API directly from client-side code | All CRM calls must be server-side API routes — never expose Zoho credentials to the browser |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| No `next/image` on user-facing image components | Slow LCP, no LQIP, no responsive sizes | Use `next/image` with `sizes` prop and LQIP placeholder on every image above the fold | Any image-heavy page on mobile |
| Fetching all tours/cruises without pagination in GROQ | Listing pages slow as content grows; Vercel function timeout | Use GROQ `[offset...limit]` slicing with count query; pagination already implemented for tours, ensure packages follow suit | ~50+ items in a collection |
| ISR stale time too high | Content edits in Sanity take too long to appear on site | Keep ISR revalidation via webhook (already implemented); verify webhook fires for all new content types | Any content publish that doesn't trigger revalidation |
| Interactive map loading all region images on mount | Map page has high initial bundle + LCP | Lazy-load region detail images on selection, not on mount | Mobile connections; map page has many regions |
| Unused Framer Motion variants in server components | Bundle bloat — Framer Motion is client-only | Mark all animation components with `"use client"` and keep them out of server render paths | N/A — quality issue, not scale |

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Exposing Sanity write token in client-side code | Attacker can modify all CMS content | Write token must only be in server-side env vars (no `NEXT_PUBLIC_` prefix) |
| Webhook secret in query param (current revalidate route) | Secret leaks in server access logs and proxy logs | Consider migrating revalidate route to validate secret from POST body (already noted in CONCERNS.md) |
| Contact form with no rate limiting | Spam flood to agency email / CRM | Add rate limiting (Vercel's built-in or a simple IP-based counter) before wiring form to email/CRM |
| Booking inquiry form exposing pricing logic client-side | Price manipulation if any server-side pricing calculation is bypassed | All pricing decisions must be server-side; client displays only |
| Missing CSP for embedded third-party content | XSS vector if YouTube/Vimeo embeds are added | Current CSP headers are set; verify `frame-src` is updated before adding any embeds |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Non-functional contact form at launch | Traveler fills out form, never hears back — permanent trust loss; 14–60 day decision cycle means they won't return | Wire form to email + CRM before launch, even if CRM automation comes later |
| CTA buttons that link to anchor `#` or `/contact` as a catch-all | Users on cruise/tour detail pages expect to begin booking that specific product, not navigate to a generic contact page | CTAs on detail pages should pre-populate the inquiry form with the product name/slug |
| Language switcher changes URL but not content (empty fallback) | User switches to Korean, sees English content — looks broken, destroys trust | Verify coalesce() fallback returns graceful content for all locales before launch; display language availability indicator |
| No loading state on explore/map page | Interactive map appears frozen on slow connections | Add skeleton/shimmer state; use React Suspense with a fallback before map data resolves |
| "Scam anxiety" not addressed on product pages | Travelers bounce without converting — this is the #1 stated barrier | Every cruise/tour detail page needs trust signals: real photos (not stock), honest limitations, transparent all-inclusive pricing, team/agency verification info |

---

## "Looks Done But Isn't" Checklist

- [ ] **Contact form:** Visually complete but submits to nothing — verify a real POST handler exists and creates a Zoho CRM record or sends email
- [ ] **i18n on new pages:** Translation namespace exists in all 5 `messages/*.json` files, not just `en.json`
- [ ] **ISR revalidation:** New content type added to `typeToPath` in `src/app/api/revalidate/route.ts`
- [ ] **Packages listing:** `generateStaticParams` cross-products all 5 locales × all package slugs
- [ ] **Explore/map a11y:** SVG regions are keyboard-navigable with `tabIndex`, `role="button"`, and `aria-label`
- [ ] **SEO repositioning:** `grep -r "Ha Long Bay cruise" src/` returns no hits in metadata or structured data
- [ ] **Booking CTA:** Detail page CTAs pre-populate inquiry context (product name, slug), not just link to generic `/contact`
- [ ] **Blog posts:** Published in Sanity with translation children for target locales; blogPost migration from per-locale pattern complete before content volume grows
- [ ] **Structured data (JSON-LD):** All new page types have valid schema.org markup — verify with Google Rich Results Test
- [ ] **Open Graph images:** All new pages have an OG image (or fallback to sitewide OG) — verify with social share debugger

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| i18n drift on a shipped page | LOW–MEDIUM | Add missing translation keys to all locale files, redeploy; no data migration needed |
| Contact form wired to nothing at launch | HIGH (trust damage) | Hotfix: wire to email relay immediately; follow-up: add CRM integration; monitor for lost leads |
| Content too thin at launch | MEDIUM | Prioritize content population sprint; consider soft launch (invite-only) until minimum content threshold met |
| blogPost migration deferred too long | HIGH if >50 posts exist | Run migration script in dry-run, validate, commit; more posts = more risk of edge cases in bulk migration |
| typeToPath missing a new content type | LOW | Add the type to the map and redeploy; past publishes won't retroactively revalidate but next publish will |
| Packages built with custom one-off schema | HIGH | Refactor schema to extend parent+child pattern; all existing package content requires migration script |
| No CI and type error ships to main | MEDIUM | Hotfix deploy; add CI gates immediately — one bad deploy is usually enough motivation |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| i18n drift | Every feature phase (standing rule) | All 5 locale JSON files updated; `tsc --noEmit` passes; manual locale switch in browser |
| Booking model undecided | Pre-booking phase (before any booking UI) | Decision documented in PROJECT.md Key Decisions; implementation started |
| Content population bottleneck | Parallel to UI polish phase | Minimum content threshold (6 cruises, 10 tours, 4 blog posts) populated in Sanity |
| Repositioning copy misses touchpoints | Repositioning phase | `grep -r "Ha Long Bay" src/` returns zero hits in metadata/JSON-LD |
| Explore map a11y + performance | Explore feature phase | axe DevTools shows no critical violations; Lighthouse mobile score ≥ 85 |
| No CI gate | CI/CD phase (before packages/booking features) | `.github/workflows/` exists; PRs blocked on lint + typecheck failures |
| Packages diverges from tour pattern | Packages schema design (before any UI) | Schema design review against `tour.ts`; `ProductCard` reused; `typeToPath` updated |
| blogPost migration deferred too long | Before blog content publishing phase | Migration script run; all blog queries use parent+child pattern; `langFilter` workaround removed |
| Non-functional contact form | Pre-launch checklist | Form submits → Zoho CRM record created → email confirmation sent |

---

## Sources

- Project codebase analysis: `.planning/codebase/CONCERNS.md`, `.planning/codebase/TESTING.md`, `PROJECT.md`
- Known debt: `src/sanity/lib/queries.ts` (blogPost langFilter TODO), `src/app/api/revalidate/route.ts` (typeToPath hardcoded)
- Brand/design constraints: `CLAUDE.md`, `docs/DESIGN.md`
- Domain knowledge: travel agency conversion patterns; i18n scaling; Sanity parent+child migration patterns; Next.js ISR revalidation gotchas
- Active risk: `feature/explore-interactive-map` branch (accessibility and performance concerns for SVG map)

---
*Pitfalls research for: Vietnam travel agency website — MVP to launch-ready*
*Researched: 2026-03-22*
