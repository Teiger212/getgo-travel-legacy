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
import { getTourDurationBySlug, TOUR_DURATION_SLUGS, TOUR_DURATIONS } from "@/lib/tour-durations"
import { filterAndSortTours, matchTourDuration } from "@/lib/tour-filter-helpers"
import { sanityFetch } from "@/sanity/lib/fetch"
import { TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityTour } from "@/sanity/types"

export const revalidate = 14400

const VALID_REGION_IDS = tourismRegions.map((r) => r.id)

export function generateStaticParams() {
  const locales = ["en", "vi", "zh", "ko", "ja"]
  return VALID_REGION_IDS.flatMap((region) =>
    TOUR_DURATION_SLUGS.flatMap((duration) =>
      locales.map((locale) => ({ locale, region, duration })),
    ),
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string; duration: string }>
}): Promise<Metadata> {
  const { locale, region, duration } = await params
  if (!VALID_REGION_IDS.includes(region))
    return { title: "Not Found", robots: { index: false, follow: false } }
  const tourDuration = getTourDurationBySlug(duration)
  if (!tourDuration) return { title: "Not Found", robots: { index: false, follow: false } }

  setRequestLocale(locale)
  const [tDur, tTours] = await Promise.all([
    getTranslations("tourDurations"),
    getTranslations("tours"),
  ])
  const regionName = tTours(`region_${region}` as Parameters<typeof tTours>[0])
  const title = tDur(`${tourDuration.i18nKey}.metaTitle` as Parameters<typeof tDur>[0], {
    regionName,
  })
  const description = tDur(
    `${tourDuration.i18nKey}.metaDescription` as Parameters<typeof tDur>[0],
    { regionName },
  )
  const path = `/tours/region/${region}/${duration}`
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

export default async function TourRegionDurationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; region: string; duration: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ locale, region, duration }, sp] = await Promise.all([params, searchParams])
  if (!VALID_REGION_IDS.includes(region)) notFound()
  const tourDuration = getTourDurationBySlug(duration)
  if (!tourDuration) notFound()

  setRequestLocale(locale)

  const [tDur, nt, tTours, allTours] = await Promise.all([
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

  const regionTourCards: TourCardData[] = regionTours.map((tour) => ({
    ...mapTourToCard(tour),
    durationDays: tour.durationDays ?? 0,
    regions: tour.regions ?? undefined,
    rating: tour.rating ?? 0,
    reviewCount: tour.reviewCount ?? 0,
    highlights: tour.highlights ?? [],
    bestFor: tour.bestFor ?? [],
  }))

  const { filtered: durationFiltered } = filterAndSortTours(regionTourCards, {
    duration: tourDuration.filterValue,
  })

  if (durationFiltered.length === 0) notFound()

  const { duration: _dur, ...spWithoutDuration } = sp
  const { filtered, totalCount, filteredCount } = filterAndSortTours(
    durationFiltered,
    spWithoutDuration,
  )

  const regionName = tTours(`region_${region}` as Parameters<typeof tTours>[0])
  const heading = tDur(`${tourDuration.i18nKey}.heading` as Parameters<typeof tDur>[0], {
    regionName,
  })
  const intro = tDur(`${tourDuration.i18nKey}.intro` as Parameters<typeof tDur>[0])
  const pageUrl = buildCanonicalUrl(`/tours/region/${region}/${duration}`, locale)

  const collectionItems = durationFiltered.map((tour) => ({
    name: tour.name,
    url: buildCanonicalUrl(`/tours/${tour.slug}`, locale),
  }))

  const quickLinks = TOUR_DURATIONS.map((d) => ({
    href: `/tours/region/${region}/${d.slug}` as string,
    label: tDur(`${d.i18nKey}.label` as Parameters<typeof tDur>[0]),
    count: regionTourCards.filter((t) => matchTourDuration([d.filterValue], t.durationDays)).length,
    active: d.slug === duration,
  })).filter((l) => l.count > 0)

  return (
    <ListingPageLayout
      title={heading}
      description={intro}
      breadcrumbs={[
        { label: nt("home"), href: "/" },
        { label: nt("tours"), href: "/tours" },
        { label: regionName, href: `/tours/region/${region}` },
        { label: tDur(`${tourDuration.i18nKey}.label` as Parameters<typeof tDur>[0]) },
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
        allCount={regionTourCards.length}
        activeDuration={duration}
        links={quickLinks}
      />
      <TourGrid
        tours={filtered}
        totalCount={totalCount}
        filteredCount={filteredCount}
        featuredItem={null}
        lockedFilters={["region", "duration"]}
      />
    </ListingPageLayout>
  )
}
