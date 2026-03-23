import { expect, test } from "@playwright/test"

test.describe("Contact Form", () => {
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

  test("shows validation errors on empty submission", async ({ page }) => {
    await page.goto("/contact")
    await expect(page.locator("main")).toBeVisible()

    const submitButton = page.locator("button[type='submit']")
    await expect(submitButton).toBeVisible()
    await submitButton.click()

    const errors = page.locator("p.text-destructive")
    await expect(errors.first()).toBeVisible()
    await expect(page.getByText("Name is required")).toBeVisible()
  })

  test("shows invalid email error", async ({ page }) => {
    await page.goto("/contact")
    await expect(page.locator("main")).toBeVisible()

    await page.fill("#name", "Test User")
    await page.fill("#email", "not-an-email")
    await page.fill("#message", "This is a test message that is long enough to pass validation")

    const submitButton = page.locator("button[type='submit']")
    await submitButton.click()

    await expect(page.getByText("Invalid email address")).toBeVisible()
  })

  test("shows message length error", async ({ page }) => {
    await page.goto("/contact")
    await expect(page.locator("main")).toBeVisible()

    await page.fill("#name", "Test User")
    await page.fill("#email", "test@example.com")
    await page.fill("#message", "Too short")

    const submitButton = page.locator("button[type='submit']")
    await submitButton.click()

    await expect(page.getByText(/at least 20 characters/i)).toBeVisible()
  })

  test("displays product context banner", async ({ page }) => {
    await page.goto("/contact?product=TestCruise&type=cruise")
    await expect(page.locator("main")).toBeVisible()

    await expect(page.getByText("TestCruise")).toBeVisible()
  })

  test("all form fields are accessible", async ({ page }) => {
    await page.goto("/contact")
    await expect(page.locator("main")).toBeVisible()

    await expect(page.locator("#name")).toBeVisible()
    await expect(page.locator("#email")).toBeVisible()
    await expect(page.locator("#phone")).toBeVisible()
    await expect(page.locator("#message")).toBeVisible()
  })

  test("form has proper labels", async ({ page }) => {
    await page.goto("/contact")
    await expect(page.locator("main")).toBeVisible()

    // Check labels are present and associated with fields
    await expect(page.locator("label[for='name']")).toBeVisible()
    await expect(page.locator("label[for='email']")).toBeVisible()
    await expect(page.locator("label[for='phone']")).toBeVisible()
    await expect(page.locator("label[for='message']")).toBeVisible()
  })

  test("submit button is present and enabled", async ({ page }) => {
    await page.goto("/contact")
    await expect(page.locator("main")).toBeVisible()

    const submitButton = page.locator("button[type='submit']")
    await expect(submitButton).toBeVisible()
    await expect(submitButton).toBeEnabled()
  })
})
