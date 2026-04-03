import { expect, test } from "@playwright/test"

test.describe("Cruise Filters", () => {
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

  test("location filter updates URL via checkbox", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Desktop sidebar (hidden lg:block) has accordion sections with checkboxes
    const sidebar = page.locator(".hidden.lg\\:block")
    const halongCheckbox = sidebar.locator("#location-halong").first()
    await expect(halongCheckbox).toBeVisible()
    await halongCheckbox.click()

    await expect(page).toHaveURL(/location=halong/)
  })

  test("rating filter updates URL via checkbox", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const sidebar = page.locator(".hidden.lg\\:block")
    const ratingCheckbox = sidebar.locator("#rating-4plus").first()
    await expect(ratingCheckbox).toBeVisible()
    await ratingCheckbox.click()

    await expect(page).toHaveURL(/rating=4plus/)
  })

  test("sort filter updates URL", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Sort dropdown is in the desktop sidebar area
    const sidebar = page.locator(".hidden.lg\\:block")
    const sortTrigger = sidebar.locator("button[data-slot='select-trigger']").first()
    await expect(sortTrigger).toBeVisible()
    await sortTrigger.click()

    const priceOption = page.getByRole("option", { name: /low.*high/i })
    await expect(priceOption).toBeVisible()
    await priceOption.click()

    await expect(page).toHaveURL(/sort=price-asc/)
  })

  test("clear filters resets URL", async ({ page }) => {
    await page.goto("/cruises?location=halong")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Clear all button appears when filters are active
    const sidebar = page.locator(".hidden.lg\\:block")
    const clearButton = sidebar.getByRole("button", { name: /clear/i })
    await expect(clearButton).toBeVisible()
    await clearButton.click()

    await expect(page).not.toHaveURL(/location=/)
  })
})
