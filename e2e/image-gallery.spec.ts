import { expect, test } from "@playwright/test"

test.describe("Image Gallery Lightbox", () => {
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

  test("opens lightbox from main image", async ({ page }) => {
    // Navigate to a cruise detail page
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cardLink = page.locator("a[href*='/cruises/']").first()
    await expect(cardLink).toBeVisible()
    await cardLink.click()
    await page.waitForURL(/\/cruises\//)
    await expect(page.locator("main")).toBeVisible()

    // Click main image to open lightbox
    const galleryButton = page.getByLabel("View full gallery")
    await expect(galleryButton).toBeVisible()
    await galleryButton.click()

    // Lightbox counter should show "1 / N"
    const counter = page.getByText(/1\s*\/\s*\d+/)
    await expect(counter).toBeVisible()
  })

  test("navigates to next image", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cardLink = page.locator("a[href*='/cruises/']").first()
    await expect(cardLink).toBeVisible()
    await cardLink.click()
    await page.waitForURL(/\/cruises\//)

    const galleryButton = page.getByLabel("View full gallery")
    await expect(galleryButton).toBeVisible()
    await galleryButton.click()

    await expect(page.getByText(/1\s*\/\s*\d+/)).toBeVisible()

    // Click next
    const nextButton = page.getByLabel("Next image")
    await expect(nextButton).toBeVisible()
    await nextButton.click()

    await expect(page.getByText(/2\s*\/\s*\d+/)).toBeVisible()
  })

  test("navigates to previous image", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cardLink = page.locator("a[href*='/cruises/']").first()
    await expect(cardLink).toBeVisible()
    await cardLink.click()
    await page.waitForURL(/\/cruises\//)

    const galleryButton = page.getByLabel("View full gallery")
    await expect(galleryButton).toBeVisible()
    await galleryButton.click()

    await expect(page.getByText(/1\s*\/\s*\d+/)).toBeVisible()

    // Go next then back
    const nextButton = page.getByLabel("Next image")
    await expect(nextButton).toBeVisible()
    await nextButton.click()
    await expect(page.getByText(/2\s*\/\s*\d+/)).toBeVisible()

    const prevButton = page.getByLabel("Previous image")
    await expect(prevButton).toBeVisible()
    await prevButton.click()
    await expect(page.getByText(/1\s*\/\s*\d+/)).toBeVisible()
  })

  test("keyboard navigation works", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cardLink = page.locator("a[href*='/cruises/']").first()
    await expect(cardLink).toBeVisible()
    await cardLink.click()
    await page.waitForURL(/\/cruises\//)

    const galleryButton = page.getByLabel("View full gallery")
    await expect(galleryButton).toBeVisible()
    await galleryButton.click()

    await expect(page.getByText(/1\s*\/\s*\d+/)).toBeVisible()

    // Press ArrowRight to go next
    await page.keyboard.press("ArrowRight")
    await expect(page.getByText(/2\s*\/\s*\d+/)).toBeVisible()

    // Press ArrowLeft to go back
    await page.keyboard.press("ArrowLeft")
    await expect(page.getByText(/1\s*\/\s*\d+/)).toBeVisible()
  })

  test("closes lightbox", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cardLink = page.locator("a[href*='/cruises/']").first()
    await expect(cardLink).toBeVisible()
    await cardLink.click()
    await page.waitForURL(/\/cruises\//)

    const galleryButton = page.getByLabel("View full gallery")
    await expect(galleryButton).toBeVisible()
    await galleryButton.click()

    const counter = page.getByText(/1\s*\/\s*\d+/)
    await expect(counter).toBeVisible()

    // Close lightbox
    const closeButton = page.getByLabel("Close gallery")
    await expect(closeButton).toBeVisible()
    await closeButton.click()

    // Counter should no longer be visible
    await expect(counter).not.toBeVisible()
  })
})
