import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { ShieldCheck, Heart, Compass, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { sanityFetch } from "@/sanity/lib/fetch"
import { TEAM_MEMBERS_QUERY, SITE_SETTINGS_QUERY } from "@/sanity/lib/queries"
import type { SanityTeamMember, SanitySiteSettings } from "@/sanity/types"
import { urlFor } from "@/sanity/lib/image"
import { getIcon } from "@/lib/icon-map"

export const revalidate = 60

export const metadata: Metadata = {
  title: "About Us | GetGo Travel",
  description:
    "Meet the local team behind GetGo Travel. Based in Ha Long, we have sailed every cruise we recommend. Our mission: help travelers find the right Ha Long Bay experience with honesty and care.",
}

const fallbackValues = [
  {
    icon: ShieldCheck,
    title: "Honesty Over Sales",
    description:
      "We will tell you if a cruise is not worth the price. We will point out the downsides alongside the highlights. Trust is earned, and we earn it with every recommendation.",
  },
  {
    icon: Heart,
    title: "Genuine Care",
    description:
      "We remember your name, your travel dates, and what matters most to you. You are not a booking number — you are a guest we are personally sending into a place we love.",
  },
  {
    icon: Compass,
    title: "Local Knowledge",
    description:
      "Our team lives in Ha Long. We know which cabins get the best sunrise views, which routes avoid the crowds, and which chef makes the best pho on the water.",
  },
  {
    icon: Users,
    title: "Responsible Tourism",
    description:
      "We partner with cruise operators who treat their crew well, minimize environmental impact, and contribute to local communities. Tourism should lift everyone.",
  },
]

const fallbackTeam = [
  {
    name: "Linh Nguyen",
    role: "Founder & Lead Travel Specialist",
    bio: "Born and raised in Quang Ninh province, Linh has spent over a decade in the travel industry and has personally sailed every cruise route in Ha Long Bay.",
  },
  {
    name: "Minh Tran",
    role: "Cruise Operations Manager",
    bio: "Minh inspects every vessel we partner with — checking cabins, food quality, safety equipment, and crew training. If it does not meet his standards, it does not make our list.",
  },
  {
    name: "Hoa Pham",
    role: "Guest Experience Coordinator",
    bio: "Hoa makes sure every traveler's journey is seamless, from the first inquiry to the post-cruise follow-up. She speaks English, Vietnamese, and Japanese.",
  },
  {
    name: "David Chen",
    role: "Content & Photography",
    bio: "David captures the bay in all its moods — the misty mornings, the golden sunsets, the quiet moments between the postcard shots. Every photo on our site is real.",
  },
]

const fallbackStats = [
  { value: "8+", label: "Years of Experience" },
  { value: "15,000+", label: "Travelers Served" },
  { value: "35+", label: "Cruises Personally Vetted" },
  { value: "4.9/5", label: "Average Traveler Rating" },
]

export default async function AboutPage() {
  const [sanityTeam, settings] = await Promise.all([
    sanityFetch<SanityTeamMember[]>({
      query: TEAM_MEMBERS_QUERY,
      tags: ["teamMember"],
    }),
    sanityFetch<SanitySiteSettings | null>({
      query: SITE_SETTINGS_QUERY,
      tags: ["siteSettings"],
    }),
  ])

  const team = sanityTeam?.length > 0 ? sanityTeam : null
  const stats = settings?.stats?.length ? settings.stats : fallbackStats
  const usps = settings?.usps?.length ? settings.usps : null

  return (
    <main>
      {/* Hero */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            We Are Your Friends in Ha Long
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-neutral-600">
            GetGo Travel started with a simple frustration: too many travelers
            were arriving in Ha Long Bay disappointed — misled by fake photos,
            hidden fees, and promises that did not match reality. We set out to
            fix that.
          </p>
        </div>
      </section>

      {/* Story */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-neutral-900">
                Our Story
              </h2>
              <div className="mt-6 space-y-4 text-neutral-600 leading-relaxed">
                <p>
                  In 2017, our founder Linh watched a family of four arrive at
                  the pier, boarding passes in hand, only to discover that the
                  &quot;luxury cruise&quot; they had booked online was a rusted
                  vessel with broken air conditioning and no safety equipment.
                </p>
                <p>
                  That moment became the catalyst for GetGo Travel. Linh began
                  personally visiting every cruise ship in Ha Long Bay —
                  testing cabins, eating the food, talking to crew, and checking
                  safety records. The cruises that passed went on a recommended
                  list. The rest did not.
                </p>
                <p>
                  Today, we work with a carefully curated selection of cruise
                  operators who share our standards. We have helped over 15,000
                  travelers experience Ha Long Bay the right way — with honest
                  information, transparent pricing, and a local team that cares
                  about getting it right.
                </p>
              </div>
            </div>
            <div className="aspect-[4/3] rounded-xl bg-neutral-200 flex items-center justify-center text-neutral-400">
              Team photo placeholder
            </div>
          </div>
        </div>
      </section>

      {/* Trust Stats */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 text-center sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label}>
                <p className="text-4xl font-bold text-neutral-900">
                  {stat.value}
                </p>
                <p className="mt-2 text-sm text-neutral-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              What We Believe
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
              These are not corporate values on a poster. They are how we make
              decisions every day.
            </p>
          </div>
          <div className="mt-12 grid gap-8 sm:grid-cols-2">
            {usps
              ? usps.map((usp) => {
                  const Icon = getIcon(usp.icon)
                  return (
                    <Card key={usp.title}>
                      <CardHeader className="flex-row items-center gap-4">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                          {Icon && <Icon className="size-5 text-primary" />}
                        </div>
                        <CardTitle className="text-lg">{usp.title}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed text-neutral-600">
                          {usp.description}
                        </p>
                      </CardContent>
                    </Card>
                  )
                })
              : fallbackValues.map((value) => (
                  <Card key={value.title}>
                    <CardHeader className="flex-row items-center gap-4">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <value.icon className="size-5 text-primary" />
                      </div>
                      <CardTitle className="text-lg">{value.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-neutral-600">
                        {value.description}
                      </p>
                    </CardContent>
                  </Card>
                ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              Meet the Team
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
              A small team with deep local knowledge and a genuine love for Ha
              Long Bay.
            </p>
          </div>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {team
              ? team.map((member) => (
                  <div key={member._id} className="text-center">
                    {member.photo ? (
                      <div className="mx-auto size-32 rounded-full overflow-hidden relative">
                        <Image
                          src={urlFor(member.photo).width(256).height(256).url()}
                          alt={member.name}
                          fill
                          className="object-cover"
                          sizes="128px"
                        />
                      </div>
                    ) : (
                      <div className="mx-auto size-32 rounded-full bg-neutral-200 flex items-center justify-center text-xs text-neutral-400">
                        Photo
                      </div>
                    )}
                    <h3 className="mt-4 text-base font-semibold text-neutral-900">
                      {member.name}
                    </h3>
                    <p className="text-sm text-primary">{member.role}</p>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {member.bio}
                    </p>
                  </div>
                ))
              : fallbackTeam.map((member) => (
                  <div key={member.name} className="text-center">
                    <div className="mx-auto size-32 rounded-full bg-neutral-200 flex items-center justify-center text-xs text-neutral-400">
                      Photo
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-neutral-900">
                      {member.name}
                    </h3>
                    <p className="text-sm text-primary">{member.role}</p>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {member.bio}
                    </p>
                  </div>
                ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-neutral-900">
            Have Questions? We Love to Chat.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
            Whether you are just starting to dream about Ha Long Bay or ready
            to book, our team is here to help — no pressure, no obligation.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/contact">Talk to Our Team</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/cruises">Browse Cruises</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
