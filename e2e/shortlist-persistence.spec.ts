import { expect, test } from "@playwright/test"

test("shortlist survives page reload", async ({ page }) => {
  await page.goto("/cruises")
  const card = page.locator("[data-testid='product-card']").first()
  await card.getByRole("button", { name: /Save .* to your shortlist/ }).click()
  // Wait for aria-label to flip — proves useShortlist committed the write to
  // localStorage before we reload. Clicking before hydration can otherwise
  // leave the store untouched.
  await expect(card.getByRole("button", { name: /Remove .* from your shortlist/ })).toBeVisible({
    timeout: 10_000,
  })
  await page.reload()
  await expect(
    page
      .locator("[data-testid='product-card']")
      .first()
      .getByRole("button", { name: /Remove .* from your shortlist/ }),
  ).toHaveAttribute("aria-pressed", "true", { timeout: 10_000 })
})
