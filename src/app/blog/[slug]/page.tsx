import type { Metadata } from "next"
import Link from "next/link"
import { Clock, Calendar, User } from "lucide-react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

export function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Metadata {
  return {
    title:
      "First Time in Ha Long Bay? Here Is What We Wish Someone Had Told Us | GetGo Travel",
    description:
      "The honest first-timer's guide to Ha Long Bay — choosing the right cruise, what to pack, avoiding scams, and making the most of your time on the water.",
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  return (
    <main className="py-16 sm:py-24">
      <article className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="/blog">Travel Journal</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>First Time in Ha Long Bay</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Article Header */}
        <header className="mt-8">
          <Badge variant="secondary">Travel Guide</Badge>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
            First Time in Ha Long Bay? Here Is What We Wish Someone Had Told Us
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-neutral-500">
            <span className="flex items-center gap-1">
              <User className="size-4" />
              Linh Nguyen
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="size-4" />
              February 28, 2026
            </span>
            <span className="flex items-center gap-1">
              <Clock className="size-4" />
              8 min read
            </span>
          </div>
        </header>

        {/* Featured Image Placeholder */}
        <div className="mt-8 aspect-[16/9] rounded-xl bg-neutral-200 flex items-center justify-center text-neutral-400">
          Featured article image
        </div>

        {/* Article Body */}
        <div className="mt-10 space-y-6 text-neutral-700 leading-relaxed">
          <p className="text-lg">
            We have helped thousands of travelers plan their first Ha Long Bay
            cruise, and the same questions come up again and again. This guide
            is our honest answer to all of them — the advice we give friends,
            not the polished version you find in most travel blogs.
          </p>

          <h2 className="text-2xl font-semibold text-neutral-900 pt-4">
            Choose Your Cruise Before Your Dates
          </h2>
          <p>
            This might sound backwards, but hear us out. The cruise you choose
            matters more than the exact dates. A great cruise in January will
            give you a better experience than a mediocre one in the "perfect"
            weather of October. Start by deciding on your budget, preferred
            duration, and what kind of experience you want — then find the
            cruise that matches, then pick your dates.
          </p>
          <p>
            Day cruises are ideal if you are short on time or want to keep costs
            low. Overnight cruises (2 days / 1 night) are our most popular
            option — you get the sunset, the stargazing, and the sunrise over
            the karsts. Three-day cruises go deeper into the bay, often reaching
            Lan Ha Bay, where the waters are calmer and the crowds thinner.
          </p>

          <h2 className="text-2xl font-semibold text-neutral-900 pt-4">
            How to Spot a Scam (and Avoid One)
          </h2>
          <p>
            Unfortunately, scams exist in the Ha Long Bay cruise industry. Here
            are the red flags we tell every traveler to watch for:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <strong>Prices that seem too good to be true.</strong> A
              legitimate overnight cruise with meals and activities cannot cost
              $50 per person. If the price is dramatically below market rate,
              something is being cut — usually safety, food quality, or both.
            </li>
            <li>
              <strong>Stock photos or heavily edited images.</strong> Ask for
              recent, unedited photos of the cabins and ship. A reputable
              operator will happily share them.
            </li>
            <li>
              <strong>Vague itineraries.</strong> A good cruise operator gives
              you a detailed, hour-by-hour itinerary. If they cannot tell you
              exactly what you will see and do, that is a warning sign.
            </li>
            <li>
              <strong>No reviews on independent platforms.</strong> Check
              TripAdvisor and Google Reviews, not just the operator's own
              website.
            </li>
          </ul>

          <h2 className="text-2xl font-semibold text-neutral-900 pt-4">
            What to Pack
          </h2>
          <p>
            The bay's weather can change quickly. Here is what we recommend
            regardless of season:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              Swimsuit and quick-dry towel (most cruises provide towels, but
              having your own is handy for kayaking)
            </li>
            <li>
              Light rain jacket — even in the dry season, a passing shower is
              possible
            </li>
            <li>Sunscreen and hat for the sundeck</li>
            <li>
              Comfortable shoes for cave visits (the steps can be steep and
              slippery)
            </li>
            <li>Camera with a waterproof case if you plan to kayak</li>
            <li>
              Motion sickness medication if you are prone — the bay is
              generally calm, but it is better to be prepared
            </li>
          </ul>

          <h2 className="text-2xl font-semibold text-neutral-900 pt-4">
            The One Thing Most Guides Will Not Tell You
          </h2>
          <p>
            Ha Long Bay can get crowded, especially at the most popular stops
            like Sung Sot Cave and Ti Top Island. If avoiding crowds matters to
            you, consider a cruise that visits Bai Tu Long Bay or Lan Ha Bay
            instead. These areas are equally stunning, less visited, and
            increasingly popular with experienced travelers who have done their
            research.
          </p>
          <p>
            Alternatively, travel midweek instead of on weekends, and avoid
            Vietnamese public holidays (especially Tet in late January or early
            February). The difference in crowd levels is dramatic.
          </p>
        </div>

        <Separator className="my-10" />

        {/* Author */}
        <div className="flex items-start gap-4">
          <div className="size-12 shrink-0 rounded-full bg-neutral-200 flex items-center justify-center text-xs text-neutral-400">
            Photo
          </div>
          <div>
            <p className="font-semibold text-neutral-900">Linh Nguyen</p>
            <p className="text-sm text-neutral-500">
              Founder & Lead Travel Specialist at GetGo Travel. Born in Quang
              Ninh province and still happiest on the water.
            </p>
          </div>
        </div>

        <Separator className="my-10" />

        {/* CTA */}
        <div className="rounded-xl bg-neutral-50 px-6 py-8 text-center">
          <h3 className="text-xl font-semibold text-neutral-900">
            Ready to Plan Your Ha Long Bay Cruise?
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-sm text-neutral-600">
            Our team has sailed every cruise we recommend. Tell us what matters
            most to you and we will match you with the right experience.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild>
              <Link href="/cruises">Browse Cruises</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/contact">Talk to Our Team</Link>
            </Button>
          </div>
        </div>
      </article>
    </main>
  )
}
