import type { Metadata } from "next"
import Link from "next/link"
import {
  Waves,
  Mountain,
  Fish,
  TreePalm,
  Globe,
  Camera,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export const metadata: Metadata = {
  title: "Destinations — Ha Long Bay | GetGo Travel",
  description:
    "Discover Ha Long Bay, a UNESCO World Heritage Site with nearly 2,000 limestone islands rising from emerald waters. Explore caves, floating villages, and hidden lagoons.",
}

const highlights = [
  {
    icon: Mountain,
    title: "1,969 Limestone Islands",
    description:
      "Towering karst formations sculpted by 500 million years of geology. Each island has its own shape, name, and legend told by local fishermen.",
  },
  {
    icon: Waves,
    title: "Emerald Waters",
    description:
      "The bay's distinctive green color comes from a mix of limestone minerals and lush vegetation. The water is warm year-round and perfect for swimming and kayaking.",
  },
  {
    icon: Fish,
    title: "Floating Fishing Villages",
    description:
      "Visit communities that have called the bay home for generations. Families live, work, and raise children on the water — a way of life found nowhere else.",
  },
  {
    icon: TreePalm,
    title: "Hidden Beaches & Lagoons",
    description:
      "Tucked behind towering cliffs, secluded beaches and turquoise lagoons await. Accessible only by kayak or small bamboo boat, they feel like your own private paradise.",
  },
  {
    icon: Globe,
    title: "UNESCO World Heritage Site",
    description:
      "Designated in 1994 for its outstanding natural beauty and geological significance. One of Vietnam's most treasured national landscapes.",
  },
  {
    icon: Camera,
    title: "Spectacular Caves",
    description:
      "Sung Sot (Surprise) Cave, Thien Cung (Heavenly Palace) Cave, and dozens more. Millions of years of erosion have created chambers of staggering scale and beauty.",
  },
]

export default function DestinationsPage() {
  return (
    <main>
      {/* Hero */}
      <section className="relative flex min-h-[60vh] items-center justify-center bg-neutral-100 px-4">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.1), rgba(0,0,0,0.35))",
          }}
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <Badge variant="outline" className="mb-4">
            UNESCO World Heritage Site
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            Ha Long Bay
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-neutral-600">
            Nearly 2,000 limestone islands and islets rise from emerald waters
            in the Gulf of Tonkin, creating one of the most breathtaking
            seascapes on Earth. This is not just a destination — it is the
            reason people come to Vietnam.
          </p>
        </div>
      </section>

      {/* About the Bay */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-neutral-900">
                A Landscape Like Nowhere Else
              </h2>
              <div className="mt-6 space-y-4 text-neutral-600 leading-relaxed">
                <p>
                  Ha Long Bay stretches across 1,553 square kilometers in
                  northeastern Vietnam. Its name translates to "Descending
                  Dragon" — local legend says a family of dragons descended
                  from the heavens and spat out jewels and jade that turned into
                  the islands and islets dotting the bay, forming a natural
                  fortress against invaders.
                </p>
                <p>
                  The reality is no less extraordinary. Over 500 million years
                  of tectonic activity and tropical weathering have carved this
                  landscape of towering pillars, arches, caves, and grottoes.
                  Dense jungle clings to the cliffsides, and hidden lagoons
                  appear behind what seem like solid walls of rock.
                </p>
                <p>
                  For travelers, Ha Long Bay offers a rare combination: a
                  UNESCO World Heritage Site with world-class natural beauty
                  that you can experience from the deck of a comfortable
                  cruise, with caves to explore, waters to kayak, and floating
                  villages to visit — all within a few hours of Ha Noi.
                </p>
              </div>
              <div className="mt-8">
                <Button size="lg" asChild>
                  <Link href="/cruises">Explore Cruises in Ha Long Bay</Link>
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="aspect-[3/4] rounded-xl bg-neutral-200 flex items-center justify-center text-sm text-neutral-400">
                Karst landscape
              </div>
              <div className="aspect-[3/4] rounded-xl bg-neutral-200 flex items-center justify-center text-sm text-neutral-400 mt-8">
                Floating village
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              What Makes Ha Long Bay Special
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
              Beyond the postcard views, the bay is a living ecosystem of
              geology, culture, and biodiversity.
            </p>
          </div>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((highlight) => (
              <Card key={highlight.title}>
                <CardHeader>
                  <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                    <highlight.icon className="size-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{highlight.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-neutral-600">
                    {highlight.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Best Time to Visit */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-neutral-900 text-center">
            Best Time to Visit
          </h2>
          <div className="mt-8 space-y-6 text-neutral-600 leading-relaxed">
            <p>
              Ha Long Bay is beautiful year-round, but each season offers a
              different experience:
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    October - December
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-neutral-600">
                    Our top pick. Cool, dry weather with clear skies.
                    Temperatures between 20-25 degrees Celsius. The bay is at its most
                    photogenic.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">March - May</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-neutral-600">
                    Warm and pleasant with calm seas. Ideal for swimming and
                    kayaking. Slightly more humid but fewer crowds than peak
                    season.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">June - September</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-neutral-600">
                    Hot summer with occasional rain showers and dramatic skies.
                    Lowest prices and fewest crowds. Swimming is at its best.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    January - February
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-neutral-600">
                    Cool and misty — the bay takes on a mysterious, ethereal
                    quality. Temperatures around 15-18 degrees Celsius. Pack layers.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-neutral-900">
            Ready to See It for Yourself?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
            Browse our handpicked selection of Ha Long Bay cruises — every one
            personally vetted, transparently priced, and backed by our local
            team.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/cruises">Browse Cruises</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/contact">Ask Us Anything</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
