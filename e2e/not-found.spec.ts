import { expect, test } from "@playwright/test"

test.describe("Locale-aware 404 page", () => {
  test("renders English 404 for /nonexistent-page", async ({ page }) => {
    await page.goto("/nonexistent-page")
    // Verify 404 content is visible (English is default locale)
    await expect(page.locator("h1")).toContainText("Drifted Off Course")
    // Verify navigation links exist
    await expect(page.locator('a[href="/"]').first()).toBeVisible()
  })

  test("renders Vietnamese 404 for /vi/nonexistent-page", async ({ page }) => {
    await page.goto("/vi/nonexistent-page")
    // Verify Vietnamese heading (check for Vietnamese text from notFound.heading)
    const heading = page.locator("h1")
    await expect(heading).toBeVisible()
    // The heading should NOT be English
    await expect(heading).not.toContainText("Drifted Off Course")
    // Phase 19 rewrote Vietnamese translations — heading is now more natural
    await expect(heading).toContainText("Bạn đã đi lạc đường rồi")
  })

  test("renders Korean 404 for /ko/nonexistent-page", async ({ page }) => {
    await page.goto("/ko/nonexistent-page")
    const heading = page.locator("h1")
    await expect(heading).toBeVisible()
    await expect(heading).not.toContainText("Drifted Off Course")
    await expect(heading).toContainText("페이지를 찾을 수 없습니다")
  })

  test("404 page has working homepage link", async ({ page }) => {
    await page.goto("/nonexistent-page")
    // Click back to homepage button
    const homeLink = page.locator('a[href="/"]').first()
    await homeLink.click()
    await expect(page).toHaveURL("/")
  })
})
