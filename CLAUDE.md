# GetGo Travel

Vietnam travel agency website. Ha Long Bay cruises, guided tours, and curated travel experiences across Vietnam.

**Core value:** Travelers discover, compare, and confidently choose the right Vietnam travel experience — positioned as a knowledgeable local friend, not a faceless booking engine.

@docs/DESIGN.md

## Stack (authoritative source: package.json)

Next.js 16 · React 19 · TypeScript 5 (strict) · Tailwind 4 · shadcn/ui · Sanity v5 · next-intl (5 locales) · Biome v2 · pnpm · dotenvx (encrypted env)

See `docs/ARCHITECTURE.md` for the full request flow, routing map, and component hierarchy.

## Commands

- `pnpm dev` — dev server (port 3000)
- `pnpm build` — production build (types + static pages)
- `pnpm exec tsc --noEmit` — type check only
- `pnpm typegen` — regenerate Sanity types (run after schema or query changes)
- `pnpm exec playwright test` — E2E tests
- `pnpm exec biome check --write` — safe autofix (never `--unsafe`)

## Hard rules — breaking these breaks the build or ships bugs

1. **Navigation:** import `Link`, `useRouter`, `usePathname` from `@/i18n/navigation`, never from `next/link` / `next/navigation`.
2. **Pages:** `setRequestLocale(locale)` before rendering, and use `export async function generateMetadata()` (never `export const metadata`).
3. **Routing:** the proxy is `src/proxy.ts`. Do NOT create `middleware.ts` — Next.js 16 renamed it.
4. **Dynamic routes:** `generateStaticParams()` must cross-product locales × slugs.
5. **Sanity fetch:** always `sanityFetch<T>()` from `src/sanity/lib/fetch.ts`, never raw `client.fetch`.
6. **Sanity queries:** use `coalesce()` translation fallback — no N+1 subqueries in lists.
7. **Sanity images:** `urlFor(asset).width(N).auto("format").quality(80)`. Cast LQIP as `string`.
8. **Sanity types:** prefix `Sanity*`, use `import type`. Run `pnpm typegen` after schema/query changes.
9. **Translations:** every key used with `useTranslations`/`getTranslations` must exist in all 5 `messages/{en,vi,zh,ko,ja}.json`.
10. **Dark mode:** forbidden. No `dark:` variants, no theme toggles in UI.

## Content rules

- "Ha Long" (two words, both capitalized) — never "Halong" or "Ha long"
- "travelers" or "guests" — never "tourists" or "customers"
- No "avoid scams" / "scam-free" framing — clean design + concrete proof instead
- No claims founders personally answer inquiries — use "our team"
- H1 on homepage uses "Lantern Route" as metaphor — any rebrand requires rewriting it

## Asset rules

- Production images go under `/public/images/`. Never drop images at repo root (`.gitignore` enforces `/*.png`, `/*.jpg` as a safety net — the convention comes first).
- Never run `git add -A` or `git add .` blindly. Use explicit file paths.

## Project capabilities — what's already built, don't rediscover

### Custom agents (`.claude/agents/`)

- **`sanity-query-writer`** — writes/reviews GROQ queries and mappers; enforces coalesce, image pipeline, typegen.
- **`i18n-enforcer`** — scans for forbidden imports, missing `setRequestLocale`, wrong metadata, translation key parity.
- **`content-linter`** — terminology ("Ha Long", "travelers"), dark-mode bans, AI-slop tells.
- **`ceo`** / **`cmo`** / **`cto`** — strategic/marketing/technical judgment (advisors, not doers).

Claude auto-routes to these based on their descriptions; invoke explicitly when needed.

### Custom skills (`.claude/skills/`)

- **`getgo-review`** — project-specific review checklist. Run alongside `/review` / `/qa` / before `/ship`.
- **`next-best-practices`**, **`sanity-best-practices`**, **`seo-aeo-best-practices`** — domain references, loaded progressively via description match.

### Scripts (`scripts/` — 84 scripts grouped by purpose)

- **i18n pipeline** (`scripts/i18n/`) — three-stage export → translate → import; Haiku for IC translation, Opus reserved for orchestrate/research/plan stages. Staging dataset by default; `--dataset production` is explicit.
- **OG fonts** (`scripts/subset-og-fonts.py`) — rerun whenever zh/ko/ja translations change.
- **daily UI** (`scripts/daily-ui/run.sh`) — headless health check writing `reports/ui-daily-YYYY-MM-DD.md`; scheduled via launchd `com.eyal.getgo-daily-ui` at 8am.
- **Tour audit pipeline** — see memory `project_tour_audit_pipeline` (5-script chain for region verification).
- Content scraping/import/migration helpers — most are one-shot, kept for paper trail.

### Brand resolver

`src/lib/brand.ts` resolves brand config (name, contact email, hero copy) at request time. Don't hardcode brand strings — read via `getBrandName()` / `getBrandEmail()`.

### Staff routes + Auth.js

`/staff/*` is gated by Auth.js (`src/proxy.ts` enforces session in production, 404 in preview, open locally). Sign-in flow lives at `/staff/signin`. Not part of the locale tree — never wrap in `[locale]`.

### Directories

- `reports/` — gitignored. Safe landing zone for audit output, daily UI reports, scratch analysis.
- `.planning/` — GSD paper trail.
- `.claude/worktrees/agent-*/` — parallel feature branches (verify CWD before git/file commands).

## Workflow (GSD)

Start non-trivial work through a GSD entry point so atomic commits and STATE.md continuity are preserved.

- `/gsd:fast` — trivial: typo fixes, config tweaks, ≤3 files, <1 min
- `/gsd:quick` — default for features, refactors, bugs, multi-file changes
- `/gsd:quick --discuss --research --full` — compose for gray areas, unknown approach, or quality-critical work
- `/gsd:debug` — bug investigation
- `/gsd:execute-phase` — planned phase work

Quality gates: `/review` after execute-phase → `/qa` after PR → `/cso` + `/benchmark` before launch.

## Git worktrees

Feature branches may run under `.claude/worktrees/agent-*/`. When working in one:
- Verify CWD — default is main repo, not worktree
- Use absolute paths for file operations
- Dev server must start from the worktree directory
- Restart dev server after changing module-level constants (Turbopack caches them)

## Failure meta-prompt (compound improvement)

**When you make a mistake and I correct it, before moving on propose one of:**
- (a) a memory entry to save,
- (b) an edit to this `CLAUDE.md`,
- (c) an update to the relevant agent (`.claude/agents/*.md`) or skill (`.claude/skills/*/SKILL.md`).

Don't just fix — codify so the trap doesn't recur. Skip this if the fix is a one-off (e.g. a typo).

<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd:profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
