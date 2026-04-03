# Phase 16: Cross-Site Design Verification - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-03
**Phase:** 16-cross-site-design-verification
**Areas discussed:** Verification scope, Fix threshold, Audit methodology, Completion criteria

---

## Verification Scope

| Option | Description | Selected |
|--------|-------------|----------|
| All listings + 1 slug each | 10 pages: /, /cruises, /tours, /explore, /blog, /about, /contact + 1 cruise detail, 1 tour detail, 1 blog post | ✓ |
| Listings only | 7 pages: skip [slug] detail pages | |

**User's choice:** All listings + 1 slug each
**Notes:** Recommended approach — detail pages have the most design surface area and were polished independently.

---

## Fix Threshold

| Option | Description | Selected |
|--------|-------------|----------|
| Severity threshold | Fix visually jarring + brand-inconsistent issues. Log minor items as backlog. Surgical approach, 3-6 files max. | ✓ |
| Fix everything | Fix all inconsistencies regardless of severity. Higher regression risk. | |

**User's choice:** Severity threshold
**Notes:** Respects work done in phases 10-15. Minor pixel-level items logged as backlog seeds.

---

## Audit Methodology

| Option | Description | Selected |
|--------|-------------|----------|
| Impeccable + spot screenshots | Run /impeccable:audit, /critique, /normalize on code first. Then gstack mobile screenshots on 2-3 highest-risk pages. | ✓ |
| Impeccable skills only | Code-level audit only, no screenshots. | |
| Screenshots only | Visual-first via gstack/browse, no Impeccable skills. | |

**User's choice:** Impeccable + spot screenshots
**Notes:** Code-level audit for structured coverage, visual spot-check for rendering issues.

---

## Completion Criteria

| Option | Description | Selected |
|--------|-------------|----------|
| Fix-and-ship | Run audit, fix, commit. No formal scoring. | |
| Scored report + threshold | Define rubric, score each page, require threshold. | ✓ |

**User's choice:** Scored report + threshold

### Follow-up: Score Threshold

| Option | Description | Selected |
|--------|-------------|----------|
| 7+ across all dimensions | Good quality bar, allows minor imperfections | |
| 8+ across all dimensions | High bar, near-polished on every dimension | ✓ |
| 7+ average, no dimension below 5 | Balanced, allows some weak areas | |

**User's choice:** 8+ across all dimensions
**Notes:** High bar — all pages must score 8+ on every Impeccable audit dimension before design is considered locked.

---

## Claude's Discretion

- Slug selection for detail pages (based on content completeness)
- Audit order optimization
- Fix batching strategy
- Gstack screenshot viewport sizes

## Deferred Ideas

None
