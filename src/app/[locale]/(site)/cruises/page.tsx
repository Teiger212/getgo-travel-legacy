import type { Metadata } from "next"
import Image from "next/image"
import { Link } from "@/i18n/navigation"
import { Clock, Star, Users, Anchor } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { sanityFetch } from "@/sanity/lib/fetch"
import { CRUISES_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"
import { urlFor } from "@/sanity/lib/image"
import { setRequestLocale } from "next-intl/server"
import { getTranslations } from "next-intl/server"

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  return {
    title: t("cruisesTitle"),
    description: t("cruisesDescription"),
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
  const tc = await getTranslations("common")

  const sanityCruises = await sanityFetch<SanityCruise[]>({
    query: CRUISES_QUERY,
    tags: ["cruise"],
  })

  const cruises =
    sanityCruises?.length > 0 ? sanityCruises : fallbackCruises

  return (
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            {t("pageTitle")}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-neutral-600">
            {t("pageDescription")}
          </p>
        </div>

        {/* Cruise Grid */}
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {cruises.map((cruise, i) => (
            <Card key={cruise.slug} className="flex flex-col overflow-hidden pt-0 gap-0">
              <div className="relative aspect-[4/3] bg-neutral-200">
                {"mainImage" in cruise && cruise.mainImage ? (
                  <Image
                    src={urlFor(cruise.mainImage)
                      .width(600)
                      .height(450)
                      .quality(80)
                      .auto("format")
                      .url()}
                    alt={cruise.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    priority={i < 3}
                    {...("lqip" in cruise && cruise.lqip ? { placeholder: "blur" as const, blurDataURL: cruise.lqip as string } : {})}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-400">
                    <Anchor className="mr-2 size-5" />
                    {tc("cruisePhoto")}
                  </div>
                )}
                {cruise.badge && (
                  <Badge className="absolute top-3 left-3">
                    {cruise.badge}
                  </Badge>
                )}
              </div>
              <CardHeader className="mt-4">
                <CardTitle className="text-lg">{cruise.name}</CardTitle>
                <CardDescription className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {cruise.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="size-3.5 fill-current text-amber-500" />
                    {cruise.rating} ({cruise.reviewCount})
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="size-3.5" />
                    {cruise.guests}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm leading-relaxed text-neutral-600">
                  {cruise.description}
                </p>
              </CardContent>
              <CardFooter className="flex items-center justify-between">
                <div>
                  <span className="text-sm text-neutral-500">{tc("from")} </span>
                  <span className="text-xl font-bold text-neutral-900">
                    ${cruise.price}
                  </span>
                  <span className="text-sm text-neutral-500"> {tc("perGuest")}</span>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/cruises/${cruise.slug}`}>{tc("viewDetails")}</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </main>
  )
}
