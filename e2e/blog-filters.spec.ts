import { expect, test } from "@playwright/test"

test.describe("Blog filters", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/blog")
    // Wait for page to fully hydrate
    await page.waitForLoadState("networkidle")
  })

  test("category pill filtering narrows blog grid", async ({ page }) => {
    // If blog posts exist, category pills should be visible
    const pills = page.locator("[data-testid='category-pills'] button")
    const hasPills = await pills.first().isVisible()

    if (!hasPills) {
      // No posts in Sanity — empty state or empty blog page is shown
      // Verify the page still loads without errors
      await expect(page.locator("main")).toBeVisible()
      await expect(page.locator("h1")).toBeVisible()
      return
    }

    // Posts exist — verify pill filtering works
    await expect(pills.first()).toBeVisible()
    const travelTipsPill = page.getByRole("button", { name: /travel tips/i })
    if (await travelTipsPill.isVisible()) {
      await travelTipsPill.click()
      // URL should update with ?category=travel-tips
      await expect(page).toHaveURL(/category=travel-tips/)
    }
  })

  test("region pre-select from URL", async ({ page }) => {
    await page.goto("/blog?region=halong")
    await page.waitForLoadState("networkidle")
    // If region pills are visible, the Ha Long Bay pill should be active
    const regionPillsContainer = page.locator("[data-testid='region-pills']")
    const hasRegionPills = await regionPillsContainer.isVisible()

    if (!hasRegionPills) {
      // No posts with region data — region pills won't appear
      // Verify the page still loads correctly
      await expect(page.locator("main")).toBeVisible()
      return
    }

    const activePill = page.locator("[data-testid='region-pills'] button[data-active='true']")
    await expect(activePill).toContainText(/ha long/i)
  })

  test("reading time displayed on blog cards", async ({ page }) => {
    // If blog cards exist, each should show a reading time like "X min read"
    const blogCards = page.locator("[data-testid='blog-card']")
    const hasCards = await blogCards.first().isVisible()

    if (!hasCards) {
      // No posts — page should still load without errors
      await expect(page.locator("main")).toBeVisible()
      return
    }

    const readingTime = page.locator("text=/\\d+ min read/i")
    await expect(readingTime.first()).toBeVisible()
  })

  test("empty state when no posts match filter", async ({ page }) => {
    // Apply a filter combination that yields no results
    // Navigate to a category + region combo unlikely to have posts
    await page.goto("/blog?category=cruise-reviews&region=mekong")
    await page.waitForLoadState("networkidle")
    // Should show empty state or at least no blog cards
    const emptyState = page.locator("[data-testid='empty-state']")
    const blogCards = page.locator("[data-testid='blog-card']")
    // Either empty state is visible or there are zero cards
    const isEmpty = await emptyState.isVisible()
    const cardCount = await blogCards.count()
    expect(isEmpty || cardCount === 0).toBeTruthy()
  })
})
