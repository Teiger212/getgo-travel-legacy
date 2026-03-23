---
status: diagnosed
phase: 02-repositioning-design-consistency-pass
source: [02-01-SUMMARY.md, 02-02-SUMMARY.md, 02-03-SUMMARY.md, 02-04-SUMMARY.md]
started: 2026-03-23T12:00:00Z
updated: 2026-03-23T12:30:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Homepage title and description show Vietnam framing
expected: Open the homepage. View page source or inspect the <title> tag. It should say "GetGo Travel | Vietnam Travel — Cruises, Tours & Experiences" (not "Ha Long Bay Cruises"). The meta description should mention "Vietnam".
result: pass

### 2. Header shows GT monogram logo with cross-fade
expected: On the homepage (transparent header), a white "GT" monogram image should be visible. Scroll down — the header becomes solid and the logo cross-fades to a dark emerald "GT" monogram. The transition should be smooth (300ms opacity).
result: pass

### 3. Mobile nav shows GT monogram logo
expected: On mobile (or narrow viewport), tap the hamburger menu. The mobile nav sheet should show a dark "GT" monogram image at the top, not text "GetGo Travel".
result: pass

### 4. Hero subheadline is short
expected: On the homepage, the subheadline under the hero H1 should be roughly "Cruises, tours and experiences across Vietnam — handpicked by locals." (~10 words, not the old 38-word version).
result: pass

### 5. "Talk to Us" header CTA
expected: The header navigation CTA button (desktop, top right) should say "Talk to Us" (not "Contact" or "Book Now").
result: issue
reported: "Header CTA still says Contact instead of Talk to Us"
severity: major

### 6. About page CTA button text differs from heading
expected: Visit /about. Scroll to the bottom CTA section. The heading should say something like "Ready to Start Your Vietnam Adventure?" and the button below it should say "Start Planning" (not the same text as the heading).
result: pass

### 7. Star ratings use golden-hour color
expected: On the cruises listing page or a cruise detail page, star ratings should appear in a warm amber/gold color (the golden-hour token), not a different shade.
result: pass

### 8. Card hover effect with subtle lift
expected: On the cruises or tours listing page, hover over a product card. It should lift slightly with a shadow appearing. The animation should be smooth (300ms).
result: pass

### 9. Button press feedback
expected: Click any button (e.g., "Contact" in the header, or a CTA button on the homepage). It should scale down slightly on press (active state) giving tactile feedback.
result: pass

### 10. Explore page uses proper Button components
expected: Visit /explore. The CTA links/buttons at the bottom should look like styled Button components (consistent with buttons elsewhere), not raw styled links.
result: pass

### 11. Footer social icons are large enough to tap
expected: Scroll to the footer. Social media icons should be visibly larger touch targets (44px/size-11), not small 36px icons.
result: pass

### 12. Tour filter sheet has apply button
expected: On mobile (narrow viewport), go to /tours and open the filter sheet. It should have an apply/close button at the bottom showing the count of matching tours.
result: issue
reported: "pass, but it should have a bit more vertical distance (padding/margin) from bottom"
severity: cosmetic

### 13. Vietnamese locale renders diacritics correctly
expected: Switch to Vietnamese locale (/vi/). Check that text renders in the same Plus Jakarta Sans font (not falling back to a different system font for diacritical characters like ắ, ề, ộ).
result: pass

### 14. CJK hero text has adequate line spacing
expected: Switch to Chinese (/zh/) or Korean (/ko/) locale. The hero H1 text should have comfortable line spacing — characters should not collide or feel cramped vertically.
result: pass

## Summary

total: 14
passed: 12
issues: 2
pending: 0
skipped: 0
blocked: 0

## Gaps

- truth: "Header CTA button should say 'Talk to Us' not 'Contact'"
  status: failed
  reason: "User reported: Header CTA still says Contact instead of Talk to Us"
  severity: major
  test: 5
  artifacts:
    - src/components/layout/header.tsx
  missing:
    - "Header component needs to use nav.talkToUs key instead of nav.contact for the CTA button"

- truth: "Tour filter apply button should have adequate bottom spacing"
  status: failed
  reason: "User reported: should have a bit more vertical distance (padding/margin) from bottom"
  severity: cosmetic
  test: 12
  artifacts:
    - src/components/tour/tour-grid.tsx
  missing:
    - "Apply button needs more bottom padding/margin in the sheet"
