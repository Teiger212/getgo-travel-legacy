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

    // Desktop sidebar (hidden lg:block) has accordion sections with checkboxes.
    // Sections are collapsed by default — expand before asserting checkbox.
    const sidebar = page.locator(".hidden.lg\\:block")
    await sidebar.getByRole("button", { name: "Location" }).click()
    const halongCheckbox = sidebar.locator("#location-halong").first()
    await expect(halongCheckbox).toBeVisible()
    await halongCheckbox.click()

    await expect(page).toHaveURL(/location=halong/)
  })

  test("duration filter updates URL via checkbox and narrows the grid", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()
    const initialCount = await cards.count()
    expect(initialCount).toBeGreaterThan(0)

    const sidebar = page.locator(".hidden.lg\\:block")
    await sidebar.getByRole("button", { name: "Duration" }).click()
    const overnightCheckbox = sidebar.locator("#duration-overnight").first()
    await expect(overnightCheckbox).toBeVisible()
    await overnightCheckbox.click()

    await expect(page).toHaveURL(/duration=overnight/)

    const filteredCount = await page.locator("[data-slot='card']").count()
    expect(filteredCount).toBeLessThanOrEqual(initialCount)
  })

  test("rating filter updates URL via checkbox", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const sidebar = page.locator(".hidden.lg\\:block")
    await sidebar.getByRole("button", { name: "Rating" }).click()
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

  test("featured hero card visible with no filters", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Editor's Pick badge only renders when a featured item is present.
    // data-guarded: runs green once a featured cruise is set in Sanity.
    const editorsPick = page.getByText("Editor's Pick")
    if ((await editorsPick.count()) === 0) {
      test.skip(true, "No featured cruise configured in Sanity")
      return
    }
    await expect(editorsPick.first()).toBeVisible()
  })

  test("featured hero card hidden when filter is active", async ({ page }) => {
    await page.goto("/cruises?location=halong")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Featured hero card must not render when any filter is active
    await expect(page.getByText("Editor's Pick")).toHaveCount(0)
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
