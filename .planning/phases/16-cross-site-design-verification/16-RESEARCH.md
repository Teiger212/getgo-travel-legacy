# Phase 16: Cross-Site Design Verification - Research

**Researched:** 2026-04-03
**Domain:** Cross-page design consistency audit — design system tokens, spacing rhythm, motion timing, copy tone, i18n layout integrity
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Verification Scope**
- D-01: Audit 10 pages: all 7 listing pages (/, /cruises, /tours, /explore, /blog, /about, /contact) plus 1 representative slug per content type (1 cruise detail, 1 tour detail, 1 blog post)
- D-02: Detail page slugs: pick whichever has the most complete content in Sanity (most images, longest description, most cabins/highlights)

**Fix Threshold**
- D-03: Severity threshold — fix visually jarring and brand-inconsistent issues only (wrong color token, broken spacing rhythm, wrong font weight, inconsistent motion timing, tone mismatch)
- D-04: Minor pixel-level micro-inconsistencies that don't affect user perception → log as backlog seeds via `/gsd:plant-seed`, don't fix in this phase
- D-05: Target 3-6 files of surgical fixes per audit pass. Avoid mass refactors across many files to minimize regression risk on already-polished pages.

**Audit Methodology**
- D-06: Run Impeccable skills first for structured code-level coverage: `/impeccable:audit` (multi-dimension scored report per page), `/impeccable:critique` (does site feel like one product?), `/impeccable:normalize` (design token consistency)
- D-07: After Impeccable pass, run gstack mobile screenshots on 2-3 highest-risk pages (homepage, contact, cruises listing) as visual spot-check for rendering issues the code audit might miss
- D-08: Verification checklist from ROADMAP.md applies: color tokens, section spacing rhythm, motion timing/easing, copy tone, mobile experience quality, anti-AI-slop patterns

**Completion Criteria**
- D-09: Scored report with threshold gate — all 10 pages must score 8+ across ALL Impeccable audit dimensions (0-10 scale) to pass
- D-10: Pages scoring below 8 on any dimension get fixed and re-audited until they pass
- D-11: Final verification report saved as artifact — evidence that design is locked

### Claude's Discretion
- Which specific slug to pick for each content type (cruise, tour, blog) based on content completeness
- Order of page audits (can optimize for efficiency)
- Whether to batch fixes or fix-per-page
- Gstack screenshot viewport sizes for spot-check

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

---

## Summary

Phase 16 is a code-read + visual audit loop, not a build phase. The work is: run Impeccable skills (audit, critique, normalize) across all 10 pages, identify issues above the severity threshold (D-03), make surgical fixes (D-05: 3-6 files max per pass), re-audit until all pages score 8+ on all dimensions (D-09), then save a final verification report artifact (D-11).

The Impeccable skills are installed at `/Users/eyal/.claude/plugins/cache/impeccable/impeccable/1.3.0/source/skills/` and provide structured audit, critique, and normalize workflows. The `/impeccable:audit` skill checks five dimensions: Accessibility, Performance, Theming, Responsive, Anti-Patterns. The `/impeccable:critique` skill evaluates visual hierarchy, brand emotional resonance, IA, and AI-slop presence. The `/impeccable:normalize` skill surfaces design token drift vs. the design system.

Pre-audit code scanning has already identified several pre-existing issues: one `bg-neutral-50` on the About page (missed by Phase 9.5), `font-bold` vs. `font-semibold` inconsistencies between listing H1s and detail page H1s, raw hex colors in SVG-adjacent files (expected exceptions), and one `space-y-6` in contact page form context (which may be acceptable for form field stacking). These are candidates for the fix wave.

**Primary recommendation:** Execute three plans: (1) Impeccable audit pass across all 10 pages — produce scored report; (2) Fix wave — address all issues scoring below 8, bounded to D-05 constraint; (3) Re-audit + verification report artifact. Gstack mobile screenshots sit inside Plan 1 as a visual spot-check after the code audit.

---

## Standard Stack

No new packages. This phase uses only existing project tooling.

### Tools in Play

| Tool | Location | Purpose |
|------|----------|---------|
| `/impeccable:audit` | `~/.claude/plugins/cache/impeccable/impeccable/1.3.0/source/skills/audit/SKILL.md` | Multi-dimension scored audit per page |
| `/impeccable:critique` | `~/.claude/plugins/cache/impeccable/impeccable/1.3.0/source/skills/critique/SKILL.md` | Holistic UX/brand evaluation |
| `/impeccable:normalize` | `~/.claude/plugins/cache/impeccable/impeccable/1.3.0/source/skills/normalize/SKILL.md` | Design token consistency check |
| `gstack` | `~/.claude/skills/gstack/` | Headless browser screenshots — mobile/desktop visual verification |
| Playwright | `pnpm exec playwright test` | Regression guard — ensure fixes don't break smoke tests |
| Biome | `pnpm exec biome check --write` | Linting + formatting after any code fixes |

---

## Architecture Patterns

### Audit Scope: 10 Pages

| Page | URL | Type | Risk Level |
|------|-----|------|-----------|
| Homepage | `/` | Unique layout (hero + sections) | HIGH — most complex page |
| Cruises listing | `/cruises` | ListingPageLayout | MEDIUM |
| Tours listing | `/tours` | ListingPageLayout | MEDIUM |
| Explore | `/explore` | ListingPageLayout + interactive map | HIGH — SVG + map state |
| Blog listing | `/blog` | ListingPageLayout | LOW |
| About | `/about` | ContentPageLayout | MEDIUM — has known bg-neutral-50 survivor |
| Contact | `/contact` | ListingPageLayout | MEDIUM — Phase 15 just changed |
| Cruise detail | `/cruises/[slug]` | Custom detail layout | HIGH — complex sidebar + booking stub |
| Tour detail | `/tours/[slug]` | Custom detail layout | HIGH — matches cruise detail pattern |
| Blog detail | `/blog/[slug]` | Custom article layout | LOW |

### Design System Canonical References

All fixes must reconcile against these sources of truth:

- `src/app/globals.css` — OKLch color tokens: `emerald-bay`, `midnight-karst`, `golden-hour`, `jade-mist`, `warm-sand`, `parchment`
- `docs/DESIGN.md` — Brand personality, aesthetic direction, anti-AI-slop checklist, motion principles
- Phase 9.5 CONTEXT.md decisions D-01 through D-15 — spacing tiers, section background rules, CtaSection placement, H1 sizes

### Established Patterns (Enforced in Prior Phases)

These patterns were locked in prior phases. Phase 16 verifies they held:

| Pattern | Established In | What to Check |
|---------|---------------|---------------|
| Two-weight typography: 400 body / 600 semibold | Phase 10 | All H1s use `font-semibold`, not `font-bold` |
| Price-first filter order | Phase 10-11 | Cruise + tour filters both start with price |
| `flex-col gap` over `space-y` for layout stacking | Phase 14-15 | Page-level layout stacks use gap, not space-y (form fields may retain space-y — acceptable) |
| No Card chrome where unnecessary | Phase 15 | No `bg-warm-sand/30` or tint on sidebar cards |
| Section background semantics: white / warm-sand/30 (social proof) / neutral-900 (dark anchor) | Phase 9.5 D-04 | No bg-neutral-50, no adjacent tinted sections |
| All listing pages: clean white headers (no headerClassName warm-sand) | Phase 9.5 D-01 | None of the 4 listing pages use headerClassName |
| ContentPageLayout for About/Privacy/Terms | Phase 9.5 D-02 | All three use the shared layout |
| CtaSection placement: About/Explore/Blog listing/Blog detail only | Phase 9.5 D-08 | No CtaSection on Cruises, Tours, Contact |
| FadeIn ease: `[0.25, 0.1, 0.25, 1]` (smooth deceleration) | Phase 2 | All FadeIn calls use this easing |
| useReducedMotion on FadeIn + StaggerChildren | Phase 2 | Animation components respect prefers-reduced-motion |

---

## Pre-Audit Findings (Known Issues)

Code scanning before the formal audit has already found these issues. The Impeccable audit will confirm severity and may surface more.

### Issue 1: `bg-neutral-50` Survivor on About Page (HIGH severity)
**Location:** `src/app/[locale]/(site)/about/page.tsx` line 79
**Finding:** `<section className="bg-neutral-50 -mx-4 px-4 py-12 ...">` — this was flagged in Phase 9.5's VERIFICATION.md as "no bg-neutral-50 found in modified files" but a surviving instance exists. Phase 9.5 likely fixed the CtaSection and Values section but missed the trust stats section.
**Fix:** Remove `bg-neutral-50` from the class string. Per Phase 9.5 D-05, replace with nothing (stay white, bg-background is the default).
**Confidence:** HIGH — verified by direct file read.

### Issue 2: H1 Font Weight Inconsistency (MEDIUM severity)
**What's inconsistent:**
- `ListingPageLayout` h1: `font-bold` (line 34 of listing-page-layout.tsx)
- `ContentPageLayout` h1: `font-semibold` (line 30 of content-page-layout.tsx)
- Cruise detail page h1: `font-bold` (line 221 of cruises/[slug]/page.tsx)
- Tour detail page h1: `font-semibold` (line 191 of tours/[slug]/page.tsx)
- Blog detail page h1: `font-bold` (line 205 of blog/[slug]/page.tsx)

Phase 10/11 established font-semibold as the H1 standard. `ListingPageLayout`, cruise detail, and blog detail h1s still use `font-bold`. These need to align.
**Fix:** Change `font-bold` → `font-semibold` in `listing-page-layout.tsx` (affects all listing pages at once) and in each slug page that uses inline H1.
**Confidence:** HIGH — verified by direct file read.

### Issue 3: Raw Hex Colors — Expected Exceptions (LOW / acceptable)
**Location:** `src/components/explore/map-data.ts`, `map-detail-view.tsx`, `hero-route-animation.tsx`, `global-error.tsx`
**Finding:** Raw hex values exist in SVG/map/animation contexts where CSS tokens cannot be applied (SVG `fill=` attributes require hex/rgb, not CSS custom properties). `global-error.tsx` uses inline styles with raw hex — this page renders before CSS loads, so inline styles are architecturally correct.
**Decision from CONTEXT.md D-08:** "no raw hex outside hero/SVG" — these are within the SVG/hero exception. Per ROADMAP.md checklist: "Color tokens used consistently (no raw hex outside hero/SVG)."
**Action:** Document as passing — these are expected exceptions, not violations.
**Confidence:** HIGH — ROADMAP.md explicitly carves out the hero/SVG exception.

### Issue 4: `space-y-6` in Contact Page (LOW / probably acceptable)
**Location:** `src/app/[locale]/(site)/contact/page.tsx` line 85 — `<div className="space-y-6">`
**Context:** This is inside the form's field group layout. Phase 15 decision was `flex-col gap` pattern for page-level sidebar layout, not for all div stacking. Form field groups with `space-y` are acceptable per the decision's intent.
**Action:** Audit will confirm scope of the pattern rule. Likely passes.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Scored per-page audit report | Custom audit script | `/impeccable:audit` skill | Already covers 5 dimensions with severity ratings |
| Brand consistency check | Manual checklist pass | `/impeccable:critique` skill | 10-dimension UX evaluation with anti-slop detection |
| Token drift detection | Grep for class names | `/impeccable:normalize` skill | Finds pattern drift in full design system context |
| Visual layout verification | Code reading only | `gstack` screenshots at 375px + 1280px | Code can't catch rendering artifacts, overflow, or visual drift |
| Regression protection | None | `pnpm exec playwright test e2e/smoke.spec.ts` | Every fix wave needs a smoke run |

---

## Common Pitfalls

### Pitfall 1: Audit Scope Creep on SVG/Map Colors
**What goes wrong:** The audit flags every raw hex in map-data.ts, map-detail-view.tsx, and hero-route-animation.tsx as theming violations.
**Why it happens:** `/impeccable:audit` correctly identifies hard-coded colors. But SVG fill attributes cannot use CSS custom properties without JS injection.
**How to avoid:** Pre-annotate in the audit report that SVG/map fill= attributes and global-error.tsx inline styles are architectural exceptions per the ROADMAP.md checklist carve-out.

### Pitfall 2: Fix Wave Exceeding D-05 Constraint
**What goes wrong:** After the audit, 15 files need small changes. The instinct is to fix them all in one commit.
**Why it happens:** Many small issues across many files looks tractable.
**How to avoid:** Bound each fix task to 3-6 files. Batch by dimension (all font-weight fixes together, all spacing fixes together) rather than by page. Run smoke tests after each batch.

### Pitfall 3: Slug Selection Without Checking Sanity Content
**What goes wrong:** Picking a slug as the representative detail page without verifying it has complete content — the page then renders mostly empty (no cabins, no gallery, no highlights).
**Why it happens:** Slugs are available from `generateStaticParams` but completeness requires checking Sanity data.
**How to avoid:** Per D-02, pick whichever cruise/tour/blog slug has the most complete content. This requires a Sanity query or checking the admin panel, not just picking a random slug from the build output.

### Pitfall 4: Re-audit Not Closing the Loop
**What goes wrong:** After fixing issues, the phase ends without confirming the fixes brought scores above 8.
**Why it happens:** Fix confidence without re-running the audit.
**How to avoid:** D-10 is explicit — re-audit every page that scored below 8. The final VERIFICATION.md must show all 10 pages at 8+ on all dimensions.

### Pitfall 5: Gstack Screenshots Without Running Dev Server
**What goes wrong:** gstack navigates to localhost:3000 but the dev server isn't running, producing blank/error screenshots.
**How to avoid:** Confirm `pnpm dev` is running before the gstack step. The planner should include a dev server prerequisite check.

### Pitfall 6: Phase 15 Changes Not Fully Committed
**What goes wrong:** Contact page changes from Phase 15 (Task 2 checkpoint was pending visual QA) may not be merged. The Phase 16 audit needs to operate on the merged state.
**Why it matters:** STATE.md notes Task 2 of Phase 15 was "pending visual QA approval" as of 2026-04-03. If those changes aren't merged, the audit sees the pre-polish state.
**How to avoid:** Verify `git log` shows Phase 15 commits on the current branch before starting the audit. Check git status — feat/phase-15-contact-polish is the current branch.

---

## Code Examples

### Impeccable Audit Skill Invocation Pattern

The audit skill reads from the `frontend-design` reference first, then runs 5-dimension checks:

```
# Per-page audit workflow
1. Read: ~/.claude/plugins/cache/impeccable/impeccable/1.3.0/source/skills/frontend-design/SKILL.md
2. Read page source file(s) for the target page
3. Run /impeccable:audit for that page
4. Record dimension scores (Accessibility / Performance / Theming / Responsive / Anti-Patterns)
```

### Known Fix: About Page bg-neutral-50

```tsx
// Before (about/page.tsx line 79)
<section className="bg-neutral-50 -mx-4 px-4 py-12 sm:-mx-6 sm:px-6 sm:py-16 lg:-mx-8 lg:px-8">

// After (Compact tier per Phase 9.5 D-11 — functional/data section)
<section className="py-12 sm:py-16">
```

Note: The negative margins (`-mx-4 px-4`) were full-bleed styling tied to the `bg-neutral-50` visual intent. Removing the background also removes the need for the bleed. The inner content already has its own container.

### Known Fix: H1 Font Weight

```tsx
// listing-page-layout.tsx line 34 (affects all listing pages)
// Before:
<h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">

// After:
<h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">

// cruises/[slug]/page.tsx line 221
// Before:
<h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">

// After:
<h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">

// blog/[slug]/page.tsx line 205
// Before:
<h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">

// After:
<h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
```

### Verification Report Artifact Structure

The final report should record per-page scores:

```markdown
# Phase 16: Cross-Site Design Verification Report

| Page | Accessibility | Performance | Theming | Responsive | Anti-Patterns | Pass |
|------|-------------|-------------|---------|------------|---------------|------|
| /    | 9 | 8 | 9 | 9 | 9 | ✓ |
| /cruises | ... | ... | ... | ... | ... | ... |
[all 10 pages]

**All pages 8+ on all dimensions: YES/NO**
```

---

## Environment Availability

| Dependency | Required By | Available | Notes |
|------------|------------|-----------|-------|
| `/impeccable:audit` skill | Plans 1-3 | Yes | Installed at `~/.claude/plugins/cache/impeccable/impeccable/1.3.0/` |
| `/impeccable:critique` skill | Plan 1 | Yes | Same plugin package |
| `/impeccable:normalize` skill | Plan 1 | Yes | Same plugin package |
| `gstack` skill | Plan 1 (visual spot-check) | Yes | `~/.claude/skills/gstack/` |
| `pnpm dev` (localhost:3000) | gstack screenshots | Must be running | Not persistent — requires manual start |
| Playwright | Smoke regression | Yes | `pnpm exec playwright test` |
| Sanity CMS (live data) | Slug selection (D-02) | Unknown | Required to identify most-complete slug |

**Note on Sanity / slug selection:** If Sanity data is accessible (env vars configured in `.env.local`), the executor can query for the most-complete cruise, tour, and blog slug programmatically. If not, pick from the fallback data in the page source files or use known content from prior phase summaries.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Playwright v1.58.2 |
| Config file | `playwright.config.ts` |
| Quick run command | `pnpm exec playwright test e2e/smoke.spec.ts --project=chromium` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map

Phase 16 has no new v1 requirement IDs. All changes are design consistency fixes.

| Behavior | Test Type | Automated Command | File Exists? |
|----------|-----------|-------------------|-------------|
| All 10 pages still load after fixes | Smoke | `pnpm exec playwright test e2e/smoke.spec.ts --project=chromium` | Yes |
| No regressions on cruise filters | Smoke | `pnpm exec playwright test e2e/cruise-filters.spec.ts --project=chromium` | Yes |
| No regressions on tour grid | Smoke | `pnpm exec playwright test e2e/tour-grid.spec.ts --project=chromium` | Yes |
| No regressions on contact form | Smoke | `pnpm exec playwright test e2e/contact-form.spec.ts --project=chromium` | Yes |
| Design token consistency (8+ scores) | Manual/Impeccable | `/impeccable:audit` skill invocations | N/A |
| Mobile layout quality | Visual/gstack | gstack screenshots at 375px | N/A |

### Sampling Rate
- **Per fix commit:** `pnpm exec playwright test e2e/smoke.spec.ts --project=chromium`
- **Phase gate:** Full `pnpm exec playwright test` green before writing VERIFICATION.md

### Wave 0 Gaps
None — existing smoke tests cover all 10 affected pages.

---

## Open Questions

1. **Phase 15 merge status**
   - What we know: STATE.md notes Phase 15 Task 2 "pending visual QA approval" as of 2026-04-03. Current branch is `feat/phase-15-contact-polish`.
   - What's unclear: Have the Phase 15 changes been merged to the phase 16 branch?
   - Recommendation: Check git log at the start of execution. If Phase 15 changes are present on the branch, proceed. If not, the contact page audit may be pre-polish.

2. **Which slug pages have sufficient Sanity content**
   - What we know: Per D-02, pick the most content-complete slug. Fallback data exists in page files for dev.
   - Recommendation: At execution time, either query Sanity directly or use the known cruise slug `halong-bay-luxury-cruise` (referenced in STATE.md Phase 11 notes as pre-existing) for the cruise detail audit.

3. **Blog detail slug selection**
   - What we know: STATE.md notes a blog static-to-dynamic error (BLOG-01) when 0 blog posts exist. Phase 8 (blog infrastructure) is "Not Started" per STATE.md.
   - What's unclear: Are there any blog posts in Sanity to audit against?
   - Recommendation: If no blog posts exist, audit the blog listing page only; skip blog detail slug and note as "pending BLOG-01 fix." Adjust 10-page scope to 9 pages accordingly.

---

## Sources

### Primary (HIGH confidence)
- Direct file reads: `src/app/globals.css`, `about/page.tsx`, `listing-page-layout.tsx`, `content-page-layout.tsx`, `cruises/[slug]/page.tsx`, `tours/[slug]/page.tsx`, `blog/[slug]/page.tsx`, `contact/page.tsx`
- `.planning/phases/09.5-cross-page-design-consistency/09.5-RESEARCH.md` — Phase 9.5 normalization decisions
- `.planning/phases/09.5-cross-page-design-consistency/09.5-VERIFICATION.md` — Phase 9.5 verified state
- `.planning/phases/16-cross-site-design-verification/16-CONTEXT.md` — locked decisions D-01 through D-11
- `/Users/eyal/.claude/plugins/cache/impeccable/impeccable/1.3.0/source/skills/audit/SKILL.md` — audit skill interface
- `/Users/eyal/.claude/plugins/cache/impeccable/impeccable/1.3.0/source/skills/critique/SKILL.md` — critique skill interface
- `/Users/eyal/.claude/plugins/cache/impeccable/impeccable/1.3.0/source/skills/normalize/SKILL.md` — normalize skill interface
- `docs/DESIGN.md` — anti-AI-slop checklist, motion principles, brand personality
- `.planning/ROADMAP.md` Phase 16 section — verification checklist

### Secondary (MEDIUM confidence)
- `STATE.md` session notes — prior phase outcomes and decisions
- `.planning/config.json` — nyquist_validation: true confirmed

---

## Metadata

**Confidence breakdown:**
- Pre-audit findings (bg-neutral-50, font-weight): HIGH — verified by direct file read
- Impeccable skill interfaces: HIGH — read from installed plugin source
- SVG hex exception ruling: HIGH — explicit carve-out in ROADMAP.md checklist
- Blog detail page availability: LOW — depends on Sanity data state (Phase 8 not started)

**Research date:** 2026-04-03
**Valid until:** 2026-05-03 (stable — no external dependencies; only invalidated by further code changes to the audited pages)
