# Plan: Three-signal editorial model (bestFor, badge, isFeatured)

> **Source PRD:** [#84](https://github.com/Teiger212/getgo-travel/issues/84) — full problem statement, goals, non-goals, and user stories live there. This plan is the implementation breakdown.

## Architectural decisions

Durable decisions that apply across all phases. If any of these need to change, stop and revisit the PRD.

- **Schema shape (end state):** three orthogonal editorial fields on the cruise and tour parent docs:
  - `bestFor: string[]` (enum array) — user-visible audience tags, moves from translation to parent
  - `badge: enum | null` (single-select) — user-visible editorial claim, replaces free-form string on translation
  - `isFeatured: boolean` — backend-only curation + commercial lever, unchanged from current state

- **Badge enum values (locked, 8 values):** `bestSeller`, `topRated`, `newArrival`, `limitedTime`, `familyOwned`, `smallGroup`, `authenticExperience`, `ecoFriendly`. Single-select per product. All editor-set (no auto-computation from rating or booking data).

- **GROQ query projection pattern:** parent fields projected at top level; translation fields spread via `coalesce` subquery. Shared translation field constants carry only truly-localized strings after the field moves. Sort order `order(isFeatured desc, ...)` remains the primary sort lever on all list queries — no change in this work.

- **i18n naming conventions:** follow existing project patterns. `bestFor_*` flat keys stay as-is. New `badge.*` namespace uses nested structure mirroring the `durationFormat` precedent.

- **Locale quality tiers:** en + vi get quality translations (launch locales — language switcher exposes only these two). zh / ko / ja get machine-translated placeholders; native-speaker quality pass is logged in `.planning/pre-launch-notes.md` as post-launch work.

- **Migration script pattern:** dotenv config + Sanity client + dry-run default + `--confirm` flag for live writes + dataset-scoped snapshot + idempotent re-runs. Inherited from existing migrations in `scripts/` (e.g. `migrate-cruise-tour-shape.ts`, `rename-featured-and-unset-isTopPick.ts`).

- **Editorial ownership (launch period):** founder. `isFeatured` dual-gate policy (quality + commercial, quality is primary) is documented in `.planning/EDITORIAL-POLICY.md` (committed, canonical) with 6 trust guardrails. Strategic rationale for the approach lives in `docs/PMF-GTM-STRATEGY.md` Section 2.5.1 (gitignored). Delegation revisited when the team grows.

- **"No 'featured' in user copy" rule:** internal code and i18n key names on `/explore` rename to `handpicked*`. English display strings are already compliant and stay unchanged.

- **Draft cleanup precondition:** staging is clean — all legacy drafts were purged on 2026-04-11 (transaction `YcMKSEyusPBTcaoe1vpkDe`). Migrations use the standard `!(_id in path("drafts.**"))` exclusion pattern.

---

## Phase 1: `bestFor` field moves from translation to parent _(tracer bullet)_

**User stories:**
- As the GetGo founder (editorial owner), I want to tag products with audience segments once — not once per locale — so that tagging 400 products doesn't become a 2000-operation chore as we add Vietnamese, Chinese, Korean, and Japanese translations.

### What to build

Move the `bestFor` tag array from the cruise and tour translation docs to their parent docs, end-to-end: schema change, GROQ query rewrites in every cruise and tour list/detail/related query, TypeGen regeneration, type interface update, test fixture migration, a one-off migration script that runs live on staging, and verification that card pills and the filter sidebar still render identically.

This phase is the tracer bullet. It exercises every integration layer touched by the larger feature (schema, query, typegen, types, mapper fixtures, migration harness, idempotency, dataset scoping, verification) while producing zero user-facing change — the flat GROQ projection preserves the shape the UI components already consume. If anything in the shared pattern is broken, it surfaces here rather than in the more complex Phase 2.

The migration script is new but follows the established project pattern. Because staging currently has zero `bestFor` data, the live run is effectively a cleanup pass that unsets the empty fields on the translation docs — lowest-risk migration possible.

### Acceptance criteria

- [ ] `bestFor` is declared on the shared product fields factory (parent-level)
- [ ] `bestFor` is removed from both translation schemas
- [ ] All cruise and tour GROQ queries project `bestFor` from the parent, not from the translation coalesce
- [ ] `PRODUCT_LIST_TRANSLATION_FIELDS` / detail translation constants no longer carry `bestFor`
- [ ] `pnpm typegen` runs clean; the regenerated types file is committed and biome-clean
- [ ] `BaseProductFields` type reflects `bestFor` on parent
- [ ] Mapper test fixtures updated so `bestFor` values come from the top level of the mock, not from a nested translation branch
- [ ] `pnpm exec tsc --noEmit` → clean
- [ ] `pnpm exec vitest run` → 259/259 pass
- [ ] `pnpm exec biome check` on touched files → clean
- [ ] Migration script exists in `scripts/`, follows the dotenv + dry-run + `--confirm` + snapshot pattern, is idempotent
- [ ] Migration dry-run shows the expected no-op state (zero actual field values to move, ~398 cleanup unsets)
- [ ] Migration `--confirm` runs live on staging; transaction ID captured in `scripts/output/migration-log-*.json`
- [ ] Idempotent re-run reports zero patches needed
- [ ] Post-run GROQ verification: zero `cruiseTranslation` or `tourTranslation` docs have `defined(bestFor)`
- [ ] Dev-server spot-check: `/cruises`, `/tours`, `/cruises/[slug]`, `/tours/[slug]` render cards and filter sidebar identically to pre-phase state
- [ ] CI pipeline green end-to-end

---

## Phase 2: `badge` converts from free-form string to enum on parent

**User stories:**
- As the GetGo founder (editorial owner), I want a small, disciplined set of enum values for `badge` (best seller, top rated, new arrival, limited time, family owned, small group, authentic experience, eco friendly) so I can express verifiable claims on product cards without free-form string drift.
- As an international traveler arriving on `/cruises?bestFor=honeymoon`, I want to see cruises that are genuinely recommended for honeymoon travelers, with clear segment tags on cards, without seeing explicit "FEATURED" or "SPONSORED" labels that would undermine trust in GetGo's recommendations.

### What to build

Convert the `badge` field from a free-form string on the translation doc to an 8-value enum on the parent doc. Editors select from a fixed list in Studio. Card corner-badge rendering becomes localized via a new `badge.*` i18n namespace across all 5 locales (en + vi quality translations, zh / ko / ja machine-translated placeholders). The cruise and tour detail pages use the same localized render. Test fixtures reflect enum values instead of free-form strings.

The migration script from Phase 1 gets a second pass added that cleans up any pre-existing free-form `badge: string` values on translation docs. Because staging has zero badge data today, the live run is another effective no-op cleanup. If any pre-existing badge strings are ever found (in production or other datasets), the script logs them for manual editorial review — it does not attempt to auto-convert free-form strings to enum values.

Cards render enum-driven localized badges end-to-end after this phase. No editorial data exists yet, so users see no badges until editors start populating — that is expected and deferred to the editorial population backlog (logged in pre-launch-notes).

### Acceptance criteria

- [ ] New `BADGE_OPTIONS` constant file exists in the schema fields directory, mirroring the `best-for.ts` pattern exactly, with all 8 values
- [ ] `badge` is declared on the shared product fields factory with `options.list: BADGE_OPTIONS`, single-select, optional
- [ ] `badge: string` is removed from both translation schemas
- [ ] All cruise and tour GROQ queries project `badge` from the parent, not from the translation coalesce
- [ ] Shared translation field constants no longer carry `badge`
- [ ] `pnpm typegen` runs clean; regenerated types committed and biome-clean
- [ ] `BaseProductFields` type reflects `badge: enum | null` on parent
- [ ] ProductCard, cruise detail page, and tour detail page all render the badge via a `useTranslations("badge")` hook and `t(\`badge.${item.badge}\`)`
- [ ] All 5 locale files have the `badge` namespace with 8 keys
- [ ] en and vi values are quality translations
- [ ] zh / ko / ja values are machine-translated placeholders with a TODO comment flag
- [ ] Mapper test fixtures use enum values instead of free-form strings
- [ ] `pnpm exec tsc --noEmit` → clean
- [ ] `pnpm exec vitest run` → 259/259 pass
- [ ] `pnpm exec biome check` on touched files → clean
- [ ] Migration script (extended from Phase 1 or new) unsets empty `badge: string` from translation docs and logs any pre-existing free-form strings
- [ ] Migration dry-run + `--confirm` + idempotent re-run all pass
- [ ] Post-run GROQ verification: zero `cruiseTranslation` or `tourTranslation` docs have `defined(badge)`
- [ ] Dev-server spot-check: cards render with no badge (expected, no editorial data yet), no console errors, no missing-key i18n errors in any locale
- [ ] `pnpm run build` — 465/465 static pages generate across all 5 locales without missing-key errors
- [ ] CI pipeline green end-to-end

---

## Phase 3: `/explore` "no 'featured' in user copy" internal rename

**User stories:**
- As the GetGo founder (editorial owner), I want the trust-guardrail rule ("never show 'featured' in user copy") enforced consistently across the codebase so future work doesn't reintroduce the label.

### What to build

Rename the `explore.featuredCruises` and `explore.featuredTours` i18n keys to `explore.handpickedCruises` and `explore.handpickedTours` across all 5 locale files. Update the local variable names and `t()` calls in the explore page component to match. Display strings in English and Vietnamese are already rule-compliant ("Top Ha Long Bay Cruises" and "Popular Vietnam Tours") and stay unchanged. Display strings in zh / ko / ja get a mechanical check for any literal "featured" translation and a machine-translated replacement if needed.

Pure internal renaming. No user-visible behavior change. No schema impact. Completely independent from Phases 1 and 2 — can run before, after, or in parallel with them.

### Acceptance criteria

- [ ] All 5 locale files have `explore.handpickedCruises` and `explore.handpickedTours` keys
- [ ] `explore.featuredCruises` and `explore.featuredTours` keys are removed from all 5 locale files
- [ ] Display values in en + vi are unchanged (already compliant)
- [ ] Display values in zh / ko / ja contain no literal "featured" word (machine-translated replacement if they did)
- [ ] `explore/page.tsx` local variable names `featuredCruises` and `featuredTours` are renamed to `handpickedCruises` and `handpickedTours`
- [ ] `t()` calls in `explore/page.tsx` use the new key names
- [ ] `pnpm exec tsc --noEmit` → clean
- [ ] `pnpm run build` — 465/465 static pages generate across all 5 locales
- [ ] Dev-server spot-check: `/explore` page renders the handpicked sections with the same display text as before the rename
- [ ] Grep across the codebase confirms zero remaining user-facing occurrences of the word "featured" outside of technical contexts (schema field names, query constant names, blog/testimonial/externalReview `featured` fields — all intentional)

---

## Phase 4: Editorial policy documentation

**User stories:**
- As a future GetGo team member, I want a written editorial policy that explains the three-signal model and the quality+commercial dual gate for `isFeatured`, so I can make consistent decisions without asking the founder every time.

### What to build

Document the three-signal editorial model as canonical policy. Create a committed `.planning/EDITORIAL-POLICY.md` (reachable from any clone) with the dual-gate definition, 6 trust guardrails, canonical enum values, and ownership note. Mirror the strategic rationale (WHY) into `docs/PMF-GTM-STRATEGY.md` Section 2.5.1 as a rationale-only surface pointing at the committed policy.

Update `.planning/pre-launch-notes.md`: remove the "Hero Featured Card component — needs deliberation before wiring" section (resolved by the three-signal model), update the "Homepage featured products section missing" entry to reference the new model, and add three new deferred-work entries:
- Editorial population backlog (400 empty bestFor tags + zero badge values)
- vi conversational polish pass (existing translations are functional but stiff)
- zh / ko / ja quality translation pass (3 non-launch locales need native-speaker work)

No code changes, pure docs commit. Should land LAST so commit references from earlier phases can be cited if useful.

### Acceptance criteria

- [ ] `.planning/EDITORIAL-POLICY.md` (committed, canonical) exists with the three-signal model, enum values, dual-gate definition, 6 guardrails, and ownership note
- [ ] `docs/PMF-GTM-STRATEGY.md` Section 2.5.1 points to `.planning/EDITORIAL-POLICY.md` and holds only the strategic rationale for WHY we chose this approach
- [ ] The subsection documents the dual-gate definition for `isFeatured` (quality primary, commercial secondary)
- [ ] The subsection lists all 6 trust guardrails
- [ ] The subsection names the current editorial owner (founder) and the delegation-deferred note
- [ ] `.planning/pre-launch-notes.md` — "Hero Featured Card" section is removed
- [ ] `.planning/pre-launch-notes.md` — "Homepage featured products section missing" entry references the three-signal model
- [ ] `.planning/pre-launch-notes.md` has a new "Editorial population backlog" section
- [ ] `.planning/pre-launch-notes.md` has a new "vi conversational polish pass" section
- [ ] `.planning/pre-launch-notes.md` has a new "zh / ko / ja quality translation pass" section
- [ ] Docs-only commit, no code files touched
- [ ] CI pipeline green (trivially — no code changes)

---

## Execution notes

**Suggested commit ordering:** Phase 1 → Phase 2 → Phase 3 → Phase 4. Phase 3 can float earlier or later since it has no dependencies, but Phase 4 should land last so its commit references are meaningful.

**Parallelization:** none recommended for a solo implementer. Even though Phase 3 is independent, context-switching between schema work and copy work is expensive.

**Migration runs:** Phase 1 and Phase 2 each invoke the migration script once live on staging. Phase 1's run is the dry-run/confirm/verify cycle on the `bestFor` move. Phase 2 extends (or adds to) the script for the `badge` cleanup pass.

**Rollback:** each phase is independently revertable. If Phase 2 goes sideways, reverting it leaves Phase 1 still delivering value (`bestFor` on parent). The migration unsets are no-ops on empty data and are idempotent, so even partial rollback is safe.

**CI gates:** every phase ends with a CI-green verification. The tracer bullet (Phase 1) is the most important gate — if the pattern breaks, catch it there before compounding into Phase 2.
