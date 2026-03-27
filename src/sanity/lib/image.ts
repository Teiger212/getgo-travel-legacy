import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url"
import { client } from "./client"

const builder = client ? createImageUrlBuilder(client) : null

export function urlFor(source: SanityImageSource) {
  if (!builder) {
    throw new Error("Sanity client not configured — cannot build image URLs")
  }
  // Enforce format and quality defaults on every call to prevent drift
  return builder.image(source).auto("format").quality(80)
}
