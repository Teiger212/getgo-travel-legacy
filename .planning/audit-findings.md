# Quality Audit Findings — 2026-03-27

Two audit passes: generic (4 agents) + skill-aware (3 agents with SEO/React/Next.js/Sanity best practice references).

---

## CRITICAL (5) — ALL FIXED

| # | Area | Issue | Status |
|---|------|-------|--------|
| 1 | Security | XSS in contact form email | ✅ `964dd60` |
| 2 | SEO | Blog sitemap duplicate URLs per locale | ✅ `86382e8` |
| 3 | Bug | Blog post 200 for nonexistent slugs | ✅ `6531cad` |
| 4 | Bug | Double URL-encoding in booking stub | ✅ `0f7060d` |
| 5 | Type safety | `sanityFetch` returns `null as T` | ✅ `bd7f28f` (types migration) |

## HIGH (18) — ALL FIXED

### i18n / Correctness
| # | Area | Issue | Status |
|---|------|-------|--------|
| 6 | i18n | `not-found.tsx` imports `next/link` | ✅ `964dd60` |
| 7 | i18n | Contact form hardcoded English strings | ✅ `a168b5d` |
| 8 | i18n | Privacy/terms hardcoded English metadata | ✅ `03b421f` |
| 9 | i18n | ImageGallery hardcoded English aria-labels | ✅ `03b421f` |
| 10 | Error | Missing `global-error.tsx` | ✅ `3f4b530` |
| 11 | Perf | Blog post double Sanity fetch | ✅ `e7f8f2f` |
| 12 | Perf | Sequential `getTranslations` waterfalls | ✅ `e7f8f2f` |

### SEO
| # | Area | Issue | Status |
|---|------|-------|--------|
| 13 | SEO | Sitemap `lastModified` always `new Date()` | ✅ `86382e8` |
| 14 | SEO | Missing JSON-LD on listing pages | ✅ `e9b5c52` |
| 15 | SEO | No `stega: false` on metadata fetches | ✅ `e4e8705` |
| 16 | SEO | No `@graph` pattern | ✅ `e9b5c52` |
| 17 | SEO | Article JSON-LD missing `dateModified`/`publisher.logo` | ✅ `e9b5c52` |
| 18 | SEO | Organization `sameAs` hardcodes only TripAdvisor | ✅ `e9b5c52` |

### Design
| # | Area | Issue | Status |
|---|------|-------|--------|
| 19 | Design | Off-palette `amber-500` stars | ✅ `48bf1f1` |
| 20 | Design | Off-palette `yellow-*`/`red-*` in RegionCards | ✅ `48bf1f1` |
| 21 | Design | `dark:` classes in shadcn/ui | ⏭️ Skipped (don't modify shadcn base components) |

### Sanity
| # | Area | Issue | Status |
|---|------|-------|--------|
| 22 | Sanity | `groq` → `defineQuery` for TypeGen | ✅ (prerequisite for types migration) |
| 23 | Sanity | Webhook query-string secret → HMAC | ✅ `e2acb9a` (pending webhook config after merge) |

## MEDIUM (25)

### Architecture / Code Quality
| # | Area | Issue | Status |
|---|------|-------|--------|
| 24 | Arch | `bestForLabels` duplicated 4x | ✅ `0f7060d` |
| 25 | Arch | CruiseFilters/TourFilters ~80% duplicate | ❌ Remaining |
| 26 | Arch | Pages 340+ lines with inline fallback data | ❌ Remaining |
| 27 | Arch | Duplicate TOURS query fields | ❌ Remaining |
| 28 | Type | `urlFor(source: any)` untyped | ❌ Remaining |
| 29 | Type | Hand-written types.ts diverges from TypeGen | ✅ `bd7f28f` |
| 30 | Conv | `useSearchParams` from `next/navigation` | ❌ Remaining |
| 31 | Conv | `localeToBcp47` duplicated in blog pages | ✅ Already centralized in constants |

### SEO
| # | Area | Issue | Status |
|---|------|-------|--------|
| 32 | SEO | OG locale short codes → BCP 47 | ✅ `fc2274f` |
| 33 | SEO | Breadcrumb JSON-LD wrong URL | ✅ `fc2274f` |
| 34 | SEO | Hardcoded 5.0/500 aggregateRating | ❌ Remaining |
| 35 | SEO | Tour detail missing OG image fallback | ✅ `fc2274f` |
| 36 | SEO | Blog OG image relative URL | ✅ Already absolute (`${BASE_URL}/...`) |
| 37 | SEO | Tour detail missing `twitter` metadata | ✅ Already present |
| 38 | SEO | No `inLanguage` on structured data | ✅ `e9b5c52` |
| 39 | SEO | Robots.txt no AI crawler directives | ✅ `fc2274f` |
| 40 | SEO | No `@id` for entity cross-referencing | ✅ `e9b5c52` |

### Sanity
| # | Area | Issue | Status |
|---|------|-------|--------|
| 41 | Sanity | N+1 translation subqueries | ❌ Remaining |
| 42 | Sanity | Image queries missing `hotspot`/`crop` | ❌ Remaining |
| 43 | Sanity | Paginated queries use string interpolation | ❌ Remaining |
| 44 | Sanity | No `alt` text on image schemas | ❌ Remaining |

### Design / Perf
| # | Area | Issue | Status |
|---|------|-------|--------|
| 45 | Design | SVG map colors as raw hex | ❌ Remaining |
| 46 | Design | Carousel dots below 44px touch target | ❌ Remaining |
| 47 | Design | Missing `prefers-reduced-motion` on map | ❌ Remaining |
| 48 | Deps | `styled-components` dead weight | ✅ `48bf1f1` |
| 49 | Deps | AI SDKs in production deps | ✅ Already in devDeps |
| 50 | Perf | `RelatedProducts` not in Suspense | ✅ `3f4b530` |
| 51 | Perf | Animation barrel file bloats bundle | ❌ Remaining |
| 52 | Perf | NextIntlClientProvider full messages bundle | ❌ Remaining |
| 53 | Build | `generate-map-assets.ts` broken import | ❌ Remaining |

## LOW (15)

| # | Area | Issue | Status |
|---|------|-------|--------|
| 54 | Design | Font weight 800 inconsistency | ❌ |
| 55 | Design | Inline SVGs instead of lucide-react | ❌ |
| 56 | Design | Container max-width inconsistency | ❌ |
| 57 | Conv | Stale ESLint comment | ❌ |
| 58 | Conv | Unused `cruiseSlug` prop in BookingStub | ❌ |
| 59 | Conv | Array index keys in star ratings | ❌ |
| 60 | SEO | No `twitter:site` or `twitter:creator` | ❌ |
| 61 | SEO | `og:type` "website" for product pages | ❌ |
| 62 | Perf | Plus Jakarta Sans 5 weights (CJK no glyphs) | ❌ |
| 63 | Perf | `useReducedMotion()` per StaggerItem instance | ❌ |
| 64 | Perf | StaggerGrid dead framer-motion imports | ❌ |
| 65 | Perf | ImageGallery lightbox all images `priority` | ❌ |
| 66 | Perf | Homepage hero missing `sizes="100vw"` | ❌ |
| 67 | Perf | Double Suspense on CruiseGrid | ❌ |
| 68 | Sanity | Translation schemas lack compound uniqueness | ❌ |

## Summary

- **CRITICAL**: 5/5 fixed
- **HIGH**: 17/18 fixed (1 skipped — #21 dark: classes)
- **MEDIUM**: 14/25 fixed, 11 remaining
- **LOW**: 0/15 fixed

## SKIPPED (not actionable now)
- #21: `dark:` classes in shadcn/ui — policy is don't modify base components
- Sanity API version stale (2024-01-01) — keep unless new features needed
- FAQ schema — no FAQ content exists yet
- Person schema for team/authors — needs Sanity schema additions first (#44)
- SearchAction on WebSite — no search feature exists yet
