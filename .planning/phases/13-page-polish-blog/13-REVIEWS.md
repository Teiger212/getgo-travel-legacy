---
phase: 13
reviewers: [codex]
reviewed_at: 2026-04-02
plans_reviewed: [13-01-PLAN.md, 13-02-PLAN.md]
---

# Cross-AI Plan Review — Phase 13

## Codex Review

### Plan 13-01 Review

**Summary:** Plan 13-01 is generally well-scoped and aligned with the detail-page polish goals. It focuses on the right levers for an editorial reading experience: typography, header hierarchy, hero treatment, and reading-time/progress affordances. The main weaknesses are in implementation assumptions around data shape, scroll-progress behavior, and a few UX details that may not fully match the intent once integrated into the existing page.

**Strengths:**
- Breaks the work into coherent chunks: typography/query/type updates first, then page layout changes.
- Dependency ordering is sensible: `regions` lands before Plan 13-02 depends on it.
- Acceptance criteria are concrete and testable.
- Explicitly carries forward the locked decisions, especially no drop cap and hero-first header order.
- Includes both `tsc` and `build` verification on the page-level task.
- Keeps scope constrained to the detail page.

**Concerns:**
- `HIGH`: The reading progress bar is based on full document scroll height, not article content height. That means the indicator will include footer/related content/etc., which can make the progress feel wrong for "reading progress."
- `MEDIUM`: The `ReadingProgress` effect never initializes progress on mount. If the browser restores scroll position, the bar will show `0%` until the next scroll event.
- `MEDIUM`: The plan assumes `regions` can be projected directly as `string[] | null`. If Sanity stores richer objects or references, this type addition may be incorrect.
- `MEDIUM`: The hero "bleed" classes are specified independently in both PortableText images and the page hero. If the page container already has constrained padding/max-width rules, these negative margins may not produce the intended breakout consistently.
- `LOW`: `h3` being upgraded to the same `text-2xl` scale as `h2` may flatten hierarchy.
- `LOW`: The progress bar disappears entirely under reduced-motion rather than being rendered without animation.

**Suggestions:**
- Compute reading progress against the article container, not the whole document.
- Call the scroll update function once on mount so restored scroll state is reflected immediately.
- Verify the exact Sanity shape of `regions` before locking `string[] | null`.
- Check the existing article-width/container classes before finalizing negative-margin breakout values.

**Risk Assessment: MEDIUM**

---

### Plan 13-02 Review

**Summary:** Plan 13-02 targets the right outcomes for the second wave: contextual CTAs and a stronger featured-card hierarchy. The biggest issue is that it makes several routing and data assumptions that could break locale behavior or produce malformed links.

**Strengths:**
- Good dependency on Plan 13-01 for `regions`.
- CTA logic is easy to understand and maps clearly to the locked decisions.
- Replacing the generic CTA box with inline editorial text is directionally correct.
- Featured-card hero treatment is a strong visual hierarchy move.
- Verification includes both type-check and build.

**Concerns:**
- `HIGH`: The plan hardcodes links like `/blog/${post.slug}`, `/cruises`, `/tours`, and `/contact` without addressing locale-aware routing. In a `[locale]` app, this is a major regression risk unless the project uses a locale-aware `Link` wrapper.
- `HIGH`: `typedPost.regions.join(",")` is inserted directly into a query string with no encoding. Region names with spaces, punctuation, or non-Latin characters can produce broken URLs.
- `MEDIUM`: The plan assumes the tours page accepts a comma-joined `region` param. If the filter expects a different format, the CTA links will silently fail.
- `MEDIUM`: `relatedExperiences` is added to all locale files but is not used anywhere in the described implementation — dead translation key.
- `MEDIUM`: The featured-card rewrite may drop existing metadata (date, read time, author) from the featured post.
- `MEDIUM`: The featured-card branch uses `/blog/${post.slug}` directly — may bypass locale-aware path builder.
- `LOW`: The Vietnamese translations are ASCII transliterations rather than proper Vietnamese script.
- `LOW`: Adding `priority` to the featured image could increase LCP pressure.

**Suggestions:**
- Confirm the app uses locale-aware `Link` from `@/i18n/navigation` and require it in both CTA and blog-grid changes.
- Encode region params explicitly and verify the `/tours` filter format.
- Either use `relatedExperiences` in this plan or remove it.
- Preserve existing featured-card metadata unless explicitly removed by spec.
- Use proper native-language translations, especially for Vietnamese.

**Risk Assessment: HIGH**

---

## Consensus Summary

### Agreed Strengths
- Plans are well-structured with clear dependency ordering (wave 1 → wave 2)
- Acceptance criteria are concrete and testable
- Locked decisions (D-01 through D-27) are respected, especially D-15 (no drop cap)
- Scope is appropriately constrained to blog pages

### Agreed Concerns (Priority Order)
1. **HIGH — Locale-aware routing:** Plan 13-02 hardcodes paths without confirming locale-safe `Link` usage (project uses `@/i18n/navigation`)
2. **HIGH — Region URL encoding:** `regions.join(",")` has no encoding — region values are safe slugs (`halong`, `sapa`) but this should be verified
3. **HIGH — Reading progress scope:** Progress bar tracks document scroll, not article content — will include footer/CTA in measurement
4. **MEDIUM — Vietnamese translations:** ASCII transliterations instead of proper Vietnamese script
5. **MEDIUM — Dead translation key:** `relatedExperiences` added but never used
6. **MEDIUM — Featured card metadata loss:** Hero rewrite may drop date/author from featured post

### Divergent Views
N/A — single reviewer (Codex only)
