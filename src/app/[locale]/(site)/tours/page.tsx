import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { TourGrid } from "@/components/tour/tour-grid"
import { BASE_URL } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { filterAndSortTours } from "@/lib/tour-filter-helpers"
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

export default async function ToursPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)

  const [t, nt, allTours] = await Promise.all([
    getTranslations("tours"),
    getTranslations("nav"),
    fetchAllTours(locale),
  ])

  const { filtered, totalCount, filteredCount } = filterAndSortTours(allTours, sp)

  const pageUrl = locale === "en" ? `${BASE_URL}/tours` : `${BASE_URL}/${locale}/tours`

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
      locale={locale}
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
      <TourGrid tours={filtered} totalCount={totalCount} filteredCount={filteredCount} />
    </ListingPageLayout>
  )
}
