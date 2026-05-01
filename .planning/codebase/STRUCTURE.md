# Codebase Structure

**Analysis Date:** 2026-04-30

## Top-Level Layout

```
getgo-travel/
├── .claude/                # Claude Code config: agents, skills, worktrees, settings
├── .github/                # CI workflows + Dependabot config
├── .planning/              # GSD paper trail (PROJECT, ROADMAP, STATE, phases, quick, codebase)
├── docs/                   # Project docs (DESIGN, ARCHITECTURE, ops SOPs, archives)
├── e2e/                    # Playwright E2E specs (19 spec files)
├── messages/               # next-intl message catalogs (5 locales)
├── n8n-schemas/            # JSON schemas exported for n8n workflows
├── public/                 # Static assets (images, fonts, icons, llms.txt)
├── reports/                # Gitignored scratch + audit output landing zone
├── scripts/                # Operational TS scripts (audit, scrape, migrate, seed, i18n)
├── skills/                 # Top-level skills mirror — read-only references
├── src/                    # Application source (Next.js App Router)
├── tests/                  # Vitest unit tests not colocated under src/
├── biome.json              # Biome v2 lint + format config
├── components.json         # shadcn/ui config
├── instrumentation.ts      # Next.js server instrumentation (Sentry init)
├── instrumentation-client.ts # Next.js client instrumentation (Sentry init)
├── next.config.ts          # Next.js config
├── package.json            # Stack manifest (pnpm)
├── playwright.config.ts    # Playwright runner config
├── postcss.config.mjs      # Tailwind 4 / PostCSS pipeline
├── pnpm-workspace.yaml     # pnpm workspace declaration
├── sanity.cli.ts           # Sanity CLI config (dataset, projectId)
├── sanity.config.ts        # Sanity Studio config (mounted at /studio)
├── schema.json             # Sanity exported schema dump (typegen input)
├── sentry.edge.config.ts   # Sentry edge runtime config
├── sentry.server.config.ts # Sentry server runtime config
├── tsconfig.json           # TS strict mode config
├── vitest.config.ts        # Vitest config
└── vitest.setup.ts         # Vitest test setup
```

## src/ Subtree

```
src/
├── app/                    # Next.js App Router (see ARCHITECTURE.md for full route map)
│   ├── [locale]/
│   │   ├── (site)/         # Site chrome group (Header + Footer)
│   │   │   ├── about/
│   │   │   ├── blog/[slug]/
│   │   │   ├── contact/
│   │   │   ├── cruises/[slug]/
│   │   │   ├── cruises/area/[area]/
│   │   │   ├── explore/
│   │   │   ├── faq/
│   │   │   ├── guides/[slug]/
│   │   │   ├── privacy/
│   │   │   ├── shortlist/unsubscribe/
│   │   │   ├── terms/
│   │   │   ├── tours/[slug]/
│   │   │   ├── tours/region/[region]/
│   │   │   └── [...slug]/  # Catch-all → notFound()
│   │   ├── error.tsx
│   │   ├── layout.tsx      # Locale layout (fonts, NextIntlClientProvider, brand metadata)
│   │   └── not-found.tsx
│   ├── actions/            # Top-level server actions (contact, shortlist, walk-in)
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts
│   │   ├── disable-draft/route.ts
│   │   ├── draft/route.ts
│   │   ├── revalidate/route.ts
│   │   └── shortlist/{click,resolve,unsubscribe}/route.ts
│   ├── staff/              # /staff/* (chrome-free, gated)
│   │   ├── signin/page.tsx
│   │   └── walk-in/page.tsx
│   ├── studio/[[...tool]]/ # Embedded Sanity Studio
│   ├── layout.tsx          # Root pass-through
│   ├── not-found.tsx
│   ├── robots.ts
│   └── sitemap.ts
├── auth.ts                 # Auth.js v5 config (email allowlist, JWT)
├── components/
│   ├── about/              # team-section.tsx
│   ├── analytics/          # contact-cta-button.tsx
│   ├── animations/         # fade-in, stagger-children, animated-stars, counter
│   ├── blog/               # blog-grid, blog-editorial-cta, reading-progress
│   ├── cruise/             # cruise-grid, cruise-filters, cruise-itinerary, cabin-types-tabs, booking-stub
│   ├── explore/            # vietnam-map, region-carousel, map-detail-view, map-section-picker, map-data
│   ├── forms/              # date-picker-field, guest-counter-field, phone-field
│   ├── guides/             # guide-grid, table-of-contents
│   ├── hero/               # hero-section, hero-guided-selector
│   ├── home/               # home-cta, testimonials-section, why-choose-section
│   ├── layout/             # header, footer, mobile-nav, breadcrumbs, language-switcher, flag-icons, analytics, analytics-provider
│   ├── shared/             # 30+ cross-route components: product-card, listing-page-layout, image-gallery, inquiry-sidebar, sticky-mobile-cta, portable-text, …
│   ├── shortlist/          # save-button, shortlist-drawer, shortlist-badge, shortlist-email-form, shortlist-landing-tracker, detail-save-cta
│   ├── tour/               # tour-grid, tour-filters, tour-itinerary
│   └── ui/                 # shadcn/ui primitives (20 components: button, card, dialog, sheet, accordion, …)
├── data/                   # Static data modules
│   ├── map-manifest.ts     # Vietnam map asset manifest
│   ├── navigation.ts       # Header/footer navigation tree
│   └── regions.ts          # 11 tourism regions (id, name, parent area)
├── emails/                 # React Email templates
│   ├── shortlist-comparison.tsx
│   └── shortlist-nurture.tsx
├── hooks/
│   ├── use-filter-state.ts # URL-search-params filter state
│   ├── use-shortlist.ts    # Shortlist localStorage + event bus
│   └── use-typed-locale.ts
├── i18n/                   # next-intl wiring
│   ├── config.ts           # locales, defaultLocale (en, vi, zh, ko, ja)
│   ├── navigation.ts       # Locale-aware Link, useRouter, usePathname (forbidden imports go through here)
│   ├── request.ts          # getRequestConfig — message loading
│   └── routing.ts          # defineRouting, localePrefix: "as-needed"
├── lib/                    # Domain utilities
│   ├── analytics/          # events.ts, attribution.ts
│   ├── schemas/            # Zod schemas: contact.ts, shortlist.ts, walk-in.ts
│   ├── shortlist/          # storage.ts, email-skip-check.ts, note-markdown.ts
│   ├── twenty/             # Twenty CRM client + person mapper
│   ├── brand.ts            # getBrand() — hostname-derived brand resolver (server)
│   ├── brand-client.ts     # Client-side brand resolver (window.location.hostname)
│   ├── chatwoot.ts         # Chatwoot widget integration
│   ├── client-namespaces.ts # Whitelist of next-intl namespaces shipped to client
│   ├── constants.ts        # BASE_URL, BCP47 map, BrandConfig, hostname → brand
│   ├── contact-inquiry.ts  # Inquiry payload builder
│   ├── cruise-areas.ts     # Cruise area slug catalog + lookup
│   ├── cruise-filter-helpers.ts
│   ├── filter-helpers.ts
│   ├── format-duration.ts
│   ├── i18n-metadata.ts    # buildCanonicalUrl, getAlternateLanguages
│   ├── icon-map.ts         # Icon name → component map
│   ├── n8n-contracts.ts    # n8n webhook payload contracts
│   ├── og-template.tsx     # OG image React template
│   ├── phone.ts            # Phone validation/formatting
│   ├── portable-text-toc.ts
│   ├── rate-limit.ts       # Sliding-window rate limiter
│   ├── reading-time.ts
│   ├── sanity-mappers.ts   # Sanity → component-shape mappers
│   ├── shortlist-email.ts
│   ├── staff-auth.ts       # Email-allowlist gate
│   ├── structured-data.ts  # JSON-LD builders (Organization, WebSite, TouristTrip, CollectionPage)
│   ├── tour-filter-helpers.ts
│   ├── types.ts            # Shared types
│   └── utils.ts            # cn() + misc
├── sanity/
│   ├── env.ts              # projectId, dataset, apiVersion
│   ├── lib/
│   │   ├── client.ts       # CDN client + write client
│   │   ├── fetch.ts        # sanityFetch, sanityFetchStatic, cached helpers
│   │   ├── image.ts        # urlFor + buildOgImageUrl
│   │   └── queries.ts      # All GROQ queries (defineQuery for typegen)
│   ├── schemas/
│   │   ├── fields/         # Shared field definitions: badge, best-for, inclusions, language, media, product, regions, seo, slug
│   │   ├── block-content.ts
│   │   ├── blog-author.ts
│   │   ├── blog-post.ts + blog-post-translation.ts
│   │   ├── cruise.ts + cruise-translation.ts
│   │   ├── external-review.ts
│   │   ├── faq-entry.ts + faq-entry-translation.ts
│   │   ├── guide.ts + guide-translation.ts
│   │   ├── site-settings.ts
│   │   ├── team-member.ts + team-member-translation.ts
│   │   ├── testimonial.ts + testimonial-translation.ts
│   │   ├── tour.ts + tour-translation.ts
│   │   └── index.ts        # Schema registry
│   ├── types.generated.ts  # Output of `pnpm typegen` (do not edit)
│   └── types.ts            # Hand-curated Sanity*-prefixed types
└── proxy.ts                # Edge proxy: locale routing + /staff/* auth (Next.js 16 rename of middleware.ts)
```

## messages/ — i18n catalogs

Five locale files, all required keys must exist in all five (enforced by `tests/i18n-parity.test.ts`):

| Locale | File | Leaf keys (approx) |
|---|---|---|
| English | `messages/en.json` | 581 |
| Vietnamese | `messages/vi.json` | 581 |
| Chinese (Simplified) | `messages/zh.json` | 582 |
| Korean | `messages/ko.json` | 582 |
| Japanese | `messages/ja.json` | 582 |

Locales declared in `src/i18n/config.ts` as `["en", "vi", "zh", "ko", "ja"]`. `defaultLocale = "en"`. Routing uses `localePrefix: "as-needed"` — English is bare, others get a prefix (`/vi/...`, `/zh/...`, etc.).

## public/

```
public/
├── experiments/            # Hero lab WebGPU video prototypes
│   ├── v1-latest.mp4
│   ├── v2-latest.mp4
│   └── v3-latest.mp4
├── fonts/
│   └── og/                 # Text-subsetted CJK fonts for OG images (regenerated via scripts/subset-og-fonts.py)
│       ├── noto-sans-jp.woff2
│       ├── noto-sans-kr.woff2
│       └── noto-sans-sc.woff2
├── images/
│   ├── hero/               # Hero motorbike angles (8 webp), landmarks/, hero-fallback.jpg, vietnam-map-labeled.webp
│   ├── map/                # Interactive map assets
│   ├── cruise-placeholder.jpg
│   ├── logo-32.png / logo-180.png / logo-white.png / logo-source.jpg / logo-placeholder.png
│   └── logo.svg
├── icon-192.png / icon-512.png   # PWA-style icons
├── llms.txt                # LLM-readable site index
├── file.svg / globe.svg / next.svg / vercel.svg / window.svg  # Default Next.js icons
```

## scripts/ — Operational TS scripts (82 files at root)

Run with `pnpm tsx scripts/<name>.ts`. Grouped by prefix:

| Group | Count | Purpose | Examples |
|---|---|---|---|
| `audit-*` | 10 | Read-only Sanity content audits, region geo, durations, semantic content | `audit-content-quality.ts`, `audit-tour-regions.ts`, `audit-regions-geo.ts`, `audit-cruise-durations.ts`, `audit-semantic-content.ts` |
| `scrape-*` / `rescrape-*` / `playwright-scrape-*` / `refetch-*` / `fetch-*` | ~12 | Scrape competitor sources (Indochina Today etc.) into `scripts/output/source-cache` | `scrape-cruises-full.ts`, `scrape-cruises-jina.ts`, `scrape-tours-full.ts`, `playwright-scrape-missing.ts`, `rescrape-tour-content.ts`, `fetch-cruise-prices.ts` |
| `migrate-*` | 5 | One-shot Sanity migrations (parent-child split, region remap, shape changes) | `migrate-tours-parent-child.ts`, `migrate-tour-regions.ts`, `migrate-cruise-tour-shape.ts`, `migrate-remaining-parent-child.ts` |
| `seed-*` | 3 | Initial dataset seeding | `seed-blog-posts.ts`, `seed-team-members.ts`, `seed-homepage-data.ts` |
| `import-*` / `export-*` | 4 | Translation roundtrip + rich content import | `export-rich-for-translation.ts`, `import-rich-translations.ts`, `import-faq-translations.ts`, `import-to-sanity.ts` |
| `apply-*` / `enrich-*` | 5 | Apply audit findings + enrichment passes back to Sanity | `apply-content-fixes.ts`, `apply-region-fixes.ts`, `apply-region-fixes-geo.ts`, `apply-enrichment.ts`, `enrich-cruise-data.ts`, `enrich-indochina-cruises.ts`, `enrich-indochina-tours.ts` |
| `generate-*` | 6 | Asset/report generation | `generate-favicons.ts`, `generate-hero-assets.ts`, `generate-hero-textures.ts`, `generate-map-assets.ts`, `generate-map-variants.ts`, `generate-compare-report.ts`, `generate-match-candidates.ts` |
| `update-*` | 3 | Targeted Sanity field updates | `update-homepage-hero.ts`, `update-homepage-usps.ts`, `update-homepage-vi.ts` |
| `rename-*` / `move-*` / `unset-*` / `fix-*` / `recover-*` / `cleanup-*` | ~10 | Schema/data cleanup | `rename-cruise-bay-to-cruisearea.ts`, `move-bestfor-to-parent.ts`, `unset-testimonial-location.ts`, `fix-cruise-duration-nights.ts`, `cleanup-markdown-artifacts.ts` |
| `extract-*` / `parse-*` / `transform-*` / `verify-*` / `validate-*` / `smart-*` | ~10 | Content extraction + matching pipeline | `extract-and-compare.ts`, `extract-cabin-types.ts`, `parse-markdown-tours.ts`, `transform-to-sanity.ts`, `validate-scrape-sample.ts`, `smart-match-tours.ts`, `verify-import.ts` |
| Image | 4 | Image pipeline | `download-and-upload-images.ts`, `download-gallery-images.ts`, `upload-blog-images.ts`, `scrape-images.ts` |
| Other | — | Misc | `editorial-rewrite.ts`, `rewrite-vi-translations.ts`, `synthesize-tour-audit.ts`, `visual-compare.ts`, `subset-og-fonts.py` (Python — CJK font subsetting), `print-n8n-schema.ts`, `check-sanity-history.ts`, `crosscheck-tour-regions.ts`, `align-traveler-count.ts`, `map-sources.ts`, `reparse-sections.ts` |

**Subdirectories:**
- `scripts/i18n/` — Sanity i18n extraction + LLM translation pipeline (Haiku-default IC, Opus for orchestrate). Files: `i18n-export.ts`, `i18n-import.ts`, `i18n-translate.ts`, `benchmark.ts`, `diff-render.ts`, `glossary.ts`, `hash.ts`, `portable-text.ts`, `schema-walk.ts`, `README.md`. Subdirs:
  - `providers/` — `anthropic.ts`, `google.ts`, `openai.ts`, `types.ts`
  - `scoring/` — `judge.ts`, `rules.ts`
- `scripts/lib/` — Shared script utilities: `content-differ.ts`, `reference-bank.ts`, `sanity-audit-client.ts`, `semantic-checks.ts`, `strip-markdown.ts`
- `scripts/data/` — Reference data: `competitor-brands.json`, `reference-bank.json`
- `scripts/prompts/` — LLM prompts: `editorial-rewrite.md`, `extract-product-content.md`, `semantic-field-audit.md`
- `scripts/daily-ui/` — Headless UI health-check launchd job: `run.sh`, `com.eyal.getgo-daily-ui.plist`, `README.md`
- `scripts/output/` — Gitignored: `gallery-images/`, `images/`, `source-cache/`, `visual-compare/`

## .planning/ — GSD paper trail

```
.planning/
├── PROJECT.md              # Charter (vision, audience, success criteria)
├── ROADMAP.md              # Phase pipeline (28 phases tracked)
├── STATE.md                # Live session continuity log
├── REQUIREMENTS.md         # Functional requirements
├── EDITORIAL-POLICY.md     # Content style rules
├── v1.0-MILESTONE-AUDIT.md # Pre-launch audit
├── config.json             # GSD per-project config
├── codebase/               # This directory — codebase mapping docs
│   ├── ARCHITECTURE.md
│   ├── CONCERNS.md
│   ├── CONVENTIONS.md
│   ├── INTEGRATIONS.md
│   ├── STACK.md
│   ├── STRUCTURE.md
│   └── TESTING.md
├── phases/                 # 27 phase directories (planned + executed)
│   ├── 00-code-quality-sweep/
│   ├── 01-ci-cd-infrastructure-foundation/
│   ├── 02-repositioning-design-consistency-pass/
│   ├── 02.1 / 02.2 / 02.3 (sub-phases)
│   ├── 03-explore-interactive-map-complete/
│   ├── 04-product-enhancements/
│   ├── 05+06-content-sourcing-blog-migration/  # Phases 5+6 melded
│   ├── 07-homepage-hero/
│   ├── 08-blog-infrastructure/
│   ├── 09.5-cross-page-design-consistency/
│   ├── 10-page-polish-cruises / 11-tours / 12-explore / 13-blog / 15-contact
│   ├── 16-cross-site-design-verification/
│   ├── 18-contact-page-functional-fixes/
│   ├── 19-translation-quality/
│   ├── 20-e2e-test-coverage/
│   ├── 21-ci-cd-research-improvement/
│   ├── 22-real-social-proof/
│   ├── 24-content-cleanup-markdown-artifacts/
│   ├── 25-decision-engine-completion/
│   ├── 26-analytics-tracking/
│   └── 27-shortlist-capture-nurture/
├── quick/                  # 36 GSD quick-mode entries (260322-260429), date-prefixed slugs
├── cleanup-sweep/          # 7 cleanup audit reports (DRY dedup, type consolidation, dead code, weak types, try-catch, legacy, slop)
├── notes/                  # Free-form notes (phase-27-shortlist-capture.md, proposals-and-trip-portal.md)
├── research/               # 13 research docs (ARCHITECTURE, CODE-QUALITY-*, FEATURES, PITFALLS, STACK, SUMMARY)
├── seeds/                  # GSD seeds (trip-match-quiz-v2.md)
└── ui-reviews/             # UI review screenshots (currently empty)
```

## .claude/

```
.claude/
├── agents/                 # Custom agents (auto-routed by description match)
│   ├── ceo.md / cmo.md / cto.md   # Strategic advisors
│   ├── content-linter.md          # Terminology + dark-mode + AI-slop scan
│   ├── i18n-enforcer.md           # Forbidden imports, setRequestLocale, key parity
│   └── sanity-query-writer.md     # GROQ + coalesce + image pipeline + typegen
├── skills/                 # 49 progressive-load skills
│   ├── getgo-review/              # Project-specific review checklist
│   ├── sanity-best-practices/
│   ├── next-best-practices/
│   ├── next-cache-components/
│   ├── vercel-react-best-practices/
│   ├── seo-aeo-best-practices/
│   ├── schema-markup/
│   ├── ai-seo/, programmatic-seo/, site-architecture/, seo-audit/
│   ├── design-an-interface/, web-design-guidelines/
│   ├── analytics-tracking/, marketing-* (10 skills), CRO skills (8 skills)
│   ├── triage-issue/, request-refactor-plan/, prd-to-plan/
│   ├── typescript-advanced-types/, git-guardrails-claude-code/
│   └── …
├── worktrees/              # Parallel feature branches
│   ├── agent-a5d7095b368972824/
│   └── agent-a67e22f4511f473a6/
├── launch.json
├── plan.md
├── scheduled_tasks.lock
└── settings.local.json     # Local Claude Code settings
```

## .github/

```
.github/
├── dependabot.yml          # Dependency update config
└── workflows/
    ├── ci.yml              # Type check + Biome + Vitest + Playwright
    └── post-deploy-smoke.yml # Smoke test against deployed URL
```

## docs/

```
docs/
├── ARCHITECTURE.md         # Long-form architecture write-up (referenced by CLAUDE.md)
├── architecture-analysis.md
├── BIOME-MIGRATION-PLAN.md
├── CLIENT-SUMMARY.md
├── CRUISE-SCRAPING-PLAN.md
├── DESIGN.md               # Brand + UX design context (referenced by CLAUDE.md @docs/DESIGN.md)
├── NANO-BANANA-MAP-PLAN.md
├── PARTNERSHIP_MODEL.md
├── PMF-GTM-STRATEGY.md
├── archive/                # (currently empty)
├── explorations/           # bento-grid-why-choose-us.md
├── ops/                    # Ops runbooks: booking SOPs, channel-policy, response-sla, vps-setup-twenty, vps-stack
└── superpowers/specs/
```

## Naming Conventions

**Files:** kebab-case (`product-card.tsx`, `cruise-itinerary.tsx`). Tests use `.test.ts(x)` or `.spec.ts` (Playwright).
**Directories:** kebab-case for components and skills; lowercase for scripts.
**Sanity types:** `Sanity*` prefix (`SanityCruise`, `SanityTour`).
**Sanity schema docs:** parent uses singular noun (`cruise.ts`); translation appends `-translation.ts`.
**Server actions:** `actions.ts` (per-route) or under `src/app/actions/` (top-level).
**Loading/error/not-found:** Next.js conventions, colocated with `page.tsx`.

## Where to Add New Code

**New page route:** `src/app/[locale]/(site)/<route>/page.tsx`. Add `setRequestLocale(locale)` and `generateMetadata`. Add OG image at `opengraph-image.tsx` if needed.
**New API route:** `src/app/api/<name>/route.ts`. Confirm `matcher` in `src/proxy.ts` already excludes `/api/*`.
**New component:** `src/components/<feature>/<name>.tsx`. UI primitives go in `src/components/ui/` (shadcn). Cross-route shared in `src/components/shared/`.
**New Sanity schema:** `src/sanity/schemas/<name>.ts` (and `<name>-translation.ts` if translatable). Register in `src/sanity/schemas/index.ts`. Run `pnpm typegen`.
**New GROQ query:** `src/sanity/lib/queries.ts` using `defineQuery`. Use `coalesce()` for translation fallback. Run `pnpm typegen`.
**New server action:** `src/app/actions/<name>.ts` for cross-route, or `src/app/[locale]/(site)/<route>/actions.ts` for route-scoped. Validate with Zod schema in `src/lib/schemas/`.
**New translation key:** Add to all 5 `messages/*.json` files (parity test enforces this).
**New script:** `scripts/<verb>-<noun>.ts`. Group via prefix (`audit-`, `scrape-`, `migrate-`, `seed-`, `apply-`, etc.). Output to `scripts/output/`.
**New E2E test:** `e2e/<feature>.spec.ts`.
**New unit test:** Colocated `<file>.test.ts(x)` or under `src/<dir>/__tests__/`. Cross-cutting integration: `tests/`.
**Production images:** `public/images/`. Never drop at repo root (`.gitignore` blocks `/*.png`, `/*.jpg`).
**Scratch / audit output:** `reports/` (gitignored). Never repo root.

## Special Directories

**`src/app/studio/[[...tool]]/`** — embedded Sanity Studio. The proxy matcher excludes `/studio/*`. The Studio is loaded from `sanity.config.ts` at the repo root.
**`src/app/staff/`** — chrome-free staff portal, gated by Auth.js. 404s on Vercel preview via `staff/layout.tsx`.
**`reports/`** — gitignored landing zone. Use for audit output, daily UI reports, scratch analysis.
**`.claude/worktrees/`** — parallel feature branches. Verify CWD before running git/file commands; default is the main repo, not a worktree.
**`scripts/output/`** — gitignored, scrape cache + image pipeline output.
**`tmp-team-photos/`** — temporary team photo staging area (currently in repo, candidate for cleanup).
**`coverage/`, `test-results/`** — Vitest + Playwright outputs (gitignored).

---

*Structure analysis: 2026-04-30*
