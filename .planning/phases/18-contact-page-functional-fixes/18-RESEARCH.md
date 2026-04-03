# Phase 18: Contact Page Functional Fixes — Research

**Researched:** 2026-04-03
**Domain:** Sanity schema extension, JSON-LD structured data, footer social link rendering
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Replace footer fallback social URLs with real accounts: Facebook (`https://www.facebook.com/GetGoTravel/`) and TripAdvisor (`https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html`)
- **D-02:** Hide Instagram and YouTube from footer — keep the code (icons, mapping) but conditionally skip rendering when no real URL exists. When accounts are created later, adding the URL to Sanity siteSettings re-enables them.
- **D-03:** Google Maps link NOT added to footer social links — already embedded on contact page
- **D-04:** Update `sameAs` array in JSON-LD (`structured-data.ts`) to only include real social URLs (Facebook + TripAdvisor). Remove generic platform URLs.
- **D-05:** Add aggregate rating fields to Sanity `siteSettings` schema: `ratingValue` (number), `ratingCount` (number), `bestRating` (number, default 5)
- **D-06:** Contact page `LocalBusinessJsonLd` and `generateOrganizationJsonLd()` in `structured-data.ts` read rating from Sanity siteSettings instead of hardcoded values
- **D-07:** If Sanity rating fields are empty/null, omit `aggregateRating` from JSON-LD entirely — never fabricate data

### Claude's Discretion

- Update `fallbackSocialLinks` array or remove it (real URLs should come from Sanity, fallback can be the two known accounts)
- Schema field descriptions and validation in Sanity Studio
- Whether to fetch siteSettings once and pass down or use existing `getCachedSiteSettings` pattern

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope

</user_constraints>

---

## Summary

Phase 18 is a narrow, high-confidence task with zero architecture uncertainty. The codebase is already well-wired: siteSettings flow through `getCachedSiteSettings` to both footer and contact page, and `generateOrganizationJsonLd()` already accepts an optional `socialLinks` parameter. The three problems to fix are:

1. **Footer `fallbackSocialLinks`** points to bare platform domains (`facebook.com`, `instagram.com`, etc.) instead of real accounts. Fix: replace fallback with the two real URLs (Facebook + TripAdvisor) and add URL-presence filtering so Instagram/YouTube entries are skipped when their `url` is empty/undefined.

2. **`aggregateRating` in JSON-LD** is hardcoded `ratingCount: 500` — fabricated data. Fix: add three numeric fields to the Sanity `siteSettings` schema, fetch them in contact page and `generateOrganizationJsonLd()`, and omit `aggregateRating` entirely when fields are null.

3. **TripAdvisor URL discrepancy** — CONTEXT.md specifies `d34034868` but `structured-data.ts` currently has `d27276157`. The CONTEXT.md URL is authoritative (confirmed real account). Both constants need to be updated to the same value.

**Primary recommendation:** Three isolated changes — schema field addition, fallback array update + filter logic in footer, and JSON-LD hardcode removal. Run `pnpm typegen` after schema edit. Update the unit test for TripAdvisor URL.

---

## Standard Stack

This phase uses no new libraries. All tools are already installed and in use.

| Component | Currently Used | Role in This Phase |
|-----------|---------------|-------------------|
| `defineField` / `defineType` from `sanity` | `src/sanity/schemas/site-settings.ts` | Add `ratingValue`, `ratingCount`, `bestRating` fields |
| `pnpm typegen` | project toolchain | Regenerate `types.generated.ts` after schema change |
| `getCachedSiteSettings` | `src/sanity/lib/fetch.ts` | Already caches siteSettings — reuse for rating fields |
| `LocalBusinessJsonLd` from `next-seo` | `contact/page.tsx` | Already in place; pass rating conditionally |
| `generateOrganizationJsonLd()` | `src/lib/structured-data.ts` | Already accepts `socialLinks?` param; add `rating?` param |
| Vitest | `src/lib/__tests__/structured-data.test.ts` | Update TripAdvisor URL assertion |

**No new installs required.**

---

## Architecture Patterns

### Established Pattern: siteSettings Flow

```
Sanity siteSettings schema
  → SITE_SETTINGS_QUERY (queries.ts) — projection includes new fields
  → getCachedSiteSettings(locale) — cached fetch wrapper
  → footer.tsx — reads socialLinks, contactEmail, contactPhone, officeAddress
  → contact/page.tsx — reads same settings via sanityFetch
  → generateOrganizationJsonLd(options) — receives socialLinks (and will receive rating)
```

The contact page already calls `sanityFetch` for siteSettings directly. The footer uses `getCachedSiteSettings`. Both should be extended to pass rating data through.

### Pattern 1: Conditional Aggregation in JSON-LD

**What:** Pass rating fields through as a typed options object; generate `aggregateRating` only when `ratingValue` and `ratingCount` are non-null.

**Example:**
```typescript
// structured-data.ts — updated signature
export function generateOrganizationJsonLd(options?: {
  socialLinks?: { url: string }[]
  locale?: string
  rating?: { ratingValue: number; ratingCount: number; bestRating?: number } | null
}) {
  // ...
  return {
    // ...
    ...(options?.rating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: String(options.rating.ratingValue),
            bestRating: String(options.rating.bestRating ?? 5),
            ratingCount: String(options.rating.ratingCount),
            reviewCount: String(options.rating.ratingCount),
          },
        }
      : {}),
    // ...
  }
}
```

### Pattern 2: Conditional Footer Social Icon Rendering (D-02)

**What:** Filter `socialLinks` array before rendering — skip entries where `url` is falsy, empty, or a bare platform root domain.

**Simplest approach:** Filter on `social.url` truthiness. Since D-02 says "hide when no real URL exists," the clean approach is: Sanity entries without a URL are simply not added. The fallback array (for when Sanity isn't configured) should only contain the two real accounts.

```typescript
// footer.tsx — fallback update
const fallbackSocialLinks = [
  { platform: "Facebook", url: "https://www.facebook.com/GetGoTravel/" },
  { platform: "TripAdvisor", url: "https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html" },
]

// Render: filter out links with no real URL
{socialLinks.filter((s) => s.url && s.url.trim() !== "").map((social) => { ... })}
```

The Sanity schema already uses `type: "url"` with an optional field — editors who haven't set Instagram/YouTube will produce entries where `url` is undefined. The filter handles that transparently.

### Pattern 3: GROQ Query Extension

The `SITE_SETTINGS_QUERY` projection must include the new fields:

```typescript
// queries.ts — extend projection
export const SITE_SETTINGS_QUERY = defineQuery(`coalesce(
  *[_type == "siteSettings" && _id == "siteSettings-" + $language][0],
  *[_type == "siteSettings" && _id == "siteSettings-en"][0],
  *[_type == "siteSettings" && _id == "siteSettings"][0]
) {
  heroHeadline, heroSubheadline, heroImage, "heroLqip": heroImage.asset->metadata.lqip,
  ogImage, aboutImage, "aboutLqip": aboutImage.asset->metadata.lqip, cruisePlaceholderImage, "cruisePlaceholderLqip": cruisePlaceholderImage.asset->metadata.lqip,
  stats, usps,
  contactEmail, contactPhone, officeAddress, operatingHours, socialLinks,
  ratingValue, ratingCount, bestRating
}`)
```

After `pnpm typegen`, `SITE_SETTINGS_QUERY_RESULT` and `SanitySiteSettings` will automatically include these fields.

### Anti-Patterns to Avoid

- **Don't fabricate defaults for rating fields** — if `ratingValue` is null, omit `aggregateRating` entirely (D-07). Do not default to `0` or any placeholder.
- **Don't add Google Maps link to footer social icons** (D-03) — the map is already on the contact page as an embed.
- **Don't delete Instagram/YouTube from `socialIconMap`** — the icon mapping stays; only rendering is filtered.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| Type regeneration after schema change | Manual type edits in `types.ts` | `pnpm typegen` — auto-derives `SanitySiteSettings` from GROQ query result |
| Conditional JSON-LD assembly | Custom serializer | Spread operator with conditional object (existing pattern in codebase) |
| Rating data validation | Runtime checks in UI | Sanity field validation (`validation: (Rule) => Rule.min(1).max(5)`) |

---

## Critical Finding: TripAdvisor URL Discrepancy

**HIGH confidence — requires fix as part of this phase.**

Two different TripAdvisor URLs exist in the codebase:

| Location | URL fragment | Status |
|----------|-------------|--------|
| `src/lib/structured-data.ts` line 18 | `d27276157` | WRONG — old/stale URL |
| `18-CONTEXT.md` D-01 (canonical) | `d34034868` | CORRECT — real GetGo Travel listing |
| `src/lib/__tests__/structured-data.test.ts` lines 92, 103 | `d27276157` | Must be updated after fix |

The plan must update `TRIPADVISOR_URL` constant in `structured-data.ts` to the CONTEXT.md value, and update the two test assertions to match.

---

## Common Pitfalls

### Pitfall 1: `LocalBusinessJsonLd` in contact/page.tsx is a separate path

`contact/page.tsx` uses `next-seo`'s `<LocalBusinessJsonLd>` component directly — it does NOT call `generateOrganizationJsonLd()`. Both must be updated independently:
- `generateOrganizationJsonLd()` in `structured-data.ts` — used on homepage and other pages via `@graph`
- `<LocalBusinessJsonLd>` in `contact/page.tsx` — inline component call with its own props

Missing either one leaves fabricated data in one code path.

### Pitfall 2: `pnpm typegen` required after schema change

Adding `ratingValue`, `ratingCount`, `bestRating` to `site-settings.ts` and updating `SITE_SETTINGS_QUERY` will NOT reflect in TypeScript until `pnpm typegen` is run. The planner must include this as an explicit step — skipping it causes type errors when accessing the new fields.

### Pitfall 3: The `siteSettings` schema uses `type: "number"` for rating fields

`ratingValue` should be `type: "number"` (not `"string"`). The JSON-LD spec expects numeric strings in `ratingValue`/`ratingCount` when output via schema.org — but Sanity stores as number and the code converts to string at call time (`String(options.rating.ratingValue)`). Don't store as string in Sanity.

### Pitfall 4: `getCachedSiteSettings` vs `sanityFetch` in contact page

The footer uses `getCachedSiteSettings(locale)` (React cache wrapper). The contact page calls `sanityFetch` directly. Both end up hitting the same Sanity document. No change is needed to the fetch layer — just ensure both callers read the new fields from the result.

### Pitfall 5: Sanity Studio `url` type validation

The existing `socialLinks[].url` field is `type: "url"` in Sanity. This means empty/null entries are valid in Studio (field left blank). The footer filter `s.url && s.url.trim() !== ""` handles undefined/null gracefully since the schema type allows optional fields.

---

## Code Examples

### Schema field additions (site-settings.ts)

```typescript
// Add after the existing `socialLinks` field definition:
defineField({
  name: "ratingValue",
  title: "Aggregate Rating Value",
  type: "number",
  description:
    "Average rating score (e.g. 4.8). Update when TripAdvisor / Google rating changes. Leave blank to omit rating from structured data.",
  validation: (Rule) => Rule.min(1).max(5).precision(1),
}),
defineField({
  name: "ratingCount",
  title: "Rating Count",
  type: "number",
  description:
    "Total number of reviews (e.g. 47). Must match a real review count — never estimate.",
  validation: (Rule) => Rule.min(1).integer(),
}),
defineField({
  name: "bestRating",
  title: "Best Rating",
  type: "number",
  description: "Maximum possible rating. Default is 5 — only change if rating platform uses a different scale.",
  initialValue: 5,
  validation: (Rule) => Rule.min(1),
}),
```

### GROQ query update (queries.ts)

Add `ratingValue, ratingCount, bestRating` to the `SITE_SETTINGS_QUERY` projection (end of the last line). See Architecture Patterns above.

### Passing rating to generateOrganizationJsonLd

```typescript
// In pages that call generateOrganizationJsonLd (e.g. homepage page.tsx):
const settings = await getCachedSiteSettings(locale)
const rating =
  settings?.ratingValue != null && settings?.ratingCount != null
    ? {
        ratingValue: settings.ratingValue,
        ratingCount: settings.ratingCount,
        bestRating: settings.bestRating ?? 5,
      }
    : null

generateOrganizationJsonLd({ socialLinks: settings?.socialLinks, locale, rating })
```

### LocalBusinessJsonLd conditional aggregateRating

```typescript
// contact/page.tsx — replace hardcoded prop:
aggregateRating={
  settings?.ratingValue != null && settings?.ratingCount != null
    ? {
        ratingValue: settings.ratingValue,
        ratingCount: settings.ratingCount,
        bestRating: settings.bestRating ?? 5,
      }
    : undefined
}
```

---

## Runtime State Inventory

**Step 2.5: SKIPPED** — This is not a rename/refactor/migration phase.

---

## Environment Availability

**Step 2.6: SKIPPED** — No external dependencies beyond the project's existing stack (Sanity Studio already running, `pnpm typegen` already available).

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest (globals: true, jsdom environment) |
| Config file | `vitest.config.ts` |
| Quick run command | `pnpm exec vitest run src/lib/__tests__/structured-data.test.ts` |
| Full suite command | `pnpm exec vitest run` |

### Phase Requirements → Test Map

This phase has no formal requirement IDs. Behaviors to verify:

| Behavior | Test Type | Automated Command | File Exists? |
|----------|-----------|-------------------|-------------|
| `generateOrganizationJsonLd()` omits `aggregateRating` when rating is null | unit | `pnpm exec vitest run src/lib/__tests__/structured-data.test.ts` | Exists — test must be updated |
| `generateOrganizationJsonLd()` includes `aggregateRating` when rating provided | unit | same | New test case needed |
| TripAdvisor URL is `d34034868` (not old `d27276157`) | unit | same | Exists — assertion must be updated |
| `sameAs` does not include bare `facebook.com` or `tripadvisor.com` | unit | same | New test case needed |

### Sampling Rate

- **Per task commit:** `pnpm exec vitest run src/lib/__tests__/structured-data.test.ts`
- **Per wave merge:** `pnpm exec vitest run`
- **Phase gate:** `pnpm exec tsc --noEmit && pnpm exec vitest run` before marking complete

### Wave 0 Gaps

- [ ] Update existing TripAdvisor URL assertions in `structured-data.test.ts` (2 occurrences, lines 92 and 103)
- [ ] Add test: `generateOrganizationJsonLd()` omits `aggregateRating` when `rating` option is null/undefined
- [ ] Add test: `generateOrganizationJsonLd()` includes correct `aggregateRating` when rating object is provided

---

## Project Constraints (from CLAUDE.md)

| Directive | Applies Here |
|-----------|-------------|
| Use `Link` from `@/i18n/navigation` (not `next/link`) | Not changed in this phase — footer already compliant |
| No `export const metadata` — use async `generateMetadata` | Not changed |
| `import type` for type-only imports (Biome enforces) | Apply when adding type imports for new rating fields |
| Run `biome check --write` (not `--unsafe`) after changes | Required after each task commit |
| Run `pnpm exec tsc --noEmit` before committing | Required — schema + query changes affect types |
| No dark mode classes | Not applicable |
| "travelers/guests" not "tourists/customers" | Not applicable to this phase (no copy changes) |
| Translation keys in all 5 locale files for new UI strings | Rating fields are Sanity-only; no new i18n keys needed |

---

## Sources

### Primary (HIGH confidence)

- Direct code inspection of `src/components/layout/footer.tsx` — fallback array and rendering logic confirmed
- Direct code inspection of `src/lib/structured-data.ts` — hardcoded `aggregateRating` and `TRIPADVISOR_URL` confirmed
- Direct code inspection of `src/sanity/schemas/site-settings.ts` — no rating fields present (confirmed absent)
- Direct code inspection of `src/sanity/lib/queries.ts` — `SITE_SETTINGS_QUERY` projection confirmed
- Direct code inspection of `src/app/[locale]/(site)/contact/page.tsx` — `LocalBusinessJsonLd` hardcoded props confirmed
- Direct code inspection of `src/sanity/types.generated.ts` — `SITE_SETTINGS_QUERY_RESULT` type shape confirmed
- Direct code inspection of `src/lib/__tests__/structured-data.test.ts` — existing TripAdvisor URL assertions confirmed

### Secondary (MEDIUM confidence)

- CONTEXT.md D-01 specifies authoritative TripAdvisor URL (`d34034868`) — this overrides the stale URL in `structured-data.ts`

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new dependencies, all patterns in active use
- Architecture: HIGH — code read directly, no inference needed
- Pitfalls: HIGH — discrepancies identified from direct code inspection

**Research date:** 2026-04-03
**Valid until:** 2026-05-03 (stable domain — schema field additions are not time-sensitive)
