import { expect, test } from "@playwright/test"

test.describe("Smoke Tests", () => {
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

  test("homepage loads", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()
    const title = await page.title()
    expect(title).toBeTruthy()
  })

  test("cruises listing loads", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
    const title = await page.title()
    expect(title).toBeTruthy()
  })

  test("tours listing loads", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
    const title = await page.title()
    expect(title).toBeTruthy()
  })

  test("blog listing loads", async ({ page }) => {
    await page.goto("/blog")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
    const title = await page.title()
    expect(title).toBeTruthy()
  })

  test("explore page loads", async ({ page }) => {
    await page.goto("/explore")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
    const title = await page.title()
    expect(title).toBeTruthy()
  })

  test("about page loads", async ({ page }) => {
    await page.goto("/about")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
    const title = await page.title()
    expect(title).toBeTruthy()
  })

  test("contact page loads", async ({ page }) => {
    await page.goto("/contact")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
    const title = await page.title()
    expect(title).toBeTruthy()
  })

  test("cruise detail page loads via navigation", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    // Click the first cruise product card (full-card link)
    const cardLink = page.locator("a[href*='/cruises/']").first()
    await expect(cardLink).toBeVisible()
    await cardLink.click()

    await page.waitForURL(/\/cruises\//)
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
  })

  test("tour detail page loads via navigation", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("main")).toBeVisible()

    // Click the first tour product card (full-card link)
    const cardLink = page.locator("a[href*='/tours/']").first()
    await expect(cardLink).toBeVisible()
    await cardLink.click()

    await page.waitForURL(/\/tours\//)
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
  })

  test("privacy page loads", async ({ page }) => {
    await page.goto("/privacy")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toContainText(/privacy policy/i)
    const title = await page.title()
    expect(title).toBeTruthy()
  })

  test("terms page loads", async ({ page }) => {
    await page.goto("/terms")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toContainText(/terms of service/i)
    const title = await page.title()
    expect(title).toBeTruthy()
  })

  // TODO: Re-enable when blog posts exist in Sanity.
  // Blog [slug] pages with 0 posts hit Next.js "static to dynamic at runtime"
  // error because sanityFetch calls draftMode()/headers() on an SSG page that
  // was never pre-rendered. Tracked for Phase 7 (Blog Infrastructure).
  test.skip("blog post page loads via navigation", async ({ page }) => {
    await page.goto("/blog")
    await expect(page.locator("main")).toBeVisible()

    const articleLink = page.locator("main a[href*='/blog/']").first()
    await expect(articleLink).toBeVisible()
    await articleLink.click()

    await page.waitForURL(/\/blog\//)
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()
  })
})
