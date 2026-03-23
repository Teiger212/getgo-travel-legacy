import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { FadeIn } from "@/components/animations"
import { CruiseGrid } from "@/components/cruise/cruise-grid"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { fallbackCruises } from "@/data/fallback-cruises"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { isSanityConfigured } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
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

  const t = await getTranslations("cruises")
  const nt = await getTranslations("nav")

  const sanityCruises = await sanityFetch<SanityCruise[]>({
    query: CRUISES_QUERY,
    params: { language: locale },
    tags: ["cruise"],
  })

  const cruises = sanityCruises?.length > 0 ? sanityCruises : fallbackCruises

  const cruiseCards = cruises.map((cruise) => ({
    name: cruise.name,
    slug: cruise.slug,
    imageUrl:
      isSanityConfigured && "mainImage" in cruise && cruise.mainImage
        ? urlFor(cruise.mainImage).width(800).height(500).auto("format").quality(80).url()
        : "/images/cruise-placeholder.jpg",
    lqip: "lqip" in cruise ? (cruise.lqip as string | undefined) : undefined,
    duration: cruise.duration,
    price: cruise.price,
    rating: cruise.rating,
    reviewCount: cruise.reviewCount,
    guests: "guests" in cruise ? cruise.guests : undefined,
    location: "location" in cruise ? cruise.location : undefined,
    cabinCount: "cabinCount" in cruise ? cruise.cabinCount : undefined,
    description: cruise.description,
    badge: cruise.badge,
  }))

  return (
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
          locale={locale}
        />

        {/* Page Header */}
        <div className="bg-warm-sand/50 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-8 rounded-xl">
          <FadeIn direction="up" className="max-w-3xl">
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              {t("pageTitle")}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              {t("pageDescription")}
            </p>
          </FadeIn>
        </div>

        {/* Cruise Grid with Filters */}
        <CruiseGrid cruises={cruiseCards} />
      </div>
    </main>
  )
}
