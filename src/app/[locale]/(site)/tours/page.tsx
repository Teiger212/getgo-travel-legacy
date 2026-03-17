import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { getTranslations } from "next-intl/server"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { TourGrid } from "@/components/tour/tour-grid"
import { FadeIn } from "@/components/animations"
import { TOURS_PAGE_SIZE } from "@/lib/constants"
import { fetchTours } from "./actions"

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("toursTitle")
  const description = t("toursDescription")
  const canonical =
    locale === "en"
      ? "https://getgotravel.com.vn/tours"
      : `https://getgotravel.com.vn/${locale}/tours`
  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages("/tours"),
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
          url: "https://getgotravel.com.vn/images/og-tours.jpg",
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

export default async function ToursPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("tours")
  const nt = await getTranslations("nav")

  const { tours: initialTours, totalCount } = await fetchTours(
    0,
    TOURS_PAGE_SIZE - 1,
    locale
  )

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

        {/* Tour Grid with Filters */}
        <TourGrid
          initialTours={initialTours}
          totalCount={totalCount}
          locale={locale}
        />
      </div>
    </main>
  )
}
