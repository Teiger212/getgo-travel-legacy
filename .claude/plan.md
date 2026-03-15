# Plan: Create ARCHITECTURE.md + Enhance CLAUDE.md

## Step 1: Create ARCHITECTURE.md
Concise codebase map covering:
- Directory structure (what lives where)
- Route architecture (`[locale]/(site)/` pattern)
- Data flow: Sanity → GROQ → ISR pages
- i18n pipeline: proxy.ts → routing → request config → messages
- Key integration points (Sanity client, API routes)
- NO implementation details, NO code snippets — just pointers

Target: ~60-80 lines.

## Step 2: Refactor CLAUDE.md
Split into two files:
- **CLAUDE.md** (root) — lean, <100 lines:
  - Project identity (1-2 lines)
  - Tech stack
  - Commands (dev, build, lint)
  - Conventions Claude can't infer (proxy.ts not middleware.ts, locale-aware Link, setRequestLocale, "Ha Long" not "Halong")
  - Anti-patterns (things to avoid)
  - `@docs/DESIGN.md` import for design context
- **docs/DESIGN.md** — the current design context section (brand, aesthetic, colors, typography) moved here, referenced via `@` import

## Step 3: Update PLAN.md
Add a one-line status at the top: current phase + what's done.

## What we're NOT doing
- No STATE.md (PLAN.md covers phase tracking)
- No auto-generated content (human-written only)
- No implementation details that Claude can read from code
