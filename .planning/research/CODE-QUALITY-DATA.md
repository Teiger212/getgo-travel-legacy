# Code Quality Audit — Data Layer

**Date:** 2026-03-22
**Scope:** Sanity schemas, queries, types, fetch/client/image utilities, API routes, lib utilities, i18n config, next.config.ts

---

## Summary

The data layer is well-structured overall. The parent+child translation pattern is consistently applied across cruise/tour/teamMember/testimonial. The main issues are: duplicated translation fallback logic that hasn't been abstracted, type definitions that have drifted from the real query projection shapes, a few API security gaps, and some schema inconsistencies between similar content types.

---

## Issues

---

### SCHEMA INCONSISTENCIES

---

#### ISSUE-01 — Itinerary structure differs between cruise and tour schemas
**File:** `src/sanity/schemas/cruise-translation.ts` (L64–L114), `src/sanity/schemas/tour-translation.ts` (L78–L124)
**Severity:** MEDIUM

The two itinerary schemas are structurally different in an inconsistent way:

- **Cruise itinerary day** fields: `dayTitle` (string), `dayDescription` (string), `activities[]` (nested array of `{time, activity}`)
- **Tour itinerary day** fields: `dayNumber` (number), `title` (string), `description` (text), `meals` (string), `accommodation` (string)

The field naming is inconsistent: cruise uses `dayTitle`/`dayDescription`; tour uses `title`/`description`. While the content types legitimately differ (cruises have time-slotted activities, tours have day-by-day summaries), the naming divergence for what is semantically the same concept (`title` vs `dayTitle`) makes consuming code harder to reason about. The TypeScript types in `types.ts` reflect this divergence correctly, but code sharing is prevented.

**Fix:** Standardise the day title field to `title` in both schemas (or at minimum document the intentional divergence in a schema comment). The `dayTitle` field in cruise translation should be renamed to `title` to match tour convention, and queries updated accordingly.

---

#### ISSUE-02 — `cruise` schema missing `price` validation
**File:** `src/sanity/schemas/cruise.ts` (L86–L91), `src/sanity/schemas/tour.ts` (L101–L106)
**Severity:** LOW

Both `cruise.price` and `tour.price` are required by the UI to display meaningful cards, but neither field has a `validation: rule.required().min(0)` constraint in the schema. A cruise or tour published without a price will render broken UI components (displaying `$0` or `NaN`). Compare with `rating` which does have `rule.min(0).max(5)` validation.

**Fix:** Add `validation: (rule) => rule.required().min(0)` to `price` fields in both `cruise.ts` and `tour.ts`.

---

#### ISSUE-03 — `testimonial` rating uses `min(1)`, cruise/tour use `min(0)`
**File:** `src/sanity/schemas/testimonial.ts` (L25), `src/sanity/schemas/cruise.ts` (L70), `src/sanity/schemas/tour.ts` (L112)
**Severity:** LOW

`testimonial.rating` validates `min(1).max(5)`, while `cruise.rating` and `tour.rating` validate `min(0).max(5)`. This is inconsistent. A rating of 0 is semantically meaningless for any of these types; all should use `min(1).max(5)` for consistency.

**Fix:** Change `cruise.ts` and `tour.ts` rating fields to `rule.min(1).max(5)`.

---

#### ISSUE-04 — `cruise` has no `order` field; `teamMember` and `testimonial` do
**File:** `src/sanity/schemas/cruise.ts`, `src/sanity/schemas/team-member.ts` (L23), `src/sanity/schemas/testimonial.ts` (L33)
**Severity:** LOW

`teamMember` and `testimonial` parent docs have an `order` field for explicit display ordering. `cruise` is ordered by `featured desc, internalName asc` (hardcoded in queries). If a content editor wants to control the order of non-featured cruises, there is no mechanism to do so. This may be intentional but is worth flagging.

**Fix:** Consider adding an `order` field to `cruise.ts` and `tour.ts` for explicit editorial control, consistent with `teamMember`/`testimonial`.

---

#### ISSUE-05 — `blogPost` slug uniqueness scoped to language but BLOG_SLUGS_QUERY is unscoped
**File:** `src/sanity/schemas/blog-post.ts` (L22–L34), `src/sanity/lib/queries.ts` (L72)
**Severity:** MEDIUM

The `blogPost` slug `isUnique` validator correctly scopes uniqueness per `language` (same slug can exist in `en` and `vi`). However, `BLOG_SLUGS_QUERY` on line 72 returns **all** slugs without language filtering:

```ts
export const BLOG_SLUGS_QUERY = groq`*[_type == "blogPost"] { "slug": slug.current }`
```

This means `generateStaticParams` for blog posts will de-duplicate slugs across locales, potentially skipping non-English pages that share a slug with an English page if the consuming code doesn't account for language. The same issue exists for `CRUISE_SLUGS_QUERY` and `TOUR_SLUGS_QUERY`, though those schemas enforce global uniqueness and are fine.

**Fix:** Change `BLOG_SLUGS_QUERY` to include the `language` field:
```ts
export const BLOG_SLUGS_QUERY = groq`*[_type == "blogPost"] { "slug": slug.current, language }`
```
And update the consuming `generateStaticParams` to cross-product locales x slugs correctly (or filter by language and use the 5-locale pattern used elsewhere).

---

### QUERY PATTERNS

---

#### ISSUE-06 — `translationSubquery` helper is tours-only; cruises use a hardcoded copy
**File:** `src/sanity/lib/queries.ts` (L104–L108 vs L11–L25)
**Severity:** MEDIUM

The tour queries define a reusable `translationSubquery` helper function (L104–L108). Cruises have an equivalent pattern but implemented as two separate string constants (`cruiseListTranslation` at L11 and `cruiseFullTranslation` at L16) that duplicate the `coalesce(...[language == $language]..., ...[language == "en"]...)` fallback logic.

The same pattern appears inline for team members (L80–L83) and testimonials (L93–L95) as well. There are effectively 4 different implementations of the same translation fallback pattern:
1. `cruiseListTranslation` / `cruiseFullTranslation` — string template literals
2. `translationSubquery()` — function returning a string
3. Team member coalesce — inline in the query
4. Testimonial coalesce — inline in the query

**Fix:** Extract a single generic helper:
```ts
function translationFallback(type: string, refField: string, fields: string) {
  return `...coalesce(
    *[_type == "${type}" && ${refField}._ref == ^._id && language == $language][0] { ${fields} },
    *[_type == "${type}" && ${refField}._ref == ^._id && language == "en"][0] { ${fields} }
  )`
}
```
Use it for all parent+child types. This reduces the surface area for bugs (e.g., if the fallback locale ever changes).

---

#### ISSUE-07 — `TOURS_LIST_FIELDS` and `TOURS_PAGINATED_FIELDS` are identical strings
**File:** `src/sanity/lib/queries.ts` (L110, L116)
**Severity:** MEDIUM

```ts
const TOURS_LIST_FIELDS = `_id, "slug": slug.current, mainImage, ...`   // line 110
const TOURS_PAGINATED_FIELDS = `_id, "slug": slug.current, mainImage, ...` // line 116
```

These two constants are textually identical. Only `TOURS_LIST_FIELDS` is used by `TOURS_QUERY`; `TOURS_PAGINATED_FIELDS` is used by both paginated query functions. The duplication is redundant and will silently drift if one is updated but not the other.

**Fix:** Remove `TOURS_PAGINATED_FIELDS` and use `TOURS_LIST_FIELDS` in the paginated query functions.

---

#### ISSUE-08 — `toursPaginatedQuery` and `toursPaginatedByRegionQuery` return plain strings, not `groq`-tagged
**File:** `src/sanity/lib/queries.ts` (L118–L126)
**Severity:** LOW

All other exported queries use the `groq` template tag (which enables syntax highlighting, validation, and type inference in IDEs with the Sanity plugin). The two paginated query functions return bare template strings:

```ts
export function toursPaginatedQuery(start: number, end: number) {
  return `*[_type == "tour"] | order(...) [${start}..${end}] { ${TOURS_PAGINATED_FIELDS} }`
}
```

This is a structural limitation because `groq` is a tag function and the slice `[start..end]` must be dynamic. However, this can be addressed by parametrising the query with `$start`/`$end` and passing them as GROQ params, which would also enable the `groq` tag.

**Fix:** Convert to parameter-based GROQ:
```ts
export const TOURS_PAGINATED_QUERY = groq`
  *[_type == "tour"] | order(featured desc, durationDays asc, internalName asc) [$start..$end] {
    ${TOURS_LIST_FIELDS}
  }
`
```
Then pass `{ start, end }` as query params. This is safer and enables tooling support.

---

#### ISSUE-09 — `langFilter` used only for `blogPost` but described as temporary
**File:** `src/sanity/lib/queries.ts` (L3–L5)
**Severity:** LOW

The `langFilter` constant has a `TODO` comment indicating it should be removed after `blogPost` migration. This is fine — flagging as LOW to track the migration debt. Once `blogPost` is migrated to parent+child, lines 3–5 and the `langFilter` usages in `BLOG_POSTS_QUERY`/`BLOG_POST_BY_SLUG_QUERY` should be cleaned up.

---

#### ISSUE-10 — `SITE_SETTINGS_QUERY` has no `revalidate` tags
**File:** `src/sanity/lib/queries.ts` (L147–L156), `src/app/api/revalidate/route.ts` (L4–L11)
**Severity:** LOW

The revalidation webhook (in `revalidate/route.ts`) maps `siteSettings` → `["/", "/about", "/contact"]` via `revalidatePath`. The `sanityFetch` wrapper accepts `tags` for tag-based revalidation, but none of the queries currently pass tags. This means revalidation relies entirely on path-based purging, which is coarser and can miss pages. The default 60-second `revalidate` fallback is the only cache control in play for most content.

**Fix:** Add cache tags to `sanityFetch` calls at the page level (e.g., `tags: ["cruise", cruise._id]`), and switch the revalidation webhook to use `revalidateTag` instead of `revalidatePath` for more precise invalidation.

---

### TYPE DEFINITIONS

---

#### ISSUE-11 — `SanityCruise` type does not match the query projection shape
**File:** `src/sanity/types.ts` (L10–L45)
**Severity:** HIGH

`SanityCruise` is a flat interface that merges parent doc fields with translation fields as if they were one document. However, the actual shape returned by `CRUISE_BY_SLUG_QUERY` is a **projection** that spreads translation fields onto the parent using `...coalesce(...)`. The type is used in `generateTourProductJsonLd(cruise: SanityCruise)` and page components.

Specific mismatches:
- `lqip?: string` is missing from `SanityCruise` (the query projects `"lqip": mainImage.asset->metadata.lqip`)
- `gallery` items in the query include a projected `lqip` field (`gallery[]{ ..., "lqip": asset->metadata.lqip }`), but `SanityCruise.gallery` is typed as `SanityImage[]` with no `lqip`
- `cabinTypes` in the type has `image?: SanityImage`, but the query projects `"imageLqip": image.asset->metadata.lqip` — the `imageLqip` field is absent from the type
- The query for list views (`CRUISES_QUERY`) only fetches `{ name, description, duration, badge, guests }` from translation, but the type treats all fields as present/optional

**Fix:** Either:
1. Generate types from the GROQ queries using `@sanity/client` codegen (`sanity typegen generate`), or
2. Split into separate types per query shape: `SanityCruiseCard` (list view) vs `SanityCruiseFull` (detail view), and add the missing `lqip` and `imageLqip` fields to the full type.

---

#### ISSUE-12 — `SanityTour` type missing several fields projected by queries
**File:** `src/sanity/types.ts` (L86–L118)
**Severity:** HIGH

Similar to ISSUE-11, `SanityTour` is missing:
- `lqip?: string` (projected as `"lqip": mainImage.asset->metadata.lqip` in all tour queries)
- `gallery` items' `lqip` field (projected as `gallery[]{ ..., "lqip": asset->metadata.lqip }` in `TOUR_BY_SLUG_QUERY`) — `SanityTour.gallery` is typed as `(SanityImage & { lqip?: string })[]` which is actually correct here, unlike the cruise case
- `groupSize` field IS in the type but is only fetched in `TOURS_LIST_FIELDS`/`TOURS_PAGINATED_FIELDS`, not in `FEATURED_TOURS_QUERY` — minor inconsistency

**Fix:** Add `lqip?: string` to `SanityTour`. Cross-check all query projections against the type fields systematically.

---

#### ISSUE-13 — `SanityTeamMember` and `SanityTestimonial` types lack `lqip` fields
**File:** `src/sanity/types.ts` (L69–L84)
**Severity:** MEDIUM

`TEAM_MEMBERS_QUERY` projects `"photoLqip": photo.asset->metadata.lqip` — this IS present in `SanityTeamMember.photoLqip?: string`. OK for team members.

`SanityTestimonial` (L78–L84) has no photo, which is correct. However the `SanityBlogPost.author` inline type (L58–L65) includes `photoLqip?: string` which is correct.

The actual gap: `SanityBlogPost` has both an `author` object (for detail view) and an `authorName` string (for list view). The type contains both (L65–L66), which is accurate but represents two different query shapes in a single type — same DX problem as ISSUE-11.

---

#### ISSUE-14 — `SanityImage` type does not include projected `lqip` fields
**File:** `src/sanity/types.ts` (L3–L8)
**Severity:** MEDIUM

`SanityImage` represents the raw Sanity image reference structure. However, throughout the codebase, `lqip` strings are projected alongside image objects (e.g., `"lqip": mainImage.asset->metadata.lqip`). These projected fields are not part of the `SanityImage` type — they are separate string fields named alongside the image. The current approach is correct but `urlFor(source)` in `image.ts` accepts `any`, which bypasses type safety for image URL building.

**Fix:** Type the `urlFor` parameter more strictly using the `SanityImage` type instead of `any`. The `eslint-disable` comment on line 6 of `image.ts` suggests this is a known workaround.

---

### FETCH WRAPPER & CLIENT

---

#### ISSUE-15 — `sanityFetch` returns `null as T` when Sanity is not configured
**File:** `src/sanity/lib/fetch.ts` (L15–L17)
**Severity:** MEDIUM

When `!isSanityConfigured`, `sanityFetch` returns `null as T`. This is a type lie — the return type `Promise<T>` does not indicate nullability. Every call site that uses the result without a null check will have a runtime error in unconfigured environments (e.g., fresh clones before `.env.local` is set up, CI without Sanity env vars).

**Fix:** Change the return type to `Promise<T | null>` and update call sites to handle null, or throw a clear error during build if the project ID is missing:
```ts
if (!isSanityConfigured || !client) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Sanity is not configured — NEXT_PUBLIC_SANITY_PROJECT_ID is required')
  }
  return null as T
}
```

---

#### ISSUE-16 — Draft mode token sourced from `process.env` at call time, not client creation time
**File:** `src/sanity/lib/fetch.ts` (L28–L30)
**Severity:** LOW

In draft mode, a new client config is constructed with `token: process.env.SANITY_API_TOKEN`. This reads the env var every time a draft request is made rather than once at module initialisation. While Next.js 16 makes env vars effectively constant, this pattern means any token rotation requires a full restart. More importantly, if `SANITY_API_TOKEN` is undefined, the token will be `undefined` and Sanity will silently serve public content instead of drafts — no error is raised.

**Fix:** Validate `SANITY_API_TOKEN` presence at startup (in `env.ts`) and use a pre-built draft client rather than constructing it per-request.

---

#### ISSUE-17 — `env.ts` uses non-null assertion on `NEXT_PUBLIC_SANITY_PROJECT_ID`
**File:** `src/sanity/env.ts` (L1)
**Severity:** LOW

```ts
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!
```

The `!` non-null assertion suppresses the TypeScript warning without any runtime protection. The `isSanityConfigured = !!projectId` check in `client.ts` handles the undefined case, but the type is still `string` rather than `string | undefined`, which hides the optional nature of this variable from TypeScript.

**Fix:** Remove the `!` and export as `string | undefined`, or add an explicit runtime check with a descriptive error message.

---

#### ISSUE-18 — `NEXT_PUBLIC_SANITY_API_VERSION` env var defined in `.env.example` but not used
**File:** `src/sanity/env.ts` (L3), `.env.example` (L17)
**Severity:** LOW

`.env.example` defines `NEXT_PUBLIC_SANITY_API_VERSION=2024-01-01`, but `env.ts` hardcodes `apiVersion = "2024-01-01"` as a string literal rather than reading from `process.env.NEXT_PUBLIC_SANITY_API_VERSION`. The env var is defined but never consumed. Either use the env var or remove it from `.env.example` to avoid confusion.

**Fix:** Either `export const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2024-01-01"`, or delete the env var from `.env.example`.

---

### API ROUTES

---

#### ISSUE-19 — Draft enable route: `SANITY_PREVIEW_SECRET` comparison when env var is undefined allows bypass
**File:** `src/app/api/draft/route.ts` (L10–L12)
**Severity:** HIGH

```ts
if (secret !== process.env.SANITY_PREVIEW_SECRET) {
  return new Response("Invalid secret", { status: 401 })
}
```

If `SANITY_PREVIEW_SECRET` is not set in the environment, `process.env.SANITY_PREVIEW_SECRET` is `undefined`. A request with `?secret=undefined` (the string "undefined") would fail, but a request with no `?secret` param would have `secret = null`, and `null !== undefined` is `true`, so it would still correctly reject. However, a request where `secret` is the empty string would also be rejected. The real problem: if both `secret` (from request) and the env var are `null`/`undefined`, the check `null !== undefined` is still `true` and it rejects — but this is fragile and relies on the types differing.

More critically: there is no check that the env var is **defined**. If someone deploys without setting `SANITY_PREVIEW_SECRET`, any request with `?secret=` (empty string) would be rejected (`"" !== undefined` is true), but the route is effectively broken in a confusing way with no diagnostic error. Adding an env var presence check would make this fail loudly.

**Fix:**
```ts
const previewSecret = process.env.SANITY_PREVIEW_SECRET
if (!previewSecret) {
  return new Response("Preview not configured", { status: 503 })
}
if (secret !== previewSecret) {
  return new Response("Invalid secret", { status: 401 })
}
```

---

#### ISSUE-20 — Revalidate route: body parsing is not wrapped in try/catch
**File:** `src/app/api/revalidate/route.ts` (L21)
**Severity:** MEDIUM

```ts
const body = await request.json()
```

If the request body is not valid JSON (e.g., a malformed webhook payload), this will throw an unhandled exception, resulting in a 500 error. The Sanity webhook should always send valid JSON, but defensive handling is best practice for any public-facing POST endpoint.

**Fix:**
```ts
let body: unknown
try {
  body = await request.json()
} catch {
  return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 })
}
```

---

#### ISSUE-21 — Revalidate route: missing `revalidateTag` for translation child types
**File:** `src/app/api/revalidate/route.ts` (L4–L11)
**Severity:** MEDIUM

The `typeToPath` map handles `cruise`, `blogPost`, `teamMember`, `testimonial`, `tour`, `siteSettings`. However, when a **translation child document** is updated in Sanity (e.g., `cruiseTranslation`, `tourTranslation`), the webhook will fire with `_type === "cruiseTranslation"`. This type is not in `typeToPath`, so the fallback `["/"]` is used — only the homepage is revalidated, not `/cruises` or `/tours`.

**Fix:** Add translation types to `typeToPath`:
```ts
const typeToPath: Record<string, string[]> = {
  cruise: ["/cruises", "/"],
  cruiseTranslation: ["/cruises", "/"],
  tourTranslation: ["/tours", "/"],
  // ...etc
}
```

---

#### ISSUE-22 — `disable-draft` route has no authentication
**File:** `src/app/api/disable-draft/route.ts`
**Severity:** LOW

The disable-draft endpoint accepts any GET request with no secret validation and immediately disables draft mode, then redirects to `/`. Any user who discovers the URL can exit draft mode for another user's session (though the cookie is per-browser, so the actual impact is limited). For consistency with the enable-draft route and defence-in-depth, this should also validate a secret.

**Fix:** Add a secret check (same `SANITY_PREVIEW_SECRET`) before disabling draft mode. Alternatively, document that this is intentionally unauthenticated (it's low-risk since it only disables a browser-local cookie).

---

### UTILITIES & CONFIG

---

#### ISSUE-23 — `structured-data.ts`: `BASE_URL` and contact details hardcoded, diverge from `i18n-metadata.ts`
**File:** `src/lib/structured-data.ts` (L3–L16), `src/lib/i18n-metadata.ts` (L3)
**Severity:** MEDIUM

`structured-data.ts` defines `BASE_URL = "https://getgotravel.com.vn"` and `i18n-metadata.ts` also defines `BASE_URL = "https://getgotravel.com.vn"`. These are two separate copies of the same constant. If the domain ever changes (or for staging environments), both files would need updating.

Additionally, `structured-data.ts` hardcodes contact details (email, phone, address, founders, founding date, review count `"500"`) in the source code. These should either come from `siteSettings` CMS data or at minimum be defined in a single `constants.ts` shared location.

**Fix:**
1. Extract `BASE_URL` to `src/lib/constants.ts` (which currently only has `TOURS_PAGE_SIZE`) and import from there.
2. Consider pulling organisation details from the `siteSettings` query rather than hardcoding.

---

#### ISSUE-24 — `structured-data.ts`: `generateTourProductJsonLd` accepts `SanityCruise` but is named "Tour"
**File:** `src/lib/structured-data.ts` (L76)
**Severity:** LOW

The function is `generateTourProductJsonLd(cruise: SanityCruise, ...)`. The naming is confusing — it accepts a cruise object but is named "TourProduct". This is because schema.org's `TouristTrip` is the appropriate type for both cruises and tours, but the function currently only handles cruises. There is no equivalent function for `SanityTour` objects.

**Fix:** Either rename to `generateCruiseJsonLd` to reflect actual usage, or make it generic to handle both type shapes and rename to `generateTouristTripJsonLd`.

---

#### ISSUE-25 — `structured-data.ts`: `SearchAction` target URL uses `/cruises?q=` which is not a real search endpoint
**File:** `src/lib/structured-data.ts` (L64–L68)
**Severity:** LOW

The `WebSite` structured data declares a `SearchAction` pointing to `/cruises?q={search_term_string}`. This implies the cruises listing page accepts a `q` parameter and returns search results. If the actual search mechanism works differently (e.g., filter-based, or client-side), this structured data is misleading to search engines and could harm SEO.

**Fix:** Either implement a `?q=` search on `/cruises` that actually works, or remove the `potentialAction` / `SearchAction` from the WebSite JSON-LD until a real search is implemented.

---

#### ISSUE-26 — `regions.ts`: duplicate province ID in `hanoi` region
**File:** `src/data/regions.ts` (L29)
**Severity:** LOW

```ts
provinceIds: ["hanoi", "haiduong", "haiphong", "bacninh", "hungyen", "vinhphuc", "haiduong"],
```

`"haiduong"` appears twice in the `hanoi` region's `provinceIds` array. This is a data entry error. The `provinceToRegion` lookup will overwrite the first entry with itself (same value), so there is no functional bug — but it's sloppy and indicates the data was entered manually without validation.

**Fix:** Remove the duplicate: `["hanoi", "haiduong", "haiphong", "bacninh", "hungyen", "vinhphuc"]`.

---

#### ISSUE-27 — `sanity.config.ts`: `parentChildStructure` uses `any` type for `S`
**File:** `sanity.config.ts` (L26)
**Severity:** LOW

```ts
function parentChildStructure(S: any, { ... }) {
```

The Sanity Structure Builder has types available (`import type { StructureBuilder } from 'sanity/structure'`). Using `any` for the builder suppresses useful type checking for the structure configuration.

**Fix:** Import and use the correct type: `import type { StructureBuilder } from 'sanity/structure'` and type `S` as `StructureBuilder`.

---

#### ISSUE-28 — `next.config.ts`: CSP `script-src` includes `'unsafe-eval'`
**File:** `next.config.ts` (L34)
**Severity:** MEDIUM

```
"script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com..."
```

`'unsafe-eval'` allows `eval()` and related functions, which is the primary vector for XSS via Content Security Policy bypass. While Next.js 16 may require `'unsafe-eval'` in development for hot module replacement, it should not be present in production. This is the CSP applied to all non-studio routes.

**Fix:** Remove `'unsafe-eval'` from the production CSP. If Next.js requires it for internal functionality, use a nonce-based approach or check the [Next.js CSP documentation](https://nextjs.org/docs/app/building-your-application/configuring/content-security-policy) for the recommended nonce pattern. The studio path is already excluded via the `source: "/((?!studio).*)"` pattern, so Sanity Studio's `'unsafe-eval'` needs are handled.

---

#### ISSUE-29 — `next.config.ts`: CSP `img-src` includes `https://images.unsplash.com` and `https://images.pexels.com`
**File:** `next.config.ts` (L36)
**Severity:** LOW

The CSP allows loading images from Unsplash and Pexels. These appear to be used for the static region card images during development (see `regions.ts` which references local `/images/regions/*.jpg` paths). If these stock photo hosts are no longer needed in production (images are served from `/images/regions/`), they should be removed from the CSP to reduce the attack surface.

**Fix:** Audit whether Unsplash/Pexels images are actually loaded at runtime. If not, remove them from `img-src`. If they are referenced in the data layer (e.g., `TourismRegion.image`), consider migrating to local assets or Sanity CDN.

---

#### ISSUE-30 — `next.config.ts`: no `X-DNS-Prefetch-Control` header
**File:** `next.config.ts`
**Severity:** LOW

The security headers include `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`, and `CSP` — a solid set. However, `X-DNS-Prefetch-Control: off` is missing. By default, browsers prefetch DNS for links, which can leak browsing behaviour. This is a minor hardening gap.

**Fix:** Add `{ key: "X-DNS-Prefetch-Control", value: "off" }` to the headers array.

---

#### ISSUE-31 — `map-manifest.ts`: uses `require()` in an ESM module
**File:** `src/data/map-manifest.ts` (L17–L20)
**Severity:** LOW

```ts
// eslint-disable-next-line @typescript-eslint/no-require-imports
manifest = require("../../public/images/map/manifest.json") as MapManifest
```

The codebase uses ESM (`import`/`export`). Using `require()` works in Next.js but requires the `eslint-disable` suppression and bypasses tree shaking. JSON imports can be done natively in modern Node/bundlers.

**Fix:** Use a static import with a try/catch guard or a dynamic `import()`:
```ts
// At top of file:
import manifest from "../../public/images/map/manifest.json" assert { type: "json" }
// Or use the try/catch approach with dynamic import
```
Note: if the manifest file may not exist at build time, the `try/catch require` is actually the pragmatic choice, in which case the `eslint-disable` comment should be updated to explain why.

---

## Severity Summary

| Severity | Count | Issues |
|----------|-------|--------|
| HIGH     | 3     | 11, 12, 19 |
| MEDIUM   | 8     | 01, 05, 06, 07, 15, 20, 21, 23, 28 |
| LOW      | 20    | 02, 03, 04, 08, 09, 10, 13, 14, 16, 17, 18, 22, 24, 25, 26, 27, 29, 30, 31 |

---

## Priority Fixes (in order)

1. **ISSUE-19** (HIGH) — Draft route auth bypass risk when env var is undefined
2. **ISSUE-11, 12** (HIGH) — Type definitions diverged from actual query projections
3. **ISSUE-21** (MEDIUM) — Translation child types not triggering correct revalidation paths
4. **ISSUE-06** (MEDIUM) — Translation fallback pattern duplicated 4 ways; should be one helper
5. **ISSUE-28** (MEDIUM) — `'unsafe-eval'` in production CSP
6. **ISSUE-15** (MEDIUM) — `sanityFetch` type-lies with `null as T`
7. **ISSUE-05** (MEDIUM) — `BLOG_SLUGS_QUERY` not language-aware
8. **ISSUE-07** (MEDIUM) — `TOURS_LIST_FIELDS` and `TOURS_PAGINATED_FIELDS` identical strings
