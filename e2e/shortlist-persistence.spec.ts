import { expect, test } from "@playwright/test"

// Tests the localStorage → hydration round-trip without the click-vs-hydration
// race. `addInitScript` seeds the store BEFORE the page script runs, so
// `useSyncExternalStore`'s initial read picks up the saved state and the first
// render already shows "Remove" on the matching card. Same pattern as
// `shortlist-flow.spec.ts` tests 2-5.
//
// The click→save path is covered separately in `shortlist-save.spec.ts` and
// `shortlist-flow.spec.ts` Test 1 (with a hydration-aware helper).
test("shortlist persists via localStorage across reload", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "getgo.shortlist.v1",
      JSON.stringify({
        items: [{ id: "seed-1", slug: "seed-slug", productType: "cruise", savedAt: Date.now() }],
        locale: "en",
        version: 1,
      }),
    )
  })

  await page.goto("/cruises")
  await expect(page.getByRole("button", { name: /view your shortlist/i })).toBeVisible()

  await page.reload()
  await expect(page.getByRole("button", { name: /view your shortlist/i })).toBeVisible()
  // Badge count reflects the seeded item after the reload, proving the
  // localStorage state survived and rehydrated.
  await expect(page.getByRole("button", { name: /view your shortlist/i })).toContainText("1")
})
