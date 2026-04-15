import type { SanityClient } from "next-sanity"
import { createClient } from "next-sanity"
import { apiVersion, dataset, projectId } from "../env"

export const isSanityConfigured = !!projectId

export const client = isSanityConfigured
  ? createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: true,
    })
  : null

export const sanityWriteClient: SanityClient | null =
  isSanityConfigured && process.env.SANITY_API_TOKEN
    ? createClient({
        projectId,
        dataset,
        apiVersion,
        useCdn: false,
        token: process.env.SANITY_API_TOKEN,
        perspective: "published",
      })
    : null
