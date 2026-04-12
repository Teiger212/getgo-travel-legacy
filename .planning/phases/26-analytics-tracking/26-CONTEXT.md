---
phase: 26-analytics-tracking
created: 2026-04-13
status: ready-for-planning
---

# Phase 26: Analytics & Tracking — Context

## Phase Goal

Verify, complete, and configure the analytics stack so Day 1 data is clean and actionable.
The infrastructure is largely built — this phase closes the gaps and ensures everything is
firing correctly before launch.

## Canonical refs

- `src/components/layout/analytics.tsx` — GoogleAnalytics GA4 script injection
- `src/components/layout/analytics-provider.tsx` — AnalyticsProvider page view + attribution hook
- `src/lib/analytics/events.ts` — full events library (all trackX functions)
- `src/lib/analytics/attribution.ts` — UTM first/last touch capture
- `src/app/sitemap.ts` — dynamic sitemap (exists, needs GSC submission)
- `src/app/[locale]/layout.tsx` — layout wiring (GA + Vercel Analytics + AnalyticsProvider)

## What already exists (do not rebuild)

- GA4 script injection via `GoogleAnalytics` component — wired in layout
- `@vercel/analytics` `<Analytics />` — wired in layout, NOT yet enabled in Vercel dashboard
- `AnalyticsProvider` — fires `landing_page_view` on every route change with attribution
- Events library: `landing_page_view`, `cta_click`, `contact_form_view/start/submit/success`, `qualified_lead`
- Attribution: UTM params + referrer captured as first/last touch, attached to all events
- Contact form: all 4 lifecycle events wired (`contact_form_view`, `start`, `submit`, `success`, `qualified_lead`)
- CTA clicks: wired in mobile-nav, sticky-cta, booking-stub, why-choose-section, contact-cta-button

## Decisions

### Conversion definition
**Decision:** `qualified_lead` is the single GA4 conversion event.

Only `qualified_lead` gets marked as a conversion in the GA4 admin. It fires after contact form
submits successfully AND delivery is confirmed — one conversion = one real inquiry. Clean.

Do NOT mark `contact_form_submit` or other interim events as conversions. They can remain as
funnel events for analysis but should not inflate conversion counts.

### Inquiry sidebar tracking
**Decision:** Deferred — depends on Phase 23 (booking flow) outcome.

The user is evaluating online checkout vs inquiry sidebar as the primary conversion mechanism.
Until Phase 23 decides this, do not wire the inquiry sidebar for analytics. If checkout is
chosen, the contact form sidebar may be deprecated entirely.

### robots.txt
**Decision:** Create `public/robots.txt` blocking internal routes.

Block: `/studio`, `/api/`, `/api/draft`, `/_next/` — these are not public content.
Allow: everything else. Point to sitemap.

```
User-agent: *
Disallow: /studio
Disallow: /api/
Disallow: /_next/
Allow: /

Sitemap: https://www.lanternroute.com/sitemap.xml
```

### Google Search Console
**Decision:** Not yet verified. Must be done as part of this phase.

Steps required (non-code, but must be documented in SUMMARY):
1. Add site to GSC (https://search.google.com/search-console)
2. Verify domain ownership (DNS TXT record via Vercel domain settings)
3. Submit sitemap URL: `https://www.lanternroute.com/sitemap.xml`

### Vercel Analytics
**Decision:** ✅ ALREADY DONE — Vercel Analytics enabled in dashboard (confirmed 2026-04-13).

Code is already wired (`<Analytics />` in layout). No code changes needed.

### Event coverage — full coverage for launch
**Decision:** Add tracking for explore page, blog CTAs, and filter usage.

The core funnel (contact form + CTA clicks) is already wired. Add:

1. **Explore page — region selection** — fire a `cta_click` (or new `explore_region_select`)
   event when a user clicks a region on the map. Payload: `region_slug`, `locale`.

2. **Blog CTA clicks** — the browse-cruises and browse-tours links at the bottom of blog
   posts should fire `cta_click` with `surface: "blog_cta"`.

3. **Filter usage** — when a user applies a filter on /cruises or /tours, fire a
   `cta_click` or new `filter_applied` event. Payload: `filter_key`, `filter_value`, `page`.

**Event naming:** Reuse `cta_click` with a distinctive `cta_surface` value where the
existing signature fits. Only introduce a new event name if the payload would be
structurally different.

## Deferred ideas

- **Inquiry sidebar tracking** — Blocked on Phase 23 checkout vs inquiry decision
- **Filter interaction heatmaps** — Nice post-launch; not blocking
- **Scroll depth tracking** — Post-launch; GA4 enhanced measurement covers basics
- **PayPal / online checkout** — Phase 23 scope. PayPal as interim while SG Pte Ltd is being
  set up (nominee director check pending). Once SG entity + Aspire bank account active,
  replace with Stripe. Do not pull into Phase 26.
- **SG entity registration** — Non-code. User to check if a Singapore-resident contact can
  serve as director (avoids ~SGD 1,500/yr nominee fee). Start Sleek/Rikvin process regardless.

## Phase scope boundary

This phase is about making existing analytics work correctly and completely.
It does NOT include:
- Building new tracking infrastructure (already exists)
- Implementing the booking/checkout flow (Phase 23)
- Email capture or CRM integration (Phase 27)
