import { getTranslations, setRequestLocale } from "next-intl/server"
import { getBrand } from "@/lib/brand"
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og-template"

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const alt = "Contact GetGo Travel"

export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const [t, tNav, brand] = await Promise.all([
    getTranslations({ locale, namespace: "metadata" }),
    getTranslations({ locale, namespace: "nav" }),
    getBrand(),
  ])
  return renderOgImage({
    title: t("contactTitle"),
    subtitle: t("contactDescription", { brandName: brand.name }),
    brandName: brand.name,
    tagline: t("ogTagline"),
    locale,
    accentLabel: tNav("contact"),
  })
}
