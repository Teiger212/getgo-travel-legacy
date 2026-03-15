import type { MetadataRoute } from "next"
import { sanityFetch } from "@/sanity/lib/fetch"
import { CRUISE_SLUGS_QUERY, BLOG_SLUGS_QUERY } from "@/sanity/lib/queries"
import { locales, defaultLocale } from "@/i18n/config"

const BASE_URL = "https://getgotravel.com.vn"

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

  const blogSlugs =
    (await sanityFetch<{ slug: string }[]>({
      query: BLOG_SLUGS_QUERY,
      revalidate: 3600,
      tags: ["blogPost"],
    })) ?? []

  const staticPages = [
    { path: "/", changeFrequency: "weekly" as const, priority: 1.0 },
    { path: "/cruises", changeFrequency: "weekly" as const, priority: 0.9 },
    { path: "/destinations", changeFrequency: "monthly" as const, priority: 0.7 },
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

  // Blog post pages
  for (const { slug } of blogSlugs) {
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
