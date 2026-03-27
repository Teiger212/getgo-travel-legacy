import { draftMode } from "next/headers"
import { cache } from "react"
import type { SanityBlogPost, SanityCruise, SanitySiteSettings, SanityTour } from "../types"
import { client, isSanityConfigured } from "./client"
import {
  BLOG_POST_BY_SLUG_QUERY,
  CRUISE_BY_SLUG_QUERY,
  SITE_SETTINGS_QUERY,
  TOUR_BY_SLUG_QUERY,
} from "./queries"

export async function sanityFetch<T>({
  query,
  params = {},
  revalidate = 3600,
  tags = [],
}: {
  query: string
  params?: Record<string, unknown>
  revalidate?: number | false
  tags?: string[]
}): Promise<T | null> {
  if (!isSanityConfigured || !client) {
    return null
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

export const getCachedCruise = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityCruise | null>({
    query: CRUISE_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["cruise"],
  })
})

export const getCachedTour = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityTour | null>({
    query: TOUR_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["tour"],
  })
})

export const getCachedBlogPost = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityBlogPost | null>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["blogPost"],
  })
})
