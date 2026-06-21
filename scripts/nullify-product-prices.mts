/**
 * Clear the fabricated `price` field on all published tours and cruises.
 *
 * Why: product prices were LLM-scraped from a competitor's related-products
 * carousel and are systematically wrong; the source publishes no real per-tour
 * price (quote-on-request). See reports/price-integrity-findings.md. Decision:
 * show "price on request" instead of fabricated numbers.
 *
 * Unsetting `price` -> query returns null -> mapper coerces to 0 -> the UI's
 * existing `price <= 0` path renders the inquire/"on request" affordance and
 * matchPrice/sort treat the item as on-request (see filter-helpers.ts).
 *
 * Snapshots current prices to reports/price-snapshot-<ts>.json for rollback.
 *
 * DEPLOY THE CODE CHANGES FIRST. Until the new code ships, an unset price renders
 * as "$0" on tour/cruise DETAIL pages (catalogue cards already handle it).
 *
 * Dry-run by default. APPLY=1 to write.
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/nullify-product-prices.mts
 *   APPLY=1 pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/nullify-product-prices.mts
 *
 * Rollback: re-run with RESTORE=reports/price-snapshot-<ts>.json
 */
import { readFileSync, writeFileSync } from "node:fs"
import { createClient } from "@sanity/client"

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "",
  dataset: "production",
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
})

const APPLY = process.env.APPLY === "1"
const RESTORE = process.env.RESTORE

async function commitChunks<T>(items: T[], apply: (tx: ReturnType<typeof client.transaction>, item: T) => void) {
  let n = 0
  for (let i = 0; i < items.length; i += 50) {
    const chunk = items.slice(i, i + 50)
    const tx = client.transaction()
    for (const it of chunk) apply(tx, it)
    await tx.commit()
    n += chunk.length
    console.log(`  committed ${n}/${items.length}`)
  }
}

async function main() {
  if (RESTORE) {
    const snap: { _id: string; price: number | null }[] = JSON.parse(readFileSync(RESTORE, "utf8"))
    const withPrice = snap.filter((s) => typeof s.price === "number")
    console.log(`RESTORE from ${RESTORE}: ${withPrice.length} prices`)
    if (!APPLY) return console.log("Dry run. APPLY=1 to write.")
    await commitChunks(withPrice, (tx, s) => tx.patch(s._id, { set: { price: s.price } }))
    return
  }

  const items: { _id: string; type: string; slug: string; price: number | null; durationDays: number }[] =
    await client.fetch(
      `*[_type in ["tour","cruise"] && !(_id in path("drafts.**"))]{ _id, "type":_type, "slug":slug.current, price, durationDays }`,
    )

  // Tours: every price is a carousel re-grab — clear all.
  // Cruises: prices are mostly plausible/varied (real Ha Long values); only the
  // known carousel-junk values are wrong. Clear ONLY those, keep the rest.
  // (Override with CRUISES=all to clear every cruise price too.)
  const CRUISE_JUNK = new Set([55, 45, 1025, 1156, 1680, 1923])
  const clearAllCruises = process.env.CRUISES === "all"
  const toClear = items.filter((i) => {
    if (typeof i.price !== "number") return false
    if (i.type === "tour") return true
    return clearAllCruises || CRUISE_JUNK.has(i.price)
  })

  const byType = (t: string) => toClear.filter((i) => i.type === t).length
  console.log(`mode: ${APPLY ? "APPLY" : "DRY RUN"} | cruises: ${clearAllCruises ? "ALL" : "junk-only"}`)
  console.log(`products: ${items.length} | clearing: ${toClear.length} (tours=${byType("tour")}, cruises=${byType("cruise")})`)
  console.log("cruise prices kept:", items.filter((i) => i.type === "cruise" && typeof i.price === "number" && !toClear.includes(i)).map((i) => `$${i.price}`).slice(0, 12).join(" "))

  if (!APPLY) return console.log("\nDry run only. APPLY=1 to clear prices.")
  const ts = new Date().toISOString().replace(/[:.]/g, "-")
  const snapPath = `reports/price-snapshot-${ts}.json`
  writeFileSync(snapPath, JSON.stringify(items.map((i) => ({ _id: i._id, price: i.price })), null, 2))
  console.log(`snapshot: ${snapPath}`)
  await commitChunks(toClear, (tx, i) => tx.patch(i._id, { unset: ["price"] }))
  console.log("Done. Prices cleared; UI shows 'price on request'.")
}

main()
