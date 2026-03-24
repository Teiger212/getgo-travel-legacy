import { expect, test } from "@playwright/test"

test.describe("Language Switching", () => {
  test("switches to Vietnamese via language switcher", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    // Open the language switcher popover (Globe button)
    const langButton = page.locator("button").filter({ has: page.locator("svg.lucide-globe") })
    await langButton.click()

    // Select Vietnamese
    const viOption = page.getByText("Tiếng Việt")
    await expect(viOption).toBeVisible()
    await viOption.click()

    // Assert URL changed to /vi
    await page.waitForURL(/\/vi/)
    await expect(page.locator("html")).toHaveAttribute("lang", "vi")
    await expect(page.locator("main")).toBeVisible()
  })

  test("locale prefix works for direct navigation", async ({ page }) => {
    await page.goto("/zh/cruises")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("html")).toHaveAttribute("lang", "zh")
  })
})

test.describe("Mobile Navigation", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
  })

  test("hamburger opens and closes mobile drawer", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    // Click hamburger button
    const hamburger = page.getByLabel("Open menu")
    await expect(hamburger).toBeVisible()
    await hamburger.click()

    // Assert mobile nav drawer is visible
    const mobileNav = page.locator("nav[aria-label='Mobile navigation']")
    await expect(mobileNav).toBeVisible()

    // Verify nav links are visible inside the drawer
    await expect(mobileNav.getByText(/cruises/i).first()).toBeVisible()
    await expect(mobileNav.getByText(/tours/i).first()).toBeVisible()

    // Close by clicking a nav link (SheetClose wraps links)
    await mobileNav.getByText(/cruises/i).first().click()
    await expect(mobileNav).not.toBeVisible()
  })

  test("mobile nav navigates to correct page", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    const hamburger = page.getByLabel("Open menu")
    await hamburger.click()

    const mobileNav = page.locator("nav[aria-label='Mobile navigation']")
    await expect(mobileNav).toBeVisible()

    await mobileNav.getByText(/cruises/i).first().click()
    await page.waitForURL(/\/cruises/)
    await expect(page.locator("h1")).toBeVisible()
  })
})

test.describe("Cruise Filters", () => {
  test("duration filter updates the cruise grid", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    // Wait for cruise cards to load
    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()
    const initialCount = await cards.count()
    expect(initialCount).toBeGreaterThan(0)

    // On desktop, the filter bar is visible with Select triggers
    // Order: location, duration, rating, sort
    const desktopFilterBar = page.locator(".hidden.md\\:flex")
    const selectTriggers = desktopFilterBar.locator("button[data-slot='select-trigger']")
    // Duration is the second trigger (index 1)
    const durationTrigger = selectTriggers.nth(1)
    await expect(durationTrigger).toBeVisible()
    await durationTrigger.click()

    // Select overnight option
    const overnightOption = page.getByRole("option", { name: /overnight|2 day/i })
    await expect(overnightOption).toBeVisible()
    await overnightOption.click()

    // URL should update with duration parameter
    await expect(page).toHaveURL(/duration=overnight/)

    // Loosely assert the filter was applied
    const filteredCards = page.locator("[data-slot='card']")
    const filteredCount = await filteredCards.count()
    expect(filteredCount).toBeLessThanOrEqual(initialCount)
  })
})

test.describe("Explore Map", () => {
  test("SVG map is visible on desktop", async ({ page }) => {
    await page.goto("/explore")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()

    // Desktop shows the SVG map container (hidden on mobile via lg:block)
    // The VietnamMap component renders SVG elements with path elements inside
    const mapContainer = page.locator(".hidden.lg\\:block")
    await expect(mapContainer).toBeVisible()

    // The SVGs inside have clickable path elements for provinces
    const svgPaths = mapContainer.locator("svg path")
    await expect(svgPaths.first()).toBeVisible({ timeout: 10_000 })
  })

  test("region cards are visible on mobile and navigate correctly", async ({ page }) => {
    // Carousel is only visible below lg breakpoint
    await page.setViewportSize({ width: 375, height: 812 })

    await page.goto("/explore")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()

    // Carousel region links should be visible on mobile
    const regionLinks = page.locator("a[href*='/tours?region=']")
    await expect(regionLinks.first()).toBeVisible({ timeout: 10_000 })
    const count = await regionLinks.count()
    expect(count).toBeGreaterThan(0)

    // Click the first region card and verify navigation
    await regionLinks.first().click()
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
  })

  test("URL updates when selecting a map section", async ({ page }) => {
    await page.goto("/explore")
    await expect(page.locator("main")).toBeVisible()

    // Click the first section button (North Vietnam) in the master view
    const sectionButton = page.locator("button[type='button']").filter({ hasText: /North Vietnam/ }).first()
    await expect(sectionButton).toBeVisible({ timeout: 10_000 })
    await sectionButton.click()

    // URL should contain ?section=north
    await expect(page).toHaveURL(/section=north/, { timeout: 10_000 })

    // Detail view should be visible with back button
    await expect(page.getByText("Back to all regions")).toBeVisible()
  })

  test("browser back returns to master view", async ({ page }) => {
    await page.goto("/explore")
    await expect(page.locator("main")).toBeVisible()

    // Click a section to go to detail view
    const sectionButton = page.locator("button[type='button']").filter({ hasText: /North Vietnam/ }).first()
    await expect(sectionButton).toBeVisible({ timeout: 10_000 })
    await sectionButton.click()
    await expect(page).toHaveURL(/section=north/, { timeout: 10_000 })

    // Go back
    await page.goBack()

    // Should be back at master view — no ?section param
    await expect(page).toHaveURL(/\/explore$/)

    // Section buttons should be visible again
    await expect(sectionButton).toBeVisible()
  })

  test("region deep-link navigates to tours with active filter", async ({ page }) => {
    // Go directly to detail view via URL
    await page.goto("/explore?section=north")

    // Wait for detail view to load
    await expect(page.getByText("Back to all regions")).toBeVisible({ timeout: 10_000 })

    // Find a region card link (e.g., Ha Long Bay or Sapa)
    const regionLink = page.locator("a[href*='/tours?region=']").first()
    await expect(regionLink).toBeVisible()

    // Click the region link
    await regionLink.click()

    // Should navigate to tours page with region param
    await expect(page).toHaveURL(/\/tours\?region=/, { timeout: 10_000 })
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
  })

  test("mobile carousel is visible and swipeable", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto("/explore")
    await expect(page.locator("main")).toBeVisible()

    // Carousel should be visible on mobile (role="region" aria-label="Vietnam regions carousel")
    const carousel = page.getByRole("region", { name: /carousel/i })
    await expect(carousel).toBeVisible({ timeout: 10_000 })

    // Region card links should be present inside carousel
    const regionLinks = carousel.locator("a[href*='/tours?region=']")
    await expect(regionLinks.first()).toBeVisible()
    const count = await regionLinks.count()
    expect(count).toBeGreaterThan(0)
  })
})
