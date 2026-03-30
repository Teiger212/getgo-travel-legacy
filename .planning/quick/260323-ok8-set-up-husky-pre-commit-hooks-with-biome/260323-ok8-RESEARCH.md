# Quick Task: Set Up Husky Pre-Commit Hooks — Research

**Researched:** 2026-03-23
**Domain:** Git hooks, code quality automation
**Confidence:** HIGH

## Summary

No pre-commit hooks exist in the project. The `.git/hooks/` directory contains only sample files. Neither husky nor lint-staged are installed as dependencies. The project uses Biome 2.4.8 for linting/formatting and TypeScript with `tsc --noEmit` for type checking.

Both tools are fast enough for pre-commit: Biome checks 134 files in ~50ms, tsc completes in ~2.6s. No reason to defer either to pre-push.

**Primary recommendation:** Install husky 9.x + lint-staged 16.x. Pre-commit hook runs `lint-staged` (biome on staged files) and `tsc --noEmit` (full project type check). Playwright tests stay CI-only.

## Project Constraints (from CLAUDE.md)

- Package manager: pnpm (10.32.1)
- Linter/formatter: Biome 2.4.8 (not ESLint)
- Biome config: `biome.json` (not `.jsonc`)
- Type checking: `pnpm exec tsc --noEmit`
- VCS integration already configured in biome.json (`vcs.enabled: true`, `clientKind: "git"`)
- pnpm workspace exists (`pnpm-workspace.yaml` with `packages: []` — single project, not multi-package)

## Current State

| Item | Status |
|------|--------|
| `.husky/` directory | Does not exist |
| husky in package.json | Not installed |
| lint-staged in package.json | Not installed |
| `.git/hooks/pre-commit` | Sample only |
| Biome config | `biome.json` with VCS integration enabled |
| Existing lint script | `"lint": "biome check src/"` |
| Existing lint:fix script | `"lint:fix": "biome check --write src/"` |

## Standard Stack

| Package | Version | Purpose |
|---------|---------|---------|
| husky | 9.1.7 | Git hooks manager — creates `.husky/` directory with hook scripts |
| lint-staged | 16.4.0 | Runs commands only on staged files — prevents checking unstaged noise |

**Installation:**
```bash
pnpm add -D husky lint-staged
```

### Why lint-staged (not raw biome in hook)

Biome already has `vcs.enabled: true` in its config, but `biome check src/` checks ALL files in `src/`, not just staged ones. Running biome on the full codebase in a pre-commit hook means:
- Existing warnings in untouched files block commits (there are currently 26 warnings + 7 infos)
- Contributors get frustrated by failures they did not cause

lint-staged solves this by passing only staged file paths to biome. This is the correct approach.

### Why `biome check` (not `biome check --write`)

The hook should use `biome check` (fail only, no auto-fix) because:
- `--write` modifies files during commit, which can create confusing staging states
- Developers should run `pnpm lint:fix` explicitly before committing
- The hook is a gate, not an auto-fixer

However, lint-staged convention is to auto-fix and re-stage. Either approach works. Recommendation: use `biome check --write` with lint-staged since lint-staged handles re-staging automatically. This provides the best DX — the hook fixes trivially fixable issues (formatting, import ordering) without extra steps.

## Architecture

### Setup Steps

1. **Install packages:**
   ```bash
   pnpm add -D husky lint-staged
   ```

2. **Initialize husky:**
   ```bash
   pnpm exec husky init
   ```
   This creates `.husky/pre-commit` and adds `"prepare": "husky"` to package.json scripts.

3. **Configure pre-commit hook** (`.husky/pre-commit`):
   ```bash
   pnpm exec lint-staged
   pnpm exec tsc --noEmit
   ```

4. **Configure lint-staged** (in `package.json`):
   ```json
   {
     "lint-staged": {
       "*.{ts,tsx,js,jsx,json,css}": [
         "biome check --write --no-errors-on-unmatched"
       ]
     }
   }
   ```

### Why tsc runs on full project (not staged files)

TypeScript type checking cannot be scoped to individual files — changing one file can break types in another. `tsc --noEmit` must run on the full project. At 2.6s, this is well within acceptable pre-commit time.

### File structure after setup

```
.husky/
  pre-commit        # Hook script
biome.json           # Existing, unchanged
package.json         # Added: prepare script, lint-staged config, husky + lint-staged deps
```

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| Staged-file filtering | Shell script parsing `git diff --cached` | lint-staged |
| Hook installation | Manual `.git/hooks/` management | husky |
| Hook portability | Sharing hooks via `.git/hooks/` (not tracked by git) | husky (`.husky/` is tracked) |

## Common Pitfalls

### Pitfall 1: Husky + pnpm prepare script
**What goes wrong:** `husky install` (v8 pattern) was replaced by `husky` (v9 pattern). Old tutorials show the wrong command.
**How to avoid:** Use `pnpm exec husky init` which sets up the correct v9 structure. The prepare script should be `"prepare": "husky"` (not `"prepare": "husky install"`).

### Pitfall 2: lint-staged biome invocation
**What goes wrong:** Running `pnpm exec biome check` through lint-staged adds pnpm overhead per file group.
**How to avoid:** Use `biome check` directly (not `pnpm exec biome check`) in lint-staged config — lint-staged resolves binaries from node_modules/.bin automatically. Alternatively, `npx biome check` works but `biome check` via lint-staged PATH resolution is cleanest.

### Pitfall 3: Existing warnings blocking commits
**What goes wrong:** The project currently has 26 biome warnings. If lint-staged is configured to fail on warnings, no one can commit.
**How to avoid:** `biome check --write` auto-fixes what it can. Remaining warnings are at "warn" level (not "error") — biome exits 0 for warnings, only exits non-zero for errors. This is already the correct behavior with the current biome.json config.

### Pitfall 4: CI/CD redundancy
**What goes wrong:** Developers assume pre-commit hooks replace CI checks.
**How to avoid:** Pre-commit hooks are complementary, not a replacement. Hooks can be bypassed with `--no-verify`. CI remains the source of truth. This project already has CI (Phase 01 completed).

### Pitfall 5: `--no-errors-on-unmatched` flag
**What goes wrong:** lint-staged passes file paths to biome. If a staged file type is not supported by biome (e.g., `.md`), biome may error.
**How to avoid:** Use `--no-errors-on-unmatched` flag, and scope lint-staged glob to file types biome handles: `*.{ts,tsx,js,jsx,json,css}`.

## Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| husky + lint-staged | lefthook | Lighter, single binary, YAML config. But husky is more widely adopted, better docs, and lint-staged is the de facto standard for staged-file filtering. |
| husky + lint-staged | simple-git-hooks | Zero deps, but no staged-file filtering built in — would need to manually integrate with lint-staged anyway. |
| lint-staged | biome's `--changed` flag | Biome has `--changed` which uses VCS integration to detect changed files. However, it compares against the default branch (not staged files), so it's better for CI than pre-commit hooks. |

## Sources

### Primary (HIGH confidence)
- husky npm registry: v9.1.7 (verified via `npm view`)
- lint-staged npm registry: v16.4.0 (verified via `npm view`)
- Project biome.json: examined directly
- Project package.json: examined directly
- tsc --noEmit timing: measured at 2.6s on this machine
- biome check timing: measured at 50ms on this machine

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — husky + lint-staged are the established standard
- Architecture: HIGH — straightforward setup, well-documented
- Pitfalls: HIGH — based on direct project state inspection (26 warnings, pnpm workspace)

**Research date:** 2026-03-23
**Valid until:** 2026-04-23 (stable tools, slow release cadence)
