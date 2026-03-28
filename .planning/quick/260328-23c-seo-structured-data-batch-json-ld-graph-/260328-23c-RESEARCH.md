# SEO Structured Data Batch - Research

**Researched:** 2026-03-28
**Domain:** JSON-LD structured data, Schema.org, Next.js SEO
**Confidence:** HIGH

## Summary

The project has JSON-LD on detail pages (cruise, tour, blog, about, contact, homepage) but listing pages (cruises, tours, blog, explore) have none. Each JSON-LD block carries its own `@context`, violating the `@graph` pattern. Several fields are missing (`inLanguage`, `@id`, `dateModified`, `publisher.logo`). Organization `sameAs` is hardcoded when Sanity already has `socialLinks` in siteSettings.

Three of the eight audit items (#36 blog OG relative URL, #37 tour twitter metadata, #39 robots AI crawlers) were already fixed in commit `fc2274f`. The remaining five items (#14, #16, #17, #18, #38, #40) are all still present in the current codebase.

**Primary recommendation:** Refactor `structured-data.ts` to use a single `@graph` array pattern with `@id` URIs, add `inLanguage` to all entities, and create new generators for listing pages (CollectionPage/ItemList). Fix blog ArticleJsonLd by switching to custom JsonLdScript with full control over fields.

## Already Fixed (skip these)

| # | Issue | Fixed In |
|---|-------|----------|
| 36 | Blog OG image URL relative | fc2274f |
| 37 | Tour detail missing twitter metadata | fc2274f |
| 39 | Robots AI crawlers | fc2274f |

## Remaining Issues - Analysis

### #14 - Missing JSON-LD on listing pages

**Current state:** Cruises, tours, blog, and explore pages have zero JSON-LD script tags.

**Recommendation:** Use `CollectionPage` + `ItemList` schema. Each listing page should emit:
- `CollectionPage` with `name`, `description`, `url`, `inLanguage`, `isPartOf` referencing the WebSite `@id`
- `ItemList` with `itemListElement` entries for each product/post (ListItem with `url` and `name`)

Schema types per page:
- `/cruises` - CollectionPage + ItemList of TouristTrip URLs
- `/tours` - CollectionPage + ItemList of TouristTrip URLs
- `/blog` - CollectionPage + ItemList of Article URLs (only when posts exist)
- `/explore` - CollectionPage (no ItemList needed -- it is a discovery/map page)

**Confidence:** HIGH - CollectionPage + ItemList is the standard pattern for listing pages per Schema.org docs.

### #16 - No @graph pattern

**Current state:** Homepage emits two separate `<script>` tags via `<JsonLdScript>`, each with its own `"@context": "https://schema.org"`. Detail pages add a third. Google tolerates this but the `@graph` pattern is cleaner and enables cross-referencing.

**Recommendation:** Create a `generatePageGraph(entities[])` wrapper that outputs a single object:
```typescript
{
  "@context": "https://schema.org",
  "@graph": [entity1, entity2, ...]
}
```

Remove `"@context"` from individual generator functions. Render one `<JsonLdScript>` per page with the full graph.

**Confidence:** HIGH - `@graph` is the Google-recommended approach for multiple entities per page.

### #17 - Article JSON-LD missing dateModified and publisher.logo

**Current state:** Blog detail uses `<ArticleJsonLd>` from next-seo which has limited props. Missing:
- `dateModified` (not in GROQ query -- need `_updatedAt`)
- `publisher.logo` (next-seo ArticleJsonLd `publisher` only takes `name` and `url`)

**Recommendation:** Replace `<ArticleJsonLd>` with custom `<JsonLdScript>` for full control. Add `_updatedAt` to `BLOG_POST_BY_SLUG_QUERY`. Build the Article object manually:
```typescript
{
  "@type": "Article",
  headline: post.title,
  datePublished: post.publishedAt,
  dateModified: post._updatedAt,
  author: { "@type": "Person", name: authorName },
  publisher: {
    "@type": "Organization",
    name: "GetGo Travel",
    logo: { "@type": "ImageObject", url: `${BASE_URL}/images/logo.png` }
  },
  image: imageUrl,
  inLanguage: LOCALE_TO_BCP47[locale],
}
```

Also need to add `_updatedAt` to `SanityBlogPost` interface in `types.ts`.

**Confidence:** HIGH

### #18 - Organization sameAs hardcodes only TripAdvisor

**Current state:** `structured-data.ts` line 41-43 has a hardcoded array with one TripAdvisor URL. Sanity siteSettings schema has `socialLinks` field (array of `{platform, url}`), and the GROQ query already fetches it.

**Recommendation:** Pass `siteSettings.socialLinks` into `generateOrganizationJsonLd()` as a parameter. Map `socialLinks.map(l => l.url)` and merge with the hardcoded TripAdvisor URL as fallback. The function signature becomes:
```typescript
generateOrganizationJsonLd(options?: { socialLinks?: { url: string }[] })
```

Pages that fetch siteSettings (homepage) pass it through. Pages that don't (about) can call without args and get the TripAdvisor fallback.

**Confidence:** HIGH

### #38 - No inLanguage on structured data

**Current state:** None of the JSON-LD objects include `inLanguage`. For a 5-locale site this is important for Google to associate content with the correct language.

**Recommendation:** Add `inLanguage` to every generator function. Use BCP 47 codes from `LOCALE_TO_BCP47`. All generators need a `locale` parameter (some already have it, Organization/WebSite don't).

**Confidence:** HIGH

### #40 - No @id for entity cross-referencing

**Current state:** No entities have `@id` properties, so they can't reference each other across the graph.

**Recommendation:** Use URL-based `@id` patterns:
- Organization: `${BASE_URL}/#organization`
- WebSite: `${BASE_URL}/#website`
- WebPage/CollectionPage: `${pageUrl}/#webpage`
- Article: `${articleUrl}/#article`
- TouristTrip: `${tripUrl}/#touristtrip`

Cross-references:
- WebSite.publisher -> `{ "@id": "${BASE_URL}/#organization" }`
- WebPage.isPartOf -> `{ "@id": "${BASE_URL}/#website" }`
- Article.publisher -> `{ "@id": "${BASE_URL}/#organization" }`
- TouristTrip.provider -> `{ "@id": "${BASE_URL}/#organization" }`

**Confidence:** HIGH - standard pattern used by Yoast SEO and other major SEO plugins.

## Architecture Pattern

### Refactored structured-data.ts

The file should export:
1. `generateOrganizationJsonLd(options?)` - returns entity (no @context)
2. `generateWebSiteJsonLd(locale)` - returns entity (no @context)
3. `generateCollectionPageJsonLd(options)` - NEW, for listing pages
4. `generateArticleJsonLd(post, locale)` - NEW, replaces next-seo ArticleJsonLd
5. `generateTouristTripJsonLd(item, locale, type)` - consolidate cruise/tour variants
6. `buildJsonLdGraph(...entities)` - wraps in @context + @graph

### Usage pattern in pages

```typescript
// Homepage
const org = generateOrganizationJsonLd({ socialLinks: siteSettings?.socialLinks })
const site = generateWebSiteJsonLd(locale)
<JsonLdScript data={buildJsonLdGraph(org, site)} scriptKey="graph" />

// Listing page
const collection = generateCollectionPageJsonLd({ name, description, url, locale, items })
<JsonLdScript data={buildJsonLdGraph(collection)} scriptKey="graph" />

// Detail page
const trip = generateTouristTripJsonLd(cruise, locale, "cruise")
<JsonLdScript data={buildJsonLdGraph(trip)} scriptKey="graph" />
```

### GROQ query change

Add `_updatedAt` to `BLOG_POST_BY_SLUG_QUERY` field list (line 91 in queries.ts).

### Type change

Add `_updatedAt?: string` to `SanityBlogPost` in `types.ts`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| JSON-LD rendering | Raw `<script>` tags | `<JsonLdScript>` from next-seo (already used) |
| Article schema | next-seo `<ArticleJsonLd>` (too limited) | Custom object via `<JsonLdScript data={...}>` |

## Common Pitfalls

### Pitfall 1: Duplicate @context in @graph entities
**What goes wrong:** Including `"@context"` inside graph entities causes validation warnings.
**How to avoid:** Strip `@context` from all entity generators; only add it in `buildJsonLdGraph()`.

### Pitfall 2: Logo must be ImageObject
**What goes wrong:** Passing a string URL for `publisher.logo` -- Google expects `ImageObject` type.
**How to avoid:** Always use `{ "@type": "ImageObject", url: "..." }` for logo.

### Pitfall 3: @id must be stable URLs
**What goes wrong:** Using relative paths or locale-varying IDs for the same entity.
**How to avoid:** Organization and WebSite @id use `BASE_URL` (no locale prefix). Page-level @id uses the canonical URL.

### Pitfall 4: Blog post _updatedAt not in query
**What goes wrong:** Adding dateModified to JSON-LD but the GROQ query doesn't fetch it.
**How to avoid:** Add `_updatedAt` to BLOG_POST_BY_SLUG_QUERY AND update the TypeScript interface.

## Existing Tests

File: `src/lib/__tests__/structured-data.test.ts` -- tests for `generateOrganizationJsonLd`, `generateWebSiteJsonLd`, `generateTourProductJsonLd`. These tests will need updating after the refactor (new signatures, no @context on entities, new functions).

## Sources

### Primary (HIGH confidence)
- Codebase audit: `src/lib/structured-data.ts`, all page.tsx files
- Schema.org: CollectionPage, ItemList, Article, TouristTrip types
- Google: Structured data general guidelines (graph pattern)

### Verified from codebase
- `fc2274f` commit message confirms #36, #37, #39 already fixed
- SITE_SETTINGS_QUERY fetches `socialLinks` field (queries.ts:228)
- `SanityBlogPost` interface lacks `_updatedAt` (types.ts:50-70)
- BLOG_POST_BY_SLUG_QUERY lacks `_updatedAt` (queries.ts:89-99)

## Metadata

**Confidence breakdown:**
- @graph pattern: HIGH - well-documented, industry standard
- CollectionPage for listings: HIGH - Schema.org spec
- inLanguage + @id: HIGH - standard SEO practice
- ArticleJsonLd replacement: HIGH - verified next-seo limitations in codebase

**Research date:** 2026-03-28
**Valid until:** 2026-04-28 (stable domain)
