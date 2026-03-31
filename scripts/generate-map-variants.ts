/**
 * Generate Vietnam map variants: 3 with landmark labels, 3 without any text.
 * Output: public/images/hero/variants/map-with-{1|2|3}.webp, map-without-{1|2|3}.webp
 *
 * Usage:
 *   pnpm tsx scripts/generate-map-variants.ts
 *   pnpm tsx scripts/generate-map-variants.ts --only-with
 *   pnpm tsx scripts/generate-map-variants.ts --only-without
 */

import { GoogleGenAI } from "@google/genai"
import { mkdir, readFile } from "fs/promises"
import path from "path"
import sharp from "sharp"

const MODEL = "gemini-3.1-flash-image-preview"
const DELAY_MS = 2000
const MAX_RETRIES = 4
const INITIAL_BACKOFF_MS = 5000

const OUT_DIR = path.resolve(process.cwd(), "public/images/hero/variants")

const onlyWith = process.argv.includes("--only-with")
const onlyWithout = process.argv.includes("--only-without")

async function loadEnv() {
  if (process.env.GOOGLE_API_KEY) return
  try {
    const envPath = path.resolve(process.cwd(), ".env.local")
    const raw = await readFile(envPath, "utf-8")
    for (const line of raw.split("\n")) {
      const match = line.match(/^GOOGLE_API_KEY\s*=\s*(.+)$/)
      if (match) {
        process.env.GOOGLE_API_KEY = match[1].trim()
        break
      }
    }
  } catch {
    // ignore
  }
  if (!process.env.GOOGLE_API_KEY) {
    console.error("ERROR: GOOGLE_API_KEY not found.")
    process.exit(1)
  }
}

const STYLE_BASE =
  "Hand-painted watercolor illustration on textured cold-pressed watercolor paper. Loose, confident brushstrokes with visible wet-on-wet bleeds and pigment granulation. Palette restricted to: viridian and teal greens, raw sienna and burnt umber earth tones, cerulean and indigo blues, cadmium yellow warm accents, and soft ivory paper showing through as negative space. Ink linework sparingly used for architectural details only. Soft natural vignette fading to bare paper at edges. Style reminiscent of illustrated travel journal pages — Felix Scheinberger meets Lonely Planet watercolor maps. Editorial quality, high detail, luminous transparent washes."

const MAP_BODY = `Bird's-eye watercolor illustrated map of Vietnam showing the complete country from north to south -- the full elongated S-shaped landmass from the Chinese border and Sapa mountains in the north down through the narrow central coast to the wide Mekong Delta fan in the south. Rendered as a complete single unified map, NOT three separate panels. The country's distinctive tall narrow shape (approximately 1:2.3 width-to-height ratio) must be clearly recognizable. Key geographic features subtly indicated at their correct positions: mountainous terrain in the far north with terraced rice paddies, the Red River Delta around Hanoi, Ha Long Bay karst formations on the northeast coast, the narrow Central Vietnam coastal strip with Hue and Hoi An, the Central Highlands, and the wide flat Mekong Delta spreading in the south. The South China Sea along the eastern coast rendered in graduated teal-to-cerulean transparent washes. Western border mountains in layered indigo atmospheric washes. The landmass filled with warm earth tones -- raw sienna, burnt umber, with green washes for forests and golden patches for rice paddies. Overall composition: the country centered vertically with generous cream paper margins on all sides, especially left and right. Cream paper background visible at edges.`

const PROMPT_WITH_LABELS = `${MAP_BODY} At each major landmark, include a small hand-lettered place name in elegant ink calligraphy, as if written in a travel journal: "Sapa" in the far north, "Ha Giang" northeast, "Hanoi" at the Red River Delta, "Ha Long Bay" on the northeast coast, "Ninh Binh" south of Hanoi, "Phong Nha" in central Vietnam, "Hue" on the central coast, "Hoi An" south of Hue, "Ho Chi Minh City" in the south, "Mekong Delta" at the southern tip. Labels should be small, tasteful, and integrated into the illustration. No borders, no frames, no map legends. ${STYLE_BASE}`

const PROMPT_WITHOUT_LABELS = `${MAP_BODY} CRITICAL: This map must contain ABSOLUTELY NO TEXT whatsoever. No place names, no labels, no lettering, no words, no captions, no writing of any kind anywhere in the image. Not even small text. The map should be purely visual — geography and watercolor artwork only. No text, no labels, no lettering, no words, no map legends, no borders, no frames. ${STYLE_BASE}`

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function generateImage(ai: GoogleGenAI, prompt: string): Promise<Buffer> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: { responseModalities: ["IMAGE"] },
      })
      const parts = response.candidates?.[0]?.content?.parts
      if (!parts) throw new Error("No parts in response")
      for (const part of parts) {
        if (part.inlineData) {
          return Buffer.from(part.inlineData.data!, "base64")
        }
      }
      throw new Error("No image data in response")
    } catch (err: unknown) {
      const status =
        (err as { status?: number }).status ??
        (err as { httpStatusCode?: number }).httpStatusCode ??
        0
      if ((status === 503 || status === 429) && attempt < MAX_RETRIES) {
        const backoff = INITIAL_BACKOFF_MS * 2 ** attempt
        console.log(`  Retrying in ${(backoff / 1000).toFixed(0)}s (attempt ${attempt + 1}/${MAX_RETRIES})`)
        await sleep(backoff)
        continue
      }
      throw err
    }
  }
  throw new Error("Unreachable")
}

async function main() {
  await loadEnv()
  await mkdir(OUT_DIR, { recursive: true })

  const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY! })

  const jobs: { name: string; prompt: string; outPath: string }[] = []

  if (!onlyWithout) {
    for (let i = 1; i <= 3; i++) {
      jobs.push({
        name: `map-with-${i}`,
        prompt: PROMPT_WITH_LABELS,
        outPath: path.join(OUT_DIR, `map-with-${i}.webp`),
      })
    }
  }
  if (!onlyWith) {
    for (let i = 1; i <= 3; i++) {
      jobs.push({
        name: `map-without-${i}`,
        prompt: PROMPT_WITHOUT_LABELS,
        outPath: path.join(OUT_DIR, `map-without-${i}.webp`),
      })
    }
  }

  let generated = 0
  let failed = 0

  for (const job of jobs) {
    console.log(`\n[gen] ${job.name}...`)
    try {
      const buf = await generateImage(ai, job.prompt)
      await sharp(buf)
        .resize(760, 1760, { fit: "contain" })
        .webp({ quality: 85 })
        .toFile(job.outPath)
      const meta = await sharp(job.outPath).metadata()
      console.log(`      -> ${meta.width}x${meta.height}`)
      generated++
    } catch (err) {
      console.error(`[err] ${job.name}: ${err}`)
      failed++
    }
    await sleep(DELAY_MS)
  }

  console.log(`\nDone! ${generated} generated, ${failed} failed.`)
  console.log(`\nBrowse: open ${OUT_DIR}/`)
  if (failed > 0) process.exit(1)
}

main().catch((err) => {
  console.error("Fatal error:", err)
  process.exit(1)
})
