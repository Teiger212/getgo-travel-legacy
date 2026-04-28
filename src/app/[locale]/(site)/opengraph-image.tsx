import { getTranslations, setRequestLocale } from "next-intl/server"
import { getBrand } from "@/lib/brand"
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og-template"

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const alt = "GetGo Travel — Vietnam Travel"

export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const [t, brand] = await Promise.all([
    getTranslations({ locale, namespace: "metadata" }),
    getBrand(),
  ])
  return renderOgImage({
    title: t("homeTitle"),
    subtitle: t("homeDescription", { brandName: brand.name }),
    brandName: brand.name,
    tagline: t("ogTagline"),
    locale,
  })
}
