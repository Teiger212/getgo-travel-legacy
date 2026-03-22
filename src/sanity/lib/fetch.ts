import { cache } from "react"
import { draftMode } from "next/headers"
import { client, isSanityConfigured } from "./client"
import { SITE_SETTINGS_QUERY } from "./queries"
import type { SanitySiteSettings } from "../types"

export async function sanityFetch<T>({
  query,
  params = {},
  revalidate = false,
  tags = [],
}: {
  query: string
  params?: Record<string, unknown>
  revalidate?: number | false
  tags?: string[]
}): Promise<T> {
  if (!isSanityConfigured || !client) {
    return null as T
  }

  let isDraftMode = false
  try {
    isDraftMode = (await draftMode()).isEnabled
  } catch {
    // draftMode() throws outside request scope (e.g. generateStaticParams)
  }

  if (isDraftMode) {
    return client
      .withConfig({
        token: process.env.SANITY_API_TOKEN,
        useCdn: false,
        perspective: "previewDrafts",
      })
      .fetch<T>(query, params, {
        cache: "no-store",
      })
  }

  return client.fetch<T>(query, params, {
    next: {
      revalidate,
      tags,
    },
  })
}

export const getCachedSiteSettings = cache(async (locale: string) => {
  return sanityFetch<SanitySiteSettings | null>({
    query: SITE_SETTINGS_QUERY,
    params: { language: locale },
    tags: ["siteSettings"],
  })
})
