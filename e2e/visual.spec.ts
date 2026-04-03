/**
 * Visual regression baselines for stable pages.
 *
 * SNAPSHOT UPDATE RULES:
 * - Only update baselines after intentional UI changes (not for flaky diffs)
 * - Run: pnpm exec playwright test e2e/visual.spec.ts --update-snapshots
 * - Review the diff before committing updated snapshots
 * - CI runs on Linux (ubuntu-latest); dev is macOS — minor font rendering
 *   differences are absorbed by maxDiffPixelRatio: 0.02 (config default)
 * - If CI fails but local passes: increase threshold or mask unstable elements
 */

import { expect, test } from "@playwright/test"

// Skip visual tests in CI until Linux snapshots are generated
// To generate: run CI with --update-snapshots, download artifacts, commit linux snapshots
test.describe("Visual Regression - Stable Pages", () => {
  test.skip(!!process.env.CI, "Linux snapshots not yet generated — run with --update-snapshots")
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

  test("404 page baseline", async ({ page }) => {
    await page.goto("/nonexistent-page-for-visual-test")

    // Wait for content to render
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()

    // Wait for fonts to load before snapshotting
    await page.evaluate(() => document.fonts.ready)

    await expect(page).toHaveScreenshot("404-desktop.png")
  })

  test("contact page baseline", async ({ page }) => {
    await page.goto("/contact")

    // Wait for main content
    await expect(page.locator("main")).toBeVisible()

    // Wait for form to hydrate
    await expect(page.locator("#name")).toBeVisible({ timeout: 10_000 })

    // Wait for fonts to load
    await page.evaluate(() => document.fonts.ready)

    // Mask non-deterministic external content (Google Maps iframe)
    await expect(page).toHaveScreenshot("contact-desktop.png", {
      mask: [page.locator("iframe")],
    })
  })

  test("about page baseline", async ({ page }) => {
    await page.goto("/about")

    // Wait for main content and heading
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("h1")).toBeVisible()

    // Wait for fonts to load
    await page.evaluate(() => document.fonts.ready)

    // Mask team member images (non-deterministic: Sanity CDN LQIP blur-up transitions)
    await expect(page).toHaveScreenshot("about-desktop.png", {
      mask: [page.locator("img")],
      maxDiffPixelRatio: 0.03,
    })
  })

  test("explore page baseline", async ({ page }) => {
    await page.goto("/explore")

    // Wait for main content
    await expect(page.locator("main")).toBeVisible()

    // Wait for SVG map to render
    await expect(page.locator("svg path").first()).toBeVisible({ timeout: 10_000 })

    // Wait for fonts to load
    await page.evaluate(() => document.fonts.ready)

    await expect(page).toHaveScreenshot("explore-desktop.png")
  })
})
