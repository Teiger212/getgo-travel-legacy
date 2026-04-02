---
phase: 12
reviewers: [codex]
reviewed_at: 2026-04-02T00:00:00Z
plans_reviewed: [12-01-PLAN.md, 12-02-PLAN.md]
---

# Cross-AI Plan Review — Phase 12

## Codex Review (gpt-5.4)

### Plan 01: Map Interaction Polish

**Summary:** Appropriately scoped for a polish pass. Targets the right file, keeps changes local, avoids feature creep. Main risk is tooltip repositioning — `getBBox()` plus manual viewBox math is the only materially fragile part.

**Strengths:**
- Keeps scope tight and consistent with "polish only"
- Maps directly to decisions D-02, D-03, D-04
- Localizes work to map-detail-view.tsx (low blast radius)
- Uses CSS transitions only, matching D-01
- Avoids unnecessary carousel or sizing changes (D-05, D-06)
- Clean dependency boundary between interaction and layout work

**Concerns:**
- **HIGH**: `getBBox()` can be unreliable if province shape is transformed, clipped, or measured before layout is stable. No failure/zero-box handling defined.
- **HIGH**: SVG-to-container-relative % conversion via viewBox parsing may drift if rendered aspect ratio differs from viewBox assumptions. Can misplace tooltips on responsive breakpoints.
- **MEDIUM**: No edge handling — tooltip near container edges may overflow or clip offscreen.
- **MEDIUM**: Hover-only wording is desktop-first. No clarity on touch device behavior.
- **MEDIUM**: Inline positioning + transforms may cause jitter if tooltip content width varies between provinces.
- **LOW**: H3 weight change mixed into same task as sticky offset and scale makes QA less precise.

**Suggestions:**
- Prefer screen-space bounding rect relative to map container over manual viewBox parsing — more robust for responsive rendering
- Add explicit fallback: if coords can't be computed, fall back to current centered-top placement
- Clamp tooltip position within horizontal container bounds; flip vertical offset if insufficient room above
- Define mobile behavior: disable floating tooltip on touch or ensure tap/focus states produce stable positioning
- Keep tooltipCoords nullable and clear on mouse leave/focus loss
- Split QA criteria: tooltip tracks across breakpoints, no overflow, no layout shift from scale, sticky clears header at all viewports

**Risk Assessment:** MEDIUM

---

### Plan 02: Page Layout

**Summary:** Well-scoped and aligned with phase goals. Improves visual rhythm without altering product logic. Main gap: visually oriented but underspecified on spacing interactions, empty-state behavior, and breakpoint validation. QA step doing a lot of unstated work.

**Strengths:**
- Cleanly maps to D-07, D-08, D-09, D-10
- Preserves standalone /explore architecture
- Keeps Embla and card sizing untouched
- Conditional band rendering is a good safeguard
- Tours-vs-cruises grid distinction is simple and low-risk
- Human QA explicitly included

**Concerns:**
- **MEDIUM**: No layout definition for single-section cases — band may feel unbalanced if only one product type has content
- **MEDIUM**: No outer margin specification around tinted band — intended rhythm may not be achieved
- **MEDIUM**: Tours 2-col may look too sparse on large screens
- **LOW**: Inner sections may already have own surface styling that creates nested appearance
- **LOW**: QA criteria not explicit enough for consistent judgment

**Suggestions:**
- Define outer spacing rules around tinted band
- Specify single-section behavior
- Check for redundant inner backgrounds/borders
- Consider large-screen cap for tours grid container width
- Strengthen QA criteria for band grouping, visual distinction, mobile stacking, CTA separation

**Risk Assessment:** LOW to MEDIUM

---

### Cross-Plan Assessment

**Strengths:**
- Good separation between interaction and layout polish
- Strong adherence to product decisions
- No scope creep, minimal performance risk
- Correctly treats as UX refinement, not refactor

**Concerns:**
- **MEDIUM**: Dependency ordering implicit — layout QA depends on Plan 01 shipping first since tooltip behavior is part of visual review
- **MEDIUM**: QA steps too broad, may miss edge cases without spelled-out acceptance criteria
- **LOW**: No keyboard/focus accessibility regression check on interactive map regions
- **LOW**: No note on avoiding repeated expensive measurements during rapid hover

**Suggestions:**
- Execute Plan 01 before final visual QA of Plan 02
- Add viewport-based QA targets (mobile, tablet, desktop wide)
- Define tooltip fallback and clamp strategy before implementation
- Define spacing expectations above/below band for reproducible rhythm

**Overall Risk:** MEDIUM — phase is appropriately scoped and likely to succeed, but correctness depends on fragile tooltip implementation and human QA catching responsive/layout issues.

---

## Consensus Summary

### Agreed Strengths
- Plans are tightly scoped, well-aligned with product decisions, and avoid over-engineering
- Clean separation between interaction (Plan 01) and layout (Plan 02) concerns
- Low blast radius — each plan touches a single file

### Agreed Concerns
1. **Tooltip positioning fragility (HIGH)** — getBBox + viewBox math is the riskiest part; needs fallback behavior, edge clamping, and responsive validation
2. **Underspecified QA criteria (MEDIUM)** — visual QA checkpoint lacks concrete breakpoint targets and edge-case definitions
3. **Single-section layout behavior (MEDIUM)** — no specification for when only cruises or only tours exist

### Divergent Views
N/A — single reviewer (Codex only)
