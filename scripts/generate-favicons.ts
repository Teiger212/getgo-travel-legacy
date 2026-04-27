/**
 * Generate favicon / app icon PNGs with a white plate behind the logo mark.
 *
 * Source:  public/images/logo.svg (1024×1024, transparent bg)
 * Outputs:
 *   src/app/icon.png        (32×32)   — Next.js auto-discovered icon
 *   src/app/apple-icon.png  (180×180) — Next.js auto-discovered apple-touch icon
 *   src/app/favicon.ico     (16+32)   — legacy /favicon.ico fallback
 *   public/icon-192.png     (192×192) — PWA manifest
 *   public/icon-512.png     (512×512) — PWA manifest
 *
 * Run: pnpm gen:favicons
 */

import { readFile, writeFile } from "fs/promises"
import path from "path"
import pngToIco from "png-to-ico"
import sharp from "sharp"

const ROOT = path.resolve(__dirname, "..")
const SOURCE_SVG = path.join(ROOT, "public/images/logo.svg")

// White plate corner radius in source-SVG units (viewBox is 0 0 1024 1024).
// 180 ≈ 17.6% — soft round, matches the curvy brand mark.
const PLATE_RX = 180

const TARGETS = [
  { size: 32, out: "src/app/icon.png" },
  { size: 180, out: "src/app/apple-icon.png" },
  { size: 192, out: "public/icon-192.png" },
  { size: 512, out: "public/icon-512.png" },
] as const

async function main() {
  const logoSvg = await readFile(SOURCE_SVG, "utf-8")

  const plate = `<rect width="1024" height="1024" rx="${PLATE_RX}" fill="#fff"/>`
  const composed = logoSvg.replace(
    /<svg([^>]*)>/,
    (_match, attrs) => `<svg${attrs}>${plate}`,
  )

  for (const { size, out } of TARGETS) {
    const outPath = path.join(ROOT, out)
    await sharp(Buffer.from(composed), { density: 384 })
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toFile(outPath)
    console.log(`✓ ${out} (${size}×${size})`)
  }

  // ICO bundle: 16+32 PNGs packed into a multi-resolution favicon.ico.
  const icoSizes = [16, 32]
  const icoPngBuffers = await Promise.all(
    icoSizes.map((size) =>
      sharp(Buffer.from(composed), { density: 384 })
        .resize(size, size)
        .png({ compressionLevel: 9 })
        .toBuffer(),
    ),
  )
  const icoBuffer = await pngToIco(icoPngBuffers)
  const icoOut = "src/app/favicon.ico"
  await writeFile(path.join(ROOT, icoOut), icoBuffer)
  console.log(`✓ ${icoOut} (${icoSizes.join("+")})`)
}

main().catch((err) => {
  console.error("Fatal error:", err)
  process.exit(1)
})
