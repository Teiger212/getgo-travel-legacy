---
phase: 22
reviewers: [codex]
reviewed_at: 2026-04-04
plans_reviewed: [22-01-PLAN.md, 22-02-PLAN.md]
---

# Cross-AI Plan Review — Phase 22

## Codex Review

### Plan 01 — Sanity Backend

**Summary:** Sound architecture. Flat schema for non-translated reviews is the right call. Main weakness is editorial controls and source verifiability.

**Strengths:**
- Separates external reviews from internal testimonials
- Tight scope: manual import, no APIs, no widgets
- Flat Sanity type matches non-translated nature
- Preserves existing testimonial system as fallback

**Concerns:**
- `MEDIUM` `platformUrl` is optional but attribution is a core trust requirement
- `MEDIUM` No editorial guardrails beyond `featured` — staff can paste invented/truncated content
- `MEDIUM` 4+ star schema validation doesn't enforce operational curation quality
- `LOW` Ordering by `order asc, reviewerName asc` can produce unstable presentation

**Suggestions:**
- Make `platformUrl` required
- Add field descriptions: "homepage only", "import exact text from source", "4+ rating only"
- Add editorial checklist in Studio field descriptions
- Clarify whether aggregates represent featured reviews only or all imported

**Risk: MEDIUM**

---

### Plan 02 — Frontend

**Summary:** Directionally correct but carries more risk. Aggregate score semantics and brand logo usage are the main concerns.

**Strengths:**
- Server-rendered, SEO-indexable
- Preserves existing section structure and animations
- Server-side aggregate computation
- Explicit null handling for zero reviews
- Minimal dependency footprint

**Concerns:**
- `HIGH` Aggregate scores from curated subset may imply full platform-wide reputation ("4.8 on Google" when only 5 selected reviews imported)
- `HIGH` Platform logos (TripAdvisor owl, Google G) have trademark/brand usage rules — not checked
- `MEDIUM` No handling for single-platform scenario (only TA reviews, no Google, or vice versa)
- `MEDIUM` Date parsing with `new Date()` can be brittle depending on Sanity date serialization
- `MEDIUM` Component props duplicate Sanity type instead of importing `SanityExternalReview`
- `LOW` No automated test coverage for new homepage behavior

**Suggestions:**
- Reframe aggregate copy to avoid implying platform-wide averages — label as "featured reviews" or use star badges without numeric averages
- Verify trademark usage for Google/TripAdvisor marks before shipping
- Define rendering rules for partial data (one platform only, missing URL, missing date)
- Add automated homepage test: section hidden when no reviews, per-card attribution visible
- Use shared `SanityExternalReview` type directly in props

**Risk: HIGH**

---

## Consensus Summary

### Key Concerns (Priority Order)

1. **HIGH — Misleading aggregate scores.** Showing "4.8 on Google" from 5 cherry-picked reviews implies full platform reputation. This undermines the trust goal.
2. **HIGH — Platform logo trademark compliance.** Using TripAdvisor owl and Google G without verifying brand usage guidelines is a launch risk.
3. **MEDIUM — Editorial controls.** No guardrails prevent staff from importing fabricated, truncated, or misleading reviews.
4. **MEDIUM — Partial data handling.** No defined behavior when only one platform has reviews, or when optional fields are missing.

### Recommendations Before Execution

1. **Decision needed:** Should aggregate scores be shown at all? Or just platform badges + star ratings per review? (Avoids the misleading average problem entirely)
2. **Decision needed:** Use official platform logos, or text attribution with neutral icons? (Avoids trademark risk)
3. **Make `platformUrl` required** in the schema
4. **Add automated test** for homepage review section rendering
