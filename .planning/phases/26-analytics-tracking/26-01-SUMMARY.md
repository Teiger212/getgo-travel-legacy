---
phase: 26-analytics-tracking
plan: "01"
subsystem: analytics
tags: [analytics, ga4, seo, robots-txt, filter-tracking, explore-tracking, blog-tracking]
dependency_graph:
  requires: []
  provides: [filter_applied-event, explore-map-tracking, explore-region-tracking, blog-cta-tracking, robots-txt]
  affects: [src/lib/analytics/events.ts, src/components/explore/vietnam-map.tsx, src/components/explore/map-detail-view.tsx, src/components/blog/blog-editorial-cta.tsx, src/components/cruise/cruise-filters.tsx, src/components/tour/tour-filters.tsx, public/robots.txt]
tech_stack:
  added: []
  patterns: [inline-attribution-spread, tracked-callback-wrapper, client-component-conversion]
key_files:
  created:
    - public/robots.txt
  modified:
    - src/lib/analytics/events.ts
    - src/components/explore/vietnam-map.tsx
    - src/components/explore/map-detail-view.tsx
    - src/components/blog/blog-editorial-cta.tsx
    - src/components/cruise/cruise-filters.tsx
    - src/components/tour/tour-filters.tsx
decisions:
  - "Used trackLaunchEvent(cta_click) with cta_surface for explore and blog (same payload structure as existing tracked links)"
  - "Introduced new filter_applied event type for filter interactions (structurally different payload: filter_key, filter_value, filter_action)"
  - "Converted blog-editorial-cta.tsx from server to client component — required for onClick tracking; safe because parent blog post page remains a server component"
  - "Did not modify use-filter-state.ts hook — wrapped at component boundary instead"
metrics:
  duration: "~20 minutes"
  completed: "2026-04-13"
  tasks_completed: 2
  files_changed: 7
---

# Phase 26 Plan 01: Analytics Tracking Completion Summary

One-liner: GA4 filter/explore/blog tracking wired + robots.txt deployed, closing Day 1 analytics gaps before launch.

## What Was Built

### Task 1: Events library + robots.txt

**`src/lib/analytics/events.ts`**
- Extended `LaunchAnalyticsEvent` union with `| "filter_applied"`
- Added `FilterAppliedContext` interface with fields: `locale`, `pagePath`, `page`, `filterKey`, `filterValue`, `action` ("add" | "remove" | "set"), `attribution?`
- Added `trackFilterApplied()` exported function using internal `buildAttributionParams`

**`public/robots.txt`**
```
User-agent: *
Disallow: /studio
Disallow: /api/
Disallow: /_next/
Allow: /

Sitemap: https://www.lanternroute.com/sitemap.xml
```

### Task 2: Component tracking wiring

**`src/components/explore/vietnam-map.tsx`**
- Added `useLocale` import and `readAttributionState` / `trackLaunchEvent` imports
- `handleSelectSection` now fires `cta_click` with `cta_surface: "explore_map"` and `region_slug` before the router push

**`src/components/explore/map-detail-view.tsx`**
- Added `useLocale`, `usePathname`, `readAttributionState`, `trackLaunchEvent` imports
- `RegionCard` now has `trackRegionClick("tours" | "blog")` factory
- Both "See tours" and "See blog posts" Links fire `cta_click` with `cta_surface: "explore_region"` on click

**`src/components/blog/blog-editorial-cta.tsx`**
- Converted from server component to `"use client"`
- Added `useLocale`, `usePathname`, tracking imports
- Browse link fires `cta_click` with `cta_surface: "blog_cta"` on click

**`src/components/cruise/cruise-filters.tsx`**
- Added `useLocale`, `useCallback`, `usePathname`, `readAttributionState`, `trackFilterApplied` imports
- `trackedHandleMultiChange` wrapper fires `filter_applied` (action: add/remove) before delegating to hook
- `trackedSetSort` wrapper fires `filter_applied` (action: set, filterKey: sort) before delegating to hook
- `sections` useMemo and `onSortChange` updated to use tracked wrappers
- `use-filter-state.ts` hook unchanged

**`src/components/tour/tour-filters.tsx`**
- Same pattern as cruise-filters.tsx with `page: "tours"`

## GA4 Event Summary

| Surface | Event name | Key payload fields |
|---------|-----------|-------------------|
| Explore map section click | `cta_click` | `cta_surface=explore_map`, `region_slug` |
| Explore region card CTA | `cta_click` | `cta_surface=explore_region`, `region_slug`, `destination_type`, `destination_path` |
| Blog editorial CTA | `cta_click` | `cta_surface=blog_cta`, `destination_path`, `destination_type` |
| Cruise filter checkbox | `filter_applied` | `page=cruises`, `filter_key`, `filter_value`, `filter_action=add/remove` |
| Cruise sort change | `filter_applied` | `page=cruises`, `filter_key=sort`, `filter_action=set` |
| Tour filter checkbox | `filter_applied` | `page=tours`, `filter_key`, `filter_value`, `filter_action=add/remove` |
| Tour sort change | `filter_applied` | `page=tours`, `filter_key=sort`, `filter_action=set` |

All events include `locale`, `page_path`, and attribution fields (source/medium/campaign/referrer) when available in localStorage.

## Vercel Analytics

Already enabled in the Vercel dashboard as of 2026-04-13 (confirmed by user). The `<Analytics />` component is already wired in `src/app/[locale]/layout.tsx`. No action taken.

## Google Search Console Submission Steps (manual — user action required)

These steps cannot be automated — they require browser access to the GSC and DNS management interfaces:

1. **Add property:** Go to https://search.google.com/search-console → Add property → select "Domain" type → enter `lanternroute.com`

2. **Verify domain ownership via DNS TXT record:**
   - GSC will provide a TXT record value (e.g. `google-site-verification=xxxxx`)
   - In Vercel dashboard → Project → Settings → Domains → find the apex domain → add a TXT record with that value
   - If Vercel does not manage DNS for the apex (e.g. domain is registered elsewhere), add the TXT record via the domain registrar's DNS panel
   - Click "Verify" in GSC after DNS propagates (usually 5–30 minutes)

3. **Submit sitemap:** In GSC → Sitemaps → enter `https://www.lanternroute.com/sitemap.xml` → Submit
   - The sitemap is generated dynamically by `src/app/sitemap.ts` and is already referenced in `public/robots.txt`

4. **Confirm robots.txt is accessible:** After deploy, visit `https://www.lanternroute.com/robots.txt` to verify the file is served correctly.

## Commits

| Task | Hash | Description |
|------|------|-------------|
| Task 1 | 135135d | feat(26-01): extend events library with filter_applied + add robots.txt |
| Task 2 | 9a95e40 | feat(26-01): wire analytics tracking into explore, blog CTA, and filter components |

## Deviations from Plan

None — plan executed exactly as written. The 3 Biome warnings in `map-detail-view.tsx` (`noSvgWithoutTitle`, `noStaticElementInteractions` x2) are pre-existing and unrelated to this plan's changes.

## Known Stubs

None. All tracked events wire to real GA4 via the existing `window.gtag` call in `trackLaunchEvent`. No placeholder values.

## Threat Flags

None. No new network endpoints, auth paths, or schema changes introduced. `robots.txt` is a static crawler directive file with no security surface.

## Self-Check: PASSED
