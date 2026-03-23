import { createImageUrlBuilder } from "@sanity/image-url"
import { client } from "./client"

const builder = client ? createImageUrlBuilder(client) : null

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function urlFor(source: any) {
  if (!builder) {
    throw new Error("Sanity client not configured — cannot build image URLs")
  }
  // Enforce format and quality defaults on every call to prevent drift
  return builder.image(source).auto("format").quality(80)
}
