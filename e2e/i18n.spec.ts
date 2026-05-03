import { expect, test } from "@playwright/test"

test.describe("i18n Language Switcher", () => {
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

  test("language switcher shows only enabled locales", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    // Open the language switcher popover
    const langButton = page.locator("button").filter({ has: page.locator("svg.lucide-globe") })
    await langButton.click()

    const popover = page.locator("[data-slot='popover-content']")
    await expect(popover).toBeVisible()

    // Phase 19 reduced switcher to en + vi only
    const localeButtons = popover.locator("button[type='button']")
    await expect(localeButtons).toHaveCount(2)

    // Only English and Vietnamese visible
    await expect(popover.getByText("English")).toBeVisible()
    await expect(popover.getByText("Tiếng Việt")).toBeVisible()

    // Disabled locales not in switcher
    await expect(popover.getByText("中文")).not.toBeVisible()
    await expect(popover.getByText("한국어")).not.toBeVisible()
    await expect(popover.getByText("日本語")).not.toBeVisible()
  })

  test("locale switching preserves route path", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    // Open the language switcher popover
    const langButton = page.locator("button").filter({ has: page.locator("svg.lucide-globe") })
    await langButton.click()

    const popover = page.locator("[data-slot='popover-content']")
    await expect(popover).toBeVisible()

    // Click the Vietnamese option
    await popover.getByText("Tiếng Việt").click()

    // URL should change to /vi/cruises (path preserved)
    await page.waitForURL(/\/vi\/cruises/)
    await page.waitForLoadState("networkidle")
    await expect(page.locator("html")).toHaveAttribute("lang", "vi")

    // Page content should still be visible
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
  })

  test("disabled locale routes render content", async ({ page }) => {
    // Korean is in the languages array but not shown as "enabled" in switcher order
    // Direct navigation to /ko/tours should still work
    await page.goto("/ko/tours")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("html")).toHaveAttribute("lang", "ko")
  })

  test("Vietnamese homepage renders with correct lang", async ({ page }) => {
    await page.goto("/vi")
    await expect(page.locator("html")).toHaveAttribute("lang", "vi")
    await expect(page.locator("main")).toBeVisible()
    const title = await page.title()
    expect(title).toBeTruthy()
  })
})
