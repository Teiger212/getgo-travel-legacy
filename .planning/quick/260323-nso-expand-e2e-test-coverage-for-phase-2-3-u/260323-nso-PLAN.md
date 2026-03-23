---
phase: quick
plan: 1
type: execute
wave: 1
depends_on: []
files_modified:
  - e2e/contact-form.spec.ts
  - e2e/cruise-filters.spec.ts
  - e2e/tour-grid.spec.ts
  - e2e/image-gallery.spec.ts
  - e2e/smoke.spec.ts
autonomous: true
requirements: []
must_haves:
  truths:
    - "Contact form validation errors appear for empty/invalid fields without submitting"
    - "Cruise location, rating, and sort filters update URL params"
    - "Tour grid filters (region/duration/sort) update URL params"
    - "Image gallery lightbox opens, navigates forward/back, and closes"
    - "Privacy and terms pages load with correct content"
  artifacts:
    - path: "e2e/contact-form.spec.ts"
      provides: "Contact form validation + product context tests"
    - path: "e2e/cruise-filters.spec.ts"
      provides: "Location, rating, sort filter tests (extends existing duration coverage)"
    - path: "e2e/tour-grid.spec.ts"
      provides: "Tour filter interactions + load more visibility"
    - path: "e2e/image-gallery.spec.ts"
      provides: "Lightbox open/navigate/keyboard/close tests"
    - path: "e2e/smoke.spec.ts"
      provides: "Privacy + terms smoke tests added to existing file"
  key_links:
    - from: "e2e/cruise-filters.spec.ts"
      to: "src/components/cruise/cruise-filters.tsx"
      via: "SelectTrigger interaction + URL param assertions"
    - from: "e2e/contact-form.spec.ts"
      to: "src/components/contact-form.tsx"
      via: "Form field fill + validation error assertions"
---

<objective>
Add ~20 E2E tests across 4 new spec files and extend smoke.spec.ts to cover phase 2.3 UI changes: contact form validation, cruise filters (location/rating/sort), tour grid filters, image gallery lightbox, and privacy/terms pages.

Purpose: Expand E2E coverage from ~22 to ~42 tests, covering all interactive features added in phase 2.3.
Output: 4 new spec files + updated smoke.spec.ts, all passing with `pnpm exec playwright test`.
</objective>

<execution_context>
@.planning/quick/260323-nso-expand-e2e-test-coverage-for-phase-2-3-u/260323-nso-RESEARCH.md
</execution_context>

<context>
@e2e/smoke.spec.ts
@e2e/navigation.spec.ts

Existing test patterns to follow:
- Import: `import { expect, test } from "@playwright/test"`
- Error collection: pageErrors array in beforeEach/afterEach
- Selectors: `[data-slot='card']` for cards, `.hidden.md\\:flex` for desktop filter bar, `button[data-slot='select-trigger']` for shadcn selects, `page.getByRole("option", { name: /text/i })` for options
- URL assertions: `await expect(page).toHaveURL(/param=value/)` (auto-retries)
- Always `await expect(locator).toBeVisible()` before clicking (shadcn animation timing)

Key constraints from research:
- Do NOT submit contact form (requires Resend API key) -- test client-side validation only
- Cruise filter bar has 4 SelectTriggers in `.hidden.md\\:flex`: location(0), duration(1), rating(2), sort(3)
- Tour filter bar same pattern: region(0), duration(1), sort(2, after divider)
- Image gallery: main image `aria-label="View full gallery"`, lightbox has Previous/Next/Close buttons with aria-labels, counter "N / total"
- Privacy at `/privacy`, Terms at `/terms` -- simple static pages, no Sanity dependency
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create contact form, cruise filters, and tour grid spec files</name>
  <files>e2e/contact-form.spec.ts, e2e/cruise-filters.spec.ts, e2e/tour-grid.spec.ts</files>
  <action>
Create 3 new E2E spec files following existing patterns (error collection, import style, selector conventions).

**e2e/contact-form.spec.ts** (~5 tests in "Contact Form" describe block):
1. "shows validation errors on empty submission" -- goto /contact, click submit button (`button[type="submit"]`), assert `p.text-destructive` errors appear for name and email and message fields. Check for "Name is required" text.
2. "shows invalid email error" -- fill #name with "Test", fill #email with "not-an-email", fill #message with "This is a test message that is long enough", click submit, assert "Invalid email address" error appears.
3. "shows message length error" -- fill #name and #email validly, fill #message with "Too short", click submit, assert message length error appears.
4. "displays product context banner" -- goto /contact?product=TestCruise&type=cruise, assert text "TestCruise" is visible in the product banner area.
5. "all form fields are accessible" -- goto /contact, assert #name, #email, #phone, #message are all visible, assert labels "Full Name", "Email", "Phone" are present.

**e2e/cruise-filters.spec.ts** (~4 tests in "Cruise Filters - Extended" describe block):
1. "location filter updates URL" -- goto /cruises, wait for cards, click location SelectTrigger (index 0 in `.hidden.md\\:flex`), select "Ha Long Bay" option via getByRole("option"), assert URL contains `?location=halong`.
2. "rating filter updates URL" -- click rating SelectTrigger (index 2), select "4+ Stars" or similar option, assert URL contains `rating=4plus`.
3. "sort filter updates URL" -- click sort SelectTrigger (index 3), select price low-to-high option, assert URL contains `sort=price-asc`.
4. "clear filters resets URL" -- apply location filter first, then find and click the clear filters button (text matching /clear/i), assert URL no longer contains `location=`.

**e2e/tour-grid.spec.ts** (~4 tests in "Tour Grid Filters" describe block):
1. "tour page loads with cards" -- goto /tours, assert cards visible via `[data-slot='card']`.
2. "region filter updates URL" -- click first SelectTrigger in desktop filter bar, select a region option, assert URL contains `?region=`.
3. "duration filter updates URL" -- click second SelectTrigger, select a duration option, assert URL contains `duration=`.
4. "sort filter updates URL" -- click the sort SelectTrigger (last one in desktop bar), select price option, assert URL contains `sort=`.

All files must use the error collection pattern (pageErrors beforeEach/afterEach). All select interactions must await option visibility before clicking.
  </action>
  <verify>
    <automated>pnpm exec playwright test e2e/contact-form.spec.ts e2e/cruise-filters.spec.ts e2e/tour-grid.spec.ts</automated>
  </verify>
  <done>All 3 spec files created with ~13 tests total, all passing against dev server</done>
</task>

<task type="auto">
  <name>Task 2: Create image gallery spec and add privacy/terms to smoke tests</name>
  <files>e2e/image-gallery.spec.ts, e2e/smoke.spec.ts</files>
  <action>
**e2e/image-gallery.spec.ts** (~5 tests in "Image Gallery Lightbox" describe block with error collection):
1. "opens lightbox from main image" -- goto /cruises, click first cruise card link, wait for cruise detail page, click button with `aria-label="View full gallery"`, assert lightbox counter text matching /1\s*\/\s*\d+/ is visible.
2. "navigates to next image" -- open lightbox (same flow), click button with `aria-label="Next image"`, assert counter shows "2 /".
3. "navigates to previous image" -- go to next first, then click `aria-label="Previous image"`, assert counter shows "1 /".
4. "keyboard navigation works" -- open lightbox, press ArrowRight, assert counter updates. Press ArrowLeft, assert counter goes back.
5. "closes lightbox" -- open lightbox, click `aria-label="Close gallery"`, assert lightbox counter is no longer visible.

**e2e/smoke.spec.ts** -- add 2 tests to existing "Smoke Tests" describe block:
1. "privacy page loads" -- goto /privacy, assert main visible, assert h1 contains "Privacy Policy", assert title is truthy.
2. "terms page loads" -- goto /terms, assert main visible, assert h1 contains "Terms of Service", assert title is truthy.

For image gallery: the test needs to navigate to a cruise detail page first. Use the same pattern as the existing smoke test: goto /cruises, click first `a[href*='/cruises/']`, waitForURL. Then interact with gallery. If no images exist (unlikely), tests should handle gracefully.
  </action>
  <verify>
    <automated>pnpm exec playwright test e2e/image-gallery.spec.ts e2e/smoke.spec.ts</automated>
  </verify>
  <done>Image gallery spec with ~5 tests passing, smoke.spec.ts has privacy + terms tests passing, total suite ~42 tests</done>
</task>

</tasks>

<verification>
Run full E2E suite to confirm no regressions:
```bash
pnpm exec playwright test
```
All tests pass (existing + new). No flaky tests.
</verification>

<success_criteria>
- 4 new spec files created: contact-form, cruise-filters, tour-grid, image-gallery
- smoke.spec.ts extended with privacy + terms tests
- ~20 new tests added, all passing
- Full suite (~42 tests) passes with no regressions
- All tests follow existing patterns (error collection, selector conventions, import style)
</success_criteria>

<output>
After completion, update `.planning/quick/260323-nso-expand-e2e-test-coverage-for-phase-2-3-u/260323-nso-SUMMARY.md`
</output>
