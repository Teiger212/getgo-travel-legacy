import { expect, test } from "@playwright/test"

test("clicking save on a ProductCard does not navigate", async ({ page }) => {
  await page.goto("/cruises")
  const card = page.locator("[data-testid='product-card']").first()
  const saveBtn = card.getByRole("button", { name: /Save .* to your shortlist/ })
  const urlBefore = page.url()
  await saveBtn.click()
  await expect(page).toHaveURL(urlBefore)
  // Wait for aria-label to flip — proves useShortlist committed the write.
  // Clicking before hydration can leave aria-pressed stuck on "false".
  await expect(card.getByRole("button", { name: /Remove .* from your shortlist/ })).toHaveAttribute(
    "aria-pressed",
    "true",
    { timeout: 10_000 },
  )
})
