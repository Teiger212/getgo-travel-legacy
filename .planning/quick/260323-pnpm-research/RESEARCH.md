# npm to pnpm Migration - Research

**Researched:** 2026-03-23
**Domain:** Package manager migration (npm -> pnpm)
**Confidence:** HIGH

## Summary

Migrating from npm to pnpm 10 is well-supported for this stack. Next.js 16, Vercel, and GitHub Actions all have first-class pnpm support. The migration would directly resolve the recurring Tailwind CSS 4 oxide native binding CI failures documented in `01-RESEARCH-OXIDE.md` -- pnpm handles platform-specific optional dependencies correctly by design, unlike npm's known bug (npm/cli#4828).

The main friction points are: (1) pnpm 10's strict lifecycle script blocking requires explicit `allowBuilds` configuration for `sharp` and `@biomejs/biome`, (2) Sanity v3 has historical issues with pnpm's strict `node_modules` layout requiring `public-hoist-pattern` configuration, and (3) any phantom dependencies (undeclared transitive deps used by application code) will surface as immediate errors.

**Primary recommendation:** Migrate to pnpm 10. The benefits (correct native binding resolution, strict dependency isolation, faster CI installs) outweigh the migration cost. Use `public-hoist-pattern` for Sanity compatibility rather than `shamefully-hoist`.

## Risk Assessment

| Dependency Category | Risk Level | Notes |
|---------------------|-----------|-------|
| Next.js 16 | LOW | First-class support, official docs show pnpm commands |
| Tailwind CSS 4 (oxide) | LOW (improvement) | pnpm handles platform optional deps correctly -- fixes current pain |
| sharp | MEDIUM | Needs `allowBuilds` config for lifecycle scripts in pnpm 10 |
| Sanity v3 | MEDIUM | Plugin resolution issues historically; needs `public-hoist-pattern` |
| @biomejs/biome | LOW | May need `allowBuilds` if it has postinstall scripts |
| Playwright | LOW | Standard install, no known issues |
| Vitest | LOW | Pure JS, no native deps |
| styled-components | LOW | Pure JS |
| next-intl | LOW | Pure JS |
| Radix UI / shadcn | LOW | Pure JS |
| Vercel deployment | LOW | Auto-detects pnpm-lock.yaml, zero config |
| GitHub Actions CI | LOW | Well-documented setup with pnpm/action-setup@v4 |

## Migration Steps

### Step 1: Create pnpm-workspace.yaml with build permissions

```yaml
# pnpm-workspace.yaml
packages: []  # not a monorepo, but file is required for settings

allowBuilds:
  sharp: true
  "@biomejs/biome": true
  esbuild: true
```

**Why:** pnpm 10 blocks all lifecycle scripts by default. Packages with native bindings (sharp, biome, esbuild) need explicit permission. The `onlyBuiltDependencies` field in package.json is deprecated -- use `allowBuilds` in pnpm-workspace.yaml instead.

### Step 2: Create .npmrc for hoisting configuration

```ini
# .npmrc
public-hoist-pattern[]=*sanity*
public-hoist-pattern[]=*styled-components*
auto-install-peers=true
```

**Why:**
- Sanity v3 has plugin resolution issues with pnpm's strict `node_modules` -- it looks for plugins via traditional resolution and fails with the symlinked virtual store. Hoisting `*sanity*` packages to root resolves this.
- `styled-components` may need hoisting if it relies on React context resolution across package boundaries.
- `auto-install-peers=true` prevents peer dependency warnings (Sanity has many peer deps).

**Do NOT use `shamefully-hoist=true`** -- that defeats the purpose of pnpm's strict isolation. Use targeted `public-hoist-pattern` instead.

### Step 3: Import lockfile and install

```bash
# Keep package-lock.json around for the import
pnpm import

# Install dependencies (generates pnpm-lock.yaml from imported data)
pnpm install

# Verify the install worked
pnpm exec next --version
node -e "require('sharp')"
node -e "require('@tailwindcss/oxide')"
```

### Step 4: Remove npm artifacts

```bash
rm package-lock.json
rm -rf node_modules  # pnpm install already created its own
```

### Step 5: Update .gitignore

Add `pnpm-lock.yaml` is already tracked (it should be). Verify `node_modules/` is still ignored. No changes likely needed -- the existing `.gitignore` already covers `node_modules/`.

### Step 6: Update package.json scripts

No changes needed -- `pnpm run dev`, `pnpm run build`, etc. work identically to npm. The `scripts` field is package-manager-agnostic. `npx` commands become `pnpm exec` or `pnpm dlx`, but `npx` still works with pnpm installed.

### Step 7: Update GitHub Actions CI

Replace every job's setup with:

```yaml
- uses: pnpm/action-setup@v4
  with:
    version: 10
- uses: actions/setup-node@v5
  with:
    node-version: ${{ env.NODE_VERSION }}
    cache: "pnpm"
- run: pnpm install --frozen-lockfile
```

Key changes:
- Add `pnpm/action-setup@v4` before `actions/setup-node@v5`
- Change `cache: "npm"` to `cache: "pnpm"` in setup-node
- Replace `npm ci` with `pnpm install --frozen-lockfile`
- Replace `npm run X` with `pnpm run X`
- Replace `npx X` with `pnpm exec X`
- Update cache keys from `package-lock.json` to `pnpm-lock.yaml`

Full CI diff for the lint job (pattern repeats for all jobs):

```yaml
# Before
- uses: actions/setup-node@v5
  with:
    node-version: ${{ env.NODE_VERSION }}
    cache: "npm"
- run: npm ci
- run: npm run lint

# After
- uses: pnpm/action-setup@v4
  with:
    version: 10
- uses: actions/setup-node@v5
  with:
    node-version: ${{ env.NODE_VERSION }}
    cache: "pnpm"
- run: pnpm install --frozen-lockfile
- run: pnpm run lint
```

For the build job, update the Next.js cache key:
```yaml
key: nextjs-${{ runner.os }}-${{ hashFiles('pnpm-lock.yaml') }}-${{ hashFiles('src/**') }}
```

For the e2e job:
```yaml
- run: pnpm exec playwright install --with-deps chromium
- run: pnpm exec playwright test
```

### Step 8: Vercel configuration

**No configuration needed.** Vercel auto-detects `pnpm-lock.yaml` and uses pnpm for install and build. It detects lockfileVersion 9.0 and uses pnpm v10 automatically.

If you want to pin the pnpm version, add to package.json:
```json
{
  "packageManager": "pnpm@10.32.1"
}
```

This also enables Corepack support if the `ENABLE_EXPERIMENTAL_COREPACK` env var is set on Vercel.

### Step 9: Validate

```bash
# Full validation checklist
pnpm run build              # Next.js production build
pnpm run lint               # Biome lint
pnpm exec tsc --noEmit      # TypeScript check
pnpm run test               # Vitest unit tests
pnpm exec playwright test   # E2E tests
```

## Tailwind CSS 4 Oxide -- Why pnpm Fixes the Pain

The existing `01-RESEARCH-OXIDE.md` documents npm's bug where `package-lock.json` generated on macOS ARM64 omits resolution entries for `@tailwindcss/oxide-linux-x64-gnu`, causing CI builds on Linux to fail.

**pnpm does not have this bug.** pnpm's lockfile (`pnpm-lock.yaml`) records resolution metadata for all platform variants of optional dependencies regardless of which platform generated the lockfile. This is because pnpm resolves packages from the registry metadata (which lists all platform variants) rather than from the local `node_modules` state.

This single fact eliminates the entire class of cross-platform native binding CI failures that required multiple fix commits (`dd43cea`, `364d31a`, `0aa2a5b`).

## Phantom Dependency Detection

pnpm's strict `node_modules` will immediately surface any undeclared dependency usage. Before migrating, scan for potential phantom deps:

```bash
# Run depcheck to find undeclared dependencies
npx depcheck --ignore-patterns="*.test.*,*.spec.*"
```

Common phantom dependencies in Next.js projects:
- `postcss` (often used by Tailwind but not declared -- in this project it comes via `@tailwindcss/postcss`)
- `react` context shared across packages (styled-components may rely on this)

If the build fails after migration with "Module not found" errors for packages not in `package.json`, add them as explicit dependencies.

## Performance Comparison

| Metric | npm | pnpm | Impact |
|--------|-----|------|--------|
| Cold install | ~45s | ~25s | pnpm's content-addressable store avoids re-downloading |
| Warm install (CI cache hit) | ~15s | ~8s | pnpm store is more granular than npm cache |
| Disk space (node_modules) | ~500MB typical | ~200MB (symlinked) | Significant for CI and local dev |
| Lockfile size | 20K lines | ~4K lines | pnpm-lock.yaml is more compact |
| `--frozen-lockfile` | `npm ci` (deletes + reinstalls) | `pnpm install --frozen-lockfile` (links from store) | pnpm is faster |

**CI time impact:** Expect 20-40% faster install steps across all 5 CI jobs. The biggest win is reliability -- no more platform binding failures.

## Sanity v3 Specifics

Known issues with Sanity + pnpm (from GitHub issues #3336, #3417, #3473):

1. **Plugin resolution:** Sanity's plugin system resolves plugins by walking `node_modules`. With pnpm's virtual store, plugins aren't at the expected path. Fix: `public-hoist-pattern[]=*sanity*` in `.npmrc`.

2. **Peer dependency of @sanity/vision:** `@sanity/vision` imports from `sanity` but doesn't declare it as a dependency. In strict pnpm this fails. Fix: The `public-hoist-pattern` for sanity covers this.

3. **esbuild peer dep:** Sanity requires esbuild. With `auto-install-peers=true`, this is handled automatically.

4. **TypeScript server confusion:** After migration, restart your TS server in the editor. The symlinked `node_modules` may initially confuse TypeScript resolution until the cache is refreshed.

## sharp Specifics

sharp v0.34+ uses platform-specific prebuilt binaries distributed as optional dependencies (same pattern as Tailwind oxide). In pnpm 10:

- Lifecycle scripts are blocked by default
- sharp's install script needs to run to set up native bindings
- **Must add `sharp: true` to `allowBuilds` in pnpm-workspace.yaml**
- Without this, you get: `Cannot find module '../build/Release/sharp-darwin-arm64v8.node'`

## Rollback Strategy

If the migration fails or causes unexpected issues:

```bash
# Rollback steps
rm -rf node_modules pnpm-lock.yaml pnpm-workspace.yaml .npmrc
git checkout package-lock.json  # restore npm lockfile
npm ci                          # reinstall with npm
git revert <migration-commit>   # revert CI changes
```

The migration is fully reversible because:
- `package.json` doesn't change (scripts are manager-agnostic)
- `package-lock.json` can be kept in a separate branch or restored from git
- CI changes are isolated to workflow files
- No code changes are needed

## Common Pitfalls

### Pitfall 1: Forgetting allowBuilds for native deps
**What goes wrong:** `pnpm install` succeeds silently but native modules fail at runtime because their postinstall scripts never ran.
**How to avoid:** Add all packages with native bindings to `allowBuilds` in `pnpm-workspace.yaml`. Run `pnpm install` and check for "lifecycle script" warnings.

### Pitfall 2: Missing public-hoist-pattern for Sanity
**What goes wrong:** Sanity Studio at `/studio` crashes with "Cannot find module 'sanity'" or plugin resolution errors.
**How to avoid:** Add `public-hoist-pattern[]=*sanity*` to `.npmrc` before first install.

### Pitfall 3: Stale editor TypeScript cache
**What goes wrong:** Editor shows red squiggles on valid imports after migration.
**How to avoid:** Restart TypeScript server after migration. In VS Code: Cmd+Shift+P -> "TypeScript: Restart TS Server".

### Pitfall 4: CI using wrong lockfile
**What goes wrong:** CI still references `package-lock.json` in cache keys or install commands.
**How to avoid:** Search-and-replace all `package-lock.json` references in `.github/workflows/` with `pnpm-lock.yaml`.

### Pitfall 5: Vercel using wrong package manager
**What goes wrong:** Vercel defaults to npm if both `package-lock.json` and `pnpm-lock.yaml` exist.
**How to avoid:** Delete `package-lock.json` before merging the migration PR. Only one lockfile should exist.

## Files Changed in Migration

| File | Change |
|------|--------|
| `pnpm-workspace.yaml` | NEW -- allowBuilds config |
| `.npmrc` | NEW -- hoisting patterns, auto-install-peers |
| `pnpm-lock.yaml` | NEW -- generated by `pnpm import` + `pnpm install` |
| `package-lock.json` | DELETED |
| `.github/workflows/ci.yml` | MODIFIED -- pnpm setup, commands, cache keys |
| `.gitignore` | POSSIBLY -- add `pnpm-debug.log*` if not present |
| `package.json` | OPTIONAL -- add `"packageManager": "pnpm@10.32.1"` |

## Sources

### Primary (HIGH confidence)
- [pnpm import CLI docs](https://pnpm.io/cli/import) -- lockfile import from npm
- [pnpm settings / pnpm-workspace.yaml](https://pnpm.io/settings) -- allowBuilds configuration
- [pnpm CI guide](https://pnpm.io/continuous-integration) -- GitHub Actions setup
- [Vercel pnpm auto-detection](https://vercel.com/changelog/projects-using-pnpm-can-now-be-deployed-with-zero-configuration) -- zero-config deployment
- [Vercel pnpm v10 support](https://vercel.com/changelog/automatic-pnpm-v10-support) -- lockfileVersion 9.0 detection
- [Next.js 16 installation docs](https://nextjs.org/docs/app/getting-started/installation) -- pnpm as first-class option
- [pnpm/action-setup@v4](https://github.com/pnpm/action-setup) -- GitHub Actions integration

### Secondary (MEDIUM confidence)
- [Sanity + pnpm discussion #3473](https://github.com/sanity-io/sanity/discussions/3473) -- build issues and hoisting fix
- [Sanity plugin resolution #3417](https://github.com/sanity-io/sanity/issues/3417) -- plugins not found with pnpm
- [sharp + pnpm 10 #4343](https://github.com/lovell/sharp/issues/4343) -- lifecycle script blocking
- [pnpm 10 lifecycle scripts](https://socket.dev/blog/pnpm-10-0-0-blocks-lifecycle-scripts-by-default) -- security feature overview
- [Deploy Next.js 16 with pnpm on Azure](https://www.modern42.com/post/deploy-next-js-16-pnpm-linux-azure-web-app) -- real-world pnpm + Next.js 16

### Project-specific (HIGH confidence)
- `01-RESEARCH-OXIDE.md` -- documents the exact npm bug that pnpm resolves
- Recent CI commits (`dd43cea`, `364d31a`, `0aa2a5b`) -- evidence of ongoing npm platform binding pain

## Metadata

**Confidence breakdown:**
- Migration feasibility: HIGH -- well-documented path, first-class support everywhere
- Tailwind oxide fix: HIGH -- pnpm's lockfile design eliminates the bug by architecture
- Sanity compatibility: MEDIUM -- known issues with documented workarounds, but may need testing
- CI/Vercel changes: HIGH -- official docs cover exact setup
- Performance gains: MEDIUM -- directional estimates, not benchmarked on this project

**Research date:** 2026-03-23
**Valid until:** 2026-06-23 (pnpm 10 is stable, patterns are well-established)
