# Expand E2E Test Coverage - Research

**Researched:** 2026-03-23
**Domain:** Playwright E2E testing for Next.js travel site
**Confidence:** HIGH

## Summary

The project has 4 existing E2E spec files (smoke, navigation, seo, not-found) with ~22 tests using Playwright. Tests run against `localhost:3000` with Desktop Chrome only. The codebase uses `@playwright/test` v1.58.2 with a 30s default timeout.

All target components have been read and analyzed. The contact form uses react-hook-form + zod validation with Resend for email delivery. Cruise filters use shadcn Select components with URL search params. Tour grid has server action-based pagination. Image gallery uses a Dialog-based lightbox with keyboard navigation. Privacy/terms are simple static pages.

**Primary recommendation:** Add 5 new spec files covering contact form validation, tour grid load-more + filters, cruise filter interactions (location/rating/sort beyond existing duration test), image gallery lightbox, and privacy/terms pages. Skip form submission tests (requires Resend API key). Skip IntersectionObserver-dependent features (StickyMobileCTA).

## Project Constraints (from CLAUDE.md)

- Use `@playwright/test` (already installed v1.58.2)
- Playwright config at `playwright.config.ts` with `e2e/` test directory
- Run with `pnpm exec playwright test`
- Desktop Chrome only (single project in config)
- Dev server on port 3000, auto-started by Playwright
- Biome formatting (2 spaces, double quotes, semicolons as-needed)

## Existing Test Patterns

All tests follow these conventions (must be maintained):

```typescript
import { expect, test } from "@playwright/test"

test.describe("Feature Name", () => {
  // Error collection pattern (used in smoke tests)
  let pageErrors: Error[] = []
  test.beforeEach(async ({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => { pageErrors.push(error) })
  })
  test.afterEach(async () => {
    expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
  })

  test("descriptive name", async ({ page }) => {
    await page.goto("/path")
    await expect(page.locator("main")).toBeVisible()
    // assertions...
  })
})
```

**Selector patterns used:**
- `page.locator("main")` / `page.locator("h1")` for page structure
- `page.locator("a[href*='/cruises/']")` for links
- `page.locator("[data-slot='card']")` for shadcn cards
- `page.locator(".hidden.md\\:flex")` for responsive containers (escaped colon)
- `page.locator("button[data-slot='select-trigger']")` for shadcn Select triggers
- `page.getByRole("option", { name: /text/i })` for select options
- `page.getByLabel("Open menu")` for aria-labeled buttons
- `page.getByText("text")` for text content
- `page.locator("nav[aria-label='Mobile navigation']")` for aria-labeled elements
- Mobile tests use `page.setViewportSize({ width: 375, height: 812 })`

## Component Analysis - Selectors & Interactions

### 1. Contact Form (`contact-form.tsx`)

**Fields (by id):**
| Field | Selector | Type | Validation |
|-------|----------|------|------------|
| Name | `#name` | text | Required (min 1 char) |
| Email | `#email` | email | Required, valid email |
| Phone | `#phone` | tel | Optional |
| Message | `#message` | textarea | Required, min 20 chars |

**Labels (by text):**
- "Full Name" / "Email" / "Phone / WhatsApp" (with "(optional)") / "Message"

**Submit button:** `button[type="submit"]` with text "Send Message"

**Error messages:** `p.text-destructive` elements appear below invalid fields

**Validation schema (from `src/app/actions/contact.ts`):**
- `name`: `z.string().min(1, "Name is required")`
- `email`: `z.string().email("Invalid email address")`
- `message`: `z.string().min(20, "Message must be at least 20 characters")`

**Gotcha:** Form submission calls `sendContactEmail` server action which requires `RESEND_API_KEY`. Test client-side validation only -- do NOT submit the form. Trigger validation by clicking submit with empty/invalid fields.

**Product context:** Hidden fields from search params `?product=X&type=Y`. A `bg-muted` banner shows "You're inquiring about: {product}".

**Test plan:**
- Empty form submission shows "Name is required" error
- Invalid email shows "Invalid email address" error
- Short message (<20 chars) shows message length error
- Valid form fills all fields (but do NOT submit -- cannot test server action without API key)
- Product context banner visible when `?product=TestCruise` in URL

### 2. Tour Grid (`tour-grid.tsx`) - Load More & Filters

**Load More button:**
- Text: translation key `tours.loadMore` (English: likely "Load More")
- Selector: `button` with text matching /load more/i
- Shows count: `tours.showingOf` pattern like "Showing X of Y"
- Only visible when `tours.length < total`
- Disabled + shows Loader2 spinner during loading

**Tour filters (desktop):**
- Container: `.hidden.md\\:flex` (same pattern as cruise filters)
- Region select: first `SelectTrigger` in desktop bar
- Duration select: second `SelectTrigger`
- Sort select: third (after a divider)
- URL params: `?region=X&duration=X&sort=X`

**Tour filters (mobile):**
- Sheet trigger button with text containing translation of "Filters"
- Filter badge count when active

**Empty state:** Shows `EmptyState` component with heading and clear filters button

**Gotcha:** Load more calls `fetchTours` server action. This works against real Sanity data. If there are fewer tours than `TOURS_PAGE_SIZE` (24), the load more button won't appear. Test only if tours exist.

**Test plan:**
- Tour page loads with cards visible
- Desktop filter bar visible with region/duration/sort selects
- Selecting a region updates URL with `?region=X`
- Selecting duration updates URL with `?duration=X`
- Sort by price-asc updates URL with `?sort=price-asc`
- Load more button visible if total > page size (may need to skip if data insufficient)

### 3. Cruise Filters (`cruise-filters.tsx`) - Expanded Tests

**Existing test coverage:** Duration filter only (in `navigation.spec.ts`)

**Desktop filter bar selectors:**
- Container: `.hidden.md\\:flex`
- 4 `SelectTrigger` buttons in order: location, duration, rating, sort
- URL params: `?location=X&duration=X&rating=X&sort=X`

**Location options:** all, halong, lanha, baitulong
**Duration options:** all, day, overnight, multi
**Rating options:** all, 4plus, 4.5plus
**Sort options:** rating (default), price-asc, price-desc, name

**Clear filters button:** Appears when `activeCount > 0`, text from `t("clearFilters")`

**Results count:** `span.ml-auto` in desktop bar with text like "X cruises" or "X of Y cruises"

**Mobile sheet:**
- Trigger: `Button` with `SlidersHorizontal` icon and text "Filters & Sort"
- Sheet has `VisuallyHidden` title for accessibility
- Grid of 4 filter selects inside sheet
- Close button shows results count

**Test plan:**
- Location filter: select "Ha Long Bay" option, assert URL contains `?location=halong`
- Rating filter: select "4+ stars" option, assert URL contains `?rating=4plus`
- Sort by price: select price low-high, assert URL contains `?sort=price-asc`
- Clear filters: apply a filter, click clear, assert URL has no params
- Results count text visible in filter bar

### 4. Image Gallery (`image-gallery.tsx`)

**Gallery grid:**
- Main image: `button` with `aria-label="View full gallery"`
- Thumbnails: `button` with `aria-label="View image {N}"` (e.g., "View image 2", "View image 3")
- Thumbnails only visible on desktop (`md:block`, hidden on mobile)
- Mobile "View all" button: text "View all X photos"

**Lightbox (Dialog):**
- Close button: `aria-label="Close gallery"`
- Previous button: `aria-label="Previous image"`
- Next button: `aria-label="Next image"`
- Counter text: `{N} / {total}` in `bg-black/60` pill
- Thumbnail strip at bottom with `aria-label="Go to image {N}"`

**Keyboard navigation:** ArrowLeft/ArrowRight when lightbox is open

**Gotcha:** Gallery requires cruise detail page with images from Sanity. Navigate to cruise detail first, then interact with gallery. Images load from `cdn.sanity.io`.

**Test plan:**
- Navigate to cruise detail page
- Click main image (aria-label="View full gallery") to open lightbox
- Assert lightbox counter shows "1 / {N}"
- Click next button, assert counter increments
- Click previous button, assert counter decrements
- Press ArrowRight key, assert counter updates
- Close lightbox via close button
- Click thumbnail to open at specific index

### 5. Privacy & Terms Pages

**Both pages have identical structure:**
- `<main>` with `py-16 sm:py-24`
- Breadcrumbs: Home > {title}
- `<h1>` with title text
- Body text with email link `info.getgotravel@gmail.com`

**Privacy page:**
- URL: `/privacy`
- H1: "Privacy Policy"
- Title: "Privacy Policy | GetGo Travel"

**Terms page:**
- URL: `/terms`
- H1: "Terms of Service"
- Title: "Terms of Service | GetGo Travel"

**Gotcha:** These are simple server-rendered pages with no client interaction. Just verify they load and have correct content. No Sanity dependency.

**Test plan:**
- Privacy page loads at `/privacy` with H1 "Privacy Policy"
- Terms page loads at `/terms` with H1 "Terms of Service"
- Both have correct `<title>` tags
- Both have email link to info.getgotravel@gmail.com
- Both have breadcrumb navigation
- Locale variant works (e.g., `/vi/privacy` loads with Vietnamese heading)

## Common Pitfalls

### Pitfall 1: Form Submission Requires API Key
**What goes wrong:** Tests that submit the contact form will fail because `sendContactEmail` calls Resend API which needs `RESEND_API_KEY`.
**How to avoid:** Only test client-side validation. Fill fields and trigger validation errors, but do not complete a successful submission.

### Pitfall 2: Sanity Data Dependency
**What goes wrong:** Tests for cruise filters, tour pagination, and image gallery depend on Sanity CMS having real data. If CMS is empty, cards/images won't render.
**How to avoid:** Use guards like `await expect(cards.first()).toBeVisible()` with reasonable timeouts before interacting. If no data, the test should still pass or be skipped gracefully.

### Pitfall 3: shadcn Select Option Timing
**What goes wrong:** After clicking a `SelectTrigger`, the `SelectContent` popover may not be immediately visible due to animation.
**How to avoid:** Always `await expect(option).toBeVisible()` before clicking an option. The existing duration filter test already does this correctly.

### Pitfall 4: URL Param Assertions After Filter
**What goes wrong:** Filter changes trigger `router.replace()` which is async. Asserting URL immediately may catch the old URL.
**How to avoid:** Use `await expect(page).toHaveURL(/param=value/)` which auto-retries.

### Pitfall 5: Mobile vs Desktop Selectors
**What goes wrong:** Filter bars use `hidden md:flex` / `md:hidden` responsive classes. Tests at default desktop viewport will see desktop selectors. Mobile tests need explicit `setViewportSize`.
**How to avoid:** Cruise and tour filter tests should test desktop bar by default (matching existing patterns). Add separate mobile test blocks with viewport override only if needed.

### Pitfall 6: IntersectionObserver Components
**What goes wrong:** StickyMobileCTA and FadeIn animations use IntersectionObserver. These may not trigger reliably in headless browsers.
**How to avoid:** Skip StickyMobileCTA tests entirely. FadeIn is decorative and won't block content visibility.

## Architecture Patterns

### Recommended File Structure

```
e2e/
  smoke.spec.ts          # existing - page load tests
  navigation.spec.ts     # existing - language, mobile nav, cruise duration filter, explore map
  seo.spec.ts           # existing - meta tags, JSON-LD, hreflang
  not-found.spec.ts     # existing - 404 pages
  contact-form.spec.ts  # NEW - form validation, product context
  tour-grid.spec.ts     # NEW - pagination, filters, sort
  cruise-filters.spec.ts # NEW - location, rating, sort (extends existing duration test)
  image-gallery.spec.ts # NEW - lightbox, navigation, keyboard
  legal-pages.spec.ts   # NEW - privacy + terms pages
```

### Test Naming Convention

Follow existing pattern: `test.describe("Feature Name", () => { test("descriptive action", ...) })`

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| Waiting for URL changes | Manual `waitForURL` + sleep | `await expect(page).toHaveURL(/pattern/)` |
| Waiting for elements | `page.waitForSelector` | `await expect(locator).toBeVisible()` |
| Selecting shadcn options | CSS class hunting | `page.getByRole("option", { name: /text/i })` |

## Sources

### Primary (HIGH confidence)
- Direct code reading of all 4 existing spec files
- Direct code reading of all target components
- `messages/en.json` translation keys for expected text content
- `src/app/actions/contact.ts` for validation schema
- `playwright.config.ts` for test configuration
