import type { Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

/**
 * Navigate to the first cruise detail page. Returns false if no cruises are available.
 */
async function navigateToCruiseDetail(page: Page): Promise<boolean> {
  await page.goto("/cruises")
  await expect(page.locator("main")).toBeVisible()
  const cardLink = page.locator("a[href*='/cruises/']").first()
  const hasCards = await cardLink.isVisible().catch(() => false)
  if (!hasCards) return false
  await cardLink.click()
  await page.waitForURL(/\/cruises\//)
  return true
}

// Skipped: BookingStub replaced with InquirySidebar (inquiry-only launch). Restore when Phase 23 ships.
test.describe
  .skip("BookingStub Interactions", () => {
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

    test("guest counter increments and updates URL", async ({ page }) => {
      const loaded = await navigateToCruiseDetail(page)
      if (!loaded) {
        return test.skip()
      }

      // BookingStub is hidden lg:block — Desktop Chrome viewport (1280x720) is ≥1024px, so visible
      const increaseBtn = page.getByLabel(/increase guests/i)
      const bookingVisible = await increaseBtn.isVisible().catch(() => false)
      if (!bookingVisible) {
        return test.skip()
      }

      // Default count is 2
      const counter = page.locator("[aria-live='polite']")
      await expect(counter).toHaveText("2")

      // Increment to 3
      await increaseBtn.click()
      await expect(counter).toHaveText("3")
      await expect(page).toHaveURL(/guests=3/)
    })

    test("guest counter decrements and updates URL", async ({ page }) => {
      const loaded = await navigateToCruiseDetail(page)
      if (!loaded) {
        return test.skip()
      }

      const increaseBtn = page.getByLabel(/increase guests/i)
      const bookingVisible = await increaseBtn.isVisible().catch(() => false)
      if (!bookingVisible) {
        return test.skip()
      }

      const counter = page.locator("[aria-live='polite']")
      await expect(counter).toHaveText("2")

      // Decrement to 1
      const decreaseBtn = page.getByLabel(/decrease guests/i)
      await decreaseBtn.click()
      await expect(counter).toHaveText("1")
      await expect(page).toHaveURL(/guests=1/)
    })

    test("guest counter cannot go below 1", async ({ page }) => {
      const loaded = await navigateToCruiseDetail(page)
      if (!loaded) {
        return test.skip()
      }

      const increaseBtn = page.getByLabel(/increase guests/i)
      const bookingVisible = await increaseBtn.isVisible().catch(() => false)
      if (!bookingVisible) {
        return test.skip()
      }

      // Decrement from 2 to 1
      const decreaseBtn = page.getByLabel(/decrease guests/i)
      const counter = page.locator("[aria-live='polite']")
      await decreaseBtn.click()
      await expect(counter).toHaveText("1")

      // Decrease button should now be disabled (lower bound)
      await expect(decreaseBtn).toBeDisabled()
    })

    test("cabin selection updates URL", async ({ page }) => {
      const loaded = await navigateToCruiseDetail(page)
      if (!loaded) {
        return test.skip()
      }

      const increaseBtn = page.getByLabel(/increase guests/i)
      const bookingVisible = await increaseBtn.isVisible().catch(() => false)
      if (!bookingVisible) {
        return test.skip()
      }

      const cabinGroup = page.getByRole("radiogroup")
      const cabinsVisible = await cabinGroup.isVisible().catch(() => false)
      if (!cabinsVisible) {
        return test.skip()
      }

      const cabins = cabinGroup.locator("[role='radio']")
      const cabinCount = await cabins.count()

      // First cabin should be selected by default (aria-checked="true")
      await expect(cabins.first()).toHaveAttribute("aria-checked", "true")

      if (cabinCount > 1) {
        // Click second cabin and verify URL updates
        await cabins.nth(1).click()
        await expect(page).toHaveURL(/cabin=/)
        await expect(cabins.nth(1)).toHaveAttribute("aria-checked", "true")
      }
    })

    test("Request to Book navigates to contact with encoded params", async ({ page }) => {
      const loaded = await navigateToCruiseDetail(page)
      if (!loaded) {
        return test.skip()
      }

      const increaseBtn = page.getByLabel(/increase guests/i)
      const bookingVisible = await increaseBtn.isVisible().catch(() => false)
      if (!bookingVisible) {
        return test.skip()
      }

      // Click the CTA button (role="button", not a link)
      const bookBtn = page.getByRole("button", { name: /request to book/i })
      await expect(bookBtn).toBeVisible()
      await bookBtn.click()

      // Should navigate to /contact with booking params
      await page.waitForURL(/\/contact/)
      const url = page.url()

      expect(url).toMatch(/product=/)
      expect(url).toMatch(/type=cruise/)
      expect(url).toMatch(/cabin=/)
      expect(url).toMatch(/guests=/)

      // Product name should be URL-encoded (no raw spaces)
      expect(url).not.toMatch(/product=[^&]*\s/)
    })
  })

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

    // Banner should be visible with decoded product name
    const banner = page.locator(".bg-muted.rounded-lg")
    await expect(banner).toBeVisible()
    await expect(page.getByText("Ha Long Bay Cruise")).toBeVisible()

    // Detail lines within the banner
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

    // Product banner should be visible
    await expect(page.getByText("Quick Inquiry")).toBeVisible()

    // Cabin/guests/checkin detail rows should NOT be visible (no params passed)
    const banner = page.locator(".bg-muted.rounded-lg")
    await expect(banner).toBeVisible()
    // The detail section only renders when cabin || guests || checkin is set
    const detailSection = banner.locator(".space-y-0\\.5")
    await expect(detailSection).not.toBeVisible()

    // Message textarea should be empty (no booking details to pre-fill)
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

    // Wait for react-hook-form to hydrate default values into textarea
    const messageField = page.locator("#message")
    await expect(messageField).not.toHaveValue("", { timeout: 5_000 })
    const messageValue = await messageField.inputValue()
    expect(messageValue).toContain("premium deluxe")
  })
})
