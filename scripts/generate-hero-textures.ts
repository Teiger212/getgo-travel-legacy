/**
 * Phase 0: Generate hero lab textures using DALL-E 3 + sharp post-processing.
 *
 * Usage: dotenvx run -f .env.development -- tsx scripts/generate-hero-textures.ts
 *
 * Idempotent — skips assets that already exist on disk.
 * Cost: ~20-30 DALL-E 3 generations × $0.04 = ~$1 total.
 */

import fs from "fs"
import path from "path"
import OpenAI from "openai"
import sharp from "sharp"

const OUT_DIR = path.resolve("public/images/hero-lab")
const SIZE = 2048

const openai = new OpenAI()

interface AssetSpec {
  name: string
  prompt: string
  /** Post-processing to apply after download */
  postProcess?: "heightmap" | "normalmap"
}

const ASSETS: AssetSpec[] = [
  // Nightscape
  {
    name: "lantern-silk-red.png",
    prompt:
      "Seamless texture of red Vietnamese silk lantern surface, warm glow from inside, delicate fabric folds, photorealistic, top-down flat texture, soft golden light, 2048x2048",
  },
  {
    name: "lantern-silk-orange.png",
    prompt:
      "Seamless texture of orange Vietnamese silk lantern surface, warm amber glow from inside, delicate fabric folds, photorealistic, top-down flat texture, 2048x2048",
  },
  {
    name: "lantern-silk-yellow.png",
    prompt:
      "Seamless texture of golden yellow Vietnamese silk lantern surface, warm glow from inside, delicate fabric wrinkles, photorealistic, top-down flat texture, 2048x2048",
  },
  {
    name: "hoi-an-silhouettes.png",
    prompt:
      "Panoramic silhouette of Hoi An ancient town at dusk, Vietnamese architecture rooftops, lantern strings between buildings, dark teal and deep purple sky, minimal detail, editorial illustration style, wide aspect ratio",
  },

  // Living Map
  {
    name: "vietnam-aerial.png",
    prompt:
      "Stylized aerial view of Vietnam from space, entire country visible, lush green terrain, blue ocean, mountain ranges visible, river deltas, painterly style like a vintage map illustration, warm earth tones, no text or labels",
  },

  // Karst
  {
    name: "limestone-normal.png",
    prompt:
      "Seamless limestone rock surface texture, jagged weathered karst stone, grey and tan colors, highly detailed surface cracks and erosion patterns, top-down flat texture for 3D normal map generation, 2048x2048",
  },
  {
    name: "boat-wood.png",
    prompt:
      "Seamless weathered wooden boat hull texture, Vietnamese fishing boat, dark brown aged wood planks, nail holes and water stains, photorealistic, top-down flat texture, 2048x2048",
  },

  // Watercolor stages
  {
    name: "watercolor-01-ink.png",
    prompt:
      "Vietnam landscape in pure ink outline style, Ha Long Bay karsts and Hoi An lanterns and rice paddies, black ink on white paper, no color, architectural sketch quality, editorial illustration, wide composition",
  },
  {
    name: "watercolor-02-light-wash.png",
    prompt:
      "Vietnam landscape in light watercolor wash, Ha Long Bay karsts and Hoi An lanterns and rice paddies, very pale emerald green and gold washes over ink outlines, lots of white paper showing through, delicate and airy",
  },
  {
    name: "watercolor-03-medium-wash.png",
    prompt:
      "Vietnam landscape in medium watercolor, Ha Long Bay karsts and Hoi An lanterns and rice paddies, rich emerald green water, golden lantern glow, warm sand tones, still some white paper visible, editorial travel illustration",
  },
  {
    name: "watercolor-04-full.png",
    prompt:
      "Vietnam landscape in full rich watercolor, Ha Long Bay karsts and Hoi An lanterns and rice paddies, deep emerald green water, bright golden lanterns glowing, warm earth tones, fully saturated, editorial travel magazine cover quality",
  },
]

async function generateImage(spec: AssetSpec): Promise<Buffer> {
  const response = await openai.images.generate({
    model: "dall-e-3",
    prompt: spec.prompt,
    n: 1,
    size: "1024x1024",
    quality: "standard",
    response_format: "url",
  })

  const url = response.data?.[0]?.url
  if (!url) throw new Error(`No URL returned for ${spec.name}`)

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to download ${spec.name}: ${res.status}`)

  return Buffer.from(await res.arrayBuffer())
}

async function toHeightmap(input: Buffer): Promise<Buffer> {
  return sharp(input).greyscale().resize(SIZE, SIZE).png().toBuffer()
}

async function toNormalMap(input: Buffer): Promise<Buffer> {
  // Simple Sobel-based normal map from grayscale heightmap
  const grey = await sharp(input).greyscale().resize(SIZE, SIZE).raw().toBuffer()

  const width = SIZE
  const height = SIZE
  const normals = Buffer.alloc(width * height * 3)

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const tl = grey[(y - 1) * width + (x - 1)]
      const t = grey[(y - 1) * width + x]
      const tr = grey[(y - 1) * width + (x + 1)]
      const l = grey[y * width + (x - 1)]
      const r = grey[y * width + (x + 1)]
      const bl = grey[(y + 1) * width + (x - 1)]
      const b = grey[(y + 1) * width + x]
      const br = grey[(y + 1) * width + (x + 1)]

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl)
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr)
      const dz = 255

      const len = Math.sqrt(dx * dx + dy * dy + dz * dz)
      const i = (y * width + x) * 3
      normals[i] = Math.round(((dx / len) * 0.5 + 0.5) * 255)
      normals[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255)
      normals[i + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255)
    }
  }

  return sharp(normals, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer()
}

async function processAsset(spec: AssetSpec) {
  const outPath = path.join(OUT_DIR, spec.name)

  if (fs.existsSync(outPath)) {
    console.log(`  ✓ ${spec.name} (exists, skipping)`)
    return
  }

  console.log(`  ⏳ ${spec.name}...`)
  const raw = await generateImage(spec)

  // Resize to target size
  let processed = await sharp(raw).resize(SIZE, SIZE).png().toBuffer()

  // Post-process if needed
  if (spec.postProcess === "heightmap") {
    processed = await toHeightmap(raw)
    // Also generate the normal map variant
    const normalPath = outPath.replace(".png", "-normal.png")
    if (!fs.existsSync(normalPath)) {
      const normal = await toNormalMap(raw)
      fs.writeFileSync(normalPath, normal)
      console.log(`  ✓ ${path.basename(normalPath)} (generated)`)
    }
  } else if (spec.postProcess === "normalmap") {
    processed = await toNormalMap(raw)
  }

  fs.writeFileSync(outPath, processed)
  console.log(`  ✓ ${spec.name} (generated)`)
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true })

  console.log(`Generating hero lab textures to ${OUT_DIR}`)
  console.log(`Assets: ${ASSETS.length} images\n`)

  // Generate sequentially to avoid rate limits
  for (const spec of ASSETS) {
    try {
      await processAsset(spec)
    } catch (err) {
      console.error(`  ✗ ${spec.name}: ${err instanceof Error ? err.message : err}`)
    }
  }

  console.log("\nDone!")
}

main()
