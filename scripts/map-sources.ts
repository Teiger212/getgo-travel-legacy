/**
 * Map competitor sites to discover all tour/cruise URLs before scraping.
 * Usage: pnpm exec tsx scripts/map-sources.ts
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import FirecrawlApp from "@mendable/firecrawl-js"

const app = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY! })

interface MapLink {
  url: string
  title?: string
  description?: string
}

async function mapSite(url: string, search: string, label: string): Promise<MapLink[]> {
  console.log(`\n=== Mapping ${label} ===`)
  console.log(`URL: ${url}, search: "${search}"`)

  // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns inconsistent types
  const result: any = await app.map(url, { search, limit: 5000 })

  // SDK may return success:false but still have links data
  const links = result.links ?? []
  console.log(`URLs returned: ${links.length}`)

  // Links can be strings or {url, title, description} objects
  return links.map((l: string | MapLink) => (typeof l === "string" ? { url: l } : l))
}

function getUrl(link: MapLink): string {
  return link.url
}

async function main() {
  // 1. Map Indochina
  const indochinaLinks = await mapSite(
    "https://indochinatodaytravel.com",
    "product",
    "Indochina Today Travel",
  )

  const indochinaProducts = indochinaLinks.filter(
    (l) => /\/product\/[^/]+\/?$/.test(getUrl(l)) && !getUrl(l).includes("/product-category/"),
  )
  const indochinaCategories = indochinaLinks.filter((l) => getUrl(l).includes("/product-category/"))

  console.log(`\nIndochina product pages: ${indochinaProducts.length}`)
  console.log(`Indochina category pages: ${indochinaCategories.length}`)
  if (indochinaProducts.length > 0) {
    console.log("\nSample products (first 20):")
    for (const l of indochinaProducts.slice(0, 20)) {
      console.log(`  ${getUrl(l)}`)
      if (l.title) console.log(`    -> ${l.title}`)
    }
  }

  // 2. Map VietnamEscape tours
  const veToursLinks = await mapSite(
    "https://www.vietnamescapetours.com",
    "tours",
    "VietnamEscape Tours",
  )

  const veTourPages = veToursLinks.filter((l) => /\/tours\/[^/]+/.test(getUrl(l)))
  console.log(`\nVietnamEscape tour URLs: ${veTourPages.length}`)
  if (veTourPages.length > 0) {
    console.log("\nSample tours (first 20):")
    for (const l of veTourPages.slice(0, 20)) {
      console.log(`  ${getUrl(l)}`)
      if (l.title) console.log(`    -> ${l.title}`)
    }
  }

  // 3. Map VietnamEscape cruises
  const veCruiseLinks = await mapSite(
    "https://www.vietnamescapetours.com",
    "cruise",
    "VietnamEscape Cruises",
  )

  const veCruisePages = veCruiseLinks.filter((l) => /\/cruise\//.test(getUrl(l)))
  console.log(`\nVietnamEscape cruise URLs: ${veCruisePages.length}`)
  if (veCruisePages.length > 0) {
    console.log("\nSample cruises (first 20):")
    for (const l of veCruisePages.slice(0, 20)) {
      console.log(`  ${getUrl(l)}`)
      if (l.title) console.log(`    -> ${l.title}`)
    }
  }

  // Summary
  console.log(`\n${"=".repeat(60)}`)
  console.log("SUMMARY")
  console.log("=".repeat(60))
  console.log(`Indochina product pages:     ${indochinaProducts.length}`)
  console.log(`VietnamEscape tour pages:    ${veTourPages.length}`)
  console.log(`VietnamEscape cruise pages:  ${veCruisePages.length}`)
  console.log(
    `Total individual pages:      ${indochinaProducts.length + veTourPages.length + veCruisePages.length}`,
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
