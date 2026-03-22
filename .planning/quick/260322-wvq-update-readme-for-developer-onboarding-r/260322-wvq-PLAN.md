---
phase: quick
plan: 260322-wvq
type: execute
wave: 1
depends_on: []
files_modified:
  - README.md
autonomous: true
requirements: []
must_haves:
  truths:
    - "A new developer can clone, install, and run the dev server by following README instructions"
    - "README accurately reflects the current tech stack, tooling, and project structure"
    - "README directs developers to CLAUDE.md for detailed conventions rather than duplicating content"
  artifacts:
    - path: "README.md"
      provides: "Developer onboarding documentation"
      min_lines: 120
  key_links: []
---

<objective>
Rewrite README.md to serve as a practical developer onboarding document reflecting the actual state of the project.

Purpose: A new developer joins next week and needs to get productive quickly. The current README is severely outdated — lists Sanity/i18n as "Planned" when they're fully integrated, references Remotion/Zoho which aren't active, and misses critical tooling (Biome, Playwright, GSD workflow, Framer Motion, sharp, next-intl).

Output: A comprehensive, scannable README.md that gets a developer from zero to productive.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@README.md
@package.json
@.env.example
@.mcp.json
</context>

<tasks>

<task type="auto">
  <name>Task 1: Rewrite README.md for developer onboarding</name>
  <files>README.md</files>
  <action>
Rewrite README.md as a practical onboarding document. Structure it with these sections:

**1. Project header** — One-liner: Vietnam travel agency website (NOT "Ha Long Bay cruise" — the project is repositioning per STATE.md). Link to live site placeholder.

**2. Quick Start** — Prerequisites (Node.js 20+, npm 10+), clone, install, env setup (`cp .env.example .env.local`), `npm run dev`. Mention Sanity env vars are required for CMS content.

**3. Tech Stack** — Single table with ALL current dependencies organized by category. Remove "Planned Integrations" section entirely. Current stack:
  - Framework: Next.js 16 (App Router, React 19, TypeScript 5)
  - Styling: Tailwind CSS 4 (OKLch color system), shadcn/ui (Radix UI)
  - CMS: Sanity v3 (Studio at `/studio`, GROQ queries, real-time preview)
  - i18n: next-intl (5 locales: en, vi, zh, ko, ja)
  - Animation: Framer Motion
  - Forms: React Hook Form + Zod
  - SEO: next-seo (JSON-LD, Open Graph)
  - Testing: Playwright E2E
  - Code Quality: Biome (formatter + linter, replaced ESLint)
  - Image Processing: sharp (LQIP generation)
  - Typography: Plus Jakarta Sans via next/font/google

**4. Project Structure** — Accurate tree reflecting actual layout:
```
src/
  app/
    [locale]/(site)/         # Locale-aware pages
      cruises/               # Cruise listings + [slug] detail
      tours/                 # Tour listings + [slug] detail
      blog/                  # Blog posts + [slug] detail
      explore/               # Interactive Vietnam map
      about/                 # About page
      contact/               # Contact form
    api/                     # API routes (draft, revalidate)
    studio/                  # Sanity Studio
  components/
    animations/              # Framer Motion (FadeIn, StaggerChildren)
    cruise/                  # Cruise-specific (filters, grid, gallery)
    tour/                    # Tour-specific (grid, card)
    explore/                 # Map components
    layout/                  # Header, footer, nav, breadcrumbs
    shared/                  # Reusable (ProductCard, StaggerGrid)
    ui/                      # shadcn/ui primitives
  sanity/
    schemas/                 # Content type definitions
    lib/                     # Client, queries, fetch, image helpers
  i18n/                      # Routing, navigation, request config
  lib/                       # Utilities (cn, icon-map, structured-data)
  data/                      # Static data (regions, map manifest)
messages/                    # Translation files (en, vi, zh, ko, ja)
scripts/                     # Build scripts (map generation, etc.)
docs/                        # Design documentation
.planning/                   # GSD workflow artifacts
```

**5. Commands** — Complete table of all npm scripts and useful commands:
  - `npm run dev` — Start dev server (port 3000)
  - `npm run build` — Production build (type-checks + generates static pages)
  - `npm start` — Serve production build
  - `npm run lint` — Run Biome linter (`biome check src/`)
  - `npm run lint:fix` — Auto-fix lint issues
  - `npm run format` — Format code with Biome
  - `npm run typegen` — Regenerate Sanity types from schema + GROQ queries
  - `npx tsc --noEmit` — Type-check without emitting
  - `npx playwright test` — Run E2E tests
  - `npx playwright test --ui` — Run E2E tests with interactive UI

**6. Environment Variables** — Brief table listing each var from .env.example with purpose. Group by service (Sanity, Analytics, AI, Site Config). Note Zoho vars exist but integration is deferred.

**7. Development Workflow** — Brief section:
  - Claude Code with GSD workflow (reference CLAUDE.md for commands)
  - Biome for linting/formatting (NOT ESLint)
  - Playwright for E2E testing
  - MCP servers: Sanity (content management)
  - Point to `CLAUDE.md` for full conventions, coding standards, and do-not rules
  - Point to `docs/DESIGN.md` for brand/design guidelines
  - Point to `.planning/` for roadmap and project state

**8. Architecture Decisions** — Keep the existing "Why" sections but UPDATE them:
  - "Why Next.js 16" — keep as-is (still accurate)
  - "Why shadcn/ui" — keep as-is (still accurate)
  - "Why Sanity.io" — UPDATE: remove "(Planned)", rewrite as current reality. Mention Studio at /studio, structured content with translations, GROQ queries, real-time preview with draft mode.
  - "Why Mobile-First" — keep as-is (still accurate)
  - ADD "Why Biome" — replaced ESLint for unified formatting + linting, faster, single config
  - ADD "Why next-intl" — 5-locale i18n with URL prefix strategy, server/client component support

**9. Key Conventions** — Very brief list (3-5 bullets) of the most critical gotchas, then "See CLAUDE.md for the full list":
  - Use `Link`/`useRouter`/`usePathname` from `@/i18n/navigation` (NOT next/link)
  - Use `proxy.ts` (NOT middleware.ts) — Next.js 16 convention
  - Always "Ha Long" (two words), "travelers/guests" (not tourists/customers)
  - Light mode only (no dark mode styles)
  - All pages call `setRequestLocale(locale)` before rendering

**10. License** — Keep "TBD" line.

DO NOT:
- Duplicate detailed conventions from CLAUDE.md — reference it instead
- Include marketing language or aspirational features
- List Remotion as planned (it's not being pursued)
- Reference Zoho CRM integration as planned (deferred, business decision pending)
- Use emojis anywhere in the document
  </action>
  <verify>
    <automated>grep -c "Planned" README.md | xargs test 0 -eq && grep -q "Biome" README.md && grep -q "Playwright" README.md && grep -q "next-intl" README.md && grep -q "Framer Motion" README.md && grep -q "CLAUDE.md" README.md && echo "PASS"</automated>
  </verify>
  <done>README.md is rewritten with accurate tech stack, actual project structure, complete commands, and references to CLAUDE.md for detailed conventions. No outdated "Planned" items. A new developer can follow it to get running.</done>
</task>

</tasks>

<verification>
- README contains no references to "Planned Integrations" or outdated Remotion/Zoho plans
- All current tooling mentioned: Biome, Playwright, next-intl, Framer Motion, sharp, Sanity (as current, not planned)
- Project structure matches actual directory layout
- Commands section includes all npm scripts from package.json
- References CLAUDE.md for detailed conventions (not duplicating)
- Quick Start section is actionable (clone, install, env, dev)
</verification>

<success_criteria>
A developer unfamiliar with the project can read README.md and:
1. Set up the project locally in under 10 minutes
2. Understand the tech stack and how the codebase is organized
3. Know which commands to use for development, testing, and linting
4. Know where to find detailed conventions (CLAUDE.md) and design docs (docs/DESIGN.md)
</success_criteria>

<output>
After completion, create `.planning/quick/260322-wvq-update-readme-for-developer-onboarding-r/260322-wvq-SUMMARY.md`
</output>
