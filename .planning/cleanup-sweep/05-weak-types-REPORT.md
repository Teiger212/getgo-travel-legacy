# Weak Types Audit — Report

## Summary

3 findings fixed, 13+ kept as legitimate boundary use, 1 flagged.

The codebase is already in excellent shape with respect to weak types.
PR #162 (ProductCardData) and PR #165 (type consolidation) have done
substantial type hardening. Scans returned:

- **0** explicit `any` type annotations
- **0** `Promise<any>` / `Promise<unknown>` return types
- **0** `: Function` / `: object` weak types
- **0** untyped `.catch((e) => ...)` (the one raw `catch (err)` uses the
  TypeScript 4.4+ `unknown` default and narrows with `instanceof Error`)
- A handful of `as unknown as X` (mostly in tests, intentional; one in a
  zod/RHF form with a documented reason)

## FIXED (shipped)

### 1. `src/lib/structured-data.ts:173` — dropped unnecessary cast on `day.title`

- **Before:** `name: (day as { title?: string }).title`
- **After:** `name: day.title`
- **Source of truth:** `src/sanity/types.generated.ts` — both
  `SanityCruise["itinerary"][number]` (activity) and
  `SanityTour["itinerary"][number]` (day) expose `title: string | null` /
  `title?: string` respectively. The union already has `.title` as a
  common member. The cast was dead defensive code.

### 2. `src/app/api/revalidate/route.ts:60` — typeof narrow instead of unsafe `as string`

- **Before:** `const type = body?._type as string` (on a
  `Record<string, unknown>` webhook payload)
- **After:**
  ```ts
  const type = typeof body._type === "string" ? body._type : null
  ```
- **Source of truth:** this is post-HMAC but pre-schema validation. The
  cast silently lied about the runtime type. If a malformed payload
  reaches this path, `typeToTag[type]` would dereference a non-string
  key. Narrowing preserves the existing `if (type)` semantics
  (falsy → else branch).

### 3. `src/lib/cruise-filter-helpers.ts:59-89` — replaced query-param cast with type guard

- **Before:**
  ```ts
  export type SortOption = "price-asc" | "price-desc" | "rating" | "name"
  // ...
  const sort = (readMultiParam(searchParams, "sort")[0] as SortOption) ?? "rating"
  ```
- **After:**
  ```ts
  export const CRUISE_SORT_OPTIONS = ["price-asc", "price-desc", "rating", "name"] as const
  export type SortOption = (typeof CRUISE_SORT_OPTIONS)[number]

  function isCruiseSortOption(value: string): value is SortOption {
    return (CRUISE_SORT_OPTIONS as readonly string[]).includes(value)
  }
  // ...
  const rawSort = readMultiParam(searchParams, "sort")[0]
  const sort: SortOption = rawSort && isCruiseSortOption(rawSort) ? rawSort : "rating"
  ```
- **Source of truth:** mirrors the existing `isTourSortOption` pattern
  in `src/lib/tour-filter-helpers.ts:35`. User-supplied URL params must
  be validated against the union before use.

## KEPT (boundary or correct unknown)

All of the following are correct uses of `unknown` / `Record<string, unknown>`
or appropriately documented type assertions at system boundaries:

- `src/lib/analytics/events.ts:23-24` — `dataLayer?: unknown[]` /
  `gtag?: (...args: unknown[]) => void`. GA4 sink accepts arbitrary
  scalar payloads; no `@types/gtag.js` installed and the current
  declaration is strictly stronger than the official `any[]`.

- `src/lib/analytics/attribution.ts:49,62` — `isAttributionSnapshot` /
  `isAttributionState` use `value: unknown` with proper type guards
  and narrow via `Record<string, unknown>` — textbook pattern.

- `src/lib/utils.ts:24` — `getLqip(obj: unknown)`. Type-erased utility
  for extracting LQIP from Sanity image metadata (typed as `{}`
  upstream by typegen). Narrowing with `"lqip" in obj`.

- `src/lib/shortlist/storage.ts:80` — `JSON.parse(raw) as unknown`,
  immediately narrowed with `shortlistStateSchema.safeParse()`.
  Textbook zod-boundary pattern.

- `src/app/api/revalidate/route.ts:53` — `body: Record<string, unknown>`
  is correct for pre-validation webhook payload. (The `_type`
  extraction is fixed above.)

- `src/sanity/lib/fetch.ts:25,47` — `params?: Record<string, unknown>`
  on `sanityFetch<T>` wraps the Sanity SDK's `QueryParams` type, which
  internally uses `[key: string]: any`. Record<string, unknown> is a
  strictly stronger surface.

- `src/lib/structured-data.ts:24` — `buildJsonLdGraph(...entities: Record<string, unknown>[])`.
  JSON-LD entities are intentionally heterogeneous; each generator
  returns a different `@type`-shaped object.

- `src/sanity/types.ts:18,22,24,28` — `Extract<..., { description: unknown }>`
  etc. Canonical pattern for narrowing Sanity coalesce translation
  unions. The `unknown` is deliberate: it matches the "full translated"
  branch regardless of what shape the translation has.

- `src/components/shortlist/shortlist-email-form.tsx:48` —
  `consent: false as unknown as true`. Commented: zod `literal(true)`
  vs RHF initial `false` checkbox state. The schema blocks submit until
  consent is actually true; the cast is purely to satisfy form typings
  at initialization.

- `src/app/actions/shortlist.test.ts:* ; src/lib/__tests__/*.test.ts:*`
  — `as unknown as SanityCruise/SanityTour` in tests. Intentional test
  scaffolding for simulating null / malformed fields. Not production
  code.

- `src/lib/twenty-crm.ts:116` — `catch (err)`. Uses TS 4.4+ unknown
  default, narrows with `err instanceof Error`. Correct.

- Various `catch { ... }` with no binding, and `.catch(() => ...)` with
  discarded error. All intentional silent-swallow patterns.

- Translation key casts `as Parameters<typeof t>[0]` across
  `src/app/[locale]/(site)/**`. These are type-safe tightening on
  next-intl's required-literal key argument.

- `src/app/[locale]/(site)/**/page.tsx` — `cruise as SanityCruise`,
  `featuredPick as SanityCruise`, `post as SanityBlogPost`. These sit
  on the Sanity coalesce-union narrowing pattern consolidated in
  PR #165. Refactoring these is orthogonal DRY territory and would
  conflict with other in-flight cleanup PRs.

## NEEDS-HUMAN-CALL

- `src/lib/twenty-crm.ts:114` — `(await response.json()) as { id?: string }`.
  This is an untyped external API boundary. The Twenty CRM does not
  ship TypeScript types that we pull in; the response is asserted
  rather than validated. Options:
  - Add a `typeof json === "object" && json !== null && "id" in json ...`
    guard before reading `id`.
  - Add a tiny zod schema `z.object({ id: z.string().optional() })`.
  - Leave as-is — this is defensive code that already tolerates the
    wrong shape (returns `personId: undefined` → caller still has
    `ok: true`).
  - Recommendation: leave as-is for launch; revisit when Twenty CRM
    integration hardens. Out of scope for this pass.

## Verification

- `pnpm exec tsc --noEmit` — clean
- `pnpm exec vitest run` — 458/458 pass
- `pnpm exec biome check` — clean on all 3 touched files
- `pnpm build` — fails in page-data collection due to preexisting
  environment issue (`.env.local` has an invalid Sanity projectId);
  same failure occurs on `main` without the changes. Not caused by
  this PR.
