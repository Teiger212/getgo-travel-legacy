/**
 * Classify each indochinatoday cruise page by cabin content shape.
 *
 * Output: scripts/output/indochina-classification.csv
 *
 * Categories:
 *   accordion   — page has #cabin accordion with named cabin sections
 *   narrative   — page body text has per-suite size/bed/balcony narrative (no accordion)
 *   both        — has accordion AND narrative
 *   minimal     — neither; only ship-level statements (or nothing cabin-related)
 *
 * Also captures: source URL, accordion cabin count, cabin spec hit count
 * (occurrences of m²/sqm/balcony/private terrace/king bed etc. on the page).
 *
 * Run: pnpm exec tsx scripts/classify-indochina-cruises.ts
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { type Browser, chromium } from "@playwright/test"

const INDOCHINA_PREFIX = "https://indochinatodaytravel.com/"
const CONCURRENCY = 4
const PAGE_TIMEOUT_MS = 30000

type Classification = {
  slug: string
  sourceUrl: string
  category: "accordion" | "headings-only" | "narrative" | "both" | "minimal" | "error"
  accordionCabinCount: number
  accordionCabinNames: string[]
  headingCabinCount: number
  headingCabinNames: string[]
  sizeHitCount: number
  balconyHitCount: number
  bedHitCount: number
  viewHitCount: number
  uniqueSizes: string[]
  notes: string
}

async function classifyOne(browser: Browser, slug: string, url: string): Promise<Classification> {
  const ctx = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  })
  const page = await ctx.newPage()
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: PAGE_TIMEOUT_MS })
    await page.waitForTimeout(1500)
    for (let i = 0; i < 12; i++) {
      await page.evaluate((y) => window.scrollTo(0, y), i * 900)
      await page.waitForTimeout(80)
    }

    // String-form evaluate avoids tsx __name decorator injection in browser ctx.
    const evalSrc = `(function(){
      const result = { accordionCabinNames: [], headingCabinNames: [], sizeMatches: [], bedMatches: [], viewMatches: [], balconyMatches: [] };
      // 1) Accordion-style cabin titles anywhere on the page (not just under #cabin).
      var accNodes = document.querySelectorAll('.accordion-title span, .accordion-title, [id^="accordion-item-"]');
      var accSeen = {};
      for (var ai=0; ai<accNodes.length; ai++) {
        var an = accNodes[ai];
        var nm = (an.textContent || '').trim();
        if (an.tagName === 'A' && an.querySelector('span')) nm = (an.querySelector('span').textContent || '').trim();
        if (nm && nm.length < 100 && /cabin|suite|room/i.test(nm) && !accSeen[nm]) {
          result.accordionCabinNames.push(nm);
          accSeen[nm] = 1;
        }
      }
      // 2) H2-H4 headings containing cabin/suite/room (case-insensitive, filtered for cabin context).
      var heads = document.querySelectorAll('h2,h3,h4,h5');
      var hSeen = {};
      for (var hi=0; hi<heads.length; hi++) {
        var h = heads[hi];
        var ht = (h.textContent || '').trim();
        // Skip ones that look like ship-level or section ("Cabins on board") or generic ("Reviews", "Itinerary")
        if (!ht || ht.length > 120) continue;
        if (!/cabin|suite|room/i.test(ht)) continue;
        // Skip very generic section headings
        if (/^(cabins?|suites?|rooms?|accommodation|cabin\\s*&|cabin\\s+rates)$/i.test(ht)) continue;
        if (hSeen[ht]) continue;
        result.headingCabinNames.push({ tag: h.tagName, text: ht });
        hSeen[ht] = 1;
      }
      var text = document.body.innerText;
      var pats = [
        [/\\b\\d+\\s*(?:m²|sqm|m2|sq\\s*m)(?![a-z0-9])/gi, 'sizeMatches'],
        [/\\b(?:king\\s+bed|queen\\s+bed|twin\\s+bed|double\\s+bed|double\\/twin)\\b/gi, 'bedMatches'],
        [/\\b(?:ocean|sea|bay|garden|panoramic|mountain|city|harbour|harbor)\\s+view\\b/gi, 'viewMatches'],
        [/\\b(?:private\\s+balcony|with\\s+balcony|private\\s+terrace|room\\s+with\\s+balcony)\\b/gi, 'balconyMatches']
      ];
      for (var i=0;i<pats.length;i++){ var re=pats[i][0]; var key=pats[i][1]; var m; while((m=re.exec(text)) && result[key].length<50) result[key].push(m[0]); }
      return result;
    })()`
    const data = (await page.evaluate(evalSrc)) as {
      accordionCabinNames: string[]
      headingCabinNames: Array<{ tag: string; text: string }>
      sizeMatches: string[]
      bedMatches: string[]
      viewMatches: string[]
      balconyMatches: string[]
    }

    const accordionCount = data.accordionCabinNames.length
    const headingCount = data.headingCabinNames.length
    const sizeCount = data.sizeMatches.length
    const bedCount = data.bedMatches.length
    const viewCount = data.viewMatches.length
    const balconyCount = data.balconyMatches.length
    const hasAccordion = accordionCount >= 2
    const hasHeadings = headingCount >= 2
    const hasNarrative = sizeCount >= 2 || (sizeCount >= 1 && bedCount + balconyCount >= 2)

    const uniqueSizes = Array.from(
      new Set(data.sizeMatches.map((s) => s.toLowerCase().replace(/\s+/g, " ").trim())),
    )

    let category: Classification["category"] = "minimal"
    if ((hasAccordion || hasHeadings) && hasNarrative) category = "both"
    else if (hasAccordion) category = "accordion"
    else if (hasNarrative) category = "narrative"
    else if (hasHeadings) category = "headings-only"

    return {
      slug,
      sourceUrl: url,
      category,
      accordionCabinCount: accordionCount,
      accordionCabinNames: data.accordionCabinNames,
      headingCabinCount: headingCount,
      headingCabinNames: data.headingCabinNames.map((h) => h.text),
      sizeHitCount: sizeCount,
      balconyHitCount: balconyCount,
      bedHitCount: bedCount,
      viewHitCount: viewCount,
      uniqueSizes,
      notes: "",
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return {
      slug,
      sourceUrl: url,
      category: "error",
      accordionCabinCount: 0,
      accordionCabinNames: [],
      headingCabinCount: 0,
      headingCabinNames: [],
      sizeHitCount: 0,
      balconyHitCount: 0,
      bedHitCount: 0,
      viewHitCount: 0,
      uniqueSizes: [],
      notes: msg.slice(0, 120),
    }
  } finally {
    await ctx.close()
  }
}

async function main() {
  const urlMapPath = resolve(process.cwd(), "scripts/output/source-url-map.json")
  const urlMap: Record<string, string> = JSON.parse(readFileSync(urlMapPath, "utf-8"))
  const entries = Object.entries(urlMap)
    .filter(([k, u]) => k.startsWith("cruise:") && u.startsWith(INDOCHINA_PREFIX))
    .map(([k, u]) => ({ slug: k.replace(/^cruise:/, ""), url: u }))

  console.log(`indochinatoday cruise URLs: ${entries.length}`)
  const browser = await chromium.launch()

  const results: Classification[] = []
  const queue = entries.slice()
  let done = 0
  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift()
      if (!item) return
      const r = await classifyOne(browser, item.slug, item.url)
      results.push(r)
      done++
      if (done % 5 === 0 || done === entries.length) {
        console.log(`  ${done}/${entries.length} processed`)
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))
  await browser.close()

  results.sort((a, b) => a.slug.localeCompare(b.slug))

  const outDir = resolve(process.cwd(), "scripts/output")
  mkdirSync(outDir, { recursive: true })
  const csv = [
    [
      "slug",
      "category",
      "accordionCount",
      "headingCount",
      "sizeHits",
      "bedHits",
      "viewHits",
      "balconyHits",
      "uniqueSizes",
      "cabinNames",
      "notes",
    ].join(","),
    ...results.map((r) => {
      const names = r.accordionCabinNames.length > 0 ? r.accordionCabinNames : r.headingCabinNames
      return [
        r.slug,
        r.category,
        r.accordionCabinCount,
        r.headingCabinCount,
        r.sizeHitCount,
        r.bedHitCount,
        r.viewHitCount,
        r.balconyHitCount,
        `"${r.uniqueSizes.join(" | ")}"`,
        `"${names.join(" | ")}"`,
        `"${r.notes}"`,
      ].join(",")
    }),
  ].join("\n")
  const csvPath = resolve(outDir, "indochina-classification.csv")
  writeFileSync(csvPath, `${csv}\n`)

  const jsonPath = resolve(outDir, "indochina-classification.json")
  writeFileSync(jsonPath, JSON.stringify({ results }, null, 2))

  const counts = results.reduce<Record<string, number>>((acc, r) => {
    acc[r.category] = (acc[r.category] || 0) + 1
    return acc
  }, {})
  console.log(`\n=== Classification ===`)
  for (const [k, v] of Object.entries(counts).sort()) console.log(`  ${k.padEnd(12)} ${v}`)
  console.log(`\nWrote: ${csvPath}`)
  console.log(`Wrote: ${jsonPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
