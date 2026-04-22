import { expect, test } from "@playwright/test"

// Contact form pre-fill from booking URL params. This replaces the original
// booking-stub.spec.ts — the BookingStub UI was removed for the inquiry-only
// launch, but the URL-param entry point (/contact?product=…&type=…&cabin=…)
// is still the glue between any inquiry CTA and the contact form.

test.describe("Contact Form Pre-Fill from Booking", () => {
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

  test("pre-fill with all booking params shows banner and details", async ({ page }) => {
    await page.goto(
      "/contact?product=Ha+Long+Bay+Cruise&type=cruise&cabin=deluxe&guests=3&checkin=2026-05-15",
    )
    await expect(page.locator("main")).toBeVisible()

    const banner = page.locator(".bg-muted.rounded-lg")
    await expect(banner).toBeVisible()
    await expect(page.getByText("Ha Long Bay Cruise")).toBeVisible()

    await expect(banner.getByText(/deluxe/i)).toBeVisible()
    await expect(banner.getByText("3")).toBeVisible()
    await expect(banner.getByText("2026-05-15")).toBeVisible()

    // Wait for react-hook-form to hydrate default values into textarea
    const messageField = page.locator("#message")
    await expect(messageField).not.toHaveValue("", { timeout: 5_000 })
    const messageValue = await messageField.inputValue()
    expect(messageValue).toContain("deluxe")
    expect(messageValue).toContain("3")
    expect(messageValue).toContain("2026-05-15")
  })

  test("pre-fill with product only shows banner without details", async ({ page }) => {
    await page.goto("/contact?product=Quick+Inquiry&type=tour")
    await expect(page.locator("main")).toBeVisible()

    await expect(page.getByText("Quick Inquiry")).toBeVisible()

    const banner = page.locator(".bg-muted.rounded-lg")
    await expect(banner).toBeVisible()
    const detailSection = banner.locator(".space-y-0\\.5")
    await expect(detailSection).not.toBeVisible()

    const messageValue = await page.locator("#message").inputValue()
    expect(messageValue).toBe("")
  })

  test("pre-fill with URL-encoded special characters", async ({ page }) => {
    await page.goto(
      "/contact?product=Lan+Ha+Bay+%26+Cat+Ba&type=cruise&cabin=premium+deluxe&guests=4",
    )
    await expect(page.locator("main")).toBeVisible()

    // Product name should be properly decoded (& from %26)
    await expect(page.getByText("Lan Ha Bay & Cat Ba")).toBeVisible()

    const messageField = page.locator("#message")
    await expect(messageField).not.toHaveValue("", { timeout: 5_000 })
    const messageValue = await messageField.inputValue()
    expect(messageValue).toContain("premium deluxe")
  })
})
