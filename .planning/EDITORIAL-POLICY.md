# Editorial Policy — Three-signal model for cruise and tour products

**Status:** Canonical. This file is the source of truth for editorial rules affecting cruise and tour product merchandising, filtering, sort order, and user-visible display. Committed to the repo so anyone cloning can reach it.

**Scope:** cruise and tour parent docs in Sanity. Does NOT cover blog, testimonial, or external review docs — those use the older `featured` field with different semantics, intentionally unchanged.

**Strategic rationale:** see `docs/PMF-GTM-STRATEGY.md` Section 2.5.1 "Decision engine — the strategic gap" for the WHY behind this policy (gitignored, founder-only). This file is the WHAT and HOW that developers, editors, and future team members need to follow.

---

## The three signals

Three orthogonal editorial fields on every cruise and tour parent doc. Each does a genuinely different job. Each has a different visibility layer. Collapsing them loses real information; renaming them to share a name creates drift.

| Signal | Field | Storage | User-visible? | What it answers |
|---|---|---|---|---|
| **Audience targeting** | `bestFor: string[]` | Parent doc, enum array | ✅ Pills on cards + filter chips | "Who is this product for?" |
| **Editorial claim** | `badge: enum \| null` | Parent doc, 8-value enum, single-select | ✅ Corner pill on card image | "What's specifically notable about this product?" |
| **Curation + commercial** | `isFeatured: boolean` | Parent doc, unchanged since PR #82 | ❌ **Never rendered as user-facing text** | "Does this product's quality align with GetGo's business interests such that elevating it in sort order serves both the user AND the business?" |

**Rule-of-thumb test for why three signals:** *"Can a user read this field's value and understand why it was set?"*
- `bestFor: ["honeymoon", "luxury"]` → yes, the user understands this is a honeymoon/luxury product
- `badge: "bestSeller"` → yes, the user understands this is a popularity claim
- `isFeatured: true` → **no, and they shouldn't need to**. The signal is for GetGo's internal sort/curation logic. Surfacing it as text would either require a misleading label or break commercial confidentiality.

Each signal has a distinct visibility layer (visible-segment / visible-claim / invisible-curation), distinct editorial accountability (content judgment / factual claim / business judgment), and distinct UX role (filter / eyebrow / sort).

---

## Canonical enum values

### `bestFor` (10 values)

Defined in `src/sanity/schemas/fields/best-for.ts` as `BEST_FOR_OPTIONS`. Display strings come from existing `bestFor_*` keys in `messages/{locale}.json`.

| ID | English label |
|---|---|
| `couples` | Couples |
| `families` | Families |
| `solo` | Solo Travelers |
| `groups` | Groups |
| `adventure` | Adventure |
| `luxury` | Luxury |
| `honeymoon` | Honeymoon |
| `photography` | Photography |
| `culture` | Culture |
| `budget` | Budget |

**Cardinality:** editors pick **1-3 tags per product**. Being selective matters — if everything is tagged "luxury", nothing is luxury.

**Localization:** tag IDs are language-agnostic. Display strings are resolved at render time via `useTranslations("...")` against the `bestFor_*` key namespace. Adding a new tag value requires adding the ID to `BEST_FOR_OPTIONS` AND a matching i18n key in all 5 locale files (`messages/en.json`, `messages/vi.json`, `messages/zh.json`, `messages/ko.json`, `messages/ja.json`).

### `badge` (8 values)

Defined in `src/sanity/schemas/fields/badge.ts` as `BADGE_OPTIONS`. Display strings come from the `badge.*` namespace in `messages/{locale}.json`.

| ID | English label |
|---|---|
| `bestSeller` | Best Seller |
| `topRated` | Top Rated |
| `newArrival` | New Arrival |
| `limitedTime` | Limited Time |
| `familyOwned` | Family Owned |
| `smallGroup` | Small Group |
| `authenticExperience` | Authentic Experience |
| `ecoFriendly` | Eco Friendly |

**Cardinality:** single value per product (not an array). Editors pick AT MOST ONE — the strongest claim wins. The corner-badge slot on product cards is a single pill, and forcing one pick prevents the editor from slapping 4 badges on every product which would dilute the signal.

**Localization:** same pattern as `bestFor` — language-agnostic IDs, display via i18n namespace. Adding a new badge value requires a data migration because editor-populated values would need review. Add carefully.

**Editor-set only (not auto-computed):** all 8 values are editor judgment, even `topRated` which could theoretically be computed from `rating >= 4.8`. Auto-computation deferred to post-launch once editorial usage data exists.

### `isFeatured` — the dual gate definition

**`isFeatured: true` if and only if the product passes BOTH gates:**

1. **Quality gate (primary).** "We'd confidently recommend this to a friend." Operator reputation, real traveler reviews, product freshness, scam risk, value-for-money. A product that fails quality is NEVER featured, no exceptions, regardless of how commercially attractive it is.

2. **Commercial gate (secondary).** The margin/commission structure makes promoting this product good business for GetGo. Either a direct operator partnership, a preferred commission split, a priority allocation, or similar.

**Both gates must pass. Quality is the primary lens** — it's the gate that matters for trust preservation. Commercial is the secondary filter that determines which quality products get the spotlight.

---

## Trust guardrails (6 rules, non-negotiable)

These are the rules that keep the silent commercial signal honest. If any of them are broken, `isFeatured` starts to behave like a deceptive "sponsored" flag and the site loses the "knowledgeable local friend" positioning (see `docs/PMF-GTM-STRATEGY.md` Section 1.4).

1. **Quality is the primary gate for `isFeatured`.** Low quality + high commission → `isFeatured: false`, no exceptions. This rule exists to prevent the dual-gate from becoming a one-gate-with-quality-as-window-dressing.

2. **Featured products get the same treatment as non-featured in every way except sort order and hero candidate pool selection.** Same price display, same review surfacing, same filter behavior, same detail page structure. No hidden gating, no blocked comparisons, no deceptive merchandising.

3. **The word "featured" never appears in user-visible copy.** Not as a section header, not as a badge label, not as a card annotation. Use soft-voice alternatives like "Handpicked", "Recommended", "Top", "Our Picks" when you need an eyebrow. "Featured" reads too close to "sponsored" and triggers skepticism. Internal variable names, query constant names (`FEATURED_CRUISES_QUERY`), and this policy doc can use "featured" freely — only user-facing text is forbidden.

4. **Filters win over featured.** If a user filters `?bestFor=adventure`, featured products that aren't adventure-tagged don't appear in the filtered view just because they're featured. Featured is a sort lever, not an override lever. A featured product's only privilege is being listed first among products that match the active filter.

5. **Featured products are still discoverable via alternative sorts and filters.** Every featured product is also in the normal grid at its natural position when the user changes sort order or applies filters. Featured just bumps them to the top by default. Users who explicitly sort by price or rating see the uncurated order.

6. **Written policy is canonical.** This document is the source of truth. Verbal rules, Slack messages, founder-gut decisions don't propagate when the team grows. When the policy changes, it changes HERE, and the change is a committed diff with a PR that future team members can read. No policy exists until it's written in this file.

---

## Ownership

**Launch period (current):** founder owns all `isFeatured` decisions. Quality and commercial judgment are both made by one person based on gut + available information. No formal review process.

**Post-launch (deferred):** when the team grows, the dual-gate decision should split along the natural accountability lines:

- **Quality gate owner:** content editor / editorial team member. Has seen the product (or equivalent operator reputation data). Can vouch.
- **Commercial gate owner:** operations / commercial lead. Knows commission structures, active partnerships, quarterly margin targets.

Both must agree before `isFeatured` flips. If the team is two people and they agree, that's sufficient process. If the team grows further, formalize into a shared editorial review doc.

**Review cadence:** deferred to post-launch, event-driven:
- New operator relationship signed → re-evaluate that operator's featured flag
- Quality complaint received → immediate review, unset if warranted
- Commission structure changes → re-evaluate
- Quarterly audit as a backstop when no events trigger

**Currently frozen:** the 5 cruises + 3 tours marked `isFeatured: true` on staging as of 2026-04-10 are frozen until post-launch review. Their provenance is founder judgment without formal documentation. That's acceptable for pre-launch; it needs cleanup post-launch.

---

## Operational notes for developers

### When adding a product to the site
- Set `bestFor` (1-3 tags from the canonical list) based on the product description's actual audience
- Optionally set `badge` if a verifiable claim exists (be conservative — most products don't get a badge)
- Set `isFeatured: true` only after explicit editorial review against the dual gate

### When rendering a product
- `bestFor` → render via `BestForBadge` component using `tc(\`bestFor_${tag}\`)` for localization
- `badge` → render via `ProductCardBadgeLabel` client subcomponent using `useTranslations("badge")`
- `isFeatured` → **never render as text**. Its effects appear indirectly through query sort order (`order(isFeatured desc, ...)`) and hero card candidate pool filtering.

### When adding a new `/explore` section or card grouping
- **DO NOT use the word "featured" in display copy.** Use "Handpicked", "Top", "Our Picks", "Recommended", or similar.
- Internal variable names and i18n key names may use "featured" only if they describe the filter condition (`FEATURED_CRUISES_QUERY` = `isFeatured == true` is accurate naming for the query, even though the section label says "Handpicked Cruises").
- If you need a new section that surfaces an `isFeatured` shelf, reuse the existing `FEATURED_CRUISES_QUERY` / `FEATURED_TOURS_QUERY` rather than writing a new one.

### When adding a new filter
- `bestFor` is already a filter section in `cruise-filters.tsx`.
- `badge` is NOT yet a filter section but the enum shape enables it trivially. Adding it is a safe follow-up once editorial data exists — don't add an empty filter section.
- `isFeatured` is NOT exposed as a user filter and SHOULD NOT BE. It's a backend sort lever.

### When writing a migration script
- Scripts that move `bestFor` or `badge` values between docs should use dry-run + `--confirm` + dataset-scoped snapshot (see existing `scripts/move-bestfor-to-parent.ts` and `scripts/move-badge-to-parent-enum.ts` for the pattern).
- Free-form legacy badge strings should be LOGGED for manual review, not auto-converted to enum values — there's no safe mapping from arbitrary strings.

### When changing this policy
- Edit THIS file, commit the change as part of a PR.
- Cross-reference the PR number from new entries in `.planning/pre-launch-notes.md` if the change creates follow-up work.
- If the change affects strategic reasoning (e.g., you decide to add a 4th signal), also update `docs/PMF-GTM-STRATEGY.md` Section 2.5.1 — but the canonical rules live HERE.

---

## Implementation history

**PR #82** (`refactor/cruise-tour-shape-alignment`, merged 2026-04-10 as commit `21539ee`):
- Introduced `sharedProductFields` factory extracting the shared parent-doc fields between cruise and tour schemas
- Introduced `isFeatured` boolean on cruise + tour parent docs
- Renamed `featured` → `isFeatured` in a late commit (`55e2a9d`) for boolean naming convention consistency
- `bestFor` and `badge` still lived on translation docs at this point

**PR #85** (`refactor/three-signal-editorial-model`, in flight as of 2026-04-11):
- **Phase 1** (commit `527566a`): `bestFor` array moved from translation to parent doc. All 9 cruise/tour GROQ query projections updated. Migration script (no-op on staging because zero editorial data).
- **Phase 2** (commit `8dddb15`): `badge` converted from free-form string on translation to 8-value enum on parent. New `BADGE_OPTIONS` constant file. New `ProductCardBadgeLabel` client subcomponent wires localized render via `useTranslations("badge")`. 5 locale files gain the `badge.*` namespace (en + vi quality, zh/ko/ja machine-translated placeholders).
- **Phase 3** (commit `d668e6c`): `/explore` internal rename enforcing the "no 'featured' in user copy" guardrail at the code level. `explore.featuredCruises` → `explore.handpickedCruises` key rename across 5 locales. Display strings in English + Vietnamese were already rule-compliant.
- **Merge** (commit `8c6b2f8`): integrated PR #83 perf work from main (code-splitting, LCP priority, mobile carousel lazy-loading, view transitions revert).
- **Phase 4** (commit `70c7f58`): editorial policy documentation. Added the three-signal model subsection to `docs/PMF-GTM-STRATEGY.md` Section 2.5.1, plus four new entries in `.planning/pre-launch-notes.md` (editorial population backlog, vi polish, zh/ko/ja translation, cross-reference to Hero Featured Card deliberation on `feat/decision-engine`).
- **Phase 4b** (this commit): extracted canonical policy from PMF-GTM Section 2.5.1 (gitignored) to this committed policy doc so developers can reach it from a fresh clone. PMF-GTM Section 2.5.1 now points here for canonical rules and keeps the strategic rationale for why we chose this approach.

---

## Related docs

- **`docs/PMF-GTM-STRATEGY.md` Section 2.5.1** (gitignored) — strategic rationale for decision engine framing. Explains WHY we chose three signals instead of collapsing, why `isFeatured` is silent, why the "no 'featured' in user copy" guardrail exists. Read this for context; read this file for rules.
- **`.planning/pre-launch-notes.md`** — deferred work items and follow-ups. Several entries reference this policy:
  - "Homepage featured products section missing" — implementation must respect the three-signal model
  - "Editorial population backlog — `bestFor` and `badge` on products" — the work of actually populating the fields
  - "vi conversational polish pass" — translation quality for badge + bestFor namespaces
  - "zh / ko / ja quality translation pass" — deferred post-launch work
- **`src/sanity/schemas/fields/product.ts`** — `sharedProductFields` factory with the canonical field definitions
- **`src/sanity/schemas/fields/best-for.ts`** — `BEST_FOR_OPTIONS` constant
- **`src/sanity/schemas/fields/badge.ts`** — `BADGE_OPTIONS` constant
- **`src/sanity/lib/queries.ts`** — GROQ projections consume all three signals from parent docs
- **`src/components/shared/product-card-badge-label.tsx`** — localized badge render
- **`src/components/shared/best-for-badge.tsx`** — localized bestFor pill render
