import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { CruiseGrid } from "@/components/cruise/cruise-grid"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { fallbackCruises } from "@/data/fallback-cruises"
import { BASE_URL } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { mapCruiseToCard } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { CRUISES_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/cruises",
    locale,
    titleKey: "cruisesTitle",
    descriptionKey: "cruisesDescription",
    ogImagePath: "/images/og-cruises.jpg",
  })
}

export default async function CruisesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt, sanityCruises] = await Promise.all([
    getTranslations("cruises"),
    getTranslations("nav"),
    sanityFetch<SanityCruise[]>({
      query: CRUISES_QUERY,
      params: { language: locale },
      tags: ["cruise"],
    }),
  ])

  const cruises = (sanityCruises ?? []).length > 0 ? sanityCruises! : fallbackCruises

  const cruiseCards = cruises.map((cruise) => ({
    ...mapCruiseToCard(cruise as SanityCruise),
    guests: "guests" in cruise ? (cruise.guests ?? undefined) : undefined,
    location: "location" in cruise ? (cruise.location ?? undefined) : undefined,
    cabinCount: "cabinCount" in cruise ? (cruise.cabinCount ?? undefined) : undefined,
  }))

  const pageUrl = locale === "en" ? `${BASE_URL}/cruises` : `${BASE_URL}/${locale}/cruises`
  const collectionItems = cruises.map((c) => ({
    name: c.name,
    url:
      locale === "en" ? `${BASE_URL}/cruises/${c.slug}` : `${BASE_URL}/${locale}/cruises/${c.slug}`,
  }))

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
            items: collectionItems,
          }),
        )}
        scriptKey="graph"
      />
      {/* Suspense boundary required for useSearchParams() in CruiseFilters */}
      <Suspense>
        <CruiseGrid cruises={cruiseCards} />
      </Suspense>
    </ListingPageLayout>
  )
}
