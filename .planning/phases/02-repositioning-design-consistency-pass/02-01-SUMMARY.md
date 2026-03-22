---
phase: 02-repositioning-design-consistency-pass
plan: 01
subsystem: identity-copy-i18n
tags: [repositioning, i18n, copy, seo, structured-data]
dependency_graph:
  requires: []
  provides: [vietnam-framing, gallery-i18n-keys, about-cta-key]
  affects: [homepage, about-page, manifest, structured-data, all-locale-files]
tech_stack:
  added: []
  patterns: [next-intl-translation-keys, json-ld-structured-data]
key_files:
  created: []
  modified:
    - src/lib/structured-data.ts
    - src/lib/__tests__/structured-data.test.ts
    - src/app/manifest.ts
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
    - CLAUDE.md
    - docs/DESIGN.md
    - src/app/[locale]/(site)/about/page.tsx
decisions:
  - "zh.json tours.day stays as '第' prefix — adding '天' suffix requires component change (concatenation pattern in tours/[slug]/page.tsx)"
  - "nav.talkToUs added as new key (not renaming nav.contact) to preserve contact nav link"
metrics:
  duration_minutes: 35
  tasks_completed: 2
  files_changed: 11
  completed_date: "2026-03-22"
requirements: [REPO-01, REPO-02]
---

# Phase 02 Plan 01: Site Identity Repositioning Summary

Vietnam travel agency identity established across all site-level touchpoints — structured data, PWA manifest, 5 locale files, project documentation, and About page CTA fix.

## What Was Done

### Task 1: Structured Data Descriptions + Tests (already committed: 6a80f6f)

Both JSON-LD generator functions updated to Vietnam travel agency framing. Tests written first (TDD RED), then code updated (GREEN).

- `generateOrganizationJsonLd()` description: "Vietnam travel agency based in Hanoi. Curated Ha Long Bay cruises, guided tours, and travel experiences across Vietnam — personally vetted by a local team since 2023."
- `generateWebSiteJsonLd()` description: "Discover Vietnam with GetGo Travel — curated Ha Long Bay cruises, guided tours, and multi-destination experiences with transparent pricing and local expertise."
- Tests assert: `toContain("Vietnam")`, `not.toContain("Ha Long Bay cruise booking agency")`

### Task 2: Manifest, Locale Files, Project Docs — All P0/P1/Audit Fixes

**Manifest (src/app/manifest.ts):**
- name: "GetGo Travel - Vietnam Travel Agency"
- description: "Discover Vietnam with GetGo Travel — curated cruises, guided tours, and travel experiences..."

**en.json — all identity keys updated:**
- `nav.bookNow` removed, `nav.talkToUs` added ("Talk to Us")
- `home.heroSubheadlineFallback`: cut from 38 words to 10 — "Cruises, tours and experiences across Vietnam — handpicked by locals."
- `home.ctaTitle`: "Ready to Explore Vietnam?"
- `home.testimonialsDescription`: "...explored Vietnam with us."
- `common.viewDetails`: "Learn More" (was "View Details")
- `metadata.homeTitle`: "GetGo Travel | Vietnam Travel — Cruises, Tours & Experiences"
- `metadata.homeDescription`: Vietnam framing
- `metadata.aboutDescription`: "Meet the local team... Based in Hanoi... vet every cruise and tour... across Vietnam."
- `contact.pageDescription`: "Have a question about Vietnam travel?... based in Hanoi..."
- `contact.privacyNote`: "...travel specialists in Hanoi."
- `languageSwitcher.vi`: "Tiếng Việt" (was "Tieng Viet") — P0 diacritics fix
- `about.ctaButton`: "Start Planning" (new key, distinct from ctaTitle)
- `imageGallery.*`: 4 new keys added (viewAllPhotos, viewFullGallery, viewImage, goToImage)

**vi.json — all identity keys updated (Vietnam framing, same pattern as en.json)**

**zh.json:**
- `nav.bookNow` → `nav.talkToUs`: "联系我们"
- `home.heroSubheadlineFallback`: "游轮、旅行团和体验遍布越南——由当地人精心挑选。"
- `home.ctaTitle`: "准备好探索越南了吗？"
- `home.testimonialsDescription`: Vietnam framing
- `common.viewDetails`: "了解更多"
- `metadata.homeTitle`: "GetGo Travel | 越南旅行 — 游轮、旅游和体验"
- `metadata.homeDescription`: Vietnam framing
- `metadata.aboutDescription`: "...总部位于河内..."
- `contact.pageDescription`: "...位于河内的真实团队..."
- `contact.privacyNote`: "...在河内的旅行顾问..."
- `about.ctaButton`: "开始规划"
- `imageGallery.*`: 4 new keys added

**ko.json:**
- `nav.bookNow` → `nav.talkToUs`: "문의하기"
- `home.heroSubheadlineFallback`: "크루즈, 투어, 체험이 베트남 전역에..."
- `home.ctaTitle`: "베트남을 탐험할 준비가 되셨나요?"
- `common.viewDetails`: "자세히 보기"
- `common.allRightsReserved`: "모든 권리 보유." (was "All rights reserved.")
- `metadata.homeTitle`: "GetGo Travel | 베트남 여행 — 크루즈, 투어 & 체험"
- `metadata.aboutDescription`: "...하노이에 본사를 두고..."
- `contact.pageDescription`: "...하노이에 거주하는 실제 사람들..."
- `contact.privacyNote`: "...하노이 현지의 여행 전문가..."
- `languageSwitcher.vi`: "Tiếng Việt" (was "Tieng Viet") — P0 diacritics fix
- `about.ctaButton`: "계획 시작하기"
- `imageGallery.*`: 4 new keys added

**ja.json:**
- `nav.bookNow` → `nav.talkToUs`: "お問い合わせ"
- `home.heroSubheadlineFallback`: "ベトナム全土のクルーズ、ツアー、体験..."
- `home.ctaTitle`: "ベトナムを探検する準備はできましたか？"
- `common.viewDetails`: "詳しく見る"
- `common.allRightsReserved`: "全著作権所有。" (was "All rights reserved.")
- `metadata.homeTitle`: "GetGo Travel | ベトナム旅行 — クルーズ、ツアー＆体験"
- `metadata.aboutDescription`: "...ハノイを拠点に..."
- `contact.pageDescription`: "...ハノイを拠点とするリアルなスタッフ..."
- `contact.privacyNote`: "...ハノイの旅行スペシャリスト..."
- `languageSwitcher.vi`: "Tiếng Việt" (was "Tieng Viet") — P0 diacritics fix
- `about.ctaButton`: "計画を始める"
- `imageGallery.*`: 4 new keys added

**CLAUDE.md:** Line 3 updated from "Ha Long Bay cruise travel agency website." to "Vietnam travel agency website. Ha Long Bay cruises, guided tours, and curated travel experiences across Vietnam."

**docs/DESIGN.md:** Users section updated — "researching and booking Vietnam travel experiences — from Ha Long Bay cruises to guided tours and multi-destination packages." and "choose the right Vietnam travel experience"

**src/app/[locale]/(site)/about/page.tsx:** Button (line ~341) now uses `t("ctaButton")` instead of `t("ctaTitle")` — fixes audit #1 key duplication.

## Deviations from Plan

### Deferred: zh.json tours.day suffix fix

**Rule 4 (architectural):** The plan requested changing `zh.json` `tours.day` from `"第"` to `"第{number}天"` to add the "天" (day) suffix. However, the component `src/app/[locale]/(site)/tours/[slug]/page.tsx:227` uses the pattern `{t("day")} {day.dayNumber}` — string concatenation, not parameterized interpolation. Adding `"第{number}天"` would render as "第{number}天 1" (literal `{number}` text + the actual number), not "第1天".

The fix requires changing the component to use `t("day", {number: day.dayNumber})` and updating all 5 locale files to use the parameterized form. This is a component change that touches the tour detail page — tracked for Plan 02-02 or 02-03 scope.

**Current value kept as `"第"` (renders "第 1", "第 2", etc.)** — incomplete Chinese but functional. Not broken, just not ideal.

**Deferred to:** `.planning/phases/02-repositioning-design-consistency-pass/deferred-items.md`

## Known Stubs

None — all updated keys provide real translated content.

## Verification Results

- TypeScript: `pnpm exec tsc --noEmit` — exits 0, no type errors
- Structured data tests: All assertions pass (Vietnam framing verified in both JSON-LD generators)
- `grep "Ha Long Bay cruise booking agency" src/` — 0 results
- `grep "Vietnam" src/lib/structured-data.ts` — matches in both description strings
- `grep "Vietnam Travel Agency" src/app/manifest.ts` — 1 match
- `grep "Tieng Viet" messages/` — 0 results (all locales fixed)
- `grep "Mekong Delta" messages/en.json` in aboutDescription — 0 results
- `grep "viewAllPhotos" messages/en.json` — 1 match
- `grep "ctaButton" messages/en.json` — 1 match
- `grep "ctaButton" src/app/[locale]/(site)/about/page.tsx` — 1 match (Button uses ctaButton, not ctaTitle)

## Self-Check: PASSED

All required artifacts verified:
- `src/lib/structured-data.ts` — descriptions contain "Vietnam" ✓
- `src/app/manifest.ts` — "Vietnam Travel Agency" ✓
- `messages/en.json` — imageGallery keys, ctaButton, Vietnam identity ✓
- `messages/vi.json` — imageGallery keys, ctaButton, Vietnam identity ✓
- `messages/zh.json` — imageGallery keys, ctaButton, Vietnam identity ✓
- `messages/ko.json` — imageGallery keys, ctaButton, Vietnam identity, Korean allRightsReserved, Tiếng Việt ✓
- `messages/ja.json` — imageGallery keys, ctaButton, Vietnam identity, Japanese allRightsReserved, Tiếng Việt ✓
- `CLAUDE.md` — "Vietnam travel agency" ✓
- `docs/DESIGN.md` — "Vietnam travel experiences" ✓
- `about/page.tsx` Button — uses `t("ctaButton")` ✓
