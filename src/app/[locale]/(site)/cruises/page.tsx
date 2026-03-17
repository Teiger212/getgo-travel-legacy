import type { Metadata } from "next"
import { sanityFetch } from "@/sanity/lib/fetch"
import { CRUISES_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"
import { urlFor } from "@/sanity/lib/image"
import { isSanityConfigured } from "@/sanity/lib/client"
import { setRequestLocale } from "next-intl/server"
import { getTranslations } from "next-intl/server"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { CruiseGrid } from "@/components/cruise/cruise-grid"
import { FadeIn } from "@/components/animations"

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
      ? "https://getgotravel.com.vn/cruises"
      : `https://getgotravel.com.vn/${locale}/cruises`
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
          url: "https://getgotravel.com.vn/images/og-cruises.jpg",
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

const fallbackCruises = [
  {
    name: "Selina Cruise",
    slug: "selina-cruise",
    duration: "1 Day",
    price: 35,
    rating: 4.8,
    reviewCount: 186,
    guests: "Up to 45 guests",
    description:
      "A full-day Ha Long Bay adventure featuring kayaking through Luon Cave, exploring Sung Sot Cave, swimming at Titov Island, and a sunset party on the sundeck with fresh seafood lunch on board.",
    badge: "Best Seller",
  },
  {
    name: "Otis Cruise",
    slug: "otis-cruise",
    duration: "1 Day",
    price: 33,
    rating: 4.7,
    reviewCount: 142,
    guests: "Up to 45 guests",
    description:
      "Cruise through Ha Long Bay and Lan Ha Bay with stops at Dark and Bright Cave for kayaking, Titov Island for swimming and panoramic views, plus an all-inclusive seafood buffet lunch.",
    badge: "Great Value",
  },
  {
    name: "Reina Cruise",
    slug: "reina-cruise",
    duration: "1 Day",
    price: 35,
    rating: 4.8,
    reviewCount: 128,
    guests: "Up to 45 guests",
    description:
      "Explore Ha Long Bay's highlights including pearl farm visits, kayaking at Luon Cave, Sung Sot Cave exploration, and Titov Island beach time with a sunset tea party on the sundeck.",
  },
  {
    name: "Sunlight Grand Cruise",
    slug: "sunlight-grand-cruise",
    duration: "1 Day",
    price: 40,
    rating: 4.9,
    reviewCount: 215,
    guests: "Up to 45 guests",
    description:
      "A premium day cruise featuring visits to Sung Sot Cave, kayaking at Luon Cave, Titov Island beach and summit trek, with a deluxe buffet lunch and multiple transfer options from Ha Noi.",
    badge: "Premium",
  },
  {
    name: "Sunlight Crystal Cruise",
    slug: "sunlight-crystal-cruise",
    duration: "1 Day",
    price: 38,
    rating: 4.8,
    reviewCount: 167,
    guests: "Up to 45 guests",
    description:
      "Discover Ha Long Bay aboard a modern vessel with stops at iconic caves, kayaking adventures, beach time at Titov Island, and a generous buffet lunch while cruising past towering limestone karsts.",
  },
  {
    name: "Alina Cruise",
    slug: "alina-cruise",
    duration: "1 Day",
    price: 35,
    rating: 4.8,
    reviewCount: 198,
    guests: "Up to 45 guests",
    description:
      "A popular day cruise combining pearl farm visits, cave exploration, kayaking through hidden lagoons, beach relaxation at Titov Island, and a sunset party with panoramic bay views.",
    badge: "Popular",
  },
]

export default async function CruisesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("cruises")
  const nt = await getTranslations("nav")

  const sanityCruises = await sanityFetch<SanityCruise[]>({
    query: CRUISES_QUERY,
    params: { language: locale },
    tags: ["cruise"],
  })

  const cruises =
    sanityCruises?.length > 0 ? sanityCruises : fallbackCruises

  const cruiseCards = cruises.map(cruise => ({
    name: cruise.name,
    slug: cruise.slug,
    imageUrl: isSanityConfigured && "mainImage" in cruise && cruise.mainImage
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
          items={[
            { label: nt("home"), href: "/" },
            { label: t("pageTitle") },
          ]}
          locale={locale}
        />

        {/* Page Header */}
        <FadeIn direction="up" className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            {t("pageTitle")}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-neutral-600">
            {t("pageDescription")}
          </p>
        </FadeIn>

        {/* Cruise Grid with Filters */}
        <CruiseGrid cruises={cruiseCards} />
      </div>
    </main>
  )
}
