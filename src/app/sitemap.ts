import type { MetadataRoute } from "next"
import { defaultLocale, locales } from "@/i18n/config"
import { BASE_URL } from "@/lib/constants"
import { sanityFetch } from "@/sanity/lib/fetch"
import { BLOG_SLUGS_QUERY, CRUISE_SLUGS_QUERY, TOUR_SLUGS_QUERY } from "@/sanity/lib/queries"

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

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cruiseSlugs =
    (await sanityFetch<{ slug: string }[]>({
      query: CRUISE_SLUGS_QUERY,
      revalidate: 3600,
      tags: ["cruise"],
    })) ?? []

  const tourSlugs =
    (await sanityFetch<{ slug: string }[]>({
      query: TOUR_SLUGS_QUERY,
      revalidate: 3600,
      tags: ["tour"],
    })) ?? []

  const blogSlugs =
    (await sanityFetch<{ slug: string }[]>({
      query: BLOG_SLUGS_QUERY,
      revalidate: 3600,
      tags: ["blogPost"],
    })) ?? []

  const staticPages = [
    { path: "/", changeFrequency: "weekly" as const, priority: 1.0 },
    { path: "/cruises", changeFrequency: "weekly" as const, priority: 0.9 },
    { path: "/tours", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/explore", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/blog", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/about", changeFrequency: "monthly" as const, priority: 0.5 },
    { path: "/contact", changeFrequency: "monthly" as const, priority: 0.5 },
  ]

  const entries: MetadataRoute.Sitemap = []

  // Static pages
  for (const page of staticPages) {
    entries.push({
      url: localizedUrl(page.path, defaultLocale),
      lastModified: new Date(),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      alternates: alternates(page.path),
    })
  }

  // Cruise detail pages
  for (const { slug } of cruiseSlugs) {
    const path = `/cruises/${slug}`
    entries.push({
      url: localizedUrl(path, defaultLocale),
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: alternates(path),
    })
  }

  // Tour detail pages
  for (const { slug } of tourSlugs) {
    const path = `/tours/${slug}`
    entries.push({
      url: localizedUrl(path, defaultLocale),
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: alternates(path),
    })
  }

  // Blog post pages (deduplicate — blogSlugs has one entry per locale per slug)
  const uniqueBlogSlugs = [...new Set(blogSlugs.map((s) => s.slug))]
  for (const slug of uniqueBlogSlugs) {
    const path = `/blog/${slug}`
    entries.push({
      url: localizedUrl(path, defaultLocale),
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
      alternates: alternates(path),
    })
  }

  return entries
}
