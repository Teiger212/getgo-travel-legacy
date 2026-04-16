import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { CruiseGrid } from "@/components/cruise/cruise-grid"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { BASE_URL } from "@/lib/constants"
import { CRUISE_AREA_SLUGS, getCruiseAreaBySlug } from "@/lib/cruise-areas"
import { filterAndSortCruises } from "@/lib/cruise-filter-helpers"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { mapCruiseToCard } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { CRUISES_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"

export const revalidate = 14400 // 4 hours

export function generateStaticParams() {
  return CRUISE_AREA_SLUGS.map((area) => ({ locale: "en", area }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; area: string }>
}): Promise<Metadata> {
  const { locale, area } = await params
  const cruiseArea = getCruiseAreaBySlug(area)
  if (!cruiseArea) return { title: "Not Found", robots: { index: false, follow: false } }

  setRequestLocale(locale)
  const t = await getTranslations("cruiseAreas")
  const title = t(`${cruiseArea.i18nKey}.title` as Parameters<typeof t>[0])
  const description = t(`${cruiseArea.i18nKey}.description` as Parameters<typeof t>[0])
  const path = `/cruises/area/${area}`
  const canonical = locale === "en" ? `${BASE_URL}${path}` : `${BASE_URL}/${locale}${path}`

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

export default async function CruiseAreaPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; area: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ locale, area }, sp] = await Promise.all([params, searchParams])
  const cruiseArea = getCruiseAreaBySlug(area)
  if (!cruiseArea) notFound()

  setRequestLocale(locale)

  const [t, nt, sanityCruises] = await Promise.all([
    getTranslations("cruiseAreas"),
    getTranslations("nav"),
    sanityFetch<SanityCruise[]>({
      query: CRUISES_QUERY,
      params: { language: locale },
      tags: ["cruise"],
    }),
  ])

  const allCruises = sanityCruises ?? []
  const areaCruises = allCruises.filter((c) => c.cruiseArea === cruiseArea.sanityValue)

  const cruiseCards = areaCruises.map((cruise) => ({
    ...mapCruiseToCard(cruise),
    groupSize: cruise.groupSize ?? undefined,
    cabinCount: cruise.cabinCount ?? undefined,
  }))

  const { filtered, totalCount, filteredCount } = filterAndSortCruises(cruiseCards, sp)

  const heading = t(`${cruiseArea.i18nKey}.heading` as Parameters<typeof t>[0])
  const intro = t(`${cruiseArea.i18nKey}.intro` as Parameters<typeof t>[0])
  const pageUrl =
    locale === "en"
      ? `${BASE_URL}/cruises/area/${area}`
      : `${BASE_URL}/${locale}/cruises/area/${area}`

  const collectionItems = areaCruises.map((c) => ({
    name: c.name,
    url:
      locale === "en" ? `${BASE_URL}/cruises/${c.slug}` : `${BASE_URL}/${locale}/cruises/${c.slug}`,
  }))

  return (
    <ListingPageLayout
      title={heading}
      description={intro}
      breadcrumbs={[
        { label: nt("home"), href: "/" },
        { label: nt("cruises"), href: "/cruises" },
        { label: heading },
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
      <CruiseGrid
        cruises={filtered}
        totalCount={totalCount}
        filteredCount={filteredCount}
        featuredItem={null}
      />
    </ListingPageLayout>
  )
}
