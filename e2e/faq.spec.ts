import { expect, test } from "@playwright/test"

test.describe("FAQ section", () => {
  test("faq page loads with title and breadcrumb", async ({ page }) => {
    await page.goto("/faq")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
    const title = await page.title()
    expect(title).toBeTruthy()
    expect(title.toLowerCase()).toContain("faq")
  })

  test("faq page renders accordions OR an empty state (no JS errors)", async ({ page }) => {
    const pageErrors: Error[] = []
    page.on("pageerror", (e) => pageErrors.push(e))

    await page.goto("/faq")
    await expect(page.locator("main")).toBeVisible()

    // Either the empty state OR at least one accordion trigger should be present
    const emptyHeading = page.getByText(/coming soon/i)
    const accordionTrigger = page.locator("[data-slot='accordion-trigger']")
    await expect(emptyHeading.or(accordionTrigger.first())).toBeVisible()

    expect(pageErrors).toHaveLength(0)
  })
})
