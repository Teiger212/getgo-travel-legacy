# Phase 22: Real Social Proof - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-04
**Phase:** 22-real-social-proof
**Areas discussed:** Review sources, Display strategy, Data pipeline, Content curation

---

## Review Sources

| Option | Description | Selected |
|--------|-------------|----------|
| Google Places API only | Self-serve, free tier, strong trust badge | |
| Google + TripAdvisor widget | Google for data, TA widget as supplementary | |
| Reviewshake ($29/mo) | REST API aggregates TA + Google, sync to Sanity | |
| Apify one-time seed | Scrape both platforms, seed Sanity, manual refresh | |
| Manual import into Sanity | Staff copies reviews with attribution | ✓ |

**User's choice:** Manual import into Sanity
**Notes:** User noted the potential JV partner agency already has many TripAdvisor reviews. Chose simplest approach — no automation, no paid tools, no scraping. Staff copies reviews manually.

---

## Display Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Combo: homepage aggregate + detail page reviews | Homepage curated + per-product on detail pages | |
| Homepage only | Upgrade existing testimonials section | ✓ |

**User's choice:** Homepage only
**Notes:** No product-page reviews in this phase.

---

## Data Pipeline

| Option | Description | Selected |
|--------|-------------|----------|
| Daily sync to Sanity (cron) | Automated fetch + write to Sanity | |
| Client-side widget | Zero backend, no SEO value | |
| Manual Sanity import | Staff enters reviews in CMS | ✓ |

**User's choice:** Manual Sanity import (consistent with review sources decision)
**Notes:** Initially discussed 72h cron job but settled on manual when choosing manual import for sources.

---

## Content Curation

| Option | Description | Selected |
|--------|-------------|----------|
| Manual curation (3-5 stars, agency responses) | Staff selects representative reviews | |
| Auto-filter 4+ stars | Only import 4+ star reviews | ✓ |

**User's choice:** Auto-filter 4+ stars
**Notes:** Since import is manual, "auto-filter" effectively means staff only imports reviews that are 4+ stars.

---

## Claude's Discretion

- Sanity schema design for external reviews
- TestimonialsSection refactor for platform badges
- Aggregate score display
- Platform logo implementation

## Deferred Ideas

- Per-product reviews on detail pages
- Automated review sync (Reviewshake)
- Instagram UGC
- Review response display
- TripAdvisor Content API
