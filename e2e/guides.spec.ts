import { expect, test } from "@playwright/test"

test.describe("Guides section", () => {
  test("guides listing page loads with title and breadcrumb", async ({ page }) => {
    await page.goto("/guides")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
    // Page title should not be the fallback "Untitled"
    const title = await page.title()
    expect(title).toBeTruthy()
    expect(title.toLowerCase()).toContain("guide")
  })

  test("guides listing renders empty state OR cards (no JS errors)", async ({ page }) => {
    const pageErrors: Error[] = []
    page.on("pageerror", (e) => pageErrors.push(e))

    await page.goto("/guides")
    await expect(page.locator("main")).toBeVisible()

    // Either the empty state OR at least one guide card should be present
    const emptyHeading = page.getByText(/coming soon/i)
    const anyCard = page.locator("a[href^='/guides/']")
    await expect(emptyHeading.or(anyCard.first())).toBeVisible()

    expect(pageErrors).toHaveLength(0)
  })

  test("cruise detail page shows the related-guides CTA linking to the hub", async ({ page }) => {
    // Find any cruise to test against — fall back to the listing if no specific slug is known
    await page.goto("/cruises")
    const firstCruiseLink = page.locator("a[href^='/cruises/']").first()
    await firstCruiseLink.waitFor({ state: "visible" })
    await firstCruiseLink.click()

    // CTA copy comes from the guides namespace ("Not sure where to book?")
    const ctaLink = page.getByRole("link", {
      name: /honest guide/i,
    })
    await expect(ctaLink).toBeVisible()
    await expect(ctaLink).toHaveAttribute("href", /\/guides\/how-to-book-a-vietnam-tour/)
  })
})
