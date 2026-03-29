---
phase: 7
reviewers: [codex, claude]
reviewed_at: 2026-03-29T10:15:00Z
plans_reviewed: [07-01-PLAN.md, 07-02-PLAN.md, 07-03-PLAN.md]
---

# Cross-AI Plan Review — Phase 7

## Codex Review (gpt-5.3-codex)

### Plan 01: Artwork Asset Generation
**Risk: MEDIUM**

**Strengths:**
- Mirrors existing `generate-map-assets.ts` closely — reduces risk
- CLI flags for iteration
- Separate script for good isolation

**Concerns:**
- **HIGH**: Worktree path confusion — plan says run from main repo root but script lives in worktree. `__dirname` in `loadEnv()` resolves relative to worktree, not main root where `.env.local` lives.
- **HIGH**: `sharp` resize with `fit: "cover"` will crop Vietnam's elongated silhouette, breaking coordinate alignment with SVG overlay.
- **MEDIUM**: No visual review checkpoint after generation — if artwork is wrong, Plan 02 work is wasted.

**Suggestions:**
- Use `fit: "contain"` for the map asset
- Clarify worktree vs main root execution paths
- Add artwork visual checkpoint before Plan 02

### Plan 02: Hero Component + i18n
**Risk: MEDIUM**

**Concerns:**
- **HIGH**: Chinese JSON `searchHint` contains nested unescaped double quotes — would break the locale file.
- **HIGH**: Vietnamese translations are substantially lower quality than existing repo translations (missing diacritics). Adding rough placeholder copy to `vi.json` is a regression.
- **MEDIUM**: `bg-emerald-bay` utility class assumed to exist — plan should verify it's defined in Tailwind config.

**Suggestions:**
- Use proper Vietnamese diacritics in translations
- Validate JSON before committing locale files
- Verify Tailwind custom color tokens exist

### Plan 03: Homepage Integration + E2E
**Risk: MEDIUM-HIGH**

**Concerns:**
- **HIGH**: Tests target `tests/homepage.spec.ts` but Playwright config uses `testDir: "./e2e"` — file path is wrong.
- **HIGH**: CTA selector `a[href='/tours']` is brittle in next-intl app — localized routing may prefix URLs.
- **MEDIUM**: Tagline assertion hardcodes English text without stating it's default-locale-only.

**Suggestions:**
- Move tests to `e2e/homepage.spec.ts`
- Use resilient selectors (role/name, data-testid)
- Scope selectors to hero section specifically

---

## Claude Review (claude-sonnet-4-6)

### Plan 01: Artwork Asset Generation
**Risk: MEDIUM**

**Strengths:**
- Reuses `STYLE_SUFFIX` verbatim for style consistency
- PNG for motorbike (alpha transparency) vs WebP for everything else — correct format choice
- CLI flags for easy iteration

**Concerns:**
- **HIGH**: Gemini doesn't reliably produce specific aspect ratios. `sharp` resize with `fit: "cover"` will crop aggressively. Plan mentions coordinate re-tuning but doesn't budget time for iteration.
- **MEDIUM**: Worktree path confusion — running from main root writes to wrong location.
- **MEDIUM**: No visual quality verification checkpoint before proceeding to Plan 02.

**Suggestions:**
- Use `fit: "contain"` (not `"cover"`) for the Vietnam map
- Add visual review checkpoint between Plans 01 and 02
- Generate at larger size and downscale

### Plan 02: Hero Component + i18n
**Risk: LOW-MEDIUM**

**Strengths:**
- Exhaustive token replacement list
- Preserves all GSAP animation logic untouched
- Proper `Link` from `@/i18n/navigation`

**Concerns:**
- **HIGH**: SVG `<text>` CSS custom properties (`--font-plus-jakarta-sans`) have inconsistent support in older WebKit.
- **MEDIUM**: Vietnamese translations missing diacritics — reads as broken to native speakers.
- **MEDIUM**: ~45KB GSAP ships to client without code-splitting. `next/dynamic` with `ssr: false` could improve FCP.

**Suggestions:**
- Use proper Vietnamese diacritics
- Consider `next/dynamic` for GSAP component
- Add `cursor-default` to search stub

### Plan 03: Homepage Integration + E2E
**Risk: LOW**

**Strengths:**
- Explicit mobile bleed-through handling with `bg-background` wrapper
- Preserves all existing data fetching and JSON-LD
- Well-placed human verification checkpoint

**Concerns:**
- **MEDIUM**: Suspense fallback doesn't match desktop split layout — layout shift on hydration.
- **MEDIUM**: Removing old hero removes `next/image` with `priority` — LCP regression without `<link rel="preload">` for map WebP.
- **MEDIUM**: E2E selector `a[href='/tours']` could match wrong element.

**Suggestions:**
- Add `<link rel="preload">` for hero map image
- Scope E2E selectors to hero section
- Remove prototype pages in cleanup task

---

## Consensus Summary

### Agreed Strengths
- Good wave structure and dependency ordering (both reviewers)
- Script isolation — separate `generate-hero-assets.ts` (both)
- Prototype code is solid foundation — minimal transformation needed (both)
- Human verification checkpoint is well-placed (both)

### Agreed Concerns (HIGH priority — both reviewers flagged)

1. **`sharp` resize `fit: "cover"` will crop Vietnam map** — Use `fit: "contain"` instead. Both reviewers flagged this as the #1 artwork risk.

2. **Worktree path confusion in Plan 01** — Script execution path, `.env.local` resolution, and output paths conflict between worktree and main repo root.

3. **Vietnamese translations missing diacritics** — Both flagged as regression against existing quality. Must use proper diacritics.

4. **E2E test file path wrong** — Plan targets `tests/homepage.spec.ts` but Playwright config uses `testDir: "./e2e"`. Must be `e2e/homepage.spec.ts`.

5. **Brittle CTA selector** — `a[href='/tours']` doesn't account for next-intl locale prefixes. Use `data-testid` or role-based selectors.

6. **No artwork visual checkpoint** — Both recommend adding a visual review step after Plan 01 before Plan 02 proceeds.

### Divergent Views

| Area | Codex | Claude |
|------|-------|--------|
| Chinese JSON validity | **HIGH** — nested unescaped quotes | Not flagged |
| GSAP bundle size | Not flagged | **MEDIUM** — 45KB without code-splitting |
| LCP regression | Not flagged | **MEDIUM** — `next/image` priority removed |
| SVG font-family support | Not flagged | **HIGH** — older WebKit inconsistency |
| Plan 03 overall risk | MEDIUM-HIGH | LOW |
| Prototype cleanup | Not flagged | Noted as missing |
