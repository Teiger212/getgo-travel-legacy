import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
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

export const revalidate = 60

export const metadata: Metadata = {
  title: "Ha Long Bay Cruises | GetGo Travel",
  description:
    "Compare verified Ha Long Bay cruises — day trips, overnight voyages, and luxury experiences. Transparent pricing, honest reviews, and local expertise.",
}

const fallbackCruises = [
  {
    name: "Ambassador Day Cruise",
    slug: "ambassador-day-cruise",
    duration: "1 Day",
    price: 65,
    rating: 4.8,
    reviewCount: 312,
    guests: "Up to 45 guests",
    description:
      "A full-day adventure through Ha Long Bay's most iconic sights. Kayak through hidden grottoes, swim in emerald waters, and enjoy a seafood lunch on board.",
    badge: "Best Seller",
  },
  {
    name: "Era Cruise",
    slug: "era-cruise",
    duration: "2 Days / 1 Night",
    price: 195,
    rating: 4.9,
    reviewCount: 487,
    guests: "Up to 40 guests",
    description:
      "Wake to sunrise over karst peaks from your private balcony. Explore Sung Sot Cave, try Vietnamese cooking, and stargaze from the sundeck.",
    badge: "Top Rated",
  },
  {
    name: "Orchid Premium Cruise",
    slug: "orchid-premium-cruise",
    duration: "3 Days / 2 Nights",
    price: 420,
    rating: 4.9,
    reviewCount: 256,
    guests: "Up to 20 guests",
    description:
      "The complete Ha Long Bay experience. Explore Lan Ha Bay's floating villages, cycle through Viet Hai, and enjoy sunset cocktails as the bay turns gold.",
    badge: "Premium",
  },
  {
    name: "Scarlet Pearl Cruise",
    slug: "scarlet-pearl-cruise",
    duration: "2 Days / 1 Night",
    price: 280,
    rating: 4.7,
    reviewCount: 189,
    guests: "Up to 30 guests",
    description:
      "Modern luxury meets traditional charm. Floor-to-ceiling windows in every cabin, a rooftop jacuzzi, and a Vietnamese fine-dining experience on the water.",
    badge: "Luxury",
  },
  {
    name: "Halong Serenity Cruise",
    slug: "halong-serenity-cruise",
    duration: "2 Days / 1 Night",
    price: 145,
    rating: 4.6,
    reviewCount: 423,
    guests: "Up to 50 guests",
    description:
      "An excellent mid-range option with comfortable cabins, tai chi at sunrise, and a well-paced itinerary that covers Ha Long Bay's greatest highlights.",
    badge: "Great Value",
  },
  {
    name: "Dragon Legend Cruise",
    slug: "dragon-legend-cruise",
    duration: "3 Days / 2 Nights",
    price: 350,
    rating: 4.8,
    reviewCount: 301,
    guests: "Up to 24 guests",
    description:
      "Sail deeper into Bai Tu Long Bay — fewer crowds, pristine waters, and untouched limestone islands. Includes a night of squid fishing under the stars.",
    badge: "Hidden Gem",
  },
]

export default async function CruisesPage() {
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
            Ha Long Bay Cruises
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-neutral-600">
            Every cruise below has been personally inspected by our team. We
            check cabin quality, safety records, food standards, and itinerary
            accuracy so you can book with confidence. Prices are all-inclusive
            — no hidden fees.
          </p>
        </div>

        {/* Cruise Grid */}
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {cruises.map((cruise) => (
            <Card key={cruise.slug} className="overflow-hidden">
              <div className="relative aspect-[4/3] bg-neutral-200">
                {"mainImage" in cruise && cruise.mainImage ? (
                  <Image
                    src={urlFor(cruise.mainImage)
                      .width(600)
                      .height(375)
                      .url()}
                    alt={cruise.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-400">
                    <Anchor className="mr-2 size-5" />
                    Cruise photo
                  </div>
                )}
                {cruise.badge && (
                  <Badge className="absolute top-3 left-3">
                    {cruise.badge}
                  </Badge>
                )}
              </div>
              <CardHeader>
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
              <CardContent>
                <p className="text-sm leading-relaxed text-neutral-600">
                  {cruise.description}
                </p>
              </CardContent>
              <CardFooter className="flex items-center justify-between">
                <div>
                  <span className="text-sm text-neutral-500">From </span>
                  <span className="text-xl font-bold text-neutral-900">
                    ${cruise.price}
                  </span>
                  <span className="text-sm text-neutral-500"> / guest</span>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/cruises/${cruise.slug}`}>View Details</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </main>
  )
}
