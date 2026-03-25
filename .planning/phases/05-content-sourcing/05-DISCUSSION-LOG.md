# Phase 5: Content Sourcing - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-25
**Phase:** 05-content-sourcing
**Areas discussed:** Scraping strategy, Photo handling, Content matching, Locale strategy, Schema extensions, Content scope, Enrichment vs overwrite, Pipeline idempotency

---

## Scraping Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Standalone Playwright script | Fits scripts/*.ts pattern, no API cost, automated + versionable | |
| Firecrawl SDK | Cleaner output, handles JS-heavy sites, needs API key + credits | |
| Hybrid — Playwright first, Firecrawl fallback | Start with Playwright, switch to Firecrawl if needed | |

**User's choice:** Other — Firecrawl first for bulk extraction, then Playwright for validation sampling (10-20 random items). API key already in .env.local.
**Notes:** User flipped the recommended order — prefers Firecrawl as primary extractor with Playwright as quality validation layer.

---

## Photo Handling

| Option | Description | Selected |
|--------|-------------|----------|
| Full Sanity upload | All images to Sanity — LQIP, CDN, optimization | ✓ |
| Hybrid — hero/gallery to Sanity, skip thumbnails | Reduces storage for 500+ images | |

**User's choice:** Full Sanity upload
**Notes:** Only viable option given LQIP pattern dependency.

---

## Content Matching

| Option | Description | Selected |
|--------|-------------|----------|
| Human-review mapping | Script generates candidates, human approves before import | |
| Confidence-scored auto+flag | Auto-match high confidence, flag low for review | ✓ |
| You decide | Claude picks based on actual data shape | |

**User's choice:** Confidence-scored auto+flag
**Notes:** More automation than recommended option. User prefers scaling approach.

---

## Locale Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| English + Vietnamese AI-draft | AI-translate VI via Google AI SDK, zh/ko/ja get EN fallback | ✓ |
| English only, defer all translations | EN fallback handles all non-EN visitors | |
| AI-translate all 4 non-EN locales | Full coverage, higher API cost | |

**User's choice:** English + Vietnamese AI-draft
**Notes:** Aligns with Vietnam-focused business priority.

---

## Schema Extensions

| Option | Description | Selected |
|--------|-------------|----------|
| New 'destination' content type | Parent+child pattern for places-to-visit content | |
| Fold into existing tour schema | Add destination fields to tours | |
| Blog posts | Import as blog content for SEO | |

**User's choice:** Other — Corrected the source URL. indochinatodaytravel content is actually daily tours (WooCommerce product category), not destination guides. Maps directly to existing tour schema.
**Notes:** No schema extension needed. Original URL was misleading.

---

## Content Scope & Prioritization

| Option | Description | Selected |
|--------|-------------|----------|
| All content from all 3 sources | Scrape everything, review match candidates before import | ✓ |
| Enrichment first, new tours second | Priority order with two separate runs | |
| Selective — user specifies pages | Curated list of URLs | |

**User's choice:** All content from all 3 sources
**Notes:** No prioritization needed — do everything.

---

## Enrichment vs Overwrite Policy

| Option | Description | Selected |
|--------|-------------|----------|
| Fill gaps only | Only write into empty/missing fields | |
| Scraped data wins | Overwrite existing fields | |
| Field-level choice in mapping file | Per-field merge decisions in review file | ✓ |

**User's choice:** Field-level choice in mapping file
**Notes:** Maximum control — each field in mapping specifies fill/overwrite/skip.

---

## Pipeline Idempotency

| Option | Description | Selected |
|--------|-------------|----------|
| Deterministic IDs | Source URL/slug generates Sanity doc ID, upserts on re-run | ✓ |
| Check-before-write | Query Sanity by slug before writing | |
| One-shot with dry-run | Run once, no re-run safety | |

**User's choice:** Deterministic IDs
**Notes:** Safe to re-run without duplicates.

---

## Claude's Discretion

- Firecrawl configuration (crawl depth, rate limiting, output format)
- Confidence score threshold calibration
- Mapping file format (JSON vs CSV)
- Vietnamese AI translation prompt design
- Image download concurrency

## Deferred Ideas

None — discussion stayed within phase scope
