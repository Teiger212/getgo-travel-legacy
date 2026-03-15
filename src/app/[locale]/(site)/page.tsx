import type { Metadata } from "next"
import Image from "next/image"
import { Link } from "@/i18n/navigation"
import {
  ShieldCheck,
  BadgeDollarSign,
  MapPin,
  Headset,
  Star,
  Clock,
  Users,
  Anchor,
} from "lucide-react"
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
import {
  FEATURED_CRUISES_QUERY,
  FEATURED_TESTIMONIALS_QUERY,
  SITE_SETTINGS_QUERY,
} from "@/sanity/lib/queries"
import type {
  SanityCruise,
  SanityTestimonial,
  SanitySiteSettings,
} from "@/sanity/types"
import { urlFor } from "@/sanity/lib/image"
import { getIcon } from "@/lib/icon-map"
import { setRequestLocale } from "next-intl/server"
import { getTranslations } from "next-intl/server"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { JsonLd } from "@/components/json-ld"
import {
  generateOrganizationJsonLd,
  generateWebSiteJsonLd,
} from "@/lib/structured-data"
import { FadeIn, StaggerChildren, StaggerItem, Counter } from "@/components/animations"

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("homeTitle")
  const description = t("homeDescription")
  const canonical =
    locale === "en"
      ? "https://getgotravel.com.vn"
      : `https://getgotravel.com.vn/${locale}`
  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages("/"),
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
          url: "https://getgotravel.com.vn/images/og-home.jpg",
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

const fallbackFeaturedCruises = [
  {
    name: "Selina Cruise",
    slug: "selina-cruise",
    duration: "1 Day",
    price: 35,
    rating: 4.8,
    reviewCount: 186,
    description:
      "A full-day Ha Long Bay adventure — kayak through Luon Cave, explore Sung Sot Cave, swim at Titov Island, and enjoy a sunset party with fresh seafood lunch on board.",
    badge: "Best Seller",
  },
  {
    name: "Sunlight Grand Cruise",
    slug: "sunlight-grand-cruise",
    duration: "1 Day",
    price: 40,
    rating: 4.9,
    reviewCount: 215,
    description:
      "A premium day cruise with visits to Sung Sot Cave, kayaking at Luon Cave, Titov Island beach and summit trek, plus a deluxe buffet lunch and flexible transfer options from Ha Noi.",
    badge: "Premium",
  },
  {
    name: "Alina Cruise",
    slug: "alina-cruise",
    duration: "1 Day",
    price: 35,
    rating: 4.8,
    reviewCount: 198,
    description:
      "Combine pearl farm visits, cave exploration, kayaking through hidden lagoons, beach relaxation at Titov Island, and a sunset party with panoramic bay views.",
    badge: "Popular",
  },
]

const fallbackUsps = [
  {
    icon: "ShieldCheck",
    title: "Verified Cruises",
    description:
      "Every vessel personally inspected by our team. We check safety records, cabin conditions, and crew qualifications so you don't have to.",
  },
  {
    icon: "BadgeDollarSign",
    title: "Best Price Guarantee",
    description:
      "Book with confidence. If you find a lower price for the same cruise, we'll match it and give you a complimentary upgrade.",
  },
  {
    icon: "MapPin",
    title: "Local Expertise",
    description:
      "Our team lives in Ha Long. We've sailed every route, tested every cabin class, and know which cruises deliver on their promises.",
  },
  {
    icon: "Headset",
    title: "24/7 Support",
    description:
      "From your first question to your last day on the water, our travel specialists are a message away — in your timezone.",
  },
]

const fallbackTestimonials = [
  {
    name: "Sarah & James",
    location: "Melbourne, Australia",
    text: "We were nervous about booking a Ha Long Bay cruise online — so many sites felt sketchy. GetGo's honest reviews and transparent pricing made us feel safe. The Era Cruise exceeded every expectation.",
    rating: 5,
  },
  {
    name: "Thomas Muller",
    location: "Berlin, Germany",
    text: "The team helped us find the perfect cruise for our family with two young kids. They knew exactly which boats had family cabins and kid-friendly activities. Couldn't have planned it without them.",
    rating: 5,
  },
  {
    name: "Yuki Tanaka",
    location: "Tokyo, Japan",
    text: "What I appreciated most was the honesty. They told us which cruise was best for our budget instead of pushing the most expensive option. The bay itself was beyond anything I'd imagined.",
    rating: 5,
  },
]

const fallbackStats = [
  { value: "8+", label: "Years of Experience" },
  { value: "15,000+", label: "Happy Travelers" },
  { value: "35+", label: "Cruises Vetted" },
  { value: "4.9", label: "Average Rating" },
]

const fallbackIconMap: Record<string, typeof ShieldCheck> = {
  ShieldCheck,
  BadgeDollarSign,
  MapPin,
  Headset,
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("home")
  const tc = await getTranslations("common")

  const [sanityFeaturedCruises, sanityTestimonials, siteSettings] =
    await Promise.all([
      sanityFetch<SanityCruise[]>({
        query: FEATURED_CRUISES_QUERY,
        params: { language: locale },
        tags: ["cruise"],
      }),
      sanityFetch<SanityTestimonial[]>({
        query: FEATURED_TESTIMONIALS_QUERY,
        params: { language: locale },
        tags: ["testimonial"],
      }),
      sanityFetch<SanitySiteSettings | null>({
        query: SITE_SETTINGS_QUERY,
        params: { language: locale },
        tags: ["siteSettings"],
      }),
    ])

  const featuredCruises =
    sanityFeaturedCruises?.length > 0
      ? sanityFeaturedCruises
      : fallbackFeaturedCruises
  const testimonials =
    sanityTestimonials?.length > 0 ? sanityTestimonials : fallbackTestimonials
  const usps = siteSettings?.usps?.length
    ? siteSettings.usps
    : fallbackUsps
  const stats = siteSettings?.stats?.length
    ? siteSettings.stats
    : fallbackStats

  return (
    <main className="-mt-16">
      <JsonLd data={generateOrganizationJsonLd()} />
      <JsonLd data={generateWebSiteJsonLd()} />

      {/* Hero Section */}
      <section className="relative flex min-h-screen items-center justify-center px-4">
        <Image
          src={
            siteSettings?.heroImage
              ? urlFor(siteSettings.heroImage).width(1920).height(1080).auto("format").quality(80).url()
              : "/images/hero-fallback.jpg"
          }
          alt="Ha Long Bay limestone karsts at sunset"
          fill
          className="object-cover"
          priority
          quality={85}
          {...(siteSettings?.heroLqip
            ? { placeholder: "blur" as const, blurDataURL: siteSettings.heroLqip as string }
            : {})}
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-black/60"
          aria-hidden="true"
        />
        <FadeIn direction="up" delay={0.3} className="relative z-10 mx-auto max-w-4xl text-center">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl md:text-6xl drop-shadow-lg">
            {siteSettings?.heroHeadline ||
              t("heroHeadlineFallback")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-white/90 sm:text-xl drop-shadow-md">
            {siteSettings?.heroSubheadline ||
              t("heroSubheadlineFallback")}
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/cruises">{t("exploreCruises")}</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/about">{t("watchOurStory")}</Link>
            </Button>
          </div>
        </FadeIn>
      </section>

      {/* Featured Cruises */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              {t("popularCruisesTitle")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
              {t("popularCruisesDescription")}
            </p>
          </FadeIn>
          <StaggerChildren className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {featuredCruises.map((cruise, i) => (
              <StaggerItem key={cruise.slug}>
              <Card className="flex flex-col overflow-hidden pt-0 gap-0 h-full">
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
                  <CardDescription className="flex items-center gap-3 text-sm">
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5" />
                      {cruise.duration}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="size-3.5 fill-current text-amber-500" />
                      {cruise.rating} ({cruise.reviewCount})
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
              </StaggerItem>
            ))}
          </StaggerChildren>
          <div className="mt-12 text-center">
            <Button variant="outline" asChild>
              <Link href="/cruises">{t("viewAllCruises")}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              {t("whyChooseTitle")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
              {t("whyChooseDescription")}
            </p>
          </FadeIn>
          <StaggerChildren staggerDelay={0.15} className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {usps.map((usp) => {
              const Icon =
                getIcon(usp.icon) || fallbackIconMap[usp.icon] || ShieldCheck
              return (
                <StaggerItem key={usp.title} className="text-center">
                  <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10">
                    <Icon className="size-6 text-primary" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-neutral-900">
                    {usp.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                    {usp.description}
                  </p>
                </StaggerItem>
              )
            })}
          </StaggerChildren>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              {t("testimonialsTitle")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
              {t("testimonialsDescription")}
            </p>
          </FadeIn>
          <StaggerChildren className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((testimonial) => (
              <StaggerItem key={testimonial.name}>
              <Card className="bg-amber-50/50 h-full">
                <CardContent>
                  <div className="flex gap-0.5">
                    {Array.from({ length: testimonial.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="size-4 fill-current text-amber-500"
                      />
                    ))}
                  </div>
                  <blockquote className="mt-4 text-sm leading-relaxed text-neutral-700">
                    &ldquo;{testimonial.text}&rdquo;
                  </blockquote>
                </CardContent>
                <CardFooter>
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">
                      {testimonial.name}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {testimonial.location}
                    </p>
                  </div>
                </CardFooter>
              </Card>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-neutral-900 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <StaggerChildren staggerDelay={0.15} className="grid gap-8 text-center sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <StaggerItem key={stat.label}>
                <p className="text-4xl font-bold text-white">{stat.value}</p>
                <p className="mt-2 text-sm text-neutral-400">{stat.label}</p>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 sm:py-24">
        <FadeIn direction="up" className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
            {t("ctaTitle")}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
            {t("ctaDescription")}
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/cruises">{t("findYourCruise")}</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/contact">{t("talkToOurTeam")}</Link>
            </Button>
          </div>
        </FadeIn>
      </section>
    </main>
  )
}
