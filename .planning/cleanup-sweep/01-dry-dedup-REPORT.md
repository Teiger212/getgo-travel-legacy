# DRY / Dedup Report

## Summary
5 consolidations planned, 0 NEEDS-HUMAN-CALL, 4+ rejected after inspection.

Bar for consolidation: same concept in 3+ call sites with clear drift risk or maintenance
tax. Below that bar → kept as-is per the task instructions.

## Shipped

### 1. `buildCanonicalUrl(path, locale)` — canonical URL for the English-default
   locale-prefix scheme

- **Before (20 sites):** `locale === "en" ? ${BASE_URL}${path} : ${BASE_URL}/${locale}${path}`
  inlined in 20 places:
  - `src/lib/i18n-metadata.ts:26` (already shared helper, still inlines)
  - `src/app/[locale]/(site)/cruises/[slug]/page.tsx:61`
  - `src/app/[locale]/(site)/faq/page.tsx:91`
  - `src/app/[locale]/(site)/tours/[slug]/page.tsx:63`
  - `src/app/[locale]/(site)/contact/page.tsx:36`
  - `src/app/[locale]/(site)/explore/page.tsx:68`
  - `src/app/[locale]/(site)/cruises/page.tsx:81,85`
  - `src/app/[locale]/(site)/tours/page.tsx:67`
  - `src/components/layout/breadcrumbs.tsx:30`
  - `src/app/[locale]/(site)/guides/[slug]/page.tsx:79`
  - `src/app/[locale]/(site)/blog/[slug]/page.tsx:49`
  - `src/app/[locale]/(site)/guides/page.tsx:77,81`
  - `src/app/[locale]/(site)/cruises/area/[area]/page.tsx:37,101`
  - `src/app/[locale]/(site)/blog/page.tsx:50,57`
  - `src/app/[locale]/(site)/tours/region/[region]/page.tsx:41`
- **After:** `buildCanonicalUrl(path, locale)` exported from `src/lib/i18n-metadata.ts`.
  Also reuses the helper internally in `buildPageMetadata` and `getAlternateLanguages`.
- **Rationale:** 20 sites, single concept (locale-prefix convention: `en` at root,
  others at `/${locale}`). Any change to the URL scheme (e.g. moving English to
  `/en`) would otherwise require 20 edits.

### 2. `toBcp47(locale)` — `LOCALE_TO_BCP47[locale] ?? locale` helper

- **Before (10+ sites):** same fallback idiom duplicated across metadata builders
  and blog/guide components. 2 sites use `|| "en-US"` as a different fallback —
  this is inconsistent; `?? locale` is the intended pattern (passing through
  an unknown locale unchanged is more honest than silently pretending it's en-US).
- **After:** `toBcp47(locale)` in `src/lib/constants.ts`, plus dropping the
  `|| "en-US"` variant in favor of the consistent `?? locale` fallback.
- **Rationale:** 10+ call sites, prevents drift between `?? locale` and `|| "en-US"`
  variants, makes the intent explicit.

### 3. `buildOgImageUrl(image, fallback)` — Sanity → OG image URL with guard

- **Before (4 sites):** `isSanityConfigured && image ? urlFor(image).width(1200).height(630).url() : fallback`
  in `blog/[slug]/page.tsx`, `tours/[slug]/page.tsx`, `cruises/[slug]/page.tsx`,
  `guides/[slug]/page.tsx`. The tours version has a stray `.auto("format")` call
  (redundant since `urlFor` already applies it) — drift.
- **After:** `buildOgImageUrl(image, fallback)` in `src/sanity/lib/image.ts`
  (alongside `urlFor`), called with the per-route fallback URL.
- **Rationale:** 4 sites, identical dimensions (1200×630 = OG spec), drift already
  happening. Centralizing also makes the "isSanityConfigured guard" contract
  explicit and keeps drift contained.

### 4. `generateStaticParams` literal locale array → `routing.locales`

- **Before (3 sites):** `privacy/page.tsx`, `terms/page.tsx`, and
  `shortlist/unsubscribe/page.tsx` all hardcode
  `[{ locale: "en" }, { locale: "vi" }, { locale: "zh" }, { locale: "ko" }, { locale: "ja" }]`.
  `layout.tsx` uses the correct `routing.locales.map((locale) => ({ locale }))`.
- **After:** Same `routing.locales.map(...)` expression used everywhere.
- **Rationale:** 3 sites, zero-risk change. If a 6th locale is added, these 3
  sites would silently fail to build that locale (stale hardcoded list) — this is
  an active bug risk.

### 5. `formatLongDate(iso, locale)` — locale-aware long date formatter

- **Before (4 sites):**
  - `src/components/blog/blog-grid.tsx:155,249` (uses `bcp47Locale` already resolved)
  - `src/app/[locale]/(site)/blog/[slug]/page.tsx:129` (inlines BCP47 lookup with
    `|| "en-US"` fallback)
  - `src/app/[locale]/(site)/guides/[slug]/page.tsx:141` (same)
  Same shape: `new Date(iso).toLocaleDateString(bcp47, { year: "numeric", month: "long", day: "numeric" })`.
- **After:** `formatLongDate(iso, locale)` in `src/lib/utils.ts`, internally
  uses `toBcp47(locale)` from #2.
- **Rationale:** 4 sites, identical format options, unifies the two BCP47-fallback
  variants as a side effect.

## Rejected — looked dupe, but kept

- **Cruise vs. Tour sort functions** (`sortCruises`, `sortTours`) — 4 of 5 branches
  are identical (price-asc, price-desc, rating, name), but tours have an extra
  `duration` branch. Rule: "Never consolidate across domain boundaries." The
  types also differ (`CruiseFilterInput` vs `TourFilterInput`). A common
  `"ProductSort"` helper would bury meaningful domain differences behind type gymnastics.
- **Cruise vs. Tour filter functions** — same reasoning; the per-domain filter
  criteria are different (`matchDuration` buckets by nights, `matchTourDuration`
  buckets by days).
- **`TRANSIENT_RETRY_STATUSES` + `MAX_ATTEMPTS` + `sleep` in contact/shortlist
  actions** — only 2 sites. Below the 3+ bar. The constants _are_ identical and
  could drift, but adding a shared module for 2 callers crosses the "premature
  abstraction" line per the task's own rules. Left as-is; flagging here so the
  next cleanup wave can revisit if a third send action appears.
- **`h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"`** — 2 production
  sites (`contact.ts`, `shortlist.ts`). Below the 3+ bar.
- **Redundant `.auto("format").quality(80)` after `urlFor`** — this is noise
  (not duplication): `urlFor` already applies both. Cleanup scope, not DRY. Out of
  scope for this wave.
- **`isSanityConfigured` guard pattern at image render sites** — 8 sites, but the
  bodies diverge (different widths, heights, alt text, fallback images, cast
  patterns). Most consolidations already happen via `mapCruiseToCard` /
  `mapTourToCard` / `buildGalleryImages`. The remaining sites are OG images
  (handled by #3), portable-text rendering (different sizes), team photos, and
  cabin images — each semantically distinct.

## NEEDS-HUMAN-CALL

None.
