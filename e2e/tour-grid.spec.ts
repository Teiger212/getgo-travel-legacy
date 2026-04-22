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

    // The desktop sidebar uses accordion sections collapsed by default — expand
    // Region before asserting on its checkbox, matching cruise-filters.spec.ts.
    // The previous count()-then-skip pattern silently skipped every run because
    // the accordion's children aren't queryable until the trigger is clicked.
    const sidebar = page.locator(".hidden.lg\\:block")
    await sidebar.getByRole("button", { name: /region/i }).click()
    const firstRegion = sidebar.locator("[id^='region-']").first()
    await expect(firstRegion).toBeVisible({ timeout: 10_000 })
    await firstRegion.click()

    await expect(page).toHaveURL(/region=/)
  })

  test("duration filter updates URL via checkbox", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()

    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const sidebar = page.locator(".hidden.lg\\:block")
    await sidebar.getByRole("button", { name: /duration/i }).click()
    const firstDuration = sidebar.locator("[id^='duration-']").first()
    await expect(firstDuration).toBeVisible({ timeout: 10_000 })
    await firstDuration.click()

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
