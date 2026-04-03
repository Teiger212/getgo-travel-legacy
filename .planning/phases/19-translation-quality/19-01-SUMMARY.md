---
phase: 19-translation-quality
plan: "01"
subsystem: i18n
tags: [i18n, translations, vietnamese, language-switcher, gemini]
dependency_graph:
  requires: []
  provides: [vi-translations-rewritten, language-switcher-filtered]
  affects: [messages/vi.json, src/components/layout/language-switcher.tsx]
tech_stack:
  added: []
  patterns: [gemini-batch-translation, inline-structural-validation]
key_files:
  created:
    - scripts/rewrite-vi-translations.ts
  modified:
    - src/components/layout/language-switcher.tsx
    - messages/vi.json
decisions:
  - "UI-only filter: zh/ko/ja removed from languages array only — config.ts untouched"
  - "maxOutputTokens: 32000 needed (16000 truncated the ~12k-token vi.json output)"
  - "Script type fix: Array.from() required to satisfy strict TypeScript narrowing on RegExpMatchArray"
metrics:
  duration: "~30 minutes"
  completed: "2026-04-03"
  tasks_completed: 3
  files_changed: 3
---

# Phase 19 Plan 01: Translation Quality — Language Switcher + Vietnamese Rewrite Summary

**One-liner:** Filtered language switcher to en+vi only and rewrote all 439-line vi.json using Gemini 2.5 Flash with Northern Vietnamese register, "bạn" address, and brand voice rules.

## What Was Built

### Task 1: Language Switcher Filter
Removed zh, ko, ja entries from the `languages` const array in `language-switcher.tsx`. The i18n infrastructure (config.ts, routing.ts, proxy.ts, sitemap, hreflang, generateStaticParams) is completely unchanged — all 5 locales continue to route correctly. Users on ko/zh/ja URLs see the globe icon but the dropdown only shows English and Vietnamese.

### Task 2: Gemini Translation Rewrite Script
Created `scripts/rewrite-vi-translations.ts` following the established project script pattern (dotenv, @google/genai, tsx, scripts/output/). The script:
- Sends both en.json (source of truth) and vi.json (draft) to Gemini 2.5 Flash in a single API call
- Uses temperature: 0.3 for natural phrasing variation
- Strips markdown fences from response before JSON parsing
- Runs inline structural validation: deep key comparison + placeholder preservation check
- Outputs to scripts/output/vi-rewrite.json (gitignored)

### Task 3: Apply Translations + Build Validation
Copied scripts/output/vi-rewrite.json to messages/vi.json. All previously-English strings are now translated. Production build passes (460 static pages generated).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] maxOutputTokens too low — response truncated mid-JSON**
- **Found during:** Task 2 (first run attempt)
- **Issue:** The plan specified maxOutputTokens: 16000 but vi.json is ~12k tokens of input; the combined output exceeded 16k tokens, causing the response to be truncated and JSON.parse() to fail
- **Fix:** Increased maxOutputTokens to 32000
- **Files modified:** scripts/rewrite-vi-translations.ts
- **Commit:** e477737 (included in Task 2 commit)

**2. [Rule 1 - Bug] TypeScript type error in findAlteredPlaceholders()**
- **Found during:** Task 3 type check
- **Issue:** `String.prototype.match()` returns `RegExpMatchArray | null`; TypeScript narrowed the element type to `never` when used in `.includes(ph)` comparison
- **Fix:** Wrapped match results with `Array.from()` and explicit `string[]` type annotation
- **Files modified:** scripts/rewrite-vi-translations.ts
- **Commit:** bc8d40b (included in Task 3 commit)

## Verification Results

| Check | Result |
|-------|--------|
| Language switcher shows exactly 2 locales (en, vi) | PASS |
| zh/ko/ja not present in languages array | PASS |
| src/i18n/config.ts still has 5 locales | PASS |
| vi.json key parity vs en.json (deep) | PASS |
| common.emptyStateBody translated | PASS — "Bạn hãy thử điều chỉnh bộ lọc..." |
| common.youMightAlsoLike translated | PASS — "Bạn có thể thích" |
| common.inquireNow translated | PASS — "Liên hệ ngay" |
| cruises.noResults translated | PASS — "Không tìm thấy trải nghiệm phù hợp nào." |
| tours.noResults translated | PASS — "Không tìm thấy trải nghiệm phù hợp nào." |
| blog.ctaTitle has Vietnamese diacritics | PASS — "Sẵn sàng khám phá Việt Nam?" |
| legal namespace fully translated | PASS |
| {count}, {filtered}, {total}, {number}, {loaded} preserved | PASS |
| No "Quý khách" | PASS |
| No "khách du lịch" | PASS |
| pnpm exec tsc --noEmit | PASS |
| pnpm build | PASS (460 pages) |

## Known Stubs

None — all translation strings are complete Vietnamese. The language switcher change is intentional (ko/zh/ja are discoverable via direct URL, not hidden from infrastructure).

## Self-Check: PASSED

| Item | Status |
|------|--------|
| src/components/layout/language-switcher.tsx | FOUND |
| scripts/rewrite-vi-translations.ts | FOUND |
| messages/vi.json | FOUND |
| .planning/phases/19-translation-quality/19-01-SUMMARY.md | FOUND |
| Commit 4b33437 (Task 1) | FOUND |
| Commit e477737 (Task 2) | FOUND |
| Commit bc8d40b (Task 3) | FOUND |
