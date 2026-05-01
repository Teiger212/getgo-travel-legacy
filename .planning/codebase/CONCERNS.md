# Codebase Concerns

**Analysis Date:** 2026-04-30

Concrete, file-cited inventory of stale config, unfinished work, and tech debt. Use this to plan launch-readiness.

---

## Stale env vars in `.env.example` (no references in src/scripts)

These are documented but unused — drop them or wire them up:

- `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN` — Zoho CRM never integrated. Per memory `project_prelaunch_integrations`, Zoho scope is pending. Decision needed: ship with Twenty (already integrated) or keep Zoho slot.
- `NEXT_PUBLIC_SITE_URL` — declared in `.env.example` but no consumer. `BASE_URL` is hardcoded at `src/lib/constants.ts:1` (`https://www.getgotravel.com.vn`). Either delete `NEXT_PUBLIC_SITE_URL` from example OR refactor `BASE_URL` to read from it (preferred for preview/staging).
- `NEXT_PUBLIC_SANITY_API_VERSION` — `.env.example` declares it, but `src/sanity/env.ts:3` hardcodes `apiVersion = "2024-01-01"`. Drop from example.

## Env vars used in code but missing from `.env.example`

The example file is the developer onboarding contract — these gaps will bite the new dev joining this week (memory `project_new_dev_onboarding`):

- `RESEND_FROM_EMAIL`, `RESEND_FROM_NAME`, `CONTACT_TO_EMAIL` — used by `src/lib/shortlist-email.ts:71-73`. Critical for email composition.
- `CHATWOOT_BASE_URL`, `CHATWOOT_ACCOUNT_ID`, `CHATWOOT_INBOX_ID`, `CHATWOOT_API_TOKEN` — used by `src/lib/chatwoot.ts:39-42`. Live integration per memory `project_ops_platform`.
- `N8N_WALKIN_WEBHOOK_URL`, `N8N_WALKIN_SECRET` — used by `src/app/actions/walk-in.ts:74-75`.
- `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `FIRECRAWL_API_KEY`, `GOOGLE_GENAI_API_KEY` — script-only (audit/scrape pipelines). Document as optional under a "Scripts (optional)" section in `.env.example`.
- `SANITY_API_READ_TOKEN`, `SANITY_API_WRITE_TOKEN` — used by `scripts/export-faq-for-translation.ts:11`. Either deduplicate to `SANITY_API_TOKEN` or document the read/write split.
- `I18N_GOOGLE_MODEL`, `I18N_JUDGE_MODEL`, `I18N_MODEL`, `I18N_OPENAI_MODEL` — `scripts/i18n/` overrides; document in scripts/i18n README only, not main `.env.example`.

## Translation parity

**Status:** ✅ All 5 locales (`en, vi, zh, ko, ja`) have identical key sets — 577 keys each.

Minor: `zh.json`, `ko.json`, `ja.json` carry an extra `__badgeComment` top-level key (translator scratchpad). Harmless but cruft — strip in next i18n pass.

## Sanity dataset confusion

Per memory `project_sanity_dataset`: "staging dataset IS production right now."

- `src/sanity/env.ts:2`: `dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"`
- All three env files (`.env.local`, `.env.development`, `.env.production`) have `NEXT_PUBLIC_SANITY_DATASET` encrypted via dotenvx — values aren't readable from disk. Decryption requires `.env.keys`.
- **Action:** verify the decrypted value of `NEXT_PUBLIC_SANITY_DATASET` in `.env.production` is in fact `staging`, then either rename the staging dataset to `production` OR provision a fresh production dataset and run a content migration. Pre-launch blocker.

## TODO / FIXME / HACK in src/

Only one outstanding TODO in the codebase:

- `src/components/shared/related-guides-section.tsx:23` — `// TODO: fetch related guide titles in CRUISE_BY_SLUG_QUERY / TOUR_BY_SLUG_QUERY`. Currently a separate fetch is happening (or titles are missing). Roll into the existing `relatedGuides[]->` projection in `src/sanity/lib/queries.ts` (already done for `CRUISE_BY_SLUG_QUERY` line 60-66 — verify the component is actually consuming those titles).

## Type coverage

**Status:** ✅ Zero `any` annotations, zero `as any` casts, zero `@ts-ignore`/`@ts-expect-error` directives in `src/`. Strict TS is real.

## GROQ N+1 risk

**Status:** ✅ Clean. All 20 `coalesce()` translation fallbacks present. List queries (`CRUISES_QUERY`, `TOURS_QUERY`, `BLOG_POSTS_QUERY`, `GUIDES_QUERY`) project translations inline via `...coalesce(*[...lang][0], *[...en][0], { ... })` — no per-doc subquery loops.

## Direct `client.fetch` outside `sanityFetch<T>()`

Hard rule #5 forbids raw `client.fetch`. Audit results — all 4 src usages are justified, but document them so the rule isn't relaxed accidentally:

- `src/sanity/lib/fetch.ts:32` — the wrapper itself (allowed).
- `src/app/[locale]/(site)/blog/[slug]/page.tsx:30` — `generateStaticParams` can't call `draftMode()`; uses `client.withConfig({ useCdn: false }).fetch`. Comment justifies it. Apply the same pattern to other slug pages — verify cruises/tours/guides pages don't silently break here.
- `src/app/actions/shortlist.ts:64` — server action hydrating shortlist items.
- `src/app/api/shortlist/resolve/route.ts:58` — route handler with explicit `revalidate: 60`.
- `src/sanity/schemas/blog-post.ts:28`, `blog-author.ts:27`, `fields/slug.ts:9` — Studio-side slug uniqueness validators (run in Studio, not site). Acceptable.

## Migration scripts — all already applied

These are commit-history one-shots that should move to `scripts/migrations/_archive/` (or be deleted):

| Script | Last referenced commit | Status |
|---|---|---|
| `scripts/migrate-tour-regions.ts` | `5b1bf9d` | applied |
| `scripts/migrate-tours-parent-child.ts` | `901bbf0` | applied |
| `scripts/migrate-remaining-parent-child.ts` | `01d6fde` | applied |
| `scripts/migrate-cruise-tours.ts` | `263adfa` | applied |
| `scripts/migrate-cruise-tour-shape.ts` | `b1c654b`, `8dc9dd3` | applied |

All 5 should be archived. Likewise candidates for archive (one-shot data ops already executed):

- `scripts/seed-blog-posts.ts`, `scripts/seed-homepage-data.ts`, `scripts/seed-team-members.ts` — seeding done.
- `scripts/move-badge-to-parent-enum.ts`, `scripts/move-bestfor-to-parent.ts`, `scripts/rename-cruise-bay-to-cruisearea.ts`, `scripts/rename-featured-and-unset-isTopPick.ts` — schema renames already shipped.
- `scripts/align-traveler-count.ts`, `scripts/fix-cruise-duration-nights.ts`, `scripts/recover-tour-nights.ts`, `scripts/cleanup-markdown-artifacts.ts`, `scripts/unset-external-review-location.ts`, `scripts/unset-testimonial-location.ts`, `scripts/patch-cabin-types.ts` — content patches.
- `scripts/apply-content-fixes.ts`, `scripts/apply-region-fixes.ts`, `scripts/apply-region-fixes-geo.ts`, `scripts/apply-enrichment.ts` — content audit pipeline applies (memory `project_content_audit_complete` confirms applied 2026-04-16).

## Image hygiene

**Violation.** 25 PNG screenshots committed-locally at repo root (gitignored, but still litter the working tree):

```
audit-cruise*.png audit-fix-cruise-desktop.png audit-tour-*.png
contact-*.png (12 files) footer-*.png (2 files) shortlist-empty.png
```

`.gitignore` lines (`/*.png`, `/*.jpg`) catch them so nothing is tracked, but per CLAUDE.md asset rule "the convention comes first." Delete these — they're agent screenshot leftovers. Move daily-UI screenshots into `reports/` (already gitignored).

## Scripts output bloat

- `scripts/output/` is **1.1 GB** on disk (gitignored ✅). Safe to wipe.
- `scripts/data/` (112 KB) holds reference inputs (`competitor-brands.json`, `reference-bank.json`) — keep.

## Worktrees

Two locked worktrees, last touched 2026-04-29 (~1 day old):

- `.claude/worktrees/agent-a5d7095b368972824` — branch `worktree-agent-a5d7095b368972824` @ `20dc965`. Locked.
- `.claude/worktrees/agent-a67e22f4511f473a6` — branch `worktree-agent-a67e22f4511f473a6` @ `85352e6`. Locked.

Verify both have shipped their PRs; if so, `git worktree remove --force` and `git branch -D` per memory `feedback_worktrees`.

## Unfinished features / disabled code

- **Booking flow is fully commented out.** `src/components/cruise/booking-stub.tsx` — entire 250-line component is disabled per memory `project_booking_stubs_hidden`. File holds the original Calendar+Popover+date-fns booking UI inside a block comment. Re-enable post-launch when 25% deposit flow ships (memory `project_direct_bookings`).
- No other `if (false)` / `// TODO: enable` switches found in `src/`.
- No feature-flag system in place — when booking ships, introduce a real flag, don't toggle by uncommenting.

## Brand coupling residue

Per memory `project_brand_coupled_email`, "don't hardcode emails — derive from `getBrandName()`":

- ✅ `src/lib/constants.ts:33-72` defines `BrandConfig` with `getBrandConfigFromHostname()`. Good.
- ❌ `src/components/shortlist/shortlist-email-form.tsx:27` — `replyToEmail = "hello@lanternroute.com"` hardcoded as default prop. Should call `getBrandConfigFromHostname()` or accept a resolved email from the parent.
- ❌ `src/lib/analytics/attribution.ts:1` — `ATTRIBUTION_STORAGE_KEY = "lanternroute.analytics.attribution.v1"`. Brand-coupled localStorage key. Migrate to `brand-agnostic.analytics.attribution.v1` and write a one-time read-old-write-new shim, or accept the loss.
- ⚠️ `src/lib/__tests__/attribution.test.ts:27,37` — test fixtures use `lanternroute.com` URLs. Cosmetic, but if brand consolidates to `getgotravel.com.vn` solely, update.

## Hardcoded `BASE_URL`

`src/lib/constants.ts:1`: `export const BASE_URL = "https://www.getgotravel.com.vn"`.

If brand contingency activates (memory `project_brand_domain_contingency`), this needs a per-host resolver like `getBrandConfigFromHostname` already provides. For now: accept, but route OG image / sitemap / canonical generators that consume `BASE_URL` should use `getBrandConfigFromHostname` once it ships a `domain` field.

## Pre-launch UX bugs (from memory)

- **Catalogue scroll bug** (memory `project_catalogue_scroll_bug`) — "scrolling on catalogue list pages misbehaves." No `scrollIntoView` / `scrollTo` / scroll-restoration logic found in `src/components/cruise/` or `src/components/tour/` or in the cruises/tours `page.tsx` files. The bug is likely in how filter state changes trigger re-renders without scroll preservation. **Status: open.** Reproduce in dev, then likely fix with `next/navigation` `scroll: false` flag on `router.push` calls inside `cruise-filters.tsx:?` / `tour-filters.tsx:?`.
- **Shortlist drawer empty state CTAs** (memory `project_shortlist_empty_state`) — **Status: ✅ FIXED.** `src/components/shortlist/shortlist-drawer.tsx:101-110` already renders `browseCruises` + `browseTours` Links. Memory note can be retired.
- **Footer socials placement** (memory `project_footer_socials_relocate`) — **Status: ✅ FIXED.** `src/components/layout/footer.tsx:114` places socials at `lg:col-start-3 lg:row-start-4`, after the team link at row-start-3. Memory note can be retired.

## Dead/abandoned routes

None obvious. All `src/app/[locale]/(site)/*` routes are wired. `src/app/api/disable-draft/route.ts` is 6 lines and appears unused (no internal links to it) — Sanity Studio Presentation tool calls it directly, so keep.

## Test coverage gaps

- **Footer + header** — no unit tests for `src/components/layout/footer.tsx` or `header.tsx`. They handle brand resolution + i18n nav + socials — high blast radius if a refactor breaks rendering.
- **Catalogue filter pages** — `src/components/cruise/cruise-filters.tsx` and `tour-filters.tsx` have no unit tests. URL-state syncing + scroll preservation (see above bug) needs coverage before launch.
- **Brand resolver** — `src/lib/constants.ts` `getBrandConfigFromHostname` has no test. Trivial to add and would catch the `lanternroute.com` hardcoded fallback case.
- **Walk-in action** has solid coverage (354-line test file) ✅.
- **Shortlist** has solid coverage ✅.

## Observability gaps

- Sentry is wired (`instrumentation-client.ts`, `sentry.edge.config.ts`, `sentry.server.config.ts`, `next.config.ts:54-56`). DSN env var (`NEXT_PUBLIC_SENTRY_DSN`) IS in `.env.example` but blank — verify Vercel has it set in production env (per memory `project_dotenvx_vercel_broken` resolved 2026-04-30, env injection is healthy).
- No structured logging utility — server-side logs are bare `console.error`. Acceptable for v1 if Sentry catches the meaningful ones.

---

*Concerns audit: 2026-04-30*
