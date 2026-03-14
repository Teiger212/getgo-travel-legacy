import { createImageUrlBuilder } from "@sanity/image-url"
import { client } from "./client"

const builder = client ? createImageUrlBuilder(client) : null

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function urlFor(source: any) {
  if (!builder) {
    throw new Error("Sanity client not configured — cannot build image URLs")
  }
  return builder.image(source)
}
