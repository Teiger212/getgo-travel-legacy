# Phase 20: E2E Test Coverage - Research

**Researched:** 2026-04-03
**Domain:** Playwright E2E testing, visual regression, i18n testing, CI integration
**Confidence:** HIGH

## Summary

The project has a solid Playwright baseline (9 spec files, 1045 lines, ~50 tests) covering smoke,
navigation, filters, gallery, contact form, SEO, 404, and blog filters. The test infrastructure
works: Desktop Chrome project, 2-worker CI config, dev/prod server switching. Phase 20 extends
this with targeted coverage of newer features (BookingStub, contact pre-fill params, i18n disabled
locales, mobile-specific components) plus visual regression baselines on stable pages.

The locked decisions are clear and technically sound. Key implementation details: `reducedMotion:
"reduce"` in `playwright.config.ts` `use` block applies globally (affects all tests, not just
screenshots); Playwright 1.58.2 supports `toHaveScreenshot()` natively; snapshot OS mismatch
(macOS dev vs Linux CI) is the primary visual regression risk and must be addressed via Docker or
platform-tagged snapshots; the language switcher only shows `en` and `vi` (Phase 19 disabled ko,
zh, ja), so the i18n test is a simple assertion of 2-option count.

**Primary recommendation:** Add `reducedMotion: "reduce"` globally to playwright.config.ts, add
`expect.toHaveScreenshot` config defaults, then add 6 new spec files organized by feature.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Functional-first with risk-ordered triage. Priority order:
  1. Contact pre-filled params + i18n disabled locales (zero Sanity dependency, high user-facing value)
  2. Explore URL state + booking stub interactions (state machine logic worth locking down)
  3. Cruise/tour detail page expansions (data-conditional, already smoke-covered)
- **D-02:** Add Playwright `toHaveScreenshot()` visual baselines on stable pages alongside functional tests
- **D-03:** Playwright built-in snapshots on stable pages only: 404, contact, about, explore (minimal Sanity data dependency, low churn)
- **D-04:** Desktop viewport only for screenshots (no mobile screenshots — keeps snapshot count manageable)
- **D-05:** Set `prefers-reduced-motion: reduce` in test context for screenshots. Existing FadeIn/StaggerChildren/GSAP hero already respect this. Produces stable, deterministic screenshots.
- **D-06:** Snapshot files committed to git. Accept minor repo size growth as tradeoff for CI-enforced visual regression detection.
- **D-07:** No separate Mobile Chrome Playwright project. Continue using per-test `page.setViewportSize({ width: 375, height: 812 })` for mobile-specific assertions (existing pattern in navigation.spec.ts).
- **D-08:** Add mobile viewport tests for: StickyMobileCTA visibility, filter sheet interactions, RegionCarousel, mobile nav drawer, responsive hero layout.
- **D-09:** Keep existing 2-worker config. Re-enable E2E in CI with current setup.
- **D-10:** Defer sharding/parallelization to Phase 21 (CI/CD improvement) once full test count and mobile scope are known.

### Claude's Discretion

- Test file organization (per-page vs per-feature grouping) — follow existing pattern
- Specific assertion strategies for each component
- Data guards for Sanity-dependent tests (follow existing smoke.spec.ts pattern)
- Snapshot threshold/maxDiffPixels configuration

### Deferred Ideas (OUT OF SCOPE)

- Mobile Chrome Playwright project (systematic mobile coverage) — consider in Phase 21 if CI budget allows
- Screenshot baselines for Sanity-dependent pages — after content stabilizes or seed data is available
- Playwright sharding / CI parallelization — Phase 21 scope
- Visual regression for mobile viewports — Phase 21 scope
</user_constraints>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @playwright/test | 1.58.2 (installed) | E2E test framework | Already in project, verified |
| Playwright Chromium | headless shell (installed) | Browser runtime | Already installed |

### Key APIs Used in This Phase
| API | Purpose | Notes |
|-----|---------|-------|
| `page.setViewportSize()` | Mobile viewport — existing pattern in navigation.spec.ts | No new project needed |
| `expect(page).toHaveScreenshot()` | Visual baseline snapshots | Built into Playwright 1.58.2 |
| `contextOptions.reducedMotion` | Suppress Framer Motion + GSAP animations | Set globally in `use` block |
| `expect.toHaveScreenshot` config | Global threshold defaults | New in playwright.config.ts |

**No new dependencies required.** All APIs are in @playwright/test 1.58.2.

## Architecture Patterns

### Existing Patterns to Follow

The existing test suite establishes these conventions — all new tests MUST follow them:

**Error collection (pageErrors pattern):**
```typescript
// Source: e2e/smoke.spec.ts, contact-form.spec.ts, etc.
let pageErrors: Error[] = []

test.beforeEach(async ({ page }) => {
  pageErrors = []
  page.on("pageerror", (error) => { pageErrors.push(error) })
})

test.afterEach(async () => {
  expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
})
```

**Data-conditional guard (Sanity data may vary):**
```typescript
// Source: e2e/smoke.spec.ts
const cardLink = page.locator("a[href*='/cruises/']").first()
const hasCards = await cardLink.isVisible().catch(() => false)
if (hasCards) {
  // assert content
} else {
  // verify empty state
}
```

**Mobile viewport (per-test, not per-project):**
```typescript
// Source: e2e/navigation.spec.ts
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
})
```

**Test organization:** `test.describe("Feature Name", () => {...})` blocks, no page object models.

### Proposed New Spec Files

Following the existing per-feature grouping:

```
e2e/
├── smoke.spec.ts              # existing
├── navigation.spec.ts         # existing
├── cruise-filters.spec.ts     # existing
├── tour-grid.spec.ts          # existing
├── contact-form.spec.ts       # existing
├── image-gallery.spec.ts      # existing
├── seo.spec.ts                # existing
├── not-found.spec.ts          # existing
├── blog-filters.spec.ts       # existing
├── i18n.spec.ts               # NEW: locale switching, disabled locales
├── booking-stub.spec.ts       # NEW: BookingStub interactions + contact pre-fill
├── mobile.spec.ts             # NEW: StickyMobileCTA, mobile nav, filter sheets
├── visual.spec.ts             # NEW: toHaveScreenshot baselines
└── __snapshots__/             # Playwright-generated, committed to git
```

### playwright.config.ts Changes Required

```typescript
// Source: Playwright docs + visual-regression.md skill
export default defineConfig({
  // ... existing config ...
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
    // ADD: global reduced motion for stable screenshots + FadeIn suppression
    contextOptions: {
      reducedMotion: "reduce",
    },
  },

  // ADD: global screenshot defaults
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      maxDiffPixelRatio: 0.02,
      threshold: 0.2,
    },
  },
})
```

**Note:** `reducedMotion: "reduce"` applies globally to ALL tests, not just screenshots. FadeIn,
StaggerChildren, and the GSAP hero all call `useReducedMotion()` or check the media query — they
will render content immediately without animation. This is desired: tests become deterministic.

### Anti-Patterns to Avoid

- **Index-based selectors for filter order:** `selectTriggers.nth(1)` is brittle to filter reorder. Prefer text-based: `page.getByRole("combobox", { name: /duration/i })` when labels are present.
- **`waitForLoadState("networkidle")`:** Existing blog-filters.spec.ts uses this — it can cause 30s timeouts on pages with polling/SSE. Use targeted `expect(locator).toBeVisible()` instead.
- **Full-page screenshots on pages with dynamic data:** Sanity content changes break baselines. Only screenshot pages specified in D-03 (404, contact, about, explore).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Animation-stable screenshots | Custom wait loops | `reducedMotion: "reduce"` + `animations: "disabled"` in config | Playwright handles both CSS and media query suppression |
| OS-specific snapshot naming | Manual file naming | Playwright's `{-projectName}` in snapshotPathTemplate | Auto-handles per-project/OS separation |
| Mobile project config | New Playwright project | `page.setViewportSize()` per-test (existing pattern) | Matches D-07 decision |

## Common Pitfalls

### Pitfall 1: Snapshot OS Mismatch (macOS local vs Linux CI)
**What goes wrong:** Snapshots generated on macOS produce different pixel output than Linux CI
(font hinting, sub-pixel rendering). CI fails immediately after first local commit.
**Why it happens:** Playwright visual tests are OS-sensitive. Font rendering at sub-pixel level
differs between platforms.
**How to avoid:** Two options per D-06 (committed to git):
- **Option A (simpler):** Generate initial snapshots in CI using `--update-snapshots` run, then
  commit the Linux-generated files. For updates, run Docker locally:
  `docker run --rm -v $(pwd):/work -w /work mcr.microsoft.com/playwright:v1.49.0-noble pnpm exec playwright test e2e/visual.spec.ts --update-snapshots`
- **Option B:** Accept slightly looser thresholds (`maxDiffPixelRatio: 0.02`) to absorb minor
  platform variance. This is the config recommendation above.
**Warning signs:** CI visual tests fail but local passes; diff images show blur-level differences.

### Pitfall 2: BookingStub is `hidden lg:block` (desktop-only)
**What goes wrong:** Test for BookingStub at default viewport finds nothing — the component
is `hidden lg:block` (requires lg breakpoint, ≥1024px).
**Why it happens:** BookingStub is intentionally desktop-only; mobile uses StickyMobileCTA.
**How to avoid:** BookingStub tests must NOT use `setViewportSize` for mobile. Default Desktop
Chrome (1280x720, which IS ≥1024px) is correct. Verify: `page.locator("[data-slot='card']")` scoped
to the sticky sidebar area.

### Pitfall 3: StickyMobileCTA Requires Scroll Trigger
**What goes wrong:** Test asserts StickyMobileCTA is visible but the component returns `null`
until `hero-sentinel` div scrolls out of viewport (IntersectionObserver).
**Why it happens:** `StickyMobileCTA` starts invisible, appears only after hero exits viewport.
**How to avoid:** Test must scroll past the hero sentinel first:
```typescript
await page.evaluate(() => window.scrollTo(0, 600))
// Then assert CTA visibility
await expect(page.locator("div.fixed.bottom-0")).toBeVisible()
```

### Pitfall 4: Contact Form Pre-Fill Via URL, Not Input Fill
**What goes wrong:** Test navigates to `/contact` then tries to find pre-filled values via
searching input values. The `defaultValues` pattern in react-hook-form populates on mount.
**Why it happens:** `product`, `type`, `cabin`, `guests`, `checkin` come from URL `searchParams`
passed as server component props → ContactForm `defaultValues`. The message textarea pre-fills,
and a banner div appears when `product` is set.
**How to avoid:** Navigate to `/contact?product=TestCruise&type=cruise&cabin=deluxe&guests=2`
and assert the banner text ("TestCruise") is visible. Also check `#message` value contains
pre-filled booking details. (Existing `contact-form.spec.ts` tests `product=TestCruise` but
doesn't test cabin/guests/checkin details — that's the gap.)

### Pitfall 5: Language Switcher Only Shows 2 Locales (Phase 19 Change)
**What goes wrong:** Test iterates over all 5 locales expecting them in the switcher dropdown.
**Why it happens:** Phase 19 disabled ko, zh, ja — `language-switcher.tsx` hardcodes only
`["en", "vi"]` in the `languages` array.
**How to avoid:** i18n test asserts exactly 2 options in the switcher. Negative assertion: verify
`page.getByText("한국어")` and `page.getByText("日本語")` are NOT visible in the open dropdown.

### Pitfall 6: Tour Pagination Requires Enough Data
**What goes wrong:** Test for "Load More" button fails because fewer tours than page size exist.
**Why it happens:** `TOURS_PAGE_SIZE = 24`. If Sanity has <24 tours, "Load More" won't appear.
**How to avoid:** Use data-conditional guard:
```typescript
const loadMoreBtn = page.getByRole("button", { name: /load more/i })
const hasMore = await loadMoreBtn.isVisible().catch(() => false)
if (hasMore) { ... }
```

## Code Examples

### Visual Regression Test (stable pages)
```typescript
// Source: Playwright visual-regression.md skill + CONTEXT.md D-03, D-04, D-05
import { expect, test } from "@playwright/test"

test.describe("Visual Regression - Stable Pages", () => {
  // reducedMotion set globally in playwright.config.ts — FadeIn/GSAP render immediately

  test("404 page visual baseline", async ({ page }) => {
    await page.goto("/nonexistent-page-visual-test")
    await expect(page.locator("h1")).toBeVisible()
    await expect(page).toHaveScreenshot("404-desktop.png")
  })

  test("contact page visual baseline", async ({ page }) => {
    await page.goto("/contact")
    await expect(page.locator("main")).toBeVisible()
    // Mask the Google Maps iframe (external, non-deterministic)
    await expect(page).toHaveScreenshot("contact-desktop.png", {
      mask: [page.locator("iframe")],
    })
  })

  test("about page visual baseline", async ({ page }) => {
    await page.goto("/about")
    await expect(page.locator("main")).toBeVisible()
    await expect(page).toHaveScreenshot("about-desktop.png")
  })

  test("explore page visual baseline", async ({ page }) => {
    await page.goto("/explore")
    await expect(page.locator("main")).toBeVisible()
    // Wait for SVG map to render
    await expect(page.locator("svg path").first()).toBeVisible({ timeout: 10_000 })
    await expect(page).toHaveScreenshot("explore-desktop.png")
  })
})
```

### Contact Pre-Fill from BookingStub
```typescript
// Source: booking-stub.tsx handleBookNow + contact-form.tsx defaultValues pattern
test("contact form pre-fills from booking stub params", async ({ page }) => {
  await page.goto("/contact?product=Ha+Long+Bay+Cruise&type=cruise&cabin=deluxe&guests=3&checkin=2026-05-15")
  await expect(page.locator("main")).toBeVisible()

  // Product banner shows cruise name
  await expect(page.getByText("Ha Long Bay Cruise")).toBeVisible()

  // Booking details visible in banner
  await expect(page.getByText(/deluxe/i)).toBeVisible()
  await expect(page.getByText(/3/)).toBeVisible()

  // Message textarea contains pre-filled content
  const messageValue = await page.locator("#message").inputValue()
  expect(messageValue).toContain("deluxe")
  expect(messageValue).toContain("3")
})
```

### i18n: Disabled Locales Not in Switcher
```typescript
// Source: language-switcher.tsx — only en/vi in languages array after Phase 19
test("language switcher shows only en and vi", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("main")).toBeVisible()

  const langButton = page.locator("button").filter({ has: page.locator("svg.lucide-globe") })
  await langButton.click()

  const popover = page.locator("[data-slot='popover-content']")
  await expect(popover).toBeVisible()

  // Only 2 options present
  const langButtons = popover.locator("button[type='button']")
  await expect(langButtons).toHaveCount(2)

  // Disabled locales NOT present
  await expect(popover.getByText("한국어")).not.toBeVisible()
  await expect(popover.getByText("日本語")).not.toBeVisible()
  await expect(popover.getByText("中文")).not.toBeVisible()
})
```

### BookingStub: Guest Counter and Cabin Selection
```typescript
// Source: booking-stub.tsx — aria-label on +/- buttons, role="radiogroup" on cabin list
test("booking stub guest counter increments and decrements", async ({ page }) => {
  await page.goto("/cruises")
  const cardLink = page.locator("a[href*='/cruises/']").first()
  await cardLink.click()
  await page.waitForURL(/\/cruises\//)

  // BookingStub is desktop-only (hidden lg:block) — default Desktop Chrome viewport is fine
  const increaseBtn = page.getByLabel(/increase guests/i)
  await expect(increaseBtn).toBeVisible()

  // Initial count is 2 (default)
  const counter = page.locator("[aria-live='polite']")
  await expect(counter).toHaveText("2")

  await increaseBtn.click()
  await expect(counter).toHaveText("3")
  await expect(page).toHaveURL(/guests=3/)
})

test("booking stub cabin selection updates URL", async ({ page }) => {
  await page.goto("/cruises")
  const cardLink = page.locator("a[href*='/cruises/']").first()
  await cardLink.click()
  await page.waitForURL(/\/cruises\//)

  const cabinGroup = page.getByRole("radiogroup")
  const cabins = await cabinGroup.locator("[role='radio']").all()
  if (cabins.length > 1) {
    await cabins[1].click()
    await expect(page).toHaveURL(/cabin=/)
  }
})
```

### StickyMobileCTA (requires scroll)
```typescript
// Source: sticky-mobile-cta.tsx — IntersectionObserver on hero-sentinel
test("sticky mobile CTA appears after scrolling past hero", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto("/cruises")
  const cardLink = page.locator("a[href*='/cruises/']").first()
  await cardLink.click()
  await page.waitForURL(/\/cruises\//)

  // CTA is hidden while hero is visible
  const cta = page.locator("div.fixed.bottom-0.lg\\:hidden")
  await expect(cta).not.toBeVisible()

  // Scroll past hero sentinel
  await page.evaluate(() => window.scrollTo(0, 800))
  await expect(cta).toBeVisible({ timeout: 3_000 })
})
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|---|---|---|---|
| `reducedMotion` in `contextOptions` | `reducedMotion: "reduce"` in `use` block | Playwright 1.x+ | Cleaner, applies globally |
| Manual animation wait | `animations: "disabled"` in `toHaveScreenshot` | Playwright 1.40+ | CSS animations forced to 0s |
| Separate visual project | `toHaveScreenshot` inline in any spec | Playwright 1.20+ | No separate config needed |

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| @playwright/test | All E2E tests | Yes | 1.58.2 | — |
| Chromium headless shell | Browser runtime | Yes (installed) | via playwright | — |
| pnpm dev server | Local test run | Yes | port 3000 | — |
| Docker (for Linux snapshots) | Visual regression CI parity | Unknown | — | Accept loose threshold (0.02) |

**Snapshot platform note:** CI runs on `ubuntu-latest` (Linux). Dev is macOS Darwin 25.4.0.
Snapshots generated on macOS WILL differ from Linux CI baseline. Recommended strategy: run
`pnpm exec playwright test e2e/visual.spec.ts --update-snapshots` in CI on first run to generate
Linux baselines, commit the resulting files. For subsequent local updates, use Docker.

If Docker is unavailable, the `maxDiffPixelRatio: 0.02` threshold absorbs minor platform variance
for most UI pages. Mark visual tests as LOW-risk flaky if CI/macOS mismatch becomes an issue.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | @playwright/test 1.58.2 |
| Config file | `playwright.config.ts` (exists) |
| Quick run command | `pnpm exec playwright test e2e/i18n.spec.ts e2e/booking-stub.spec.ts` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map

This is a quality phase with no v1 requirement IDs. Coverage targets from CONTEXT.md:

| Coverage Target | Test Type | File | Automated Command |
|---|---|---|---|
| Contact pre-fill params | functional | `booking-stub.spec.ts` | `pnpm exec playwright test e2e/booking-stub.spec.ts` |
| i18n disabled locales (ko/zh/ja not in switcher) | functional | `i18n.spec.ts` | `pnpm exec playwright test e2e/i18n.spec.ts` |
| Locale switching (en/vi) | functional | `i18n.spec.ts` | `pnpm exec playwright test e2e/i18n.spec.ts` |
| BookingStub guest counter | functional | `booking-stub.spec.ts` | `pnpm exec playwright test e2e/booking-stub.spec.ts` |
| BookingStub cabin selector | functional | `booking-stub.spec.ts` | `pnpm exec playwright test e2e/booking-stub.spec.ts` |
| BookingStub "Request to Book" → contact pre-fill | functional | `booking-stub.spec.ts` | `pnpm exec playwright test e2e/booking-stub.spec.ts` |
| Explore URL state + browser back | functional | existing navigation.spec.ts (already covered) | — |
| StickyMobileCTA visibility after scroll | functional | `mobile.spec.ts` | `pnpm exec playwright test e2e/mobile.spec.ts` |
| Mobile filter sheet | functional | `mobile.spec.ts` | `pnpm exec playwright test e2e/mobile.spec.ts` |
| RegionCarousel mobile | functional | existing navigation.spec.ts (already covered) | — |
| Tour pagination (load more) | functional | `tour-grid.spec.ts` (extend existing) | `pnpm exec playwright test e2e/tour-grid.spec.ts` |
| 404 visual baseline | visual | `visual.spec.ts` | `pnpm exec playwright test e2e/visual.spec.ts` |
| Contact visual baseline | visual | `visual.spec.ts` | `pnpm exec playwright test e2e/visual.spec.ts` |
| About visual baseline | visual | `visual.spec.ts` | `pnpm exec playwright test e2e/visual.spec.ts` |
| Explore visual baseline | visual | `visual.spec.ts` | `pnpm exec playwright test e2e/visual.spec.ts` |
| CI E2E re-enabled | infra | `.github/workflows/ci.yml` | CI pipeline |

### Sampling Rate
- **Per task commit:** `pnpm exec playwright test [new-file].spec.ts` (file under test only)
- **Per wave merge:** `pnpm exec playwright test` (full suite)
- **Phase gate:** Full suite green + visual snapshots committed before closing phase

### Wave 0 Gaps
No new test infrastructure needed. All gaps are new spec files:
- [ ] `e2e/i18n.spec.ts` — language switcher, disabled locales, locale URL navigation
- [ ] `e2e/booking-stub.spec.ts` — BookingStub interactions + contact form pre-fill end-to-end
- [ ] `e2e/mobile.spec.ts` — StickyMobileCTA, mobile filter sheet, responsive hero
- [ ] `e2e/visual.spec.ts` — toHaveScreenshot baselines for 4 stable pages
- [ ] `playwright.config.ts` — add `contextOptions.reducedMotion` + `expect.toHaveScreenshot` defaults

*(No new packages or framework setup — existing infrastructure covers all phase requirements)*

## Open Questions

1. **Snapshot update workflow for team**
   - What we know: CI is ubuntu-latest; dev is macOS. Initial snapshots must be Linux-generated.
   - What's unclear: Is Docker available on the dev machine for update workflow?
   - Recommendation: Generate first baselines by merging to main and letting CI run `--update-snapshots` on the first failure, then committing CI artifacts. Document the Docker command in README for future updates.

2. **BookingStub data-dependency**
   - What we know: BookingStub only renders when `cabinTypes` array is non-empty (from Sanity).
   - What's unclear: Do all cruises in Sanity have cabin type data populated?
   - Recommendation: Add data guard — check if `[role='radiogroup']` is visible before asserting cabin selector. Guest counter and date picker render regardless of cabin data.

## Sources

### Primary (HIGH confidence)
- Playwright 1.58.2 installed — `toHaveScreenshot`, `contextOptions.reducedMotion`, `expect.toHaveScreenshot` config confirmed available
- Source code audit: `booking-stub.tsx`, `sticky-mobile-cta.tsx`, `language-switcher.tsx`, `contact/page.tsx`, `contact-form.tsx`, 9 existing spec files
- `playwright-best-practices` skill — `testing-patterns/visual-regression.md`, `core/configuration.md`

### Secondary (MEDIUM confidence)
- CONTEXT.md decisions D-01 through D-10 — locked choices researched as specified
- Playwright visual-regression.md: OS snapshot mismatch and Docker workaround

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all tools already installed, versions confirmed
- Architecture: HIGH — patterns derived from existing codebase, decisions locked in CONTEXT.md
- Pitfalls: HIGH — sourced from actual component code (StickyMobileCTA, BookingStub, language-switcher)
- Visual regression OS risk: MEDIUM — standard issue, Docker workaround documented but Docker availability unverified

**Research date:** 2026-04-03
**Valid until:** 2026-05-03 (stable domain — Playwright 1.58.2 is current)
