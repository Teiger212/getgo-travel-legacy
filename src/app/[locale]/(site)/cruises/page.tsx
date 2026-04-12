import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { CruiseGrid } from "@/components/cruise/cruise-grid"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { BASE_URL } from "@/lib/constants"
import { filterAndSortCruises } from "@/lib/cruise-filter-helpers"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { mapCruiseToCard } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { pickRandomFeaturedCard } from "@/lib/utils"
import { sanityFetch } from "@/sanity/lib/fetch"
import { CRUISES_QUERY, FEATURED_CRUISES_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"

export const revalidate = 14400 // 4 hours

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

export default async function CruisesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)

  const [t, nt, sanityCruises, featuredCruises] = await Promise.all([
    getTranslations("cruises"),
    getTranslations("nav"),
    sanityFetch<SanityCruise[]>({
      query: CRUISES_QUERY,
      params: { language: locale },
      tags: ["cruise"],
    }),
    sanityFetch<SanityCruise[]>({
      query: FEATURED_CRUISES_QUERY,
      params: { language: locale },
      tags: ["cruise"],
    }),
  ])

  const cruises = sanityCruises ?? []

  const cruiseCards = cruises.map((cruise) => {
    const c = cruise as SanityCruise
    return {
      ...mapCruiseToCard(c),
      groupSize: c.groupSize ?? undefined,
      cabinCount: c.cabinCount ?? undefined,
    }
  })

  const CRUISE_FILTER_KEYS = ["duration", "rating", "location", "price", "bestFor"]
  const hasActiveFilters = CRUISE_FILTER_KEYS.some((key) => {
    const v = sp[key]
    return v !== undefined && v !== ""
  })

  const featuredPick = !hasActiveFilters ? pickRandomFeaturedCard(featuredCruises) : null
  const featuredHero = featuredPick ? mapCruiseToCard(featuredPick as SanityCruise) : null

  const cardsForGrid = featuredHero
    ? cruiseCards.filter((c) => c.slug !== featuredHero.slug)
    : cruiseCards
  const { filtered, totalCount, filteredCount } = filterAndSortCruises(cardsForGrid, sp)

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
      <CruiseGrid
        cruises={filtered}
        totalCount={totalCount}
        filteredCount={filteredCount}
        featuredItem={featuredHero}
      />
    </ListingPageLayout>
  )
}
