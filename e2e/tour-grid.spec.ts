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

  test("region filter updates URL via checkbox", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Desktop sidebar (hidden lg:block) has accordion sections with checkboxes
    // Region checkboxes use id="region-{value}" pattern
    const sidebar = page.locator(".hidden.lg\\:block")
    const regionCheckboxes = sidebar.locator("[id^='region-']")
    const count = await regionCheckboxes.count()
    if (count === 0) {
      // data-guarded: runs green as soon as tours have region metadata in Sanity.
      test.skip(true, "No region filter options available")
      return
    }
    await regionCheckboxes.first().click()

    await expect(page).toHaveURL(/region=/)
  })

  test("duration filter updates URL via checkbox", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const sidebar = page.locator(".hidden.lg\\:block")
    const durationCheckboxes = sidebar.locator("[id^='duration-']")
    const count = await durationCheckboxes.count()
    if (count === 0) {
      // data-guarded: runs green as soon as tours expose duration buckets in Sanity.
      test.skip(true, "No duration filter options available")
      return
    }
    await durationCheckboxes.first().click()

    await expect(page).toHaveURL(/duration=/)
  })

  test("featured hero card visible with no filters", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const editorsPick = page.getByText("Editor's Pick")
    if ((await editorsPick.count()) === 0) {
      // data-guarded: runs green once a featured tour is set in Sanity.
      test.skip(true, "No featured tour configured in Sanity")
      return
    }
    await expect(editorsPick.first()).toBeVisible()
  })

  test("featured hero card hidden when filter is active", async ({ page }) => {
    await page.goto("/tours?duration=day")
    await expect(page.locator("main")).toBeVisible()

    await expect(page.getByText("Editor's Pick")).toHaveCount(0)
  })

  test("sort filter updates URL", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const sidebar = page.locator(".hidden.lg\\:block")
    const sortTrigger = sidebar.locator("button[data-slot='select-trigger']").first()
    await expect(sortTrigger).toBeVisible()
    await sortTrigger.click()

    const priceOption = page.getByRole("option", { name: /low.*high/i })
    await expect(priceOption).toBeVisible()
    await priceOption.click()

    await expect(page).toHaveURL(/sort=price-asc/)
  })
})
