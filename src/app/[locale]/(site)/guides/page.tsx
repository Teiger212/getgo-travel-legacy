import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import type { GuideListItem } from "@/components/guides/guide-grid"
import { GuideGrid } from "@/components/guides/guide-grid"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { BASE_URL } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { GUIDES_QUERY } from "@/sanity/lib/queries"

export const revalidate = 3600 // 1 hour

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/guides",
    locale,
    titleKey: "guidesTitle",
    descriptionKey: "guidesDescription",
    ogImagePath: "/images/og-default.jpg",
  })
}

interface SanityGuideListResult {
  _id: string
  slug: string | null
  title: string | null
  excerpt: string | null
  isFeatured: boolean | null
  lastReviewed: string | null
  mainImage: { alt?: string | null; asset?: unknown } | null
  mainImageLqip: string | null
}

export default async function GuidesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt, sanityGuides] = await Promise.all([
    getTranslations("guides"),
    getTranslations("nav"),
    sanityFetch<SanityGuideListResult[]>({
      query: GUIDES_QUERY,
      params: { language: locale },
      tags: ["guide"],
    }),
  ])

  const rawGuides = sanityGuides ?? []

  const guides: GuideListItem[] = rawGuides
    .filter((g): g is SanityGuideListResult & { slug: string } => Boolean(g.slug))
    .map((g) => ({
      _id: g._id,
      slug: g.slug,
      title: g.title,
      excerpt: g.excerpt,
      isFeatured: g.isFeatured,
      lastReviewed: g.lastReviewed,
      mainImageUrl: g.mainImage?.asset
        ? urlFor(g.mainImage as Parameters<typeof urlFor>[0])
            .width(800)
            .height(450)
            .url()
        : null,
      mainImageLqip: g.mainImageLqip,
      mainImageAlt: g.mainImage?.alt ?? null,
    }))

  const pageUrl = locale === "en" ? `${BASE_URL}/guides` : `${BASE_URL}/${locale}/guides`
  const collectionItems = guides.map((g) => ({
    name: g.title ?? "",
    url:
      locale === "en" ? `${BASE_URL}/guides/${g.slug}` : `${BASE_URL}/${locale}/guides/${g.slug}`,
  }))

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("breadcrumb") }]}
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
      <Suspense fallback={null}>
        <GuideGrid guides={guides} locale={locale} />
      </Suspense>
    </ListingPageLayout>
  )
}
