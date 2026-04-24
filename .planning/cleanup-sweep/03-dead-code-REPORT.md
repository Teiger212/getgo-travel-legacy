# Dead Code Sweep — Report

## Summary

Source: `pnpm dlx knip --reporter json` + `pnpm dlx ts-prune`, cross-verified by grep against `src/`, `e2e/`, `scripts/`, `sanity.config.ts`, `next.config.ts`.

- **HIGH-confidence deletions shipped in this PR:** 8
  - 3 orphan files (`src/` only, scripts/ ignored by scope rule)
  - 5 unused GROQ query exports + 1 helper constant in `src/sanity/lib/queries.ts`
  - Auto-regenerated `src/sanity/types.generated.ts` via `pnpm typegen`
- **Found-but-keeping (intentional):** 4 categories
- **NEEDS-HUMAN-CALL:** 12 items

Whole-file orphans are the highest-value targets. Per the advisor's guidance I deferred micro-cleanups (removing `export` keyword on symbols only used in-file) — high churn for low payoff.

## HIGH confidence deletions (shipped in this PR)

### Orphan files (3)

- **`src/components/animations/types.ts`** — declares a single `Direction` string-literal union type; both `fade-in.tsx` and `stagger-children.tsx` redeclare the same type locally, never import from `types.ts`. Verified with grep across `src/` and `e2e/`.
- **`src/hooks/use-time-of-day.ts`** — introduced for the hero-lab scaffold (commit `b872546`), but the hero-lab page and all its consumers were removed from `main`. The hook now has zero importers. The active parallel branch `worktree-noble-sparking-pumpkin` carries its own copy of the hook on that branch; deleting from `main` does not affect it.
- **`src/hooks/use-webgpu.ts`** — same story as `use-time-of-day.ts`. Hero-lab scaffolding residue, no importers on `main`.

### Unused Sanity query exports in `src/sanity/lib/queries.ts` (5 exports + 1 helper)

Already partially addressed in PR #160 (`FEATURED_TESTIMONIALS_QUERY`). Remaining dead queries:

- `toursPaginatedQuery` (function)
- `TOURS_COUNT_QUERY`
- `toursPaginatedByRegionQuery` (function)
- `TOURS_COUNT_BY_REGION_QUERY`
- `TOURS_LIST_FIELDS` (module-local const, only referenced by the four dead paginated queries above)

`pnpm typegen` auto-regenerates `types.generated.ts` to drop the matching `*_QUERY_RESULT` types.

Grep confirmed zero references outside `queries.ts` / `types.generated.ts`. If the pSEO plan resurrects pagination, they can be rebuilt from git history (cheap).

## Found-but-keeping (with reason)

- **`src/components/cruise/booking-stub.tsx`** — unused by imports but explicitly kept per `project_booking_stubs_hidden` memory: "Hide booking stubs for launch — keep code for post-launch activation." Do NOT delete.
- **All `src/components/ui/*` unused exports** (CardAction, badgeVariants, AlertDialogOverlay, NavigationMenu*, BreadcrumbEllipsis, tabsListVariants, CalendarDayButton, Popover*, Dialog*, Select*) — vendored shadcn components. Per `feedback_shadcn_dark_classes` memory: don't modify shadcn base components. `shadcn add` / upstream updates would restore them anyway.
- **`internalGroqTypeReferenceTo` in `src/sanity/types.generated.ts`** — boilerplate helper emitted by `sanity typegen`, not hand-authored.
- **All unused-type entries in `src/sanity/types.generated.ts`** — auto-generated; reflections of whichever queries exist in `queries.ts`. Not hand-editable.
- **Single-file unused exports that are used in-file** — `DEFAULT_STATE`, `redirect`, `TOUR_SORT_OPTIONS`, `BEST_FOR_TAGS`, `SUPPORTED_LANGUAGES`, `REGION_OPTIONS`, `uniqueSlugFor`, `ShortlistRecipients`, `CancelReason`, `DurationTranslator`, `CrmPersonInput`, `CrmResult`, `WalkInResult`, `GalleryImage` (local interface inside `image-gallery.tsx`), `LaunchAnalyticsEvent`, `MapImageData`. Knip flags them because they're exported but unimported externally, yet each is consumed within its own file (or the grep shows the "export" version feeding a sibling export). Removing the `export` keyword is low-value churn — deferred.

## NEEDS-HUMAN-CALL (flag, don't act)

### Three.js / WebGPU dependencies (4 items)

Flagged because the active parallel branch `worktree-noble-sparking-pumpkin` uses them for the deferred hero-lab feature:

1. **`three`** (dependency) — used only by hero-lab scenes on the parallel branch.
2. **`@react-three/fiber`** (dependency) — same.
3. **`@react-three/drei`** (dependency) — same.
4. **`@react-three/postprocessing`** (dependency) — same.
5. **`@types/three`** (devDependency) — same.

Removing them from `main` will shrink `node_modules` but break the hero-lab branch at merge time. Recommend either (a) leaving them, (b) accepting the merge conflict when hero-lab resumes (cheap to re-add), or (c) deferring until hero-lab's fate is decided.

### Scripts-only devDependencies (5 items)

Knip skips `scripts/` from its import graph, so any devDep used **only** by scripts shows as "unused." Verified each via grep — these are in active use by content-audit / scraping scripts:

6. **`@anthropic-ai/sdk`** — used by `scripts/synthesize-tour-audit.ts`.
7. **`openai`** — used by 5 scripts (`audit-content-openai*`, `apply-content-fixes`, etc.).
8. **`firecrawl`** — used by 5+ scraping scripts.
9. **`@mendable/firecrawl-js`** — used by 5+ scraping scripts.
10. **`dotenv`** — used by 5+ scripts for env loading.

Decision: either delete scripts that were definitively retired, or add a knip config entry that teaches it to include `scripts/` in the graph. Out-of-scope for this sweep (scope is `src/`).

### Sanity ecosystem devDependencies (2 items)

11. **`@sanity/icons`** — no direct imports anywhere, but transitively installed (depended on by `sanity` / `@sanity/vision`). Likely a stale direct pin from when Studio had custom icons. Safe to remove pinning; pnpm will still resolve transitively. Low confidence → flag.
12. **`@sanity/locale-vi-vn`** — Vietnamese Sanity Studio locale plugin. Not registered in `sanity.config.ts`. Probably should be wired into the `plugins: [...]` array (Studio is already multilingual for content); deleting the dep would lose the opportunity. Moti to decide.

### Unlisted (advisory, not breaking today)

- `@react-email/preview-server` — used by `pnpm email:dev` command but not declared.
- `postcss` in `postcss.config.mjs` — transitively available via `@tailwindcss/postcss`.
- `@sanity/client` in `src/sanity/types.generated.ts` — auto-generated import; pulled transitively.

None of these block builds today. Left for future hardening.

## Verification gates (all must pass after each commit batch)

- `pnpm exec tsc --noEmit` — green
- `pnpm exec vitest run` — 458 tests green
- `pnpm build` — passes

## Process notes

- Branch: `chore/cleanup-dead-code` (rebased onto `origin/main` to pick up PR #159 + #160)
- Scope honored: no edits to `e2e/`, `scripts/`, `.planning/`, `reports/`, `public/`
- No `git add -A` / `git add .` used
- No translation-key deletions attempted (none surfaced)
- No Sanity schema file deletions attempted (none were orphan)
