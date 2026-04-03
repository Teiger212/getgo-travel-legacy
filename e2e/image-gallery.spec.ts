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
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cardLink = page.locator("a[href*='/cruises/']").first()
    await expect(cardLink).toBeVisible()
    await cardLink.click()
    await page.waitForURL(/\/cruises\//)
    await expect(page.locator("main")).toBeVisible()

    const galleryButton = page.getByLabel("View full gallery")
    await expect(galleryButton).toBeVisible()
    await galleryButton.click()

    // Lightbox counter inside the dialog — scope to avoid matching error overlays
    const dialog = page.locator("[data-slot='dialog-content']")
    const counter = dialog.getByText(/1\s*\/\s*\d+/)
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

    const dialog = page.locator("[data-slot='dialog-content']")
    await expect(dialog.getByText(/1\s*\/\s*\d+/)).toBeVisible()

    const nextButton = page.getByLabel("Next image")
    await expect(nextButton).toBeVisible()
    await nextButton.click()

    await expect(dialog.getByText(/2\s*\/\s*\d+/)).toBeVisible()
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

    const dialog = page.locator("[data-slot='dialog-content']")
    await expect(dialog.getByText(/1\s*\/\s*\d+/)).toBeVisible()

    const nextButton = page.getByLabel("Next image")
    await expect(nextButton).toBeVisible()
    await nextButton.click()
    await expect(dialog.getByText(/2\s*\/\s*\d+/)).toBeVisible()

    const prevButton = page.getByLabel("Previous image")
    await expect(prevButton).toBeVisible()
    await prevButton.click()
    await expect(dialog.getByText(/1\s*\/\s*\d+/)).toBeVisible()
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

    const dialog = page.locator("[data-slot='dialog-content']")
    await expect(dialog.getByText(/1\s*\/\s*\d+/)).toBeVisible()

    await page.keyboard.press("ArrowRight")
    await expect(dialog.getByText(/2\s*\/\s*\d+/)).toBeVisible()

    await page.keyboard.press("ArrowLeft")
    await expect(dialog.getByText(/1\s*\/\s*\d+/)).toBeVisible()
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

    const dialog = page.locator("[data-slot='dialog-content']")
    await expect(dialog.getByText(/1\s*\/\s*\d+/)).toBeVisible()

    const closeButton = page.getByLabel("Close gallery")
    await expect(closeButton).toBeVisible()
    await closeButton.click()

    await expect(dialog).not.toBeVisible()
  })
})
