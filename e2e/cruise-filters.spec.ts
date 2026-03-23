import { expect, test } from "@playwright/test"

test.describe("Cruise Filters - Extended", () => {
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

  test("location filter updates URL", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    // Wait for cruise cards to load
    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Desktop filter bar - location is the first SelectTrigger (index 0)
    const desktopFilterBar = page.locator(".hidden.md\\:flex")
    const selectTriggers = desktopFilterBar.locator("button[data-slot='select-trigger']")
    const locationTrigger = selectTriggers.nth(0)
    await expect(locationTrigger).toBeVisible()
    await locationTrigger.click()

    const halongOption = page.getByRole("option", { name: /ha long bay/i })
    await expect(halongOption).toBeVisible()
    await halongOption.click()

    await expect(page).toHaveURL(/location=halong/)
  })

  test("rating filter updates URL", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const desktopFilterBar = page.locator(".hidden.md\\:flex")
    const selectTriggers = desktopFilterBar.locator("button[data-slot='select-trigger']")
    const ratingTrigger = selectTriggers.nth(2)
    await expect(ratingTrigger).toBeVisible()
    await ratingTrigger.click()

    const ratingOption = page.getByRole("option", { name: /4\+/i })
    await expect(ratingOption).toBeVisible()
    await ratingOption.click()

    await expect(page).toHaveURL(/rating=4plus/)
  })

  test("sort filter updates URL", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const desktopFilterBar = page.locator(".hidden.md\\:flex")
    const selectTriggers = desktopFilterBar.locator("button[data-slot='select-trigger']")
    const sortTrigger = selectTriggers.nth(3)
    await expect(sortTrigger).toBeVisible()
    await sortTrigger.click()

    const priceOption = page.getByRole("option", { name: /low.*high/i })
    await expect(priceOption).toBeVisible()
    await priceOption.click()

    await expect(page).toHaveURL(/sort=price-asc/)
  })

  test("clear filters resets URL", async ({ page }) => {
    // Start with a filter applied
    await page.goto("/cruises?location=halong")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Find and click clear filters button
    const clearButton = page.getByRole("button", { name: /clear/i })
    await expect(clearButton).toBeVisible()
    await clearButton.click()

    // URL should no longer contain location param
    await expect(page).not.toHaveURL(/location=/)
  })
})
