# Agents & Workflows

AI-assisted development setup for this project. Read this before using Claude Code or any AI tooling here.

## Workflow: GSD (Get Shit Done)

Default workflow for all non-trivial work. Provides atomic commits, state tracking, and structured planning.

| Command | When to use |
|---------|-------------|
| `/gsd:fast` | Trivial: typo fixes, config tweaks, ≤3 files |
| `/gsd:quick` | **Default** for features, refactors, bug fixes |
| `/gsd:quick --discuss` | Requirements have gray areas worth resolving first |
| `/gsd:quick --research` | Unsure about approach, libraries, or patterns |
| `/gsd:quick --full` | Quality matters — adds plan-checking + post-execution verification |
| `/gsd:debug` | Bug investigation with persistent debug session |
| `/gsd:execute-phase` | Run a planned phase from `.planning/phases/` |
| `/gsd:new-project` | Greenfield work needing a multi-phase roadmap |

Flags compose: `--discuss --research --full` is the full treatment.

GSD artifacts live in `.planning/` (gitignored). `STATE.md` is the live heartbeat across sessions.

Quality gates: `/review` after execute-phase → `/qa` after PR → `/cso` + `/benchmark` before launch.

## Custom Claude agents (`.claude/agents/`)

Auto-routed by description. Invoke explicitly when needed.

| Agent | Purpose |
|-------|---------|
| **`sanity-query-writer`** | Writes/reviews GROQ queries and mappers. Enforces parent-doc + `*Translation` child pattern with `coalesce()` fallback, image pipeline (`urlFor + auto("format").quality(80)`), LQIP typing, typegen discipline |
| **`i18n-enforcer`** | Verifies next-intl correctness across 5 locales. Forbids `next/link` / `next/navigation` imports, checks `setRequestLocale`, validates metadata exports, cross-product `generateStaticParams`, key parity across `messages/*.json` |
| **`content-linter`** | Terminology ("Ha Long" two words, "travelers" not "tourists"), no scam-anxiety framing, no `dark:` classes, anti-AI-slop checks |
| **`ceo`** | Strategic decisions, launch sequencing, business-model tradeoffs. Refuses generic MBA advice |
| **`cmo`** | Marketing strategy, brand positioning, SEO/content direction. Owns anti-slop principles |
| **`cto`** | Technical architecture, dependency hygiene, security posture, ops readiness. Refuses architecture astronautics |

## Project skills (`.claude/skills/`)

Loaded progressively via description match. Compose with GSD.

| Skill | Purpose |
|-------|---------|
| **`getgo-review`** | Project-specific pre-ship checklist. Run alongside `/review`, `/qa`, before `/ship` |
| **`next-best-practices`** | Next.js 16 conventions: file structure, RSC boundaries, async APIs, metadata, route handlers |
| **`sanity-best-practices`** | Schema design, GROQ queries, TypeGen, Visual Editing, migrations |
| **`seo-aeo-best-practices`** | SEO + AI answer-engine optimization: metadata, OG, JSON-LD, hreflang, EEAT |

## Scripts (`scripts/` — 84 scripts grouped by purpose)

Don't enumerate — group and find by intent.

| Group | Notable entry points |
|-------|----------------------|
| **i18n pipeline** | `scripts/i18n/` — three-stage CLI: `i18n-export.ts` → `i18n-translate.ts` → `i18n-import.ts`. Haiku for IC translation; Opus reserved for orchestrate/research/plan. Staging dataset by default; `--dataset production` is explicit. Glossary + forbidden-term zero-tolerance |
| **OG fonts** | `scripts/subset-og-fonts.py` — extracts CJK chars from `messages/{zh,ko,ja}.json`, subsets Noto Sans → `public/fonts/og/`. Rerun after CJK translation changes |
| **Daily UI health** | `scripts/daily-ui/run.sh` — headless gstack browse audit, writes `reports/ui-daily-YYYY-MM-DD.md`. Scheduled via launchd `com.eyal.getgo-daily-ui` at 8am |
| **Tour audit pipeline** | 5-script chain (audit → crosscheck → synthesize → review → apply). See memory `project_tour_audit_pipeline` |
| **Sanity migrations** | `migrate-tour-shape`, `migrate-tours-parent-child`, `migrate-tour-regions`, etc. **Always `--dry-run` first**; back up via `pnpm exec sanity dataset export` before `--commit` |
| **Scraping & import** | `scrape-cruises`, `scrape-tours-full`, `scrape-images`, `import-to-sanity`. Mostly one-shot — kept for paper trail |
| **Image/visual** | `download-gallery-images`, `generate-hero-textures`, `generate-favicons`, `visual-compare` |

## MCP servers

Configured permissions in `.claude/settings.local.json`:

| Server | Use |
|--------|-----|
| **GitHub** (via `gh` CLI) | Issues, PRs, code search, releases |
| **Playwright MCP** | Browser automation. Prefer `evaluate` over `snapshot` — snapshots dump full DOM (~14k tokens/page) |
| **Chrome DevTools MCP** | Console, network, performance traces, lighthouse |
| **prompts.chat MCP** | Skill discovery |

## Safety: git guardrails

Global pre-tool hook blocks dangerous git commands before execution:

- `git push` (any remote) — confirmation required
- `git reset --hard`
- `git clean -f`
- `git branch -D`
- `git checkout .` / `git restore .`

Lives at `~/.claude/hooks/block-dangerous-git.sh`, registered in `~/.claude/settings.json`.

Pre-commit hook runs Biome (errors only) + `tsc --noEmit` via lint-staged. Post-commit warns if CJK message files changed (rerun `subset-og-fonts.py`).

## Worktrees (`.claude/worktrees/agent-*`)

Parallel feature branches for agent work. When operating in one:

- Verify CWD — default is the main repo, not the worktree
- Use absolute paths for file operations
- Symlink `node_modules` from main repo (don't `pnpm install` per worktree)
- Restart dev server after module-level constant changes (Turbopack caches them)
- Run `biome check --write` after cherry-picking commits out (the `--no-verify` shortcut skipped formatting on the way in)

## Conventions

- **Default to `/gsd:quick`** for any work beyond trivial edits
- **Commit messages**: no Claude co-authoring or attribution lines. Write as if a human wrote them
- **Sanity migrations**: `--dry-run` first, back up with `pnpm exec sanity dataset export` before `--commit`
- **API credits**: use Anthropic API sparingly — prefer local heuristics, scripts, keyword matching. When LLMs are required, use the cheapest model that works (Haiku for IC, reserve Opus for orchestrate/plan)
- **Tours/Cruises in Sanity**: parent + `*Translation` child pattern. Structural fields go on the parent; localized fields go on the translation
- **Branching**: every feature branches off `main`. No stacked PRs (skips CI gating, causes base-retarget friction)
- **Image picks**: show preview URLs and let a human choose — don't auto-pick from filename/slug heuristics
