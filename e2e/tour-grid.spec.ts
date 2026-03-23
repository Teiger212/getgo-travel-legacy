import { expect, test } from "@playwright/test"

test.describe("Tour Grid Filters", () => {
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

  test("tour page loads with cards", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()
    const count = await cards.count()
    expect(count).toBeGreaterThan(0)
  })

  test("region filter updates URL", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Desktop filter bar - region is the first SelectTrigger
    const desktopFilterBar = page.locator(".hidden.md\\:flex")
    const selectTriggers = desktopFilterBar.locator("button[data-slot='select-trigger']")
    const regionTrigger = selectTriggers.nth(0)
    await expect(regionTrigger).toBeVisible()
    await regionTrigger.click()

    // Select any non-"all" region option (skip the first "All" option)
    const options = page.getByRole("option")
    await expect(options.first()).toBeVisible()
    // Click the second option (first actual region)
    await options.nth(1).click()

    await expect(page).toHaveURL(/region=/)
  })

  test("duration filter updates URL", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const desktopFilterBar = page.locator(".hidden.md\\:flex")
    const selectTriggers = desktopFilterBar.locator("button[data-slot='select-trigger']")
    const durationTrigger = selectTriggers.nth(1)
    await expect(durationTrigger).toBeVisible()
    await durationTrigger.click()

    // Select a non-"all" duration option
    const options = page.getByRole("option")
    await expect(options.first()).toBeVisible()
    await options.nth(1).click()

    await expect(page).toHaveURL(/duration=/)
  })

  test("sort filter updates URL", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const desktopFilterBar = page.locator(".hidden.md\\:flex")
    const selectTriggers = desktopFilterBar.locator("button[data-slot='select-trigger']")
    // Sort is the last trigger (after divider)
    const sortTrigger = selectTriggers.nth(2)
    await expect(sortTrigger).toBeVisible()
    await sortTrigger.click()

    const priceOption = page.getByRole("option", { name: /low.*high/i })
    await expect(priceOption).toBeVisible()
    await priceOption.click()

    await expect(page).toHaveURL(/sort=price-asc/)
  })
})
