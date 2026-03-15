import type { Metadata } from "next"
import Image from "next/image"
import { Link } from "@/i18n/navigation"
import { ShieldCheck, Heart, Compass, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { sanityFetch } from "@/sanity/lib/fetch"
import { TEAM_MEMBERS_QUERY, SITE_SETTINGS_QUERY } from "@/sanity/lib/queries"
import type { SanityTeamMember, SanitySiteSettings } from "@/sanity/types"
import { urlFor } from "@/sanity/lib/image"
import { getIcon } from "@/lib/icon-map"
import { setRequestLocale } from "next-intl/server"
import { getTranslations } from "next-intl/server"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { JsonLd } from "@/components/json-ld"
import { generateOrganizationJsonLd } from "@/lib/structured-data"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { FadeIn, StaggerChildren, StaggerItem } from "@/components/animations"

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("aboutTitle")
  const description = t("aboutDescription")
  const canonical =
    locale === "en"
      ? "https://getgotravel.com.vn/about"
      : `https://getgotravel.com.vn/${locale}/about`
  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages("/about"),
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
          url: "https://getgotravel.com.vn/images/og-about.jpg",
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
    name: "Hinh Đặng",
    role: "Co-Founder & CEO",
    bio: "We are truly delighted and honored to share our passion for exploration and local culture with you. Our deep pride and heartfelt love for our homeland constantly inspire us to grow, improve, and strive for excellence every day.",
  },
  {
    name: "Trang Dang",
    role: "Co-Founder",
    bio: "Thank you for believing in GetGo Travel. Welcome to Vietnam! Our mission is to create personalized, authentic, and sustainable travel experiences while making a positive impact on local communities.",
  },
  {
    name: "Thu Huyen",
    role: "Travel Consultant",
    bio: "I love traveling and experiencing places all across my country and around the world. I am passionate about helping travelers discover the real beauty of Ha Long Bay.",
  },
  {
    name: "Tam Nguyen",
    role: "Travel Consultant",
    bio: "I am passionate about connecting with people and exploring new destinations to learn and grow. I strive to create meaningful, memorable travel experiences for every guest.",
  },
]

const fallbackStats = [
  { value: "500+", label: "Happy Travelers" },
  { value: "50+", label: "Unique Tours" },
  { value: "10+", label: "Destinations" },
  { value: "5.0/5", label: "TripAdvisor Rating" },
]

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("about")
  const tc = await getTranslations("common")
  const nt = await getTranslations("nav")

  const [sanityTeam, settings] = await Promise.all([
    sanityFetch<SanityTeamMember[]>({
      query: TEAM_MEMBERS_QUERY,
      params: { language: locale },
      tags: ["teamMember"],
    }),
    sanityFetch<SanitySiteSettings | null>({
      query: SITE_SETTINGS_QUERY,
      params: { language: locale },
      tags: ["siteSettings"],
    }),
  ])

  const team = sanityTeam?.length > 0 ? sanityTeam : null
  const stats = settings?.stats?.length ? settings.stats : fallbackStats
  const usps = settings?.usps?.length ? settings.usps : null

  return (
    <main>
      <JsonLd data={generateOrganizationJsonLd()} />

      {/* Hero */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: nt("home"), href: "/" },
              { label: nt("about") },
            ]}
            locale={locale}
          />
          <FadeIn direction="up">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            {t("heroTitle")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-neutral-600">
            {t("heroDescription")}
          </p>
          </FadeIn>
        </div>
      </section>

      {/* Story */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <FadeIn direction="right">
              <h2 className="text-3xl font-bold tracking-tight text-neutral-900">
                {t("ourStory")}
              </h2>
              <div className="mt-6 space-y-4 text-neutral-600 leading-relaxed">
                <p>
                  {t("storyParagraph1")}
                </p>
                <p>
                  {t("storyParagraph2")}
                </p>
                <p>
                  {t("storyParagraph3")}
                </p>
              </div>
            </FadeIn>
            <FadeIn direction="left" delay={0.2} className="relative aspect-[4/3] overflow-hidden rounded-xl">
              {settings?.aboutImage ? (
                <Image
                  src={urlFor(settings.aboutImage).width(800).height(600).auto("format").quality(80).url()}
                  alt={t("ourStory")}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  placeholder={settings.aboutLqip ? "blur" : "empty"}
                  blurDataURL={settings.aboutLqip as string}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-neutral-200 text-neutral-400">
                  {t("teamPhotoPlaceholder")}
                </div>
              )}
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Trust Stats */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <StaggerChildren staggerDelay={0.15} className="grid gap-8 text-center sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <StaggerItem key={stat.label}>
                <p className="text-4xl font-bold text-neutral-900">
                  {stat.value}
                </p>
                <p className="mt-2 text-sm text-neutral-500">{stat.label}</p>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Values */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              {t("whatWeBelieve")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
              {t("whatWeBelieveDescription")}
            </p>
          </FadeIn>
          <StaggerChildren className="mt-12 grid gap-8 sm:grid-cols-2">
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
          </StaggerChildren>
        </div>
      </section>

      {/* Team */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              {t("meetTheTeam")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
              {t("meetTheTeamDescription")}
            </p>
          </FadeIn>
          <StaggerChildren staggerDelay={0.15} className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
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
                          {...(member.photoLqip ? { placeholder: "blur" as const, blurDataURL: member.photoLqip } : {})}
                        />
                      </div>
                    ) : (
                      <div className="mx-auto size-32 rounded-full bg-neutral-200 flex items-center justify-center text-xs text-neutral-400">
                        {tc("photo")}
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
                      {tc("photo")}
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
          </StaggerChildren>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <FadeIn direction="up" className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-neutral-900">
            {t("ctaTitle")}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
            {t("ctaDescription")}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/contact">{t("ctaTitle")}</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/cruises">{t("browseCruises")}</Link>
            </Button>
          </div>
        </FadeIn>
      </section>
    </main>
  )
}
