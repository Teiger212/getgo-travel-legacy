# Quick Task 260411-wy3: Replace Hero Search Bar Stub with Typeform-style Guided Selector — Context

**Gathered:** 2026-04-12
**Status:** Ready for planning

<domain>
## Task Boundary

Replace the disabled search stub in the homepage hero with a Typeform-style guided selector —
one question at a time, auto-advance on selection, animated transitions, routes to filtered
results. Also port DecisionShortcuts (3 shortcut cards below hero) from feat/decision-engine.
Replaces Phase 17 (LLM conversational search) as the hero decision-aid.

</domain>

<decisions>
## Implementation Decisions

### Entry point
- Always visible — first question renders directly in the hero on page load, no click required

### Hero layout
- Replace search stub in-place — selector occupies the same slot the disabled input used
- Map animation (HeroRouteAnimation) untouched
- Applies to both mobile (stacked) and desktop (map left / text+selector right) layouts

### Questions & sequence
- Step 1: How long is your trip? → 2–3 days / 4–7 days / 8+ days
- Step 2: What's your budget? → Value / Mid-range / Luxury
- Step 3: What's your travel style? → Relaxed / Adventure / Culture
- Same question config as the existing GuidedSelector on /explore

### Routing (unchanged from feat/decision-engine GuidedSelector)
- short (2–3 days) → /cruises
- medium / long → /tours
- budget → price filter param: budget=under100, mid=100to300, luxury=300plus
- style → ?style= URL param (carried for future filter wiring, not yet consumed)

### Auto-advance
- Selecting an answer immediately animates to the next question (no Next button)
- Back arrow lets users go back to the previous question
- After step 3: brief "Finding your trips…" moment, then router.push to result

### Animation
- Framer Motion AnimatePresence — slide + fade between steps
- Progress indicator: 1/3 → 2/3 → 3/3 (subtle, above the question)
- Claude's discretion on exact easing / duration

### Component architecture
- New component: `HeroGuidedSelector` (src/components/hero/hero-guided-selector.tsx)
- Reuses routing logic + question constants from feat/decision-engine GuidedSelector
- GuidedSelector on /explore stays as-is (3-column pill grid — different UX, different context)

### DecisionShortcuts
- Build and wire it below the hero (port from feat/decision-engine as-is)
- Treat as provisional — user may remove it after seeing it in context
- Keep in its own component so it can be dropped from page.tsx with one line

### i18n
- Port guidedSelector.* and decisionShortcuts.* keys from feat/decision-engine to all 5 locale files
- Add new keys for step progress label and back button if needed

### Claude's Discretion
- Exact visual design of answer option buttons within hero constraints
- Mobile layout details (full-width cards, touch target sizing)
- Whether to show a "Skip" option or just the back arrow

</decisions>

<specifics>
## Specific References

### From feat/decision-engine (port manually — do NOT cherry-pick)
- `src/components/conversion/GuidedSelector.tsx` — routing logic, question constants, i18n keys
- `src/components/conversion/DecisionShortcuts.tsx` — port as-is
- `messages/*.json` — `decisionShortcuts.*` and `guidedSelector.*` keys (all 5 locales)

### Search stub to replace in hero-section.tsx
- Mobile: `{/* Search stub */}` div with disabled input
- Desktop: same pattern in right panel, `mt-20 ml-4 max-w-lg` container

### Phase 17 in ROADMAP.md
- Superseded by this task — update to reflect hero decision-aid is now the guided selector

</specifics>

<canonical_refs>
## Canonical References

- `docs/PMF-GTM-STRATEGY.md` §2.5.1 — Decision engine framework and guided selector rationale
- `feat/decision-engine` branch — reference implementation (do not merge, use as read-only reference)

</canonical_refs>
