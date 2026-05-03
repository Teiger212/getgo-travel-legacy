import type { MetadataRoute } from "next"
import { tourismRegions } from "@/data/regions"
import { defaultLocale, locales } from "@/i18n/config"
import { BASE_URL } from "@/lib/constants"
import { CRUISE_AREA_SLUGS } from "@/lib/cruise-areas"
import { CRUISE_DURATION_SLUGS } from "@/lib/cruise-durations"
import { TOUR_DURATION_SLUGS } from "@/lib/tour-durations"
import { sanityFetch } from "@/sanity/lib/fetch"
import {
  BLOG_SLUGS_QUERY,
  CRUISE_SLUGS_QUERY,
  GUIDE_SLUGS_QUERY,
  TOUR_SLUGS_QUERY,
} from "@/sanity/lib/queries"

function localizedUrl(path: string, locale: string): string {
  if (locale === defaultLocale) return `${BASE_URL}${path}`
  return `${BASE_URL}/${locale}${path}`
}

function alternates(path: string) {
  const languages: Record<string, string> = {}
  for (const locale of locales) {
    languages[locale] = localizedUrl(path, locale)
  }
  languages["x-default"] = localizedUrl(path, defaultLocale)
  return { languages }
}

type SlugWithDate = { slug: string; _updatedAt?: string }
type BlogSlugWithDate = { slug: string; language: string | null; _updatedAt?: string }

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cruiseSlugs =
    (await sanityFetch<SlugWithDate[]>({
      query: CRUISE_SLUGS_QUERY,
      revalidate: 3600,
      tags: ["cruise"],
    })) ?? []

  const tourSlugs =
    (await sanityFetch<SlugWithDate[]>({
      query: TOUR_SLUGS_QUERY,
      revalidate: 3600,
      tags: ["tour"],
    })) ?? []

  const blogSlugs =
    (await sanityFetch<BlogSlugWithDate[]>({
      query: BLOG_SLUGS_QUERY,
      revalidate: 3600,
      tags: ["blogPost"],
    })) ?? []

  const guideSlugs =
    (await sanityFetch<SlugWithDate[]>({
      query: GUIDE_SLUGS_QUERY,
      revalidate: 3600,
      tags: ["guide"],
    })) ?? []

  const staticPages = [
    { path: "/", changeFrequency: "weekly" as const, priority: 1.0 },
    { path: "/cruises", changeFrequency: "weekly" as const, priority: 0.9 },
    { path: "/tours", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/explore", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/blog", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/guides", changeFrequency: "monthly" as const, priority: 0.8 },
    { path: "/faq", changeFrequency: "monthly" as const, priority: 0.7 },
    { path: "/about", changeFrequency: "monthly" as const, priority: 0.5 },
    { path: "/contact", changeFrequency: "monthly" as const, priority: 0.5 },
  ]

  const entries: MetadataRoute.Sitemap = []

  for (const page of staticPages) {
    entries.push({
      url: localizedUrl(page.path, defaultLocale),
      lastModified: new Date(),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      alternates: alternates(page.path),
    })
  }

  for (const { slug, _updatedAt } of cruiseSlugs) {
    const path = `/cruises/${slug}`
    entries.push({
      url: localizedUrl(path, defaultLocale),
      lastModified: _updatedAt ? new Date(_updatedAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: alternates(path),
    })
  }

  for (const { slug, _updatedAt } of tourSlugs) {
    const path = `/tours/${slug}`
    entries.push({
      url: localizedUrl(path, defaultLocale),
      lastModified: _updatedAt ? new Date(_updatedAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: alternates(path),
    })
  }

  // blogSlugs has one entry per (locale, slug); dedupe to slug with the latest _updatedAt.
  const blogSlugMap = new Map<string, string>()
  for (const { slug, _updatedAt } of blogSlugs) {
    const existing = blogSlugMap.get(slug)
    if (!existing || (_updatedAt && _updatedAt > existing)) {
      blogSlugMap.set(slug, _updatedAt ?? "")
    }
  }
  for (const [slug, updatedAt] of blogSlugMap) {
    const path = `/blog/${slug}`
    entries.push({
      url: localizedUrl(path, defaultLocale),
      lastModified: updatedAt ? new Date(updatedAt) : new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
      alternates: alternates(path),
    })
  }

  for (const { slug, _updatedAt } of guideSlugs) {
    const path = `/guides/${slug}`
    entries.push({
      url: localizedUrl(path, defaultLocale),
      lastModified: _updatedAt ? new Date(_updatedAt) : new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: alternates(path),
    })
  }

  for (const areaSlug of CRUISE_AREA_SLUGS) {
    const path = `/cruises/area/${areaSlug}`
    entries.push({
      url: localizedUrl(path, defaultLocale),
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: alternates(path),
    })
  }

  for (const region of tourismRegions) {
    const path = `/tours/region/${region.id}`
    entries.push({
      url: localizedUrl(path, defaultLocale),
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: alternates(path),
    })
  }

  for (const areaSlug of CRUISE_AREA_SLUGS) {
    for (const dur of CRUISE_DURATION_SLUGS) {
      const path = `/cruises/area/${areaSlug}/${dur}`
      entries.push({
        url: localizedUrl(path, defaultLocale),
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.7,
        alternates: alternates(path),
      })
    }
  }

  for (const region of tourismRegions) {
    for (const dur of TOUR_DURATION_SLUGS) {
      const path = `/tours/region/${region.id}/${dur}`
      entries.push({
        url: localizedUrl(path, defaultLocale),
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.7,
        alternates: alternates(path),
      })
    }
  }

  return entries
}
