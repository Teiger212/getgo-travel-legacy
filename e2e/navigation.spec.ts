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
    // Region cards are only visible below lg breakpoint
    await page.setViewportSize({ width: 375, height: 812 })

    await page.goto("/explore")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()

    // Region cards should be visible on mobile
    const regionCards = page.locator("main a[href*='/cruises'], main a[href*='/tours?region=']")
    await expect(regionCards.first()).toBeVisible()
    const count = await regionCards.count()
    expect(count).toBeGreaterThan(0)

    // Click the first region card and verify navigation
    await regionCards.first().click()
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
  })
})
