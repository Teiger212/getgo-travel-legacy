/**
 * Generate hero artwork assets using Google Gemini image generation.
 *
 * Usage:
 *   pnpm tsx scripts/generate-hero-assets.ts                  # skip existing
 *   pnpm tsx scripts/generate-hero-assets.ts --force          # regenerate all
 *   pnpm tsx scripts/generate-hero-assets.ts --only-map       # map only
 *   pnpm tsx scripts/generate-hero-assets.ts --only-landmarks # landmarks only
 *   pnpm tsx scripts/generate-hero-assets.ts --only-motorbike # motorbike only
 *
 * Requires GOOGLE_API_KEY in .env.local or environment.
 */

import { GoogleGenAI } from "@google/genai"
import { access, mkdir, readFile } from "fs/promises"
import path from "path"
import sharp from "sharp"

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const MODEL = "gemini-3.1-flash-image-preview"
const DELAY_MS = 1500
const MAX_RETRIES = 4
const INITIAL_BACKOFF_MS = 5000

const OUT_DIR = path.resolve(process.cwd(), "public/images/hero")
const LANDMARKS_DIR = path.join(OUT_DIR, "landmarks")

const force = process.argv.includes("--force")
const onlyMap = process.argv.includes("--only-map")
const onlyLandmarks = process.argv.includes("--only-landmarks")
const onlyMotorbike = process.argv.includes("--only-motorbike")
const hasFilter = onlyMap || onlyLandmarks || onlyMotorbike

// ---------------------------------------------------------------------------
// Load API key from .env.local if not in environment
// ---------------------------------------------------------------------------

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
    console.error("ERROR: GOOGLE_API_KEY not found. Set it in .env.local or environment.")
    process.exit(1)
  }
}

// ---------------------------------------------------------------------------
// Style (verbatim from generate-map-assets.ts)
// ---------------------------------------------------------------------------

const STYLE_SUFFIX =
  "Hand-painted watercolor illustration on textured cold-pressed watercolor paper. Loose, confident brushstrokes with visible wet-on-wet bleeds and pigment granulation. Palette restricted to: viridian and teal greens, raw sienna and burnt umber earth tones, cerulean and indigo blues, cadmium yellow warm accents, and soft ivory paper showing through as negative space. Ink linework sparingly used for architectural details only. No text, no labels, no lettering, no words, no map legends, no borders, no frames. Soft natural vignette fading to bare paper at edges. Style reminiscent of illustrated travel journal pages \u2014 Felix Scheinberger meets Lonely Planet watercolor maps. Editorial quality, high detail, luminous transparent washes."

// ---------------------------------------------------------------------------
// Asset definitions
// ---------------------------------------------------------------------------

interface AssetDef {
  id: string
  outputPath: string
  prompt: string
  targetWidth: number
  targetHeight: number | null
  format: "webp" | "png"
  quality: number
  fit: "cover" | "contain"
  background?: { r: number; g: number; b: number; alpha: number }
}

const VIETNAM_MAP: AssetDef = {
  id: "vietnam-map",
  outputPath: path.join(OUT_DIR, "vietnam-map.webp"),
  targetWidth: 760,
  targetHeight: 1760,
  format: "webp",
  quality: 85,
  fit: "contain",
  prompt: `Bird's-eye watercolor illustrated map of Vietnam showing the complete country from north to south -- the full elongated S-shaped landmass from the Chinese border and Sapa mountains in the north down through the narrow central coast to the wide Mekong Delta fan in the south. Rendered as a complete single unified map, NOT three separate panels. The country's distinctive tall narrow shape (approximately 1:2.3 width-to-height ratio) must be clearly recognizable. Key geographic features subtly indicated at their correct positions: mountainous terrain in the far north with terraced rice paddies, the Red River Delta around Hanoi, Ha Long Bay karst formations on the northeast coast, the narrow Central Vietnam coastal strip with Hue and Hoi An, the Central Highlands, and the wide flat Mekong Delta spreading in the south. The South China Sea along the eastern coast rendered in graduated teal-to-cerulean transparent washes. Western border mountains in layered indigo atmospheric washes. The landmass filled with warm earth tones -- raw sienna, burnt umber, with green washes for forests and golden patches for rice paddies. Overall composition: the country centered vertically with generous cream paper margins on all sides, especially left and right. Cream paper background visible at edges. ${STYLE_SUFFIX}`,
}

const LANDMARK_DEFS: AssetDef[] = [
  {
    id: "sapa",
    prompt: `terraced rice paddies cascading down misty mountain slopes with a Hmong woman in traditional indigo clothing`,
  },
  {
    id: "hagiang",
    prompt: `dramatic winding mountain road (Ma Pi Leng pass) through towering limestone karst peaks with morning mist in valleys`,
  },
  {
    id: "hanoi",
    prompt: `Hoan Kiem Lake with the tiny red Huc Bridge leading to Ngoc Son temple, surrounded by autumn foliage`,
  },
  {
    id: "halong",
    prompt: `limestone karst pillars rising from emerald water with a traditional wooden junk boat with rust-colored sails`,
  },
  {
    id: "ninhbinh",
    prompt: `rice paddies flooded with water reflecting limestone karsts, a small wooden sampan boat in the foreground`,
  },
  {
    id: "phongnha",
    prompt: `dramatic cave entrance with turquoise river flowing out, surrounded by dense tropical jungle`,
  },
  {
    id: "hue",
    prompt: `ornate Imperial Citadel gate with traditional Vietnamese architecture, burnt sienna and gold tones`,
  },
  {
    id: "hoian",
    prompt: `golden-yellow ancient merchant houses with terracotta roofs and colorful silk lanterns strung across a narrow street`,
  },
  {
    id: "hochiminh",
    prompt: `French colonial cathedral with twin spires alongside modern glass towers, a stream of motorbikes below`,
  },
  {
    id: "mekong",
    prompt: `floating market with wooden boats laden with tropical fruits and flowers, golden morning light on the water`,
  },
].map((lm) => ({
  ...lm,
  outputPath: path.join(LANDMARKS_DIR, `${lm.id}.webp`),
  targetWidth: 120,
  targetHeight: 120,
  format: "webp" as const,
  quality: 85,
  fit: "cover" as const,
  prompt: `Small circular watercolor vignette on cream paper. ${lm.prompt}. Loose brushstrokes, transparent washes, editorial travel journal style. Square composition, centered subject with generous padding. ${STYLE_SUFFIX}`,
}))

const MOTORBIKE: AssetDef = {
  id: "motorbike",
  outputPath: path.join(OUT_DIR, "motorbike.png"),
  targetWidth: 96,
  targetHeight: 96,
  format: "png",
  quality: 100,
  fit: "contain",
  background: { r: 0, g: 0, b: 0, alpha: 0 },
  prompt:
    "A small iconic watercolor illustration of a Vietnamese motorbike (Honda Win or similar classic 110cc bike) seen from a three-quarter front-left angle, rendered in travel journal style: loose ink linework for the frame and wheels, warm burnt sienna and raw umber washes for the body, tiny details in cadmium red for the taillight. No rider. Transparent background. Square composition, centered subject with generous padding. Hand-painted watercolor illustration. Loose, confident brushstrokes. No text, no labels, no borders, no frames.",
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath)
    return true
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// Image generation
// ---------------------------------------------------------------------------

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
      const isRetryable = status === 503 || status === 429
      if (isRetryable && attempt < MAX_RETRIES) {
        const backoff = INITIAL_BACKOFF_MS * 2 ** attempt
        console.log(
          `         Retrying in ${(backoff / 1000).toFixed(0)}s (attempt ${attempt + 1}/${MAX_RETRIES})`,
        )
        await sleep(backoff)
        continue
      }
      throw err
    }
  }
  throw new Error("Unreachable")
}

async function processAsset(ai: GoogleGenAI, asset: AssetDef): Promise<boolean> {
  if (!force && (await fileExists(asset.outputPath))) {
    console.log(`  [skip] ${asset.id} (exists, use --force to regenerate)`)
    return true
  }

  console.log(`  [gen]  ${asset.id}...`)
  try {
    const buf = await generateImage(ai, asset.prompt)

    const resizeOptions: sharp.ResizeOptions = { fit: asset.fit }
    if (asset.background) {
      resizeOptions.background = asset.background
    }

    let pipeline = sharp(buf).resize(asset.targetWidth, asset.targetHeight, resizeOptions)

    if (asset.format === "webp") {
      pipeline = pipeline.webp({ quality: asset.quality })
    } else {
      pipeline = pipeline.png()
    }

    await pipeline.toFile(asset.outputPath)

    const metadata = await sharp(asset.outputPath).metadata()
    console.log(`         -> ${metadata.width}x${metadata.height} (${asset.format})`)
    return true
  } catch (err) {
    console.error(`  [err]  ${asset.id}: ${err}`)
    return false
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  await loadEnv()
  await mkdir(OUT_DIR, { recursive: true })
  await mkdir(LANDMARKS_DIR, { recursive: true })

  const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY! })

  const shouldRunMap = !hasFilter || onlyMap
  const shouldRunLandmarks = !hasFilter || onlyLandmarks
  const shouldRunMotorbike = !hasFilter || onlyMotorbike

  let generated = 0
  let failed = 0

  // Vietnam map
  if (shouldRunMap) {
    console.log("\n--- Generating Vietnam map ---\n")
    const ok = await processAsset(ai, VIETNAM_MAP)
    if (ok) generated++
    else failed++
    await sleep(DELAY_MS)
  }

  // Landmarks
  if (shouldRunLandmarks) {
    console.log("\n--- Generating landmark vignettes ---\n")
    for (const landmark of LANDMARK_DEFS) {
      const ok = await processAsset(ai, landmark)
      if (ok) generated++
      else failed++
      await sleep(DELAY_MS)
    }
  }

  // Motorbike
  if (shouldRunMotorbike) {
    console.log("\n--- Generating motorbike icon ---\n")
    const ok = await processAsset(ai, MOTORBIKE)
    if (ok) generated++
    else failed++
  }

  console.log(`\nDone! ${generated} generated, ${failed} failed.`)
  if (failed > 0) {
    process.exit(1)
  }
}

main().catch((err) => {
  console.error("Fatal error:", err)
  process.exit(1)
})
