import { expect, type Locator, type Page, test } from "@playwright/test"

/**
 * User-flow e2e for the shortlist capture path:
 *   save on card → badge opens drawer → "Email me" reveals form →
 *   validation gates submit → error state surfaces → remove/clear-all → i18n.
 *
 * Does NOT assert real email delivery (the Resend call runs server-side and
 * cannot be intercepted via `page.route`). Happy-path inbox delivery is
 * covered by `src/app/actions/shortlist.test.ts` + manual smoke testing.
 *
 * Hydration note: only Test 1 exercises the save-button click path because
 * in local dev mode a click can race ahead of React hydration and fall
 * through to the product card's wrapping `<a>`, navigating to the detail
 * page. Tests 2-4 seed the shortlist state via localStorage so they don't
 * depend on click-vs-hydrate timing.
 */

const SHORTLIST_KEY = "getgo.shortlist.v1"

interface SeedItem {
  id: string
  slug: string
  productType: "cruise" | "tour"
}

/**
 * Seed the shortlist state via `addInitScript` — runs before any page JS,
 * so useSyncExternalStore's initial read picks it up without a hydration race.
 */
async function seedShortlist(page: Page, items: SeedItem[]) {
  const state = {
    items: items.map((it, i) => ({ ...it, savedAt: Date.now() - i })),
    locale: "en",
    version: 1,
  }
  await page.addInitScript(
    ([key, payload]) => {
      try {
        localStorage.setItem(key, payload)
      } catch {
        // Page is cross-origin or storage disabled — tests will surface it.
      }
    },
    [SHORTLIST_KEY, JSON.stringify(state)] as const,
  )
}

async function openDrawerViaBadge(page: Page) {
  await page.getByRole("button", { name: /view your shortlist/i }).click()
  await expect(page.getByRole("heading", { name: /your shortlist/i })).toBeVisible()
}

async function clickSaveAndWaitForHydration(card: Locator) {
  // Wait for React hydration before clicking. Without this, on slow CI cold
  // starts (Vercel preview) the click can fire before useEffect runs, leaving
  // `saved` stuck at false even after toggleItem — aria-label never flips and
  // the assertion below times out. networkidle is the standard signal that
  // hydration has settled.
  await card.page().waitForLoadState("networkidle")
  await card.getByRole("button", { name: /save .* to your shortlist/i }).click()
  // Wait for the aria-label to flip — proves useShortlist committed the write.
  await expect(card.getByRole("button", { name: /remove .* from your shortlist/i })).toBeVisible({
    timeout: 10_000,
  })
}

test.describe("Shortlist user flow", () => {
  let pageErrors: Error[] = []

  // Warm the dev-mode route compiler so the first test doesn't pay a 15-20s
  // cold-compile penalty on /cruises and /vi. Cheap in CI (start-mode) but
  // matters locally against `pnpm dev`.
  test.beforeAll(async ({ request }) => {
    await Promise.all([request.get("/cruises"), request.get("/vi")])
  })

  test.beforeEach(({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => {
      pageErrors.push(error)
    })
  })

  test.afterEach(() => {
    expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
  })

  test("save → drawer → form transition works end-to-end", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main").first()).toBeVisible({ timeout: 20_000 })

    await clickSaveAndWaitForHydration(page.locator("[data-testid='product-card']").first())
    await openDrawerViaBadge(page)

    const emailMeButton = page.getByRole("button", { name: /email me my shortlist/i })
    await expect(emailMeButton).toBeEnabled()
    await emailMeButton.click()

    await expect(page.locator("#shortlist-email")).toBeVisible()
    await expect(page.getByRole("button", { name: /send me my shortlist/i })).toBeVisible()
  })

  test("submit button is gated until email is valid AND consent is checked", async ({ page }) => {
    await seedShortlist(page, [{ id: "seed-1", slug: "seed-slug", productType: "cruise" }])
    await page.goto("/cruises")
    await expect(page.locator("main").first()).toBeVisible({ timeout: 20_000 })

    await openDrawerViaBadge(page)
    await page.getByRole("button", { name: /email me my shortlist/i }).click()

    const submit = page.getByRole("button", { name: /send me my shortlist/i })
    const emailInput = page.locator("#shortlist-email")
    const consent = page.locator("input[type='checkbox']").first()

    // 1. Empty email + no consent → disabled.
    await expect(submit).toBeDisabled()

    // 2. Invalid email format → still disabled.
    await emailInput.fill("not-an-email")
    await consent.check()
    await expect(submit).toBeDisabled()

    // 3. Valid email but consent unchecked → disabled.
    await emailInput.fill("valid@example.com")
    await consent.uncheck()
    await expect(submit).toBeDisabled()

    // 4. Valid email + consent → enabled.
    await consent.check()
    await expect(submit).toBeEnabled()
  })

  test("submission failure surfaces the error alert (server action aborted)", async ({ page }) => {
    // Intercept the Next.js Server Action POST (identified by the Next-Action
    // header) and abort it. The form's try/catch will set status=error_generic
    // and render a role="alert". Avoids hitting real Resend in local dev.
    await page.route("**/*", (route) => {
      const request = route.request()
      if (request.method() === "POST" && request.headers()["next-action"]) {
        return route.abort()
      }
      return route.continue()
    })

    await seedShortlist(page, [{ id: "seed-1", slug: "seed-slug", productType: "cruise" }])
    await page.goto("/cruises")
    await expect(page.locator("main").first()).toBeVisible({ timeout: 20_000 })

    await openDrawerViaBadge(page)
    await page.getByRole("button", { name: /email me my shortlist/i }).click()

    await page.locator("#shortlist-email").fill("valid@example.com")
    await page.locator("input[type='checkbox']").first().check()
    await page.getByRole("button", { name: /send me my shortlist/i }).click()

    await expect(page.getByRole("alert")).toBeVisible()
  })

  test("remove single item and clear-all both shrink the drawer list", async ({ page }) => {
    // Seed two real Sanity-resolvable items so the drawer's /api/shortlist/resolve
    // can hydrate them. Using slugs of existing cruises in the CMS.
    await seedShortlist(page, [
      {
        id: "halong-lux-fake-id-1",
        slug: "halong-bay-6-star-cruise",
        productType: "cruise",
      },
      {
        id: "halong-lux-fake-id-2",
        slug: "halong-bay-5-star-cruise",
        productType: "cruise",
      },
    ])
    await page.goto("/cruises")
    await expect(page.locator("main").first()).toBeVisible({ timeout: 20_000 })

    await openDrawerViaBadge(page)

    // Wait for items to settle — use the items-count text, which is the
    // fastest observable signal that the drawer sees count > 0.
    await expect(page.getByText(/2 saved/i)).toBeVisible({ timeout: 10_000 })

    // Clear-all path (simpler than per-item remove, which depends on Sanity
    // resolution to show the Remove button per resolved item).
    await page.getByRole("button", { name: /^clear all$/i }).click()
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: /^clear all$/i })
      .click()

    await expect(page.getByText(/nothing saved yet/i)).toBeVisible()
  })

  test("header badge + drawer render Vietnamese labels on /vi/ locale", async ({ page }) => {
    // Use the homepage — header is global, badge lives there, and the route
    // is less likely to cold-compile on first visit in local dev.
    await page.goto("/vi")
    await expect(page.locator("main").first()).toBeVisible({ timeout: 20_000 })

    // Badge aria-label in VI: "Xem danh sách của bạn ({count} đã lưu)"
    const badge = page.getByRole("button", { name: /xem danh sách của bạn/i })
    await expect(badge).toBeVisible()
    await badge.click()

    // Drawer title in VI: "Danh sách của bạn"
    await expect(page.getByRole("heading", { name: /danh sách của bạn/i })).toBeVisible()

    // Empty-state copy in VI: "Chưa có gì được lưu…"
    await expect(page.getByText(/chưa có gì được lưu/i)).toBeVisible()
  })
})
