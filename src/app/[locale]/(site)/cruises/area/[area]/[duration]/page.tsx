import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { CruiseGrid } from "@/components/cruise/cruise-grid"
import { DurationQuickLinks } from "@/components/shared/duration-quick-links"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { BASE_URL } from "@/lib/constants"
import { CRUISE_AREA_SLUGS, getCruiseAreaBySlug } from "@/lib/cruise-areas"
import {
  CRUISE_DURATION_SLUGS,
  CRUISE_DURATIONS,
  getCruiseDurationBySlug,
} from "@/lib/cruise-durations"
import { filterAndSortCruises } from "@/lib/cruise-filter-helpers"
import { buildCanonicalUrl, getAlternateLanguages } from "@/lib/i18n-metadata"
import { mapCruiseToCard } from "@/lib/sanity-mappers"
import {
  buildCruiseDestination,
  buildJsonLdGraph,
  generateCollectionPageJsonLd,
} from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { CRUISES_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"

export const revalidate = 14400

export function generateStaticParams() {
  return CRUISE_AREA_SLUGS.flatMap((area) =>
    CRUISE_DURATION_SLUGS.map((duration) => ({ locale: "en", area, duration })),
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; area: string; duration: string }>
}): Promise<Metadata> {
  const { locale, area, duration } = await params
  const cruiseArea = getCruiseAreaBySlug(area)
  const cruiseDuration = getCruiseDurationBySlug(duration)
  if (!cruiseArea || !cruiseDuration)
    return { title: "Not Found", robots: { index: false, follow: false } }

  setRequestLocale(locale)
  const [tArea, tDur] = await Promise.all([
    getTranslations("cruiseAreas"),
    getTranslations("cruiseDurations"),
  ])
  const areaName = tArea(`${cruiseArea.i18nKey}.heading` as Parameters<typeof tArea>[0])
  const title = tDur(`${cruiseDuration.i18nKey}.metaTitle` as Parameters<typeof tDur>[0], {
    areaName,
  })
  const description = tDur(
    `${cruiseDuration.i18nKey}.metaDescription` as Parameters<typeof tDur>[0],
    { areaName },
  )
  const path = `/cruises/area/${area}/${duration}`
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
      images: [{ url: `${BASE_URL}/images/og-cruises.jpg`, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description },
  }
}

export default async function CruiseAreaDurationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; area: string; duration: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ locale, area, duration }, sp] = await Promise.all([params, searchParams])
  const cruiseArea = getCruiseAreaBySlug(area)
  const cruiseDuration = getCruiseDurationBySlug(duration)
  if (!cruiseArea || !cruiseDuration) notFound()

  setRequestLocale(locale)

  const [tArea, tDur, nt, sanityCruises] = await Promise.all([
    getTranslations("cruiseAreas"),
    getTranslations("cruiseDurations"),
    getTranslations("nav"),
    sanityFetch<SanityCruise[]>({
      query: CRUISES_QUERY,
      params: { language: locale },
      tags: ["cruise"],
    }),
  ])

  const allCruises = sanityCruises ?? []
  const areaCruises = allCruises.filter((c) => c.cruiseArea === cruiseArea.sanityValue)
  const durationCruises = areaCruises.filter((c) => c.durationDays === cruiseDuration.days)

  if (durationCruises.length === 0) notFound()

  const cruiseCards = durationCruises.map((cruise) => ({
    ...mapCruiseToCard(cruise),
    groupSize: cruise.groupSize ?? undefined,
    cabinCount: cruise.cabinCount ?? undefined,
  }))

  const { duration: _dur, ...spWithoutDuration } = sp
  const { filtered, totalCount, filteredCount } = filterAndSortCruises(
    cruiseCards,
    spWithoutDuration,
  )

  const areaName = tArea(`${cruiseArea.i18nKey}.heading` as Parameters<typeof tArea>[0])
  const heading = tDur(`${cruiseDuration.i18nKey}.heading` as Parameters<typeof tDur>[0], {
    areaName,
  })
  const intro = tDur(`${cruiseDuration.i18nKey}.intro` as Parameters<typeof tDur>[0])
  const pageUrl = buildCanonicalUrl(`/cruises/area/${area}/${duration}`, locale)

  const collectionItems = durationCruises.map((c) => ({
    name: c.name,
    url: buildCanonicalUrl(`/cruises/${c.slug}`, locale),
  }))

  const quickLinks = CRUISE_DURATIONS.map((d) => ({
    href: `/cruises/area/${area}/${d.slug}` as string,
    label: tDur(`${d.i18nKey}.label` as Parameters<typeof tDur>[0]),
    count: areaCruises.filter((c) => c.durationDays === d.days).length,
    active: d.slug === duration,
  })).filter((l) => l.count > 0)

  return (
    <ListingPageLayout
      title={heading}
      description={intro}
      breadcrumbs={[
        { label: nt("home"), href: "/" },
        { label: nt("cruises"), href: "/cruises" },
        { label: areaName, href: `/cruises/area/${area}` },
        { label: tDur(`${cruiseDuration.i18nKey}.label` as Parameters<typeof tDur>[0]) },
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
          buildCruiseDestination(
            cruiseArea.sanityValue,
            `${buildCanonicalUrl(`/cruises/area/${area}`, locale)}/#destination`,
          ),
        )}
        scriptKey="graph"
      />
      <DurationQuickLinks
        allHref={`/cruises/area/${area}`}
        allLabel={tDur("allDurations")}
        allCount={areaCruises.length}
        activeDuration={duration}
        links={quickLinks}
      />
      <CruiseGrid
        cruises={filtered}
        totalCount={totalCount}
        filteredCount={filteredCount}
        featuredItem={null}
      />
    </ListingPageLayout>
  )
}
