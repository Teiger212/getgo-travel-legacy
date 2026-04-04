# Phase 16: Cross-Site Design Verification - Context

**Gathered:** 2026-04-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Final cross-site design coherence sweep after all per-page polish phases (9-15). Audit all pages for design consistency, catch drift in spacing/color/typography/motion/tone, fix issues above severity threshold, and produce a scored verification report. This is the last design-focused phase — after this, design is "locked."

</domain>

<decisions>
## Implementation Decisions

### Verification Scope
- **D-01:** Audit 10 pages: all 7 listing pages (/, /cruises, /tours, /explore, /blog, /about, /contact) plus 1 representative slug per content type (1 cruise detail, 1 tour detail, 1 blog post)
- **D-02:** Detail page slugs: pick whichever has the most complete content in Sanity (most images, longest description, most cabins/highlights)

### Fix Threshold
- **D-03:** Severity threshold — fix visually jarring and brand-inconsistent issues only (wrong color token, broken spacing rhythm, wrong font weight, inconsistent motion timing, tone mismatch)
- **D-04:** Minor pixel-level micro-inconsistencies that don't affect user perception → log as backlog seeds via `/gsd:plant-seed`, don't fix in this phase
- **D-05:** Target 3-6 files of surgical fixes per audit pass. Avoid mass refactors across many files to minimize regression risk on already-polished pages.

### Audit Methodology
- **D-06:** Run Impeccable skills first for structured code-level coverage: `/impeccable:audit` (multi-dimension scored report per page), `/impeccable:critique` (does site feel like one product?), `/impeccable:normalize` (design token consistency)
- **D-07:** After Impeccable pass, run gstack mobile screenshots on 2-3 highest-risk pages (homepage, contact, cruises listing) as visual spot-check for rendering issues the code audit might miss
- **D-08:** Verification checklist from ROADMAP.md applies: color tokens, section spacing rhythm, motion timing/easing, copy tone, mobile experience quality, anti-AI-slop patterns

### Completion Criteria
- **D-09:** Scored report with threshold gate — all 10 pages must score 8+ across ALL Impeccable audit dimensions (0-10 scale) to pass
- **D-10:** Pages scoring below 8 on any dimension get fixed and re-audited until they pass
- **D-11:** Final verification report saved as artifact — evidence that design is locked

### Claude's Discretion
- Which specific slug to pick for each content type (cruise, tour, blog) based on content completeness
- Order of page audits (can optimize for efficiency)
- Whether to batch fixes or fix-per-page
- Gstack screenshot viewport sizes for spot-check

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Design System
- `docs/DESIGN.md` — Brand personality, aesthetic direction, color palette, typography, motion principles, anti-AI-slop checklist
- `src/app/globals.css` — Tailwind CSS 4 theme tokens (OKLch color system, spacing, typography)

### Prior Polish Context
- `.planning/phases/10-page-polish-cruises/10-CONTEXT.md` — Cruise page decisions (two-weight typography rule, price-first filters)
- `.planning/phases/11-page-polish-tours/11-CONTEXT.md` — Tour page decisions (filter order alignment, 340px sidebar, font-semibold H1)
- `.planning/phases/12-page-polish-explore/12-CONTEXT.md` — Explore page decisions
- `.planning/phases/13-page-polish-blog/13-CONTEXT.md` — Blog page decisions
- `.planning/phases/15-page-polish-contact/15-CONTEXT.md` — Contact page decisions (flex-col gap pattern, no Card chrome on sidebar)

### Verification Checklist
- `.planning/ROADMAP.md` §Phase 16 — Impeccable workflow steps and verification checklist items

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `/impeccable:audit` skill — multi-dimension scored audit (accessibility, performance, theming, responsive, anti-patterns)
- `/impeccable:critique` skill — UX/design evaluation with actionable feedback
- `/impeccable:normalize` skill — design token consistency check
- `gstack`/`browse` skills — headless browser for visual spot-check screenshots

### Established Patterns
- Two-weight typography: 400 body / 600 semibold (established Phase 10, enforced Phase 11)
- Price-first filter ordering (cruises + tours aligned)
- `flex-col gap` spacing over `space-y` (established Phase 14-15)
- No Card chrome where unnecessary (Phase 15)
- Font-semibold for H1s across all pages

### Integration Points
- All 10 page files under `src/app/[locale]/(site)/`
- Shared components: `ListingPageLayout`, `ProductCard`, `SectionHeader`, `CtaSection`, `FadeIn`, `StaggerChildren`
- Theme tokens in `globals.css` — single source of truth for colors, spacing
- Animation components in `src/components/animations/` — FadeIn, StaggerChildren with useReducedMotion

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches. The Impeccable skill pipeline and ROADMAP.md verification checklist define the methodology.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 16-cross-site-design-verification*
*Context gathered: 2026-04-03*
