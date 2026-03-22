export interface MapImageData {
  src: string
  width: number
  height: number
  lqip: string
}

interface MapManifest {
  segments: Record<string, MapImageData>
  regions: Record<string, MapImageData>
  regionsSquare: Record<string, MapImageData>
}

let manifest: MapManifest | null = null

try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  manifest = require("../../public/images/map/manifest.json") as MapManifest
} catch {
  // Manifest not generated yet — components should handle this gracefully
}

export const mapSegments = manifest?.segments ?? {}
export const regionImages = manifest?.regions ?? {}
export const regionSquareImages = manifest?.regionsSquare ?? {}
