# Comment + AI Slop Cleanup — Report

## Summary

Reviewed 78 files in `src/` that contained comment lines (~707 total). Targets for cleanup are comments that narrate WHAT the code does, reference past tasks/phases/plans, scaffold linear code with step numbers, or decorate sections with divider lines.

Scope:
- Source-only (`src/**`); skipped `e2e/`, `scripts/`, auto-generated (`types.generated.ts`, `next-env.d.ts`).
- Behavior-preserving. Only comments (and the occasional comment-adjacent minor wording) touched.

## Patterns observed

- **Step-number scaffolding.** `src/app/actions/shortlist.ts` used `// 1.` … `// 8.` block labels on top of well-named chunks where the surrounding calls already describe the flow.
- **Task/session references.** `// Phase 23`, `// threat T-27-12`, `// Plan 03`, "Extracted from X for testability", "Backward-compatible wrapper", "Re-export shared matchers so existing imports don't break" are all session metadata that belong in git, not in code.
- **Duplicative JSDoc.** A handful of small private components carried 3–4 line JSDoc where the component name + typed props communicated the same thing. Conversely, `src/lib/rate-limit.ts` had both a top-of-file JSDoc summary AND a function-level JSDoc saying the same thing.
- **Decorative dividers.** `src/lib/rate-limit.ts` used `// ───────` bars to section the file — textual noise with no signal.
- **JSX section labels.** `{/* Breadcrumb */}`, `{/* Page header */}`, `{/* Mobile filter bar */}` marching through layout files — pure WHAT narration.
- **LARP TODO/NOTE.** `src/lib/twenty-crm.ts` repeated the same `jobTitle` workaround explanation three times (JSDoc + inline + "Temporary:"). Consolidated to one.
- **"v1:" framing.** `src/components/shared/related-guides-section.tsx` prefixed TODO with "v1:" narration that duplicated the adjacent JSDoc.

## Files with heaviest cleanup

| File | Before | After | Notes |
|------|--------|-------|-------|
| `src/sanity/lib/queries.ts` | 28 | 14 | Kept the 2 non-obvious invariants (translationJoin constraint, typegen const-only constraint). Dropped per-section "Cruises / Blog / Guides" labels and redundant per-const JSDoc. |
| `src/lib/analytics/events.ts` | 15 | 0 | File-top block was narration + self-evident contract. Names + types say it. |
| `src/lib/rate-limit.ts` | 12 | 8 | Dropped decorative dividers + top-of-file summary (duplicated by function JSDoc). Kept the fallback-vs-Redis, fail-closed, cache-key rationale. |
| `src/app/api/shortlist/click/route.ts` | 9 | 5 | Kept the open-redirect defense + utm-preserve rationale. Dropped route header narration + threat ticket ref. |
| `src/app/api/shortlist/unsubscribe/route.ts` | 8 | 5 | Kept RFC 8058 invariants. Dropped Plan 03 ref + route summary narration. |
| `src/components/shortlist/shortlist-landing-tracker.tsx` | 8 | 4 | Kept the useSearchParams-from-next/navigation invariant (non-obvious i18n gotcha) and the ref-dedup rationale. Dropped the opening component-job narration. |
| `src/app/actions/shortlist.ts` | 7 | 4 | Dropped 8 numbered step labels. Kept the idempotency-key exclusion list (real business rule), the cancel-prior-nurture race rationale, and the 24h window constraint. |
| `src/lib/cruise-filter-helpers.ts` | 4 | 3 | Dropped "Extracted from X" + "Re-export so imports don't break". Kept the duration-bucket WHY and the URL-param backward-compat rationale. |
| `src/components/cruise/booking-stub.tsx` | — | — | Rewrote header: dropped "Phase 23" ref, kept the re-enable instructions. Body preserved (commented-out code is intentional). |
| `src/lib/twenty-crm.ts` | — | — | Consolidated three restatements of the jobTitle-hack into one. Kept the TODO (concrete future work). |

## Files left untouched (or kept as-is)

- `src/proxy.ts` — the matcher comment documents non-obvious i18n interactions with Next file-conventions (opengraph-image-*, apple-icon-*). Load-bearing.
- `src/lib/og-template.tsx` — the "Google Fonts gstatic URLs rotate version segments" paragraph documents a production crash-loop workaround. Keep verbatim.
- `src/lib/shortlist/storage.ts` — the cached-raw / dirty-flag comment documents a real React useSyncExternalStore invariant (snapshot stability). Keep.
- `src/lib/shortlist/email-skip-check.ts` — JSDoc documents best-effort semantics and audit trail intent for a public API. Keep.
- `src/lib/structured-data.ts` — comments document schema.org rules (BlogPosting vs Article, aggregateRating only when real) that aren't obvious from code. Keep.
- `src/sanity/lib/fetch.ts` — the stega=false comment explains a subtle metadata bug. Keep (removed the redundant trailing section headers only).
- `src/lib/constants.ts` — `BrandConfig.heroHeadline` JSDoc documents brand-specific copy precedence. Keep.
- `src/lib/format-duration.ts` — the caller-contract paragraph documents a namespace gotcha that would trip up readers. Keep.
- `src/hooks/__tests__/cruise-filters.test.ts` — `// 4.0 matches "4plus"` class is documenting assertion intent in a data-driven test. Keep.

## Tests / verification

- Comment-only edits; no behavior change.
- `pnpm exec tsc --noEmit` after each directory batch.
- `pnpm build` after all batches.
- `pnpm exec biome check --write` across the diff.

## Hard rules respected

- `// biome-ignore`, `// @ts-expect-error`, `// eslint-disable` directives: untouched.
- Auto-generated files (`types.generated.ts`, `next-env.d.ts`): untouched.
- JSDoc on public `lib/` / `sanity/lib/` / `hooks/` exports: preserved when it documented contracts; removed only when it narrated WHAT the names already say.
