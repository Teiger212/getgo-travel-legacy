import { expect, test } from "@playwright/test"

test("shortlist survives page reload", async ({ page }) => {
  await page.goto("/cruises")
  await page
    .locator("[data-testid='product-card']")
    .first()
    .getByRole("button", { name: /Save/ })
    .click()
  await page.reload()
  await expect(
    page
      .locator("[data-testid='product-card']")
      .first()
      .getByRole("button", { name: /Remove .* from your shortlist/ }),
  ).toHaveAttribute("aria-pressed", "true")
})
