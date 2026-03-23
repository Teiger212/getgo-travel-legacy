# Tailwind CSS 4 Oxide Native Binding CI Failure - Research

**Researched:** 2026-03-23
**Domain:** npm platform-specific optional dependencies / Tailwind CSS 4 Oxide engine
**Confidence:** HIGH

## Summary

The `npm run build` failure in GitHub Actions is caused by a well-documented npm bug (npm/cli#4828, npm/cli#8320) where `package-lock.json` generated on one platform (macOS ARM64) does not include full resolution entries for platform-specific optional dependencies needed on other platforms (Linux x64). This means `npm ci` on the Linux CI runner faithfully reproduces the lockfile -- which only contains a full entry for `@tailwindcss/oxide-darwin-arm64` -- and silently skips `@tailwindcss/oxide-linux-x64-gnu`.

The problem is compounded by the CI workflow caching `node_modules` directly (rather than caching the npm cache directory), which means even if `npm ci` were to resolve correctly, a stale cached `node_modules` from a previous run could persist the wrong platform binaries.

**Primary recommendation:** Regenerate `package-lock.json` with all platform entries included, AND stop caching `node_modules` directly. Use `actions/setup-node` built-in npm cache instead.

## Root Cause Analysis

### The npm Bug (npm/cli#4828)

**Confidence: HIGH** -- verified across multiple authoritative sources.

When `package-lock.json` is generated (or regenerated) with an existing `node_modules` directory present, npm only records the platform-specific optional dependency entry for the **current machine's platform**. In this project's case:

1. Developer runs `npm install` on macOS ARM64
2. npm resolves `@tailwindcss/oxide` and installs `@tailwindcss/oxide-darwin-arm64`
3. `package-lock.json` gets a full `node_modules/@tailwindcss/oxide-darwin-arm64` entry with version, integrity hash, cpu, os fields
4. All other platform variants (linux-x64-gnu, win32-x64-msvc, etc.) are listed only as optionalDependencies of `@tailwindcss/oxide` -- but have **no dedicated resolution entry** in the lockfile
5. When `npm ci` runs on Linux in CI, it sees no resolution entry for `@tailwindcss/oxide-linux-x64-gnu` and silently skips it
6. The Tailwind CSS build then crashes: `Cannot find module '@tailwindcss/oxide-linux-x64-gnu'`

### Proof in This Project's Lockfile

Verified by direct inspection of `package-lock.json`:

| Package | Has full lockfile entry? |
|---------|------------------------|
| `@tailwindcss/oxide-darwin-arm64` | YES (line ~9795, with version, cpu, os, integrity) |
| `@tailwindcss/oxide-linux-x64-gnu` | NO (only referenced as optionalDependency at line 9788) |
| All `lightningcss-*` variants | YES (all 11 platforms have full entries) |

lightningcss has full entries for all platforms because it was likely added with a clean `node_modules` state, or its lockfile entries were generated differently. The oxide package was not so lucky.

### Why `--include=optional` Does Not Help

The CI workflow already uses `npm ci --include=optional`. This flag tells npm "do install optional dependencies." But the issue is not that npm is skipping optionals -- it is that the lockfile has **no resolution metadata** (version, integrity hash, download URL) for the Linux variant. `npm ci` strictly follows the lockfile; it cannot install something that has no entry.

### Why node_modules Caching Makes It Worse

The CI workflow caches `node_modules` directly:
```yaml
path: node_modules
key: modules-v2-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
```

Problems with this approach:
1. If the cache was populated from a broken `npm ci` (missing oxide-linux-x64-gnu), every subsequent run reuses that broken cache
2. `npm ci` is skipped entirely on cache hit (`if: steps.cache-modules.outputs.cache-hit != 'true'`), so there is no chance to fix the missing dependency
3. Even bumping the cache key version (v2) does not help because the lockfile itself is broken

### Tailwind's Own Postinstall Fix Was Reverted

Tailwind CSS PR #17929 (May 2025) added a postinstall script to `@tailwindcss/oxide` that would auto-download the correct platform binary when npm failed to do so. This was **reverted** in PR #19149 (October 2025) because:
- The npm bug was reportedly "fixed a couple of months ago" in newer npm versions
- pnpm's new policy of requiring manual approval for postinstall scripts created noise

The project's `@tailwindcss/oxide@4.2.1` does NOT have a postinstall script (verified), so the self-healing mechanism is not available.

## Fixes Evaluated

### Fix 1: Regenerate package-lock.json (RECOMMENDED -- primary fix)

**What:** Delete `node_modules` and `package-lock.json`, then run `npm install` fresh.

**Why it works:** Without an existing `node_modules`, npm generates a complete lockfile with resolution entries for ALL platform variants, not just the current machine's.

**Steps:**
```bash
rm -rf node_modules package-lock.json
npm install
# Verify all platforms are present:
node -e "const l=require('./package-lock.json'); console.log(!!l.packages['node_modules/@tailwindcss/oxide-linux-x64-gnu'])"
# Should print: true
```

**Confidence: HIGH** -- this is the definitive fix recommended by the npm team and confirmed by the Tailwind CSS team.

**Caveat:** Every developer must follow this discipline. If someone regenerates the lockfile with `node_modules` present, the bug can recur.

### Fix 2: Stop caching node_modules directly (RECOMMENDED -- secondary fix)

**What:** Replace the `actions/cache` of `node_modules` with `actions/setup-node`'s built-in `cache: "npm"` which caches the npm cache directory (`~/.npm`), not `node_modules`.

**Why it works:**
- `npm ci` always runs fresh (deletes and recreates `node_modules` from lockfile)
- The npm cache stores tarballs, not platform-filtered installed packages
- No stale platform-specific binaries persist across runs

**Current (broken):**
```yaml
- uses: actions/cache@v5
  with:
    path: node_modules
    key: modules-v2-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
- name: Install dependencies
  if: steps.cache-modules.outputs.cache-hit != 'true'
  run: npm ci --include=optional
```

**Recommended:**
```yaml
- uses: actions/setup-node@v5
  with:
    node-version: ${{ env.NODE_VERSION }}
    cache: "npm"
- run: npm ci
```

This is simpler, officially recommended by GitHub, and eliminates the class of bugs where cached `node_modules` contains wrong-platform binaries.

**Trade-off:** `npm ci` runs every time instead of being skipped on cache hit. With the npm cache warm, this typically takes 15-30 seconds. The reliability improvement vastly outweighs this cost.

**Confidence: HIGH** -- GitHub's own documentation recommends against caching `node_modules` directly.

### Fix 3: Add npm rebuild step (NOT RECOMMENDED)

**What:** Add `npm rebuild @tailwindcss/oxide` after restoring cached `node_modules`.

**Why it partially works:** `npm rebuild` re-runs install scripts and can sometimes trigger the correct binary download.

**Why NOT recommended:**
- Does not fix the root cause (broken lockfile)
- Unreliable when the lockfile lacks resolution metadata for the target platform
- Adds complexity without guarantees

**Confidence: MEDIUM** -- works in some cases, not all.

### Fix 4: Explicit dependency on oxide-linux-x64-gnu (NOT RECOMMENDED)

**What:** Add to `package.json`:
```json
"optionalDependencies": {
  "@tailwindcss/oxide-linux-x64-gnu": "4.2.1"
}
```

**Why NOT recommended:**
- Hardcodes a platform dependency that only CI needs
- Version must be manually kept in sync with tailwindcss updates
- Does not fix the lockfile bug -- just works around it for one platform
- Every new platform (e.g., ARM CI runners) needs another entry

**Confidence: HIGH that it works, but LOW recommendation** -- it is a band-aid.

### Fix 5: Use --force or --legacy-peer-deps (IRRELEVANT)

These flags address peer dependency conflicts, not platform-specific optional dependency resolution. They will not fix this issue.

**Confidence: HIGH** -- these are unrelated mechanisms.

### Fix 6: Upgrade npm version in CI (PARTIAL)

The Tailwind team noted the npm bug was "fixed a couple of months ago" as of October 2025. Node 22's bundled npm may or may not include the fix. Using the latest npm could help:

```yaml
- run: npm install -g npm@latest
```

**Confidence: LOW** -- unclear which exact npm version contains the fix, and it does not help if the lockfile is already broken (npm ci still follows the lockfile strictly).

## Recommended Action Plan

**Do both Fix 1 and Fix 2:**

1. **Regenerate package-lock.json** on the developer machine:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```
   Verify the lockfile contains `node_modules/@tailwindcss/oxide-linux-x64-gnu` as a full entry.

2. **Update ci.yml** to stop caching `node_modules` and use `actions/setup-node` cache:
   - Remove all `actions/cache@v5` blocks for `node_modules`
   - Remove conditional install logic (`if: cache-hit != 'true'`)
   - Let `npm ci` run every time with npm cache warm

3. **Add a CI validation step** (optional, for prevention):
   ```yaml
   - name: Verify native bindings
     run: node -e "require('@tailwindcss/oxide')"
   ```

### Prevention for Future Lockfile Regeneration

Add a note to CLAUDE.md or a pre-commit check:
```bash
# Verify lockfile has cross-platform entries
node -e "
  const lock = require('./package-lock.json');
  const entry = lock.packages['node_modules/@tailwindcss/oxide-linux-x64-gnu'];
  if (!entry) { console.error('BROKEN: oxide-linux-x64-gnu missing from lockfile. Run: rm -rf node_modules package-lock.json && npm install'); process.exit(1); }
  console.log('Lockfile OK: oxide-linux-x64-gnu present');
"
```

## Also Affected: Other Native Bindings

The same npm bug can affect any package using platform-specific optional dependencies:

| Package | Status in lockfile | Risk |
|---------|--------------------|------|
| `@tailwindcss/oxide-*` | BROKEN (only darwin-arm64 entry) | Build failure in CI |
| `lightningcss-*` | OK (all 11 platform entries present) | None currently |
| `@biomejs/biome` | Uses different distribution mechanism | Low risk |

If lightningcss lockfile entries are ever regenerated with `node_modules` present, they could suffer the same bug.

## Common Pitfalls

### Pitfall 1: Caching node_modules across platforms
**What goes wrong:** macOS-built `node_modules` cached and restored on Linux -- native binaries are wrong architecture.
**How to avoid:** Never cache `node_modules` directly. Use package manager cache (`~/.npm`).

### Pitfall 2: Assuming npm ci --include=optional fixes everything
**What goes wrong:** The flag enables optional dependency installation, but `npm ci` can only install what the lockfile describes. If the lockfile is missing entries, the flag is meaningless.
**How to avoid:** Always verify the lockfile contains platform entries for all target environments.

### Pitfall 3: Regenerating lockfile with existing node_modules
**What goes wrong:** npm only records the current platform's optional dependency entries.
**How to avoid:** Always delete both `node_modules` AND `package-lock.json` before regenerating.

## Sources

### Primary (HIGH confidence)
- [npm/cli#4828](https://github.com/npm/cli/issues/4828) - Original bug report: platform-specific optional dependencies not included in lockfile when node_modules present
- [npm/cli#8320](https://github.com/npm/cli/issues/8320) - Follow-up: same bug in npm v10.3.0+
- [tailwindlabs/tailwindcss#15806](https://github.com/tailwindlabs/tailwindcss/issues/15806) - Tailwind's tracking issue for oxide native binding failures
- [tailwindlabs/tailwindcss#17469](https://github.com/tailwindlabs/tailwindcss/issues/17469) - CI-specific oxide module not found issue
- [tailwindlabs/tailwindcss#17929](https://github.com/tailwindlabs/tailwindcss/pull/17929) - Postinstall workaround (merged May 2025, reverted Oct 2025)
- Direct inspection of project's `package-lock.json` confirming only `oxide-darwin-arm64` has a full entry

### Secondary (MEDIUM confidence)
- [loke.dev blog](https://loke.dev/blog/npm-platform-specific-dependencies-bug) - Detailed writeup of the npm bug with workarounds
- [GitHub Docs - Dependency caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) - Official recommendation against caching node_modules

## Metadata

**Confidence breakdown:**
- Root cause: HIGH - confirmed by lockfile inspection + multiple GitHub issues
- Fix 1 (regenerate lockfile): HIGH - universally recommended fix
- Fix 2 (stop caching node_modules): HIGH - GitHub's own recommendation
- npm fix status: LOW - unclear which npm version fully resolves this

**Research date:** 2026-03-23
**Valid until:** 2026-06-23 (stable finding, npm bug is structural)
