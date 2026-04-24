# Legacy / Deprecated / Fallback Sweep — Report

## Summary

4 HIGH-confidence removals/tightenings, 2 NEEDS-HUMAN-CALL. The codebase is
substantially cleaner than expected — prior cleanup passes (notably the
Phase 29 content audit and quality-audit branch) already removed most of the
pre-rename / pre-refactor drift. Most fallback paths that remain are
load-bearing defensive code against nullable Sanity fields or missing env
vars — correctly kept.

## Scanned patterns

Grep'd `src/` for: `TODO`, `FIXME`, `DEPRECATED`, `@deprecated`, `legacy`,
`fallback`, `temporary`, `placeholder`, `stub`, `workaround`, `XXX`, `HACK`,
`BACKCOMPAT`, `migrate`, `v1:`, commented-out code (`^\s*//\s*(const|let|...)`),
`|| "literal"` string fallbacks, `?? "literal"`, feature-flag-style env reads.
Also fanned out to `src/hooks/`, `src/data/`, `src/emails/` explicitly (zero
hits across all suspicious patterns).

## HIGH confidence removals (will ship)

- **`src/components/shared/product-card.tsx:14-18`** — `ProductCardData.id`
  and `ProductCardData.productType` are marked `/** Optional only for
  fixtures/legacy callers. */`. Every actual caller in the codebase
  (`mapCruiseToCard`, `mapTourToCard`, all test fixtures in
  `save-button.test.tsx`, `shortlist-email-form.test.tsx`,
  `shortlist-drawer.test.tsx`) sets both. No fixture or runtime site passes
  `undefined`. The downstream dead branches (`product-card.tsx:82`
  `item.id && item.productType && <SaveButton … />` and
  `featured-hero-card.tsx:45` same guard) always take the truthy path. Action:
  make both fields required, drop the two guard branches, drop the "fixtures/
  legacy callers" comment.

- **`src/lib/constants.ts:66-69`** — `getBrandFromHostname` comment says
  "Backward-compatible wrapper". It is not a wrapper — it's the canonical
  entry point for 3 call sites that only need the display name (`manifest.ts`,
  `not-found.tsx`, `brand-client.ts`). The multi-brand rollout is live and
  complete; the name is just stale. Action: rewrite the doc comment to
  describe what the function actually does.

- **`src/lib/sanity-mappers.ts:56-59`** — `mapTourToCard` returns
  `ProductCardData & { highlights?: string[] }`. But `ProductCardData`
  already declares `highlights?: string[]` (line 33 of product-card.tsx).
  The intersection is a no-op left over from before `highlights` was lifted
  into the shared interface. Action: drop the intersection, return plain
  `ProductCardData`.

- **`src/app/[locale]/(site)/faq/page.tsx:75-81`** — `sortedEntries` does a
  stable sort purely on `isFeatured`, returning 0 for the equal case. The
  GROQ query already orders by `isFeatured desc, category, order, name`, so
  this client-side sort is redundant — it preserves the query order 1:1 and
  the `grouped` loop that follows only cares about insertion order within a
  category (which the query already gives us). Action: remove the sort,
  iterate `entries` directly into the grouped map.

## NEEDS-HUMAN-CALL (flagged)

- **`src/components/cruise/booking-stub.tsx`** — entire file is a
  `/* ... */` block comment. Project memory `project_booking_stubs_hidden.md`
  explicitly says "Hide booking UI for launch (inquiry-only); keep code, gate
  with flag." Keeping matches policy, but the current form (entire file
  commented out, no flag, no import) is worse than both alternatives: delete
  the file and restore from git when booking launches, or wire it behind a
  real feature flag. Moti to decide which.

- **`src/components/layout/footer.tsx:8-16`** / **`src/app/[locale]/(site)/
  contact/page.tsx:73,79,137,187`** / **`src/lib/shortlist-email.ts:62-64`**
  — several hardcoded string fallbacks (`fallbackPhone = "+84 862 522 029"`,
  `fallbackSocialLinks` with a `GetGoTravel` Facebook URL, hardcoded Hanoi
  street address, `hello@send.getgotravel.com.vn`, `GetGo Travel` from-name,
  etc.). These are load-bearing defensive code because Sanity fields
  (`contactPhone`, `socialLinks`, `officeAddress`, `operatingHours`) and env
  vars (`RESEND_FROM_EMAIL`, `RESEND_FROM_NAME`, `CONTACT_TO_EMAIL`) are all
  optional. BUT the literal values are brand-specific (GetGo Travel), which
  contradicts memory `project_brand_coupled_email.md` ("Contact emails must
  derive from getBrandName() — don't hardcode; add getBrandEmail()
  resolver"). Removing them is unsafe; rewriting them to derive from
  `getBrand()` is a new feature, not a cleanup. Flagging for Moti.

## Out of scope (noted, not touched)

- `src/components/shared/related-guides-section.tsx:35` — TODO references
  real post-launch work ("fetch related guide titles in
  CRUISE_BY_SLUG_QUERY"). KEEP per rules.
- `src/lib/twenty-crm.ts:57,85` — TODO references real post-launch work
  (migrate extra fields to Twenty custom fields once instance configured).
  KEEP per rules.
- `src/app/actions/shortlist.ts:60` — GROQ `coalesce(cruiseArea, regionId)`
  where `regionId` doesn't exist on the tour schema (tours have `regions[]`).
  This is a real bug but is data-shape, not legacy cleanup. Left for agent
  that owns query/mapper correctness.
- Hardcoded `alt` text on `opengraph-image.tsx` files ("GetGo Travel —
  Vietnam Travel" etc.) — content/i18n concern, not legacy code cleanup.
- `ProductCardBadgeLabel` / `ProductCardCruiseAreaLabel` "unknown value"
  fallback paths — legitimate defensive code against Sanity's non-type-safe
  string storage. KEEP.
- `isSanityConfigured` fallback paths in `sanity-mappers.ts` and
  `sanity/lib/client.ts` — legitimate; `projectId` env can be absent in dev/
  CI, the `"/images/*-placeholder.jpg"` fallback is the documented dev UX.
  KEEP.
- `rate-limit.ts` in-memory fallback — fully documented, load-bearing when
  Upstash env is missing (local dev / graceful degrade). KEEP.
- `map-detail-view.tsx:74` "center-top fallback" — defensive geometry
  fallback when tooltip coordinates aren't available. KEEP.

## Patterns observed

- The codebase has already had at least one major cleanup pass. Zero pre-
  rename brand strings hardcoded outside the flagged fallback locations.
- `// v1:` markers are used consistently for "we'll expand this post-launch"
  and all reference real post-launch work — treat as a first-class convention,
  not legacy.
- Defensive `?? ""`, `|| defaultValue`, and `if (!x) return ...` are used
  correctly throughout — almost every instance guards a genuinely nullable
  Sanity field or env var.
- No dead conditional branches found via grep (`if (false)`, `if (true)`,
  `if (0)`, `if (1)`).
- No commented-out code blocks in `src/` apart from `booking-stub.tsx`
  (flagged) and a few legitimate comment lines in tests.
