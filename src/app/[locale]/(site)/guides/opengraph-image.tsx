import { getTranslations, setRequestLocale } from "next-intl/server"
import { BRAND_NAME } from "@/lib/constants"
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og-template"

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const alt = "Travel Guides"

export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const [t, tNav] = await Promise.all([
    getTranslations({ locale, namespace: "metadata" }),
    getTranslations({ locale, namespace: "nav" }),
  ])
  return renderOgImage({
    title: t("guidesTitle"),
    subtitle: t("guidesDescription"),
    brandName: BRAND_NAME,
    tagline: t("ogTagline"),
    locale,
    accentLabel: tNav("guides"),
  })
}
