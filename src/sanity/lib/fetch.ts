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

/**
 * Static-safe fetch — no draftMode() call.
 * Use for SSG pages and generateStaticParams where calling draftMode() would
 * trigger a "Page changed from static to dynamic at runtime" error.
 */
export async function sanityFetchStatic<T>({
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

  return client.fetch<T>(query, params, {
    next: {
      revalidate,
      tags,
    },
  })
}

export async function sanityFetch<T>({
  query,
  params = {},
  revalidate = 3600,
  tags = [],
  stega = true,
}: {
  query: string
  params?: Record<string, unknown>
  revalidate?: number | false
  tags?: string[]
  /** Set to false for metadata fetches to prevent invisible stega chars in title/description */
  stega?: boolean
}): Promise<T | null> {
  if (!isSanityConfigured || !client) {
    return null
  }

  const fetchClient = stega ? client : client.withConfig({ stega: { enabled: false } })

  let isDraftMode = false
  try {
    isDraftMode = (await draftMode()).isEnabled
  } catch {
    // draftMode() throws outside request scope (e.g. generateStaticParams)
  }

  if (isDraftMode) {
    return fetchClient
      .withConfig({
        token: process.env.SANITY_API_TOKEN,
        useCdn: false,
        perspective: "previewDrafts",
      })
      .fetch<T>(query, params, {
        cache: "no-store",
      })
  }

  return fetchClient.fetch<T>(query, params, {
    next: {
      revalidate,
      tags,
    },
  })
}

export const getCachedSiteSettings = cache(async (locale: string) => {
  return sanityFetch<SanitySiteSettings>({
    query: SITE_SETTINGS_QUERY,
    params: { language: locale },
    tags: ["siteSettings"],
  })
})

export const getCachedCruise = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityCruise>({
    query: CRUISE_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["cruise"],
  })
})

export const getCachedTour = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityTour>({
    query: TOUR_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["tour"],
  })
})

export const getCachedBlogPost = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityBlogPost>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["blogPost"],
  })
})

/* Stega-free variants for generateMetadata — prevents invisible chars in <title>/<meta> */

export const getCachedCruiseMeta = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityCruise>({
    query: CRUISE_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["cruise"],
    stega: false,
  })
})

export const getCachedTourMeta = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityTour>({
    query: TOUR_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["tour"],
    stega: false,
  })
})

export const getCachedBlogPostMeta = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityBlogPost>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["blogPost"],
    stega: false,
  })
})

/* Static-safe blog fetch variants — use in SSG pages to avoid static-to-dynamic runtime error */

export const getCachedBlogPostStatic = cache(async (slug: string, locale: string) => {
  return sanityFetchStatic<SanityBlogPost>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["blogPost"],
  })
})

export const getCachedBlogPostMetaStatic = cache(async (slug: string, locale: string) => {
  return sanityFetchStatic<SanityBlogPost>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["blogPost"],
  })
})
