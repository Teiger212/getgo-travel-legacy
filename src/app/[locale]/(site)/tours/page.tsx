import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { TourGrid } from "@/components/tour/tour-grid"
import { BASE_URL } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { fetchAllTours } from "./actions"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/tours",
    locale,
    titleKey: "toursTitle",
    descriptionKey: "toursDescription",
    ogImagePath: "/images/og-tours.jpg",
  })
}

export default async function ToursPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt, allTours] = await Promise.all([
    getTranslations("tours"),
    getTranslations("nav"),
    fetchAllTours(locale),
  ])

  const pageUrl = locale === "en" ? `${BASE_URL}/tours` : `${BASE_URL}/${locale}/tours`

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
      locale={locale}
      headerClassName="bg-warm-sand/50 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-8 rounded-xl"
    >
      <JsonLdScript
        data={buildJsonLdGraph(
          generateCollectionPageJsonLd({
            name: t("pageTitle"),
            description: t("pageDescription"),
            url: pageUrl,
            locale,
          }),
        )}
        scriptKey="graph"
      />
      <TourGrid tours={allTours} />
    </ListingPageLayout>
  )
}
