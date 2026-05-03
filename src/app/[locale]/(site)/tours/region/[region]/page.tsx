import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { DurationQuickLinks } from "@/components/shared/duration-quick-links"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import type { TourCardData } from "@/components/tour/tour-grid"
import { TourGrid } from "@/components/tour/tour-grid"
import { tourismRegions } from "@/data/regions"
import { BASE_URL } from "@/lib/constants"
import { buildCanonicalUrl, getAlternateLanguages } from "@/lib/i18n-metadata"
import { mapTourToCard } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { TOUR_DURATIONS } from "@/lib/tour-durations"
import { filterAndSortTours, matchTourDuration } from "@/lib/tour-filter-helpers"
import { sanityFetch } from "@/sanity/lib/fetch"
import { TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityTour } from "@/sanity/types"

export const revalidate = 14400 // 4 hours

const VALID_REGION_IDS = tourismRegions.map((r) => r.id)

export function generateStaticParams() {
  return VALID_REGION_IDS.map((region) => ({ locale: "en", region }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string }>
}): Promise<Metadata> {
  const { locale, region } = await params
  if (!VALID_REGION_IDS.includes(region)) {
    return { title: "Not Found", robots: { index: false, follow: false } }
  }

  setRequestLocale(locale)
  const t = await getTranslations("tourRegions")
  const title = t(`${region}.title` as Parameters<typeof t>[0])
  const description = t(`${region}.description` as Parameters<typeof t>[0])
  const path = `/tours/region/${region}`
  const canonical = buildCanonicalUrl(path, locale)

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
      type: "website",
      images: [{ url: `${BASE_URL}/images/og-tours.jpg`, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description },
  }
}

export default async function TourRegionPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; region: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ locale, region }, sp] = await Promise.all([params, searchParams])
  if (!VALID_REGION_IDS.includes(region)) notFound()

  setRequestLocale(locale)

  const [t, tDur, nt, tTours, allTours] = await Promise.all([
    getTranslations("tourRegions"),
    getTranslations("tourDurations"),
    getTranslations("nav"),
    getTranslations("tours"),
    sanityFetch<SanityTour[]>({
      query: TOURS_QUERY,
      params: { language: locale },
      tags: ["tour"],
    }),
  ])

  const regionTours = (allTours ?? []).filter((tour) =>
    tour.regions?.includes(region as (typeof tour.regions)[number]),
  )

  const tourCards: TourCardData[] = regionTours.map((tour) => ({
    ...mapTourToCard(tour),
    durationDays: tour.durationDays ?? 0,
    regions: tour.regions ?? undefined,
    rating: tour.rating ?? 0,
    reviewCount: tour.reviewCount ?? 0,
    highlights: tour.highlights ?? [],
    bestFor: tour.bestFor ?? [],
  }))

  const { filtered, totalCount, filteredCount } = filterAndSortTours(tourCards, sp)

  const heading = t(`${region}.heading` as Parameters<typeof t>[0])
  const intro = t(`${region}.intro` as Parameters<typeof t>[0])
  const pageUrl = buildCanonicalUrl(`/tours/region/${region}`, locale)

  const collectionItems = regionTours.map((tour) => ({
    name: tour.name,
    url: buildCanonicalUrl(`/tours/${tour.slug}`, locale),
  }))

  const quickLinks = TOUR_DURATIONS.map((d) => ({
    href: `/tours/region/${region}/${d.slug}` as string,
    label: tDur(`${d.i18nKey}.label` as Parameters<typeof tDur>[0]),
    count: tourCards.filter((t) => matchTourDuration([d.filterValue], t.durationDays)).length,
    active: false,
  })).filter((l) => l.count > 0)

  return (
    <ListingPageLayout
      title={heading}
      description={intro}
      breadcrumbs={[
        { label: nt("home"), href: "/" },
        { label: nt("tours"), href: "/tours" },
        { label: tTours(`region_${region}` as Parameters<typeof tTours>[0]) },
      ]}
      locale={locale}
    >
      <JsonLdScript
        data={buildJsonLdGraph(
          generateCollectionPageJsonLd({
            name: heading,
            description: intro,
            url: pageUrl,
            locale,
            items: collectionItems,
          }),
        )}
        scriptKey="graph"
      />
      <DurationQuickLinks
        allHref={`/tours/region/${region}`}
        allLabel={tDur("allDurations")}
        allCount={tourCards.length}
        activeDuration={null}
        links={quickLinks}
      />
      <TourGrid
        tours={filtered}
        totalCount={totalCount}
        filteredCount={filteredCount}
        featuredItem={null}
        lockedFilters={["region"]}
      />
    </ListingPageLayout>
  )
}
