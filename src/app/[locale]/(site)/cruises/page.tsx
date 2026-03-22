import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { FadeIn } from "@/components/animations"
import { CruiseGrid } from "@/components/cruise/cruise-grid"
import { fallbackCruises } from "@/data/fallback-cruises"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { BASE_URL } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { isSanityConfigured } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { CRUISES_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("cruisesTitle")
  const description = t("cruisesDescription")
  const canonical =
    locale === "en"
      ? `${BASE_URL}/cruises`
      : `${BASE_URL}/${locale}/cruises`
  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages("/cruises"),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "GetGo Travel",
      locale,
      type: "website",
      images: [
        {
          url: `${BASE_URL}/images/og-cruises.jpg`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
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
        <FadeIn direction="up" className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            {t("pageTitle")}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-neutral-600">{t("pageDescription")}</p>
        </FadeIn>

        {/* Cruise Grid with Filters */}
        <CruiseGrid cruises={cruiseCards} />
      </div>
    </main>
  )
}
