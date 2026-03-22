---
phase: quick-260322-whq
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - playwright.config.ts
  - e2e/smoke.spec.ts
  - e2e/navigation.spec.ts
  - e2e/seo.spec.ts
autonomous: true
requirements: []

must_haves:
  truths:
    - "All 10 pages load without errors (homepage, cruises, cruises/[slug], tours, tours/[slug], blog, blog/[slug], explore, about, contact)"
    - "Language switcher navigates to correct locale-prefixed URLs"
    - "Mobile nav hamburger opens and closes the drawer"
    - "Cruise filters change the visible grid content"
    - "Explore map region click transitions to detail view"
    - "Key SEO metadata (title, og:image, hreflang) is present on pages"
  artifacts:
    - path: "playwright.config.ts"
      provides: "Playwright project configuration"
      contains: "baseURL"
    - path: "e2e/smoke.spec.ts"
      provides: "Smoke tests for all pages"
      min_lines: 50
    - path: "e2e/navigation.spec.ts"
      provides: "Interactive flow tests (language switch, mobile nav, cruise filters, explore map)"
      min_lines: 60
    - path: "e2e/seo.spec.ts"
      provides: "SEO metadata and structured data tests"
      min_lines: 40
  key_links:
    - from: "playwright.config.ts"
      to: "e2e/*.spec.ts"
      via: "testDir config"
      pattern: "testDir.*e2e"
    - from: "e2e/navigation.spec.ts"
      to: "src/components/layout/mobile-nav.tsx"
      via: "aria-label selectors"
      pattern: "aria-label.*menu"
    - from: "e2e/navigation.spec.ts"
      to: "src/components/cruise/cruise-filters.tsx"
      via: "Select component interaction"
      pattern: "SelectTrigger"
---

<objective>
Create Playwright E2E baseline tests covering smoke tests for all pages, core interactive flows (language switching, mobile nav, cruise filters, explore map), and SEO metadata verification.

Purpose: Establish a regression safety net before upcoming redesign and feature phases ship changes. These tests define what IS true now and what MUST remain true.
Output: playwright.config.ts + 3 test files in e2e/ (~15-20 tests total)
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@docs/DESIGN.md
@.planning/quick/260322-whq-establish-playwright-e2e-baseline-tests-/260322-whq-CONTEXT.md
@src/components/layout/header.tsx
@src/components/layout/mobile-nav.tsx
@src/components/cruise/cruise-filters.tsx
@src/components/explore/vietnam-map.tsx
@src/components/layout/language-switcher.tsx
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create Playwright config + smoke tests for all pages</name>
  <files>playwright.config.ts, e2e/smoke.spec.ts</files>
  <action>
**playwright.config.ts:**
Create config with:
- `testDir: './e2e'`
- `baseURL: 'http://localhost:3000'`
- `fullyParallel: true`
- `retries: process.env.CI ? 2 : 0`
- `use: { trace: 'on-first-retry' }`
- Single Chromium project (Desktop Chrome). No multi-browser — keep fast.
- `webServer` block: `command: 'npm run dev'`, `port: 3000`, `reuseExistingServer: !process.env.CI`, `timeout: 120_000`
- `timeout: 30_000` per test

**e2e/smoke.spec.ts:**
Create smoke tests that verify every page loads without errors. Use `test.describe('Smoke Tests', ...)`.

For each of these 10 routes, create a test:
1. `/` (homepage)
2. `/cruises` (cruise listing)
3. `/tours` (tour listing)
4. `/blog` (blog listing)
5. `/explore` (interactive map)
6. `/about` (about page)
7. `/contact` (contact page)

For dynamic routes, navigate from listing to first item:
8. `/cruises/[slug]` — go to /cruises, click first cruise card link, verify detail page loads
9. `/tours/[slug]` — go to /tours, click first tour card link, verify detail page loads
10. `/blog/[slug]` — go to /blog, click first blog post link, verify detail page loads

Each smoke test should:
- Navigate to the URL
- Wait for `networkidle` or a key element
- Assert `page.title()` is not empty
- Assert no uncaught JS errors (collect via `page.on('pageerror')` in a `beforeEach`)
- Assert key landmark exists: `main` or `h1` is visible

Use a shared `beforeEach` that sets up a `pageerror` listener pushing to an array, and `afterEach` that asserts the array is empty.
  </action>
  <verify>
    <automated>npx playwright test e2e/smoke.spec.ts --reporter=list 2>&1 | tail -20</automated>
  </verify>
  <done>All 10 smoke tests pass — every page loads, has a title, shows key content, no JS errors</done>
</task>

<task type="auto">
  <name>Task 2: Core interactive flow tests (language switch, mobile nav, cruise filters, explore map)</name>
  <files>e2e/navigation.spec.ts</files>
  <action>
Create `e2e/navigation.spec.ts` with 4 test groups:

**1. Language Switching** (`test.describe('Language Switching', ...)`):
- Test: navigate to `/`, find the language switcher dropdown button, click it, select Vietnamese (`vi`), assert URL changes to `/vi`, assert the page loads with Vietnamese content (check `html[lang="vi"]` attribute). Navigate back by selecting English.
- Test: verify locale prefix works — navigate directly to `/zh/cruises`, assert page loads, assert `html[lang="zh"]`.

**2. Mobile Navigation** (`test.describe('Mobile Navigation', ...)`):
- Set viewport to mobile: `page.setViewportSize({ width: 375, height: 812 })`
- Test: click hamburger button (find via `button` with `aria-label="Open menu"`), assert the Sheet drawer becomes visible (look for `nav[aria-label="Mobile navigation"]`), verify nav links are visible, click the close button or a nav link, assert drawer closes.
- Test: verify navigation works — open mobile menu, click "Cruises" link, assert URL includes `/cruises`.

**3. Cruise Filters** (`test.describe('Cruise Filters', ...)`):
- Navigate to `/cruises`
- Count initial cruise cards visible (use product card selector — look for `article` or card elements in the grid)
- Interact with the duration filter Select: click the SelectTrigger for duration, select a specific option (e.g., "2 days 1 night" or whatever options exist — use `getByRole('option')` after opening)
- Assert the grid updates (either card count changes or the URL search params update)
- Reset filter to "all" and verify original count returns
- Use loose assertions — don't hardcode exact counts since content is from live CMS

**4. Explore Map** (`test.describe('Explore Map', ...)`):
- Navigate to `/explore`
- Assert the map component is visible (look for the map container)
- Click a map section/region (the MasterView renders clickable sections)
- Assert the view transitions to DetailView (look for a back button or detail content appearing)
- Click back, assert MasterView returns

Use `getByRole`, `getByText`, and `locator` with accessible selectors. Avoid CSS class selectors — prefer aria-labels and semantic HTML.
  </action>
  <verify>
    <automated>npx playwright test e2e/navigation.spec.ts --reporter=list 2>&1 | tail -20</automated>
  </verify>
  <done>All interactive flow tests pass — language switcher changes locale, mobile nav opens/closes and navigates, cruise filters update the grid, explore map transitions between views</done>
</task>

<task type="auto">
  <name>Task 3: SEO metadata and structured data tests</name>
  <files>e2e/seo.spec.ts</files>
  <action>
Create `e2e/seo.spec.ts` with SEO verification tests:

**1. Homepage metadata** (`test.describe('SEO Metadata', ...)`):
- Navigate to `/`
- Assert `title` is not empty and contains "GetGo" or relevant brand text
- Assert `meta[name="description"]` exists and `content` is not empty
- Assert `meta[property="og:title"]` exists
- Assert `meta[property="og:image"]` exists and `content` is a valid URL
- Assert `meta[property="og:type"]` exists

**2. Hreflang alternates**:
- Navigate to `/`
- Assert `link[rel="alternate"][hreflang="en"]` exists
- Assert `link[rel="alternate"][hreflang="vi"]` exists with href containing `/vi`
- Assert `link[rel="alternate"][hreflang="zh"]` exists with href containing `/zh`
- Assert `link[rel="alternate"][hreflang="ko"]` exists with href containing `/ko`
- Assert `link[rel="alternate"][hreflang="ja"]` exists with href containing `/ja`
- Assert `link[rel="alternate"][hreflang="x-default"]` exists

**3. Structured data (JSON-LD)**:
- Navigate to `/`
- Find `script[type="application/ld+json"]` elements
- Parse the JSON content, assert it contains `@type` field
- Assert at least one JSON-LD block exists

**4. Cruise detail page SEO**:
- Navigate to a cruise detail page (go to `/cruises`, click first card)
- Assert `title` contains cruise-related content (not empty, not generic)
- Assert `meta[property="og:type"]` is present
- Assert JSON-LD script exists on detail page

**5. Canonical URL**:
- Navigate to `/cruises`
- Assert `link[rel="canonical"]` exists and href is not empty

Use `page.locator('meta[...]').getAttribute('content')` pattern for meta tag checks. Use `page.$eval` or `page.locator` for script content extraction.
  </action>
  <verify>
    <automated>npx playwright test e2e/seo.spec.ts --reporter=list 2>&1 | tail -20</automated>
  </verify>
  <done>All SEO tests pass — metadata present on key pages, hreflang alternates for all 5 locales + x-default, JSON-LD structured data exists, canonical URLs set</done>
</task>

</tasks>

<verification>
Run full test suite:
```bash
npx playwright test --reporter=list
```
All tests pass. No flaky tests on re-run.
</verification>

<success_criteria>
- playwright.config.ts created with Chromium project, dev server, and e2e testDir
- 10 smoke tests covering every page route (7 static + 3 dynamic via navigation)
- 4 interactive flow test groups (language switch, mobile nav, cruise filters, explore map)
- SEO tests for metadata, hreflang, JSON-LD, and canonical URLs
- All tests pass against live dev server with Sanity CDN data
- Total: ~15-20 tests across 3 spec files
</success_criteria>

<output>
After completion, create `.planning/quick/260322-whq-establish-playwright-e2e-baseline-tests-/260322-whq-SUMMARY.md`
</output>
