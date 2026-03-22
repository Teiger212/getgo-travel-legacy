# Agents & Workflows

AI-assisted development setup for this project. Read this before using Claude Code or any AI tooling here.

## Workflow: GSD (Get Shit Done)

Default workflow for all non-trivial work. Provides atomic commits, state tracking, and structured planning.

| Command | When to use |
|---------|-------------|
| `/gsd:fast` | Trivial: typo fixes, config tweaks, 3 files or fewer |
| `/gsd:quick` | **Default for everything else**: features, refactors, bug fixes |
| `/gsd:quick --discuss` | Requirements have gray areas worth resolving first |
| `/gsd:quick --research` | Unsure about approach, libraries, or patterns |
| `/gsd:quick --full` | Quality matters: adds plan-checking + post-execution verification |
| `/gsd:new-project` | Large greenfield features needing multi-phase roadmaps |

Flags are composable: `--discuss --research --full` gives the full treatment.

GSD artifacts live in `.planning/` (gitignored except for quick task docs committed with work).

## Skills

Seven skills installed from [mattpocock/skills](https://github.com/mattpocock/skills). Available globally in Claude Code.

| Skill | Purpose |
|-------|---------|
| `/impeccable:polish` | Final quality pass before shipping |
| `/impeccable:audit` | Comprehensive UI audit (a11y, performance, theming) |
| `/impeccable:animate` | Add purposeful animations and micro-interactions |
| `/triage-issue` | Investigate a bug, find root cause, create GitHub issue |
| `/design-an-interface` | Generate multiple interface designs via parallel agents |
| `/setup-pre-commit` | Configure Husky + lint-staged hooks |
| `/write-a-skill` | Create new agent skills |

Skills compose with GSD: a GSD executor can invoke `/impeccable:polish` as a verification step.

## MCP Servers

| Server | Scope | Auth |
|--------|-------|------|
| GitHub | Issues, PRs, code search, releases | Fine-grained PAT (configured in `.claude/settings.local.json`) |

Use `gh` CLI or MCP tools for GitHub operations. MCP is preferred when working within Claude Code.

## Safety: Git Guardrails

A global pre-tool hook blocks dangerous git commands before execution:

- `git push` (any remote)
- `git reset --hard`
- `git clean -f`
- `git branch -D`
- `git checkout .` / `git restore .`

The hook prompts for confirmation. It lives at `~/.claude/hooks/block-dangerous-git.sh` and is registered in `~/.claude/settings.json`.

## Reusable Scripts

Project-specific automation scripts in `scripts/`:

| Script | Purpose |
|--------|---------|
| `generate-map-assets.ts` | Generate illustrated map images via Gemini API |
| `migrate-tours-parent-child.ts` | Migrate Sanity tour docs (idempotent, `--dry-run` default) |
| `audit-tour-regions.ts` | Extract all tours from Sanity for audit |
| `crosscheck-tour-regions.ts` | Cross-check tour destinations vs assigned region |
| `synthesize-tour-audit.ts` | Generate audit report + migrations JSON |
| `apply-region-fixes.ts` | Apply approved region fixes to Sanity |

## Conventions

- **Default to `/gsd:quick`** for any work beyond trivial edits. Only skip GSD for truly trivial changes.
- **Commit messages**: no Claude co-authoring or attribution lines. Write them as if a human wrote them.
- **Sanity migrations**: always `--dry-run` first, back up with `pnpm exec sanity dataset export` before `--commit`.
- **API credits**: use Anthropic API sparingly; prefer local approaches where possible.
- **Tours in Sanity**: parent+child architecture (`tour` + `tourTranslation`). Structural changes go on the parent doc only.
