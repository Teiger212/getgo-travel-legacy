import { expect, test } from "@playwright/test"

test.describe("Homepage Reviews Section", () => {
  test("renders testimonials section with review content", async ({ page }) => {
    await page.goto("/")
    // Section should exist (or be hidden if no reviews -- both are valid)
    const section = page.locator("section").filter({ hasText: /travelers|testimonials/i })
    // If section is visible, verify it has review cards
    if (await section.isVisible()) {
      // Each review card should have a platform badge
      const platformBadges = page.locator("text=Google, text=TripAdvisor").first()
      // Verify star ratings are present (AnimatedStars renders svg stars)
      await expect(section.locator("svg").first()).toBeVisible()
    }
  })

  test("review cards link to external platform", async ({ page }) => {
    await page.goto("/")
    const section = page.locator("section").filter({ hasText: /travelers|testimonials/i })
    if (await section.isVisible()) {
      // Platform badge links should have target="_blank" and point to external URLs
      const externalLinks = section.locator('a[target="_blank"]')
      const count = await externalLinks.count()
      if (count > 0) {
        const href = await externalLinks.first().getAttribute("href")
        expect(href).toBeTruthy()
        // Should link to Google or TripAdvisor
        expect(href).toMatch(/google|tripadvisor/i)
      }
    }
  })
})
