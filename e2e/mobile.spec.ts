import { expect, test } from "@playwright/test"

test.describe("Mobile Components", () => {
  let pageErrors: Error[] = []

  test.beforeEach(async ({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => {
      pageErrors.push(error)
    })
    await page.setViewportSize({ width: 375, height: 812 })
  })

  test.afterEach(async () => {
    expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
  })

  test("StickyMobileCTA hidden before scroll, visible after scroll", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    // Navigate to first cruise detail page
    const firstCruiseLink = page.locator("a[href*='/cruises/']").first()
    await expect(firstCruiseLink).toBeVisible()
    await firstCruiseLink.click()
    await page.waitForURL(/\/cruises\//)

    // Data guard: check if hero-sentinel exists
    const hasSentinel = await page
      .locator("#hero-sentinel")
      .isVisible()
      .catch(() => false)
    if (!hasSentinel) {
      test.skip()
      return
    }

    // Pre-scroll assertion: CTA should NOT be visible before scrolling
    // StickyMobileCTA returns null when not visible (no DOM element)
    await expect(page.locator(".fixed.bottom-0")).not.toBeVisible()

    // Scroll past hero sentinel deterministically and wait for IntersectionObserver
    await page.evaluate(() => window.scrollTo(0, 800))
    await page.waitForTimeout(500) // Allow IntersectionObserver callback to fire + React re-render

    // Post-scroll assertion: CTA should now be visible
    await expect(page.locator(".fixed.bottom-0").first()).toBeVisible({ timeout: 3000 })
    // Assert it contains a link/button (the CTA action)
    await expect(page.locator(".fixed.bottom-0 a, .fixed.bottom-0 button").first()).toBeVisible()
  })

  test("hero section renders stacked layout on mobile", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    // Mobile hero container visible: div with md:hidden containing h1
    const mobileHero = page.locator(".md\\:hidden").filter({ has: page.locator("h1") })
    await expect(mobileHero).toBeVisible()

    // h1 inside mobile hero is visible (use first() to avoid strict mode - desktop h1 also in DOM)
    await expect(page.locator("h1").first()).toBeVisible()

    // Guided selector is the mobile CTA — step 1 question is visible
    await expect(page.getByText(/how long is your trip/i).first()).toBeVisible()

    // Desktop grid NOT visible (hidden by default, md:block shows it)
    await expect(page.locator(".hidden.md\\:block").first()).not.toBeVisible()

    // No horizontal overflow
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(overflows).toBe(false)
  })

  test("cruise filter sheet opens on mobile", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    // Wait for cards to load
    await expect(page.locator("[data-slot='card']").first()).toBeVisible()

    // The SheetTrigger for mobile filter has data-slot="sheet-trigger" and aria-haspopup="dialog".
    // The mobile sticky bar uses `sticky top-16 lg:hidden` — at 375px it should be visible,
    // but the sticky element may not be in the normal flow until scroll. Use JS click.
    await page.evaluate(() => {
      const btn = document.querySelector(
        "[data-slot='sheet-trigger'][aria-haspopup='dialog']",
      ) as HTMLElement | null
      btn?.click()
    })

    // Assert sheet dialog is visible (accessible state) — SheetContent renders as role="dialog"
    const dialog = page.locator("[data-slot='sheet-content']")
    await expect(dialog).toBeVisible({ timeout: 5000 })

    // Assert filter content is inside dialog
    await expect(dialog.getByText(/price|duration|location/i).first()).toBeVisible()

    // Close the sheet by pressing Escape
    await page.keyboard.press("Escape")

    // Assert dialog is no longer visible
    await expect(dialog).not.toBeVisible()
  })

  test("mobile nav drawer shows accessible state", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    // Assert hamburger is visible
    const hamburger = page.getByLabel("Open menu")
    await expect(hamburger).toBeVisible()

    // Click to open
    await hamburger.click()

    // Assert mobile nav drawer is visible with accessible state
    await expect(page.locator("nav[aria-label='Mobile navigation']")).toBeVisible()
  })
})

test.describe("Desktop Viewport Checks", () => {
  let pageErrors: Error[] = []

  test.beforeEach(async ({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => {
      pageErrors.push(error)
    })
  })

  test.afterEach(async () => {
    expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
  })

  test("StickyMobileCTA hidden at desktop viewport", async ({ page }) => {
    // Default viewport is 1280x720 (Desktop Chrome from playwright.config.ts)
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    // Navigate to first cruise detail
    const firstCruiseLink = page.locator("a[href*='/cruises/']").first()
    await expect(firstCruiseLink).toBeVisible()
    await firstCruiseLink.click()
    await page.waitForURL(/\/cruises\//)

    // Scroll past hero
    await page.evaluate(() => window.scrollTo(0, 800))
    await page.waitForTimeout(500)

    // At desktop: StickyMobileCTA has lg:hidden — should not be visible
    await expect(page.locator(".fixed.bottom-0")).not.toBeVisible()
  })
})
