# Summary: Migrate hand-written Sanity types to TypeGen-derived aliases

**Status:** Complete
**Date:** 2026-03-28

## What changed

Rewrote `src/sanity/types.ts` from 175 lines of hand-written interfaces to a ~75-line thin re-export file that derives type aliases from TypeGen-generated query result types in `src/sanity/types.generated.ts`.

### Core changes
- **`src/sanity/types.ts`** — 6 Sanity type aliases now use `Extract`/`NonNullable` on generated query result types. `SanityImage` (hand-written interface) and `BaseProduct` (discriminated union) preserved. `BaseProduct` fields updated to accept `null` alongside `undefined` to match generated type semantics.
- **`src/sanity/lib/fetch.ts`** — Cached helpers (`getCachedCruise`, etc.) no longer redundantly specify `| null` since `sanityFetch<T>` already returns `T | null`.

### Consumer fixes (15 files)
All caused by generated types using `T | null` instead of `T | undefined`, plus structural differences like `Slug` objects vs strings and `BlockContent` vs `PortableTextBlock[]`:

- **Null coalescing** (`?? 0`, `?? ""`, `?? undefined`): product-mappers, sanity-mappers, tours/actions, cruise detail, tour detail, cruises page, home page
- **`BlockContent` compatibility**: PortableText wrapper now accepts both `PortableTextBlock[]` and `BlockContent`
- **`Slug` object access**: Cabin type slugs changed from `cabin.slug` to `cabin.slug?.current`
- **Author union narrowing**: Blog detail page narrows the coalesce union on `post.author` using `"name" in post.author`
- **`InclusionsExclusions` props**: Widened to accept `string[] | null`
- **Footer socialLinks**: Added null guard for `social.platform` index access
- **Icon map calls**: Added `?? ""` for possibly-undefined `usp.icon`

## Verification
- `pnpm exec tsc --noEmit` — zero errors
- `pnpm build` — 856 pages generated successfully
- All 15 consumer files import from `@/sanity/types` with no path changes
- `grep -c "interface Sanity" src/sanity/types.ts` = 1 (SanityImage only)

## What's NOT changed
- `sanityFetch<T>` still uses manual generic parameter (not Sanity's typed `client.fetch()`)
- Paginated tour queries still use manual cast (`sanityFetch<SanityTour[]>`)
- `SanityImage` kept hand-written (used in non-query contexts like `urlFor()`)
