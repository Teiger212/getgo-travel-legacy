import { expect, test } from "@playwright/test"

test.describe("SEO Metadata", () => {
  test("homepage has required meta tags", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    // Title should contain brand name
    const title = await page.title()
    expect(title).toBeTruthy()
    expect(title.toLowerCase()).toContain("getgo")

    // Meta description
    const description = await page.locator('meta[name="description"]').getAttribute("content")
    expect(description).toBeTruthy()

    // Open Graph tags
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute("content")
    expect(ogTitle).toBeTruthy()

    const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content")
    expect(ogImage).toBeTruthy()
    expect(ogImage).toMatch(/^https?:\/\//)

    const ogType = await page.locator('meta[property="og:type"]').getAttribute("content")
    expect(ogType).toBeTruthy()
  })

  test("homepage has hreflang alternate links for all locales", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    // Check all 5 locales + x-default
    const enAlt = page.locator('link[rel="alternate"][hreflang="en"]')
    await expect(enAlt).toHaveCount(1)

    const viAlt = page.locator('link[rel="alternate"][hreflang="vi"]')
    await expect(viAlt).toHaveCount(1)
    const viHref = await viAlt.getAttribute("href")
    expect(viHref).toContain("/vi")

    const zhAlt = page.locator('link[rel="alternate"][hreflang="zh-Hans"]')
    await expect(zhAlt).toHaveCount(1)
    const zhHref = await zhAlt.getAttribute("href")
    expect(zhHref).toContain("/zh")

    const koAlt = page.locator('link[rel="alternate"][hreflang="ko"]')
    await expect(koAlt).toHaveCount(1)
    const koHref = await koAlt.getAttribute("href")
    expect(koHref).toContain("/ko")

    const jaAlt = page.locator('link[rel="alternate"][hreflang="ja"]')
    await expect(jaAlt).toHaveCount(1)
    const jaHref = await jaAlt.getAttribute("href")
    expect(jaHref).toContain("/ja")

    const xDefault = page.locator('link[rel="alternate"][hreflang="x-default"]')
    await expect(xDefault).toHaveCount(1)
  })

  test("homepage has JSON-LD structured data", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    const jsonLdScripts = page.locator('script[type="application/ld+json"]')
    const count = await jsonLdScripts.count()
    expect(count).toBeGreaterThan(0)

    // Parse the first JSON-LD block and verify it uses @graph pattern
    const jsonContent = await jsonLdScripts.first().textContent()
    expect(jsonContent).toBeTruthy()
    const parsed = JSON.parse(jsonContent!)
    expect(parsed).toHaveProperty("@graph")
    expect(Array.isArray(parsed["@graph"])).toBe(true)
    expect(parsed["@graph"].length).toBeGreaterThan(0)
    expect(parsed["@graph"][0]).toHaveProperty("@type")
  })

  test("cruise detail page has SEO metadata and JSON-LD", async ({ page }) => {
    // Get a cruise slug from the listing, then navigate directly to avoid
    // client-side nav leaving stale og:type="website" in the DOM alongside
    // the detail page's og:type="article" (Next.js metadata reconciliation timing)
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const cardLink = page.locator("a[href*='/cruises/']").first()
    await expect(cardLink).toBeVisible()
    const href = await cardLink.getAttribute("href")
    await page.goto(href!)

    await expect(page.locator("h1")).toBeVisible()

    // Title may be set after streaming completes — wait for it
    await expect(page).toHaveTitle(/.+/)

    // OG type should be present
    const ogType = await page.locator('meta[property="og:type"]').getAttribute("content")
    expect(ogType).toBeTruthy()

    // JSON-LD should exist on detail page
    const jsonLdScripts = page.locator('script[type="application/ld+json"]')
    const count = await jsonLdScripts.count()
    expect(count).toBeGreaterThan(0)
  })

  test("cruises listing has canonical URL", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("main")).toBeVisible()

    const canonical = page.locator('link[rel="canonical"]')
    await expect(canonical).toHaveCount(1)
    const href = await canonical.getAttribute("href")
    expect(href).toBeTruthy()
    expect(href).toContain("/cruises")
  })

  test("blog detail page has BlogPosting JSON-LD", async ({ page }) => {
    // Navigate to blog listing first, then click into a post
    await page.goto("/blog")
    await expect(page.locator("main")).toBeVisible()

    // Blog posts stream in after initial HTML via a Suspense boundary, so
    // wait for the link to become visible instead of skipping on initial count.
    const blogLink = page.locator("main a[href*='/blog/']").first()
    await expect(blogLink).toBeVisible({ timeout: 10_000 })
    await blogLink.click()
    await page.waitForURL(/\/blog\//)
    await expect(page.locator("h1")).toBeVisible()

    // Find JSON-LD script tag
    const jsonLdScripts = page.locator('script[type="application/ld+json"]')
    const count = await jsonLdScripts.count()
    expect(count).toBeGreaterThan(0)

    // Parse and find BlogPosting entity in @graph
    let foundBlogPosting = false
    for (let i = 0; i < count; i++) {
      const content = await jsonLdScripts.nth(i).textContent()
      if (!content) continue
      const parsed = JSON.parse(content)

      // Check for @graph array (our pattern uses buildJsonLdGraph)
      const entities = parsed["@graph"] ?? [parsed]
      for (const entity of entities) {
        if (entity["@type"] === "BlogPosting") {
          foundBlogPosting = true
          // Verify required fields per Google Rich Results
          expect(entity).toHaveProperty("headline")
          expect(entity.headline).toBeTruthy()
          expect(entity).toHaveProperty("author")
          expect(entity.author).toHaveProperty("name")
          expect(entity).toHaveProperty("publisher")
          // datePublished is recommended
          if (entity.datePublished) {
            expect(entity.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}/)
          }
        }
      }
    }
    expect(foundBlogPosting).toBe(true)
  })
})
