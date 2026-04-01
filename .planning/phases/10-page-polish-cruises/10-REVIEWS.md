---
phase: 10
reviewers: [codex]
reviewed_at: 2026-04-01
plans_reviewed: [10-01-PLAN.md, 10-02-PLAN.md]
---

# Cross-AI Plan Review — Phase 10

## Codex Review

### Plan 10-01: Results Count + BookingStub Polish + Filter Spacing

**Summary:** Mostly well-scoped polish plan that stays inside phase constraints and avoids touching shared infrastructure. Maps directly to explicit decisions. Main weakness: Task 3 (filter polish) is underdefined — "verify parity" is not an implementation plan.

**Strengths:**
- Respects D-10 by avoiding changes to shared components
- Maps directly to explicit decisions: D-05, D-06, D-08
- Reuses existing i18n keys for count text
- Includes locale coverage for CTA and ARIA labels across all 5 locales
- Extends results count to both cruises and tours for consistency

**Concerns:**
- MEDIUM: Task 3 is underdefined. "Verify parity" is not an implementation plan — unclear what concrete changes are expected if cruise filters already diverge from tours
- MEDIUM: Adding count text to tour-grid.tsx may be outside cruise-only scope unless intentionally bundled as shared UX parity
- LOW: CTA "Request to Book" doesn't mention checking button width/wrapping behavior across all locales
- LOW: Changing label typography in BookingStub may affect layout density on smaller screens — no mobile regression checks mentioned

**Suggestions:**
- Reframe Task 3 into explicit code or no-code outcomes
- Add acceptance criteria for count matching rendered cards, updating after filter changes, working in both desktop/mobile
- Add mobile QA item for BookingStub after typography changes: no CTA wrap, no clipped controls, 44px tap targets preserved
- Check long CTA strings for the longest supported locales

**Risk: MEDIUM**

---

### Plan 10-02: Gallery Lightbox Polish

**Summary:** Clean, focused polish plan that fits the phase well and respects the no-redesign decision. Single-file scope keeps blast radius small. Main risks are interaction edge cases on mobile.

**Strengths:**
- Very well aligned to D-03 and D-04
- Single-file scope keeps blast radius small
- Preserves existing keyboard navigation
- Includes reduced-motion handling
- Uses modest animation duration (150ms)
- Limits touch handling to main image area only

**Concerns:**
- MEDIUM: No vertical gesture guard — horizontal swipe detection may trigger during normal page scrolling
- MEDIUM: `mode="wait"` can create perceptible blanking depending on image loading state
- LOW: Fixed 50px threshold not validated across screen sizes
- LOW: End-of-list behavior (wrap vs clamp) not specified — should match existing arrow behavior
- LOW: Image preloading/caching not addressed for cross-fade flicker prevention

**Suggestions:**
- Add gesture guards: ignore swipe if vertical delta exceeds horizontal delta; ignore multi-touch
- Define end-of-list behavior so swipe matches existing arrow navigation
- Verify main image container has stable dimensions during transitions
- Consider preloading adjacent images or confirm Next/Image caching handles it
- Add acceptance criteria for: one image per gesture, vertical scrolling doesn't navigate, thumbnails remain tappable

**Risk: LOW to MEDIUM**

---

### Cross-Plan Assessment

**Combined Risk: MEDIUM**

**Agreed Strengths (Codex emphasis):**
- Both plans stay disciplined about the no-redesign constraint
- Both avoid touching shared components (critical for D-10)
- Work is broken into atomic units with low overlap
- Targets conversion-adjacent polish rather than cosmetic-only

**Top Concerns:**
1. Neither plan includes explicit mobile QA coverage despite 60% mobile traffic
2. Task 3 in Plan 10-01 is too vague to estimate or verify — should be concrete implementation or removed
3. Gallery swipe lacks vertical gesture guard, risking accidental navigation during page scroll
4. Localization impact in Plan 10-01 (CTA text length) has no validation criteria

**Actionable Items for Replanning:**
- Make Task 3 concrete: either specify exact changes or mark as verify-only with explicit pass/fail criteria
- Add vertical delta check to swipe gesture handler (ignore swipe if `Math.abs(deltaY) > Math.abs(deltaX)`)
- Add end-of-list clamping specification for swipe to match arrow key behavior
- Add mobile QA items to both plans' verification sections

---

## Consensus Summary

With only one external reviewer (Codex), consensus is based on single-source analysis:

### Key Takeaways
1. Plans are directionally strong and well-scoped
2. Task 3 (filter polish) needs concrete implementation spec or removal
3. Gallery swipe needs gesture guards for vertical scroll conflict
4. Mobile validation is underspecified given 60% mobile traffic
5. Overall risk is MEDIUM — subtle UX regressions more likely than breakage
