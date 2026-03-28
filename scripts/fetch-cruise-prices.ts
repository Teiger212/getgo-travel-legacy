/**
 * Fetch cruise prices via headless browser (prices are JS-rendered).
 * Reads scraped-cruises-full.json, visits each page, extracts price,
 * and updates the JSON file in-place.
 *
 * Usage: pnpm exec tsx scripts/fetch-cruise-prices.ts
 */
import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { chromium } from "@playwright/test"

const outDir = resolve(process.cwd(), "scripts/output")
const dataPath = resolve(outDir, "scraped-cruises-full.json")

async function main() {
  const data = JSON.parse(readFileSync(dataPath, "utf-8"))
  const cruises = data.cruises as Array<{
    slug: string
    sourceUrl: string
    price: number | null
  }>

  console.log(`Loaded ${cruises.length} cruises`)
  console.log("Launching browser...\n")

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
  })

  let updated = 0
  let failed = 0

  for (let i = 0; i < cruises.length; i++) {
    const cruise = cruises[i]
    const label = `[${i + 1}/${cruises.length}] ${cruise.slug}`

    try {
      const page = await context.newPage()
      await page.goto(cruise.sourceUrl, { waitUntil: "domcontentloaded", timeout: 15000 })
      // Wait a bit for JS-rendered prices
      await page.waitForTimeout(2000)

      const prices = await page.evaluate(() => {
        const priceEls = document.querySelectorAll('[class*="price"]')
        const texts = Array.from(priceEls)
          .map((el) => el.textContent?.trim() ?? "")
          .filter(Boolean)
        // Also grab any $NNN from the page body
        const bodyPrices = document.body.innerText.match(/\$(\d+)/g) || []
        return { priceTexts: texts.slice(0, 5), bodyPrices: bodyPrices.slice(0, 5) }
      })

      // Parse the lowest price from "from $229" / "US $184" / "$229" patterns
      const allPriceStrings = [...prices.priceTexts, ...prices.bodyPrices]
      const numbers: number[] = []
      for (const s of allPriceStrings) {
        const matches = s.match(/\$(\d+)/g)
        if (matches) {
          for (const m of matches) {
            const n = Number.parseInt(m.replace("$", ""), 10)
            if (n > 10 && n < 10000) numbers.push(n)
          }
        }
      }

      await page.close()

      if (numbers.length > 0) {
        const minPrice = Math.min(...numbers)
        cruise.price = minPrice
        updated++
        console.log(`${label} -> $${minPrice}`)
      } else {
        failed++
        console.log(`${label} -> no price found`)
      }
    } catch (err) {
      failed++
      const msg = err instanceof Error ? err.message : String(err)
      console.log(`${label} -> ERROR: ${msg.substring(0, 60)}`)
    }
  }

  await browser.close()

  // Write updated data
  writeFileSync(dataPath, JSON.stringify(data, null, 2), "utf-8")

  console.log(`\nDone. Updated ${updated} prices, ${failed} failed.`)
  console.log(`Output: ${dataPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
