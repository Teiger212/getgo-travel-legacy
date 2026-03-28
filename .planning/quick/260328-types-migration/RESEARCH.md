# TypeGen Migration - Research

**Researched:** 2026-03-28
**Domain:** Sanity TypeGen migration (hand-written types to generated query result types)
**Confidence:** HIGH

## Summary

The hand-written `src/sanity/types.ts` defines 8 exported types (`SanityCruise`, `SanityTour`, `SanityBlogPost`, `SanityTeamMember`, `SanityTestimonial`, `SanityImage`, `SanitySiteSettings`, `BaseProduct`). These are consumed by 15 files across the codebase. The generated `src/sanity/types.generated.ts` has query result types (e.g., `CRUISES_QUERY_RESULT`, `CRUISE_BY_SLUG_QUERY_RESULT`) that describe the actual shape returned by each GROQ query.

**Primary recommendation:** Create a thin `src/sanity/types.ts` re-export file that derives named aliases from query result types (e.g., `type SanityCruise = NonNullable<CRUISE_BY_SLUG_QUERY_RESULT>`), plus manually-authored types that TypeGen cannot generate (`BaseProduct`, `SanityImage`). This avoids a 15-file rename while giving full type safety.

## Project Constraints (from CLAUDE.md)

- All Sanity types prefixed with `Sanity` (e.g., `SanityCruise`, `SanityTestimonial`)
- `pnpm typegen` regenerates `src/sanity/types.generated.ts`
- Use `import type` for type-only imports (Biome enforces)

## Type Mapping: Hand-Written to Generated

### Direct query result mappings

| Hand-Written | Generated Equivalent | Notes |
|---|---|---|
| `SanityCruise` | `CRUISE_BY_SLUG_QUERY_RESULT` (detail) / `CRUISES_QUERY_RESULT[number]` (list) | Detail has gallery, itinerary, cabinTypes; list does not. Most consumers use list shape. |
| `SanityTour` | `TOUR_BY_SLUG_QUERY_RESULT` (detail) / `TOURS_QUERY_RESULT[number]` (list) | Same detail/list split. |
| `SanityBlogPost` | `BLOG_POST_BY_SLUG_QUERY_RESULT` (detail) / `BLOG_POSTS_QUERY_RESULT[number]` (list) | Detail has body, author, seo; list has authorName only. |
| `SanityTeamMember` | `TEAM_MEMBERS_QUERY_RESULT[number]` | Only one query fetches these. |
| `SanityTestimonial` | `FEATURED_TESTIMONIALS_QUERY_RESULT[number]` | Only one query. |
| `SanitySiteSettings` | `SITE_SETTINGS_QUERY_RESULT` | Direct match. |

### Types that TypeGen CANNOT generate

| Type | Reason | Action |
|---|---|---|
| `SanityImage` | Utility type used in mappers/components, not a query result | Keep as hand-written |
| `BaseProduct` | Discriminated union (`CruiseProduct \| TourProduct`) for product cards | Keep as hand-written |
| `PortableTextBlock` (re-export) | External import from `@portabletext/types` | Keep the import where needed |

## Critical Differences: Hand-Written vs Generated

### 1. Nullability (MAJOR - affects every consumer)

Hand-written types use `?:` (optional = `T | undefined`). Generated types use `T | null` for query results.

Examples:
- Hand-written: `rating?: number` (number | undefined)
- Generated: `rating: number | null`

**Impact:** Every `cruise.rating` access currently works with `?.` optional chaining. With generated types, values are `null` not `undefined`, but `?.` and `??` work identically for both. The real issue is type narrowing: `if (cruise.rating)` works for both. **This is safe in practice.**

### 2. Union types from coalesce (IMPORTANT)

Generated query result types for queries using `coalesce()` produce a **discriminated union** of two branches: the translation-resolved branch (with all fields) and the fallback branch (with only `name: string`). For example, `CRUISES_QUERY_RESULT` is:

```typescript
Array<
  | { _id, slug, name, description, duration, badge, guests, bestFor, ... }  // translation found
  | { _id, slug, name }  // fallback only
>
```

The hand-written `SanityCruise` is a single flat interface with all fields optional. Consumers currently assume all fields exist (just possibly undefined). With the generated union, accessing `.description` on the fallback branch would be a type error.

**Mitigation:** Extract the first (full) branch of the union, or use a type utility that merges both branches with optional fields for translation-only properties.

### 3. Image type differences

Hand-written `SanityImage`:
```typescript
{ _type: "image"; asset: { _ref: string; _type: "reference" }; hotspot?: ...; crop?: ... }
```

Generated inline image:
```typescript
{ _type: "image"; asset?: SanityImageAssetReference; media?: unknown; hotspot?: SanityImageHotspot; crop?: SanityImageCrop }
```

Key diff: generated makes `asset` optional (`asset?:`) and adds `media?: unknown`. The `SanityImageAssetReference` has an extra `[internalGroqTypeReferenceTo]` symbol. **This matters for `urlFor()` calls** which need `asset._ref`.

### 4. Fields present in hand-written but absent in generated results

| Type | Field | Why Missing |
|---|---|---|
| `SanityCruise` | `fullDescription`, `itinerary`, `cabinTypes`, `seo` | Only in `CRUISE_BY_SLUG_QUERY_RESULT` (detail), not list query |
| `SanityTour` | `priceNote`, `includes`, `excludes`, `itinerary`, `seo` | Only in `TOUR_BY_SLUG_QUERY_RESULT` (detail) |
| `SanityBlogPost` | `body`, `author`, `seo` | Only in `BLOG_POST_BY_SLUG_QUERY_RESULT` (detail) |

This is actually a **correctness improvement** -- the hand-written types pretend list queries return detail fields.

### 5. `sanityFetch<T>` generic parameter

`sanityFetch` uses a manual `<T>` generic. It does NOT use Sanity's typed `client.fetch()` with `defineQuery()` type inference. This means:

- `sanityFetch<SanityCruise[]>({ query: CRUISES_QUERY })` -- manually cast
- Should become: `sanityFetch<CRUISES_QUERY_RESULT>({ query: CRUISES_QUERY })`

The cached helpers in `fetch.ts` also manually specify return types. These need updating too.

## Import Site Inventory (15 files)

| File | Imports | Migration Complexity |
|---|---|---|
| `src/sanity/lib/fetch.ts` | `SanityBlogPost, SanityCruise, SanitySiteSettings, SanityTour` | MEDIUM - update generic params in cached helpers |
| `src/lib/product-mappers.ts` | `BaseProduct, SanityCruise, SanityTour` | MEDIUM - BaseProduct stays; cruise/tour need list-type aliases |
| `src/lib/structured-data.ts` | `SanityCruise, SanityTour` | LOW - reads common fields |
| `src/lib/sanity-mappers.ts` | `SanityCruise, SanityTour` | LOW - reads common fields |
| `src/lib/__tests__/structured-data.test.ts` | `SanityCruise` | LOW - test fixtures |
| `src/app/[locale]/(site)/page.tsx` | `SanityCruise, SanitySiteSettings, SanityTestimonial` | LOW |
| `src/app/[locale]/(site)/cruises/page.tsx` | `SanityCruise` | LOW |
| `src/app/[locale]/(site)/cruises/[slug]/page.tsx` | `SanityCruise` | MEDIUM - uses detail fields |
| `src/app/[locale]/(site)/tours/actions.ts` | `SanityTour` | MEDIUM - paginated queries not typed by defineQuery |
| `src/app/[locale]/(site)/explore/page.tsx` | `SanityCruise, SanityTour` | LOW |
| `src/app/[locale]/(site)/contact/page.tsx` | `SanitySiteSettings` | LOW |
| `src/app/[locale]/(site)/about/page.tsx` | `SanitySiteSettings, SanityTeamMember` | LOW |
| `src/app/[locale]/(site)/blog/page.tsx` | `SanityBlogPost` | LOW |
| `src/app/[locale]/(site)/blog/[slug]/page.tsx` | `SanityBlogPost` | MEDIUM - uses detail fields |
| `src/components/shared/related-products.tsx` | `SanityCruise, SanityTour` | LOW |
| `src/components/shared/product-card.tsx` | `BaseProduct` | LOW - BaseProduct unchanged |

## Recommended Strategy

### Option A: Thin re-export file (RECOMMENDED)

Replace `src/sanity/types.ts` content (not delete) with type aliases derived from generated types:

```typescript
import type {
  CRUISE_BY_SLUG_QUERY_RESULT,
  CRUISES_QUERY_RESULT,
  TOURS_QUERY_RESULT,
  TOUR_BY_SLUG_QUERY_RESULT,
  BLOG_POST_BY_SLUG_QUERY_RESULT,
  BLOG_POSTS_QUERY_RESULT,
  TEAM_MEMBERS_QUERY_RESULT,
  FEATURED_TESTIMONIALS_QUERY_RESULT,
  SITE_SETTINGS_QUERY_RESULT,
} from "./types.generated"

// List types (what most consumers actually receive)
export type SanityCruise = NonNullable<CRUISES_QUERY_RESULT[number]> // but needs union handling
export type SanityTour = NonNullable<TOURS_QUERY_RESULT[number]>
// ... etc.
```

**Problem:** The coalesce union means `CRUISES_QUERY_RESULT[number]` is `FullBranch | FallbackBranch`. We need the full branch only. Use `Extract` or pick the first union member.

**Better approach** for coalesce unions -- since the first branch is always the superset:

```typescript
// Helper to extract the wider branch from a coalesce union
type WidestUnionMember<T> = T extends infer U
  ? [keyof U] extends [never] ? never
  : U extends unknown ? (keyof T extends keyof U ? U : never) : never
  : never

// Or simpler: just use the detail query result types since those have all fields
export type SanityCruise = NonNullable<CRUISE_BY_SLUG_QUERY_RESULT>
export type SanityCruiseListItem = CRUISES_QUERY_RESULT[number]
```

**Simplest practical approach:** Use `Extract` by checking for a field unique to the full branch:

```typescript
type SanityCruiseListItem = Extract<CRUISES_QUERY_RESULT[number], { description: string | null }>
```

### Option B: Direct replacement everywhere

Replace every `SanityCruise` with the specific query result type at each call site. More precise but touches 15 files and requires knowing which query feeds each consumer.

**Verdict:** Option A is simpler, preserves the `Sanity`-prefixed convention, and minimizes diff size. The re-export file can evolve into more precise per-query types later.

## Paginated Query Problem

`toursPaginatedQuery()` and `toursPaginatedByRegionQuery()` return raw strings (not `defineQuery()` results), so TypeGen generates no result types for them. In `tours/actions.ts`, they are cast as `sanityFetch<SanityTour[]>`.

**Options:**
1. Keep the manual cast with the new alias type -- pragmatic, no behavior change
2. Migrate paginated queries to `defineQuery()` -- requires solving the dynamic `[${start}..${end}]` problem (Sanity GROQ params don't support slice params)

**Recommendation:** Keep manual cast for now. This is a known limitation.

## Common Pitfalls

### Pitfall 1: `null` vs `undefined` in narrowing
**What goes wrong:** `typeof x.field === "undefined"` checks fail because generated types use `null`
**How to avoid:** Always use `x.field == null` (loose equality catches both) or `x.field ?? fallback`

### Pitfall 2: Coalesce union breaks field access
**What goes wrong:** `cruise.description` errors because fallback branch lacks `description`
**How to avoid:** The re-export file must flatten the union, or consumers need type guards

### Pitfall 3: `SanityImage` used in non-query contexts
**What goes wrong:** Deleting the hand-written `SanityImage` breaks code that constructs image objects or uses them in utility functions
**How to avoid:** Keep `SanityImage` as a hand-written type (or derive from schema types like `Cruise["mainImage"]`)

### Pitfall 4: `BlockContent` vs `PortableTextBlock[]`
**What goes wrong:** Generated types use `BlockContent` (from schema), hand-written uses `PortableTextBlock[]` (from `@portabletext/types`). These are structurally different.
**How to avoid:** The `@portabletext/react` renderer accepts both, but explicit type annotations may need updating

## Execution Checklist

1. Regenerate types: `pnpm typegen` (ensure types.generated.ts is current)
2. Rewrite `src/sanity/types.ts` as a re-export/alias file deriving from generated types
3. Keep `BaseProduct` discriminated union (hand-written, references the new aliases)
4. Keep `SanityImage` (hand-written or derived from schema type)
5. Update `src/sanity/lib/fetch.ts` cached helpers to use query result types
6. Run `pnpm exec tsc --noEmit` after each change to catch type errors incrementally
7. Handle coalesce union branches in aliases (flatten or Extract)
8. Verify `pnpm build` passes (catches runtime issues in static generation)

## Sources

### Primary (HIGH confidence)
- `src/sanity/types.ts` -- hand-written interfaces (174 lines, 8 exports)
- `src/sanity/types.generated.ts` -- TypeGen output (~1380 lines, 18 query result types + schema types)
- `src/sanity/lib/queries.ts` -- 20 named queries, all using defineQuery() except paginated
- `src/sanity/lib/fetch.ts` -- sanityFetch wrapper with manual generic parameter

## Metadata

**Confidence breakdown:**
- Type mapping: HIGH - read both files completely, field-by-field comparison done
- Migration strategy: HIGH - re-export pattern is standard Sanity TypeGen practice
- Pitfalls: HIGH - identified from actual code analysis, not speculation

**Research date:** 2026-03-28
**Valid until:** 2026-04-28 (types are project-specific, stable)
