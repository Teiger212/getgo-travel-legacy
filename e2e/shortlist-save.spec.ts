import { expect, test } from "@playwright/test"

test("clicking save on a ProductCard does not navigate", async ({ page }) => {
  await page.goto("/cruises")
  const card = page.locator("[data-testid='product-card']").first()
  const saveBtn = card.getByRole("button", { name: /Save .* to your shortlist/ })
  // Wait for useShortlist hydration — data-hydrated only appears after the hook's useEffect runs
  await expect(saveBtn).toHaveAttribute("data-hydrated", "true", { timeout: 10_000 })
  const urlBefore = page.url()
  await saveBtn.click()
  await expect(page).toHaveURL(urlBefore)
  await expect(card.getByRole("button", { name: /Remove .* from your shortlist/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
})
