import { getTranslations, setRequestLocale } from "next-intl/server"
import { BRAND_NAME } from "@/lib/constants"
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og-template"

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const alt = "Contact GetGo Travel"

export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const [t, tNav] = await Promise.all([
    getTranslations({ locale, namespace: "metadata" }),
    getTranslations({ locale, namespace: "nav" }),
  ])
  return renderOgImage({
    title: t("contactTitle"),
    subtitle: t("contactDescription", { brandName: BRAND_NAME }),
    brandName: BRAND_NAME,
    tagline: t("ogTagline"),
    locale,
    accentLabel: tNav("contact"),
  })
}
