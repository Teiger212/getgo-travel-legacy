import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { routing } from "@/i18n/routing"
import { BASE_URL, DEFAULT_BRAND, LOCALE_TO_BCP47 } from "@/lib/constants"

interface PageMetadataOptions {
  path: string
  locale: string
  titleKey: string
  descriptionKey: string
  ogImagePath?: string
  brandName?: string
}

export async function buildPageMetadata({
  path,
  locale,
  titleKey,
  descriptionKey,
  ogImagePath,
  brandName,
}: PageMetadataOptions): Promise<Metadata> {
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const params = brandName ? { brandName } : undefined
  const title = t(titleKey, params)
  const description = t(descriptionKey, params)
  const canonical = locale === "en" ? `${BASE_URL}${path}` : `${BASE_URL}/${locale}${path}`

  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages(path),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: brandName ?? DEFAULT_BRAND,
      locale: LOCALE_TO_BCP47[locale] ?? locale,
      type: "website",
      ...(ogImagePath
        ? {
            images: [{ url: `${BASE_URL}${ogImagePath}`, width: 1200, height: 630, alt: title }],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

export function getAlternateLanguages(path: string) {
  const languages: Record<string, string> = {}
  for (const locale of routing.locales) {
    if (locale === routing.defaultLocale) {
      languages[locale] = `${BASE_URL}${path}`
    } else {
      languages[locale] = `${BASE_URL}/${locale}${path}`
    }
  }
  languages["x-default"] = `${BASE_URL}${path}`
  return languages
}
