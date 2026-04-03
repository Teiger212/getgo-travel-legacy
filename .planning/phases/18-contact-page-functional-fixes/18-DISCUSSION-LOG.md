# Phase 18: Contact Page Functional Fixes - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-03
**Phase:** 18-contact-page-functional-fixes
**Areas discussed:** Social links, Aggregate rating

---

## Social Links

### Q1: Does GetGo Travel have real social media accounts?

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, some/all are real | Tell me which platforms have real accounts | ✓ |
| No real accounts yet | None of the platforms have active accounts | |
| TripAdvisor only | Real TripAdvisor listing but no other accounts | |

**User's choice:** Yes, some/all are real
**Notes:** Real accounts provided — Facebook: `https://www.facebook.com/GetGoTravel/`, TripAdvisor: `https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html`, Google Maps: `https://share.google/QSfiv3wetvoGBC8DV`

### Q2: What should happen with Instagram and YouTube links?

| Option | Description | Selected |
|--------|-------------|----------|
| Remove them (Recommended) | Only show Facebook + TripAdvisor | |
| Hide but keep code | Conditionally hide, easy to re-enable | ✓ |
| Keep all four | Leave as placeholders | |

**User's choice:** Hide but keep code

### Q3: Should Google Maps appear as a footer social link?

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, add it | Show Google Maps icon, drives reviews/local SEO | |
| No, skip it | Already embedded on contact page | ✓ |

**User's choice:** No, skip it

---

## Aggregate Rating

### Q4: What should happen with hardcoded 5.0/500 rating?

| Option | Description | Selected |
|--------|-------------|----------|
| Remove entirely (Recommended) | Strip aggregateRating, no real data to back it | |
| Replace with real data | Pull actual rating from TripAdvisor/Google | ✓ |
| Lower to realistic numbers | Placeholder modest numbers | |

**User's choice:** Replace with real data

### Q5: How should we source the real rating data?

| Option | Description | Selected |
|--------|-------------|----------|
| Hardcode real numbers | Check now, hardcode actual values | |
| Sanity CMS field | Add rating fields to siteSettings, manual update | ✓ |
| Scrape at build time | Fetch live rating during build | |

**User's choice:** Sanity CMS field

---

## Claude's Discretion

- Fallback social links array cleanup
- Sanity schema field descriptions and validation
- SiteSettings fetch pattern reuse

## Deferred Ideas

None — discussion stayed within phase scope
