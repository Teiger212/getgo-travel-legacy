import { expect, test } from "@playwright/test"

test("clicking save on a ProductCard does not navigate", async ({ page }) => {
  await page.goto("/cruises")
  const card = page.locator("[data-testid='product-card']").first()
  const saveBtn = card.getByRole("button", { name: /Save .* to your shortlist/ })
  const urlBefore = page.url()
  await saveBtn.click()
  await expect(page).toHaveURL(urlBefore)
  await expect(saveBtn).toHaveAttribute("aria-pressed", "true")
})
