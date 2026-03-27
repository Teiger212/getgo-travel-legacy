import { Compass, Heart, ShieldCheck, Users } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { FadeIn } from "@/components/animations/fade-in"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { CtaSection } from "@/components/shared/cta-section"
import { SectionHeader } from "@/components/shared/section-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { getIcon } from "@/lib/icon-map"
import { buildJsonLdGraph, generateOrganizationJsonLd } from "@/lib/structured-data"

import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { SITE_SETTINGS_QUERY, TEAM_MEMBERS_QUERY } from "@/sanity/lib/queries"
import type { SanitySiteSettings, SanityTeamMember } from "@/sanity/types"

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
  const canonical = locale === "en" ? `${BASE_URL}/about` : `${BASE_URL}/${locale}/about`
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
      locale: LOCALE_TO_BCP47[locale] ?? locale,
      type: "website",
      images: [
        {
          url: `${BASE_URL}/images/og-about.jpg`,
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
  { value: "15,000+", label: "Happy Travelers" },
  { value: "50+", label: "Unique Tours" },
  { value: "10+", label: "Destinations" },
  { value: "4.9/5", label: "Average Rating" },
]

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, tc, nt, sanityTeam, settings] = await Promise.all([
    getTranslations("about"),
    getTranslations("common"),
    getTranslations("nav"),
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

  const team = (sanityTeam ?? []).length > 0 ? sanityTeam : null
  const stats = settings?.stats?.length ? settings.stats : fallbackStats
  const usps = settings?.usps?.length ? settings.usps : null

  return (
    <main>
      <JsonLdScript data={buildJsonLdGraph(generateOrganizationJsonLd())} scriptKey="graph" />

      {/* Hero */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ label: nt("home"), href: "/" }, { label: nt("about") }]}
            locale={locale}
          />
          <FadeIn direction="up">
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              {t("heroTitle")}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {t("heroDescription")}
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Story */}
      <section className="bg-neutral-50 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
            <FadeIn direction="right">
              <SectionHeader title={t("ourStory")} />
              <div className="mt-6 space-y-4 text-muted-foreground leading-relaxed">
                <p>{t("storyParagraph1")}</p>
                <p>{t("storyParagraph2")}</p>
                <p>{t("storyParagraph3")}</p>
              </div>
            </FadeIn>
            <FadeIn
              direction="left"
              delay={0.2}
              className="relative aspect-[4/3] overflow-hidden rounded-xl"
            >
              {settings?.aboutImage ? (
                <Image
                  src={urlFor(settings.aboutImage)
                    .width(800)
                    .height(600)
                    .auto("format")
                    .quality(80)
                    .url()}
                  alt={t("ourStory")}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  {...(settings.aboutLqip
                    ? { placeholder: "blur" as const, blurDataURL: settings.aboutLqip }
                    : {})}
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
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <StaggerChildren
            staggerDelay={0.15}
            className="grid gap-8 text-center sm:grid-cols-2 lg:grid-cols-4 lg:gap-12"
          >
            {stats.map((stat) => (
              <StaggerItem key={stat.label}>
                <p className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-sm font-medium text-muted-foreground">{stat.label}</p>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Values */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title={t("whatWeBelieve")}
            subtitle={t("whatWeBelieveDescription")}
            centered
          />
          <StaggerChildren className="mt-14 grid gap-6 sm:grid-cols-2 lg:gap-8">
            {usps
              ? usps.map((usp) => {
                  const Icon = getIcon(usp.icon ?? "")
                  return (
                    <Card key={usp.title}>
                      <CardHeader className="flex-row items-center gap-4">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                          {Icon && <Icon className="size-5 text-primary" />}
                        </div>
                        <CardTitle className="text-lg">{usp.title}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed text-muted-foreground">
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
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {value.description}
                      </p>
                    </CardContent>
                  </Card>
                ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Team */}
      <section className="py-20 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader title={t("meetTheTeam")} subtitle={t("meetTheTeamDescription")} centered />
          <StaggerChildren
            staggerDelay={0.15}
            className="mt-14 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-8"
          >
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
                          {...(member.photoLqip
                            ? { placeholder: "blur" as const, blurDataURL: member.photoLqip }
                            : {})}
                        />
                      </div>
                    ) : (
                      <div className="mx-auto size-32 rounded-full bg-neutral-200 flex items-center justify-center text-xs text-neutral-400">
                        {tc("photo")}
                      </div>
                    )}
                    <h3 className="mt-4 text-base font-semibold text-foreground">{member.name}</h3>
                    <p className="text-sm text-primary">{member.role}</p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {member.bio}
                    </p>
                  </div>
                ))
              : fallbackTeam.map((member) => (
                  <div key={member.name} className="text-center">
                    <div className="mx-auto size-32 rounded-full bg-neutral-200 flex items-center justify-center text-xs text-neutral-400">
                      {tc("photo")}
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-foreground">{member.name}</h3>
                    <p className="text-sm text-primary">{member.role}</p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {member.bio}
                    </p>
                  </div>
                ))}
          </StaggerChildren>
        </div>
      </section>

      {/* CTA */}
      <CtaSection
        title={t("ctaTitle")}
        subtitle={t("ctaDescription")}
        primaryLabel={t("ctaButton")}
        primaryHref="/contact"
        secondaryLabel={t("browseCruises")}
        secondaryHref="/cruises"
        className="bg-neutral-50"
      />
    </main>
  )
}
