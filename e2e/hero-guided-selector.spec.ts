import { expect, test } from "@playwright/test"

// Skipped 2026-08-18: the guided selector was removed from the hero in the homepage
// redesign (PRD D1 — component kept, placement TBD). Re-enable when it lands elsewhere.
test.describe
  .skip("HeroGuidedSelector", () => {
    let pageErrors: Error[] = []

    test.beforeEach(async ({ page }) => {
      pageErrors = []
      page.on("pageerror", (error) => {
        pageErrors.push(error)
      })
      await page.goto("/")
      await expect(page.locator("main")).toBeVisible()
    })

    test.afterEach(async () => {
      expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
    })

    test("renders step 1 on homepage", async ({ page }) => {
      await expect(page.getByText(/step 1 of 3/i)).toBeVisible()
      await expect(page.getByText(/how long is your trip/i)).toBeVisible()
      await expect(page.getByRole("button", { name: /2.+3 days/i })).toBeVisible()
      await expect(page.getByRole("button", { name: /4.+7 days/i })).toBeVisible()
      await expect(page.getByRole("button", { name: /8\+/i })).toBeVisible()
    })

    test("advances to step 2 on selection", async ({ page }) => {
      await page.getByRole("button", { name: /4.+7 days/i }).click()
      await expect(page.getByText(/step 2 of 3/i)).toBeVisible()
      await expect(page.getByText(/what.+budget/i)).toBeVisible()
      await expect(page.getByRole("button", { name: /value/i })).toBeVisible()
      await expect(page.getByRole("button", { name: /mid.range/i })).toBeVisible()
      await expect(page.getByRole("button", { name: /luxury/i })).toBeVisible()
    })

    test("advances to step 3 on step 2 selection", async ({ page }) => {
      await page.getByRole("button", { name: /4.+7 days/i }).click()
      await page.getByRole("button", { name: /mid.range/i }).click()
      await expect(page.getByText(/step 3 of 3/i)).toBeVisible()
      await expect(page.getByText(/traveling with/i)).toBeVisible()
      await expect(page.getByRole("button", { name: /just me/i })).toBeVisible()
      await expect(page.getByRole("button", { name: /my partner/i })).toBeVisible()
      await expect(page.getByRole("button", { name: /family/i })).toBeVisible()
      await expect(page.getByRole("button", { name: /group of friends/i })).toBeVisible()
    })

    test("back button returns to previous step", async ({ page }) => {
      await page.getByRole("button", { name: /4.+7 days/i }).click()
      await expect(page.getByText(/step 2 of 3/i)).toBeVisible()

      await page.getByRole("button", { name: /back/i }).click()
      await expect(page.getByText(/step 1 of 3/i)).toBeVisible()
      await expect(page.getByText(/how long is your trip/i)).toBeVisible()
    })

    test("short trip routes to /cruises with params", async ({ page }) => {
      await page.getByRole("button", { name: /2.+3 days/i }).click()
      await page.getByRole("button", { name: /value/i }).click()
      await page.getByRole("button", { name: /my partner/i }).click()

      await page.waitForURL(/\/cruises/, { timeout: 5_000 })
      const url = page.url()
      expect(url).toMatch(/price=under100/)
      expect(url).toMatch(/bestFor=couples/)
      expect(url).not.toMatch(/duration=/)
    })

    test("medium trip routes to /tours with params", async ({ page }) => {
      await page.getByRole("button", { name: /4.+7 days/i }).click()
      await page.getByRole("button", { name: /mid.range/i }).click()
      await page.getByRole("button", { name: /family/i }).click()

      await page.waitForURL(/\/tours/, { timeout: 5_000 })
      const url = page.url()
      expect(url).toMatch(/price=100to300/)
      expect(url).toMatch(/bestFor=families/)
      expect(url).toMatch(/duration=medium/)
    })

    test("long trip routes to /tours with params", async ({ page }) => {
      await page.getByRole("button", { name: /8\+/i }).click()
      await page.getByRole("button", { name: /luxury/i }).click()
      await page.getByRole("button", { name: /just me/i }).click()

      await page.waitForURL(/\/tours/, { timeout: 5_000 })
      const url = page.url()
      expect(url).toMatch(/price=300plus/)
      expect(url).toMatch(/bestFor=solo/)
      expect(url).toMatch(/duration=long/)
    })

    test("shows finding trips spinner before navigation", async ({ page }) => {
      await page.getByRole("button", { name: /2.+3 days/i }).click()
      await page.getByRole("button", { name: /value/i }).click()

      // Intercept navigation so we can observe the spinner
      await page.route(/\/(cruises|tours)/, (route) => route.fulfill({ status: 200, body: "" }))
      await page.getByRole("button", { name: /just me/i }).click()

      await expect(page.getByText(/finding your trips/i)).toBeVisible()
    })
  })
