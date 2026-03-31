---
phase: quick
plan: 260331-hm0
subsystem: i18n, contact-page
tags: [copy, metadata, seo, i18n, contact, sidebar]
dependency_graph:
  requires: []
  provides: [contact-page-warmer-copy, channel-icons-in-card, fixed-metadata-titles]
  affects: [all-pages-browser-tab, contact-page-sidebar]
tech_stack:
  added: []
  patterns: [next-intl-translations, server-component-channel-icons]
key_files:
  created: []
  modified:
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
    - src/app/[locale]/(site)/contact/page.tsx
decisions:
  - buildChannels() as separate function from buildContactInfo() — cleaner separation of concerns
  - MessageCircle icon for WhatsApp and Zalo (distinct from Phone)
  - labelKey typed as const to satisfy TypeScript for t() call
metrics:
  duration: "~15 minutes"
  completed: "2026-03-31"
  tasks: 2
  files: 6
---

# Quick Task 260331-hm0: Contact Page Design Polish — Warmer Copy & Sidebar Icons Summary

**One-liner:** Warmer contact copy across 5 locales, channel icons with text labels inside warm-sand sidebar card, and doubled "| GetGo Travel" metadata title bug fixed for all page types.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Update copy in all 5 locale files + fix doubled metadata titles | f816c74 | messages/{en,vi,zh,ko,ja}.json |
| 2 | Restructure sidebar — icons inside card with text labels | 3e7373f | src/app/[locale]/(site)/contact/page.tsx |

## What Was Built

### Task 1: Locale file updates
- Contact page h1 updated: "Talk to Our Team" → "Let's Plan Your Trip" (en)
- Form card title updated: "Send Us a Message" → "Tell Us About Your Trip" (en)
- Form description updated to conversational copy mentioning dates/group size/interests
- Submit button updated: "Send Message" → "Send to Our Team" (en)
- Sidebar chat prompt updated: "Prefer to chat live?" → "Want a faster reply?" (en)
- Added 4 new channel label keys to all 5 locales: `channelEmail`, `channelCall`, `channelWhatsApp`, `channelZalo`
- Fixed SEO bug: stripped " | GetGo Travel" suffix from `cruisesTitle`, `aboutTitle`, `blogTitle`, `toursTitle`, `contactTitle`, `exploreTitle` in all 5 locale files — these were doubling the site name in browser tabs via the layout template `"%s | GetGo Travel"`
- `homeTitle` intentionally left unchanged (uses full title, not template pattern)
- en.json, vi.json, zh.json were pre-updated by the user; ko.json and ja.json updated in this session

### Task 2: Contact page sidebar restructure
- Added `buildChannels()` function returning 4 channel objects with `icon`, `labelKey`, and `href`
- Channels: Email (mailto), Call (tel), WhatsApp (wa.me), Zalo (zalo.me)
- Channel icons row moved INSIDE the `<Card className="bg-warm-sand/50">` block
- Each channel renders as flex-col: circular icon button + `<span>` label below
- Icon container: `size-11 rounded-full bg-primary/10 text-primary` with hover state
- Label: `text-xs text-muted-foreground`
- Uses `t(ch.labelKey)` for translated labels
- Added `MessageCircle` import from lucide-react for WhatsApp and Zalo

## Deviations from Plan

None — plan executed exactly as written.

## Verification

- `pnpm exec tsc --noEmit` passes cleanly
- No doubled "GetGo Travel | GetGo Travel" in any locale file
- Contact page sidebar card now contains channel icons with visible text labels

## Known Stubs

None — all changes are wired and functional.

## Self-Check: PASSED

Files exist:
- messages/en.json: FOUND
- messages/vi.json: FOUND
- messages/zh.json: FOUND
- messages/ko.json: FOUND
- messages/ja.json: FOUND
- src/app/[locale]/(site)/contact/page.tsx: FOUND

Commits exist:
- f816c74 feat(quick-260331-hm0): update contact copy + fix doubled metadata titles across all 5 locales
- 3e7373f feat(quick-260331-hm0): restructure contact sidebar — channel icons inside warm-sand card with text labels
