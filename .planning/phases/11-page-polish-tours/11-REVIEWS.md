---
phase: 11
reviewers: [codex]
reviewed_at: 2026-04-01T13:45:00Z
plans_reviewed: [11-01-PLAN.md, 11-02-PLAN.md]
---

# Cross-AI Plan Review — Phase 11

## Codex Review (GPT-5.4)

### Plan 11-01 Review

#### Summary
This is a mostly solid, low-complexity plan that matches the stated decisions and research. The component move is appropriately conservative, and wiring the generic gallery into tour detail is the right scope for Wave 1. The main weakness is ambiguity around the fallback condition and gallery image construction, which could cause subtle regressions if the page always renders the gallery when `mainImage` exists, undermining D-03's intent.

#### Strengths
- Keeps scope tight and aligned with D-01, D-02, and D-03.
- Correctly treats the shared `ImageGallery` move as a no-logic-change extraction.
- Reuses existing query data and i18n labels instead of adding unnecessary schema/query work.
- Preserves the `hero-sentinel` anchor, which reduces layout/scroll regression risk.
- Explicitly updates cruise imports, which avoids leaving broken references after the move.
- Verification includes both type/lint checks and path checks, which is appropriate for a refactor-plus-integration wave.

#### Concerns
- **MEDIUM:** The fallback rule is underspecified. If `galleryImages` is built from `mainImage + gallery`, then the gallery will always render whenever `mainImage` exists, which may conflict with D-03 if the intended fallback is "use single hero when there are no gallery images beyond mainImage."
- **MEDIUM:** "Matching cruise pattern" may import cruise-specific assumptions into tours without stating them. If cruise logic deduplicates, filters nulls, or expects ordering guarantees, that should be explicit.
- **LOW:** Deleting `src/components/cruise/image-gallery.tsx` is fine, but the plan does not mention checking for any non-cruise imports that may still reference the old path.
- **LOW:** Verification via `grep for conditional rendering` is weak; it confirms code shape, not behavior.
- **LOW:** No explicit mention of preserving localized alt text behavior or fallback alt handling, though this is probably already handled by the existing component.

#### Suggestions
- Define the rendering rule explicitly: render `ImageGallery` only when `tour.gallery?.length > 0`; render single-image hero when there is only `mainImage` and no gallery entries.
- Specify gallery array construction rules: prepend `mainImage` as first item, filter null/undefined images, avoid duplicate main image if it also appears in `gallery`.
- Add a repo-wide search for `image-gallery` imports, not just cruise and tour pages.
- Strengthen verification with one behavioral check: one tour with gallery renders gallery, one tour without gallery renders legacy hero.
- Call out that labels come from `common` namespace and should remain unchanged after the move.

#### Risk Assessment
**MEDIUM.** The implementation itself is simple, but the fallback semantics are ambiguous enough to create a visible UX regression on tours that only have `mainImage`. If that condition is clarified, risk drops to low.

---

### Plan 11-02 Review

#### Summary
This plan is appropriately scoped and directly addresses the documented polish gaps: filter order, detail-page grid normalization, and typography. It is simple and likely effective, but it is narrowly mechanical. That keeps risk low, though it also means it only partially addresses the phase rationale around stronger tour-card differentiation and detail-page polish unless those are intentionally deferred or handled elsewhere under D-04/D-09.

#### Strengths
- Very clear dependency on 11-01, which keeps the rollout orderly.
- Reordering the filter sections is minimal and directly matches D-07 and D-08.
- Grid changes align with the Phase 10 standard and should improve desktop balance without touching shared layout components.
- H1 weight normalization is directly supported by research and keeps typography consistent.
- Avoids scope creep into shared components, respecting D-10.
- File list is minimal and plausible for the stated work.

#### Concerns
- **MEDIUM:** The plan does not address whether changing the detail grid to `lg:grid-cols-[1fr_340px]` has any side effects on sticky sidebar behavior, overflow, or long localized content in narrower desktop widths.
- **MEDIUM:** The phase rationale mentions stronger visual differentiation in the tours grid, but this plan only changes filter order in `tour-grid.tsx`; it does not visibly address card differentiation unless that work is intentionally omitted.
- **LOW:** The "depends on 11-01" link is weak for Task 1. Filter reorder appears independent and could ship separately if needed.
- **LOW:** `grep for new grid classes` and a custom node script are implementation-shape checks, not UX validation.
- **LOW:** No explicit mention of checking five locales, which matters for H1 wrapping and sidebar width under translated content.

#### Suggestions
- Split dependency handling more precisely: filter reorder can be independent, detail-page normalization may depend on 11-01 if both touch the same page file.
- Add one responsive verification step for the detail page: mobile layout unchanged, desktop sidebar width remains stable, long H1s in non-English locales do not create awkward wrapping.
- State whether "card differentiation" is out of scope for this wave or add a small task if it is meant to be covered here.
- Verify that removing `lg:col-span-2` does not affect any descendant width assumptions in the main content sections.

#### Risk Assessment
**LOW to MEDIUM.** The planned code changes are small and unlikely to break core behavior, but there is some delivery risk because the plan only partially covers the broader phase rationale, especially around tour grid differentiation and localized layout behavior.

---

### Cross-Plan Assessment

#### Strengths
- Strong adherence to explicit product decisions.
- Good avoidance of schema/query/shared-layout churn.
- Sensible wave structure for reducing merge risk on the tour detail page.
- Research findings are being translated into concrete edits rather than broad exploration.

#### Concerns
- **MEDIUM:** The combined plans may not fully satisfy the phase rationale around "stronger visual differentiation" for tours unless additional work is planned elsewhere.
- **MEDIUM:** Locale-specific layout validation is missing across both plans despite 5-locale requirements.
- **MEDIUM:** Verification is biased toward static code checks rather than rendered behavior.
- **LOW:** Dependency declaration could be more granular to keep unrelated changes decoupled.

#### Suggestions
- Add an explicit phase coverage note stating what is covered now vs. deferred.
- Clarify D-03 in the implementation plan with an exact render condition.
- Include manual QA checkpoints for all 5 locales, mobile and desktop, tour with/without gallery, long title/price/sidebar content.
- If card differentiation is required in this phase, create a separate Wave 3 rather than expanding 11-02 informally.

#### Overall Risk Assessment
**MEDIUM.** The plans are disciplined and likely implementable without major technical risk, but there is moderate product/UX risk from ambiguous gallery fallback behavior and possible under-coverage of the stated polish goals.

---

## Consensus Summary

### Agreed Strengths
- Plans are tightly scoped, well-sequenced, and respect all explicit constraints (D-01 through D-10)
- Reuses existing infrastructure (generic component, existing queries, existing i18n keys) — zero new dependencies
- Wave structure is sensible for avoiding merge conflicts on the shared tour detail page file

### Agreed Concerns
1. **Gallery fallback semantics (MEDIUM):** The condition for rendering gallery vs. single hero is ambiguous — `galleryImages` always has at least mainImage, so the fallback branch may never trigger. D-03 intent is "single hero when no gallery images exist" — the render condition should check `tour.gallery?.length > 0`, not `galleryImages.length > 0`.
2. **Card differentiation coverage gap (MEDIUM):** Phase rationale mentions "stronger visual differentiation" for tours, but D-09 (discretion) was audited and deferred. This is intentional but should be explicitly documented.
3. **Locale-specific layout validation (MEDIUM):** Neither plan includes verification for CJK locales or long translated strings in the new 340px sidebar or H1.

### Divergent Views
None — single reviewer. All concerns are internally consistent.
