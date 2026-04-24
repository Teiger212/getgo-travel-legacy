import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url"
import { client, isSanityConfigured } from "./client"

const builder = client ? createImageUrlBuilder(client) : null

export function urlFor(source: SanityImageSource) {
  if (!builder) {
    throw new Error("Sanity client not configured — cannot build image URLs")
  }
  // Enforce format and quality defaults on every call to prevent drift
  return builder.image(source).auto("format").quality(80)
}

/**
 * Build an Open Graph image URL (1200×630) from a Sanity image source, with a
 * fallback URL used when Sanity isn't configured or the source is missing.
 *
 * Use for `openGraph.images[0].url` in page metadata — the 1200×630 dimensions
 * match the OpenGraph recommended aspect and are baked in here to keep all
 * share cards consistent.
 */
export function buildOgImageUrl(
  source: SanityImageSource | null | undefined,
  fallback: string,
): string {
  if (!isSanityConfigured || !source) return fallback
  return urlFor(source).width(1200).height(630).url()
}
