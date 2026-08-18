import type { Metadata } from "next"
import Image from "next/image"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { TeamSection } from "@/components/about/team-section"
import { FadeIn } from "@/components/animations/fade-in"
import { StatsStrip } from "@/components/home/stats-strip"
import { WhyChooseSection } from "@/components/home/why-choose-section"
import { ContentPageLayout } from "@/components/shared/content-page-layout"
import { CtaSection } from "@/components/shared/cta-section"
import { SectionHeader } from "@/components/shared/section-header"
import { BRAND_EMAIL, BRAND_NAME } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import {
  buildJsonLdGraph,
  generateOrganizationJsonLd,
  generatePersonJsonLd,
} from "@/lib/structured-data"

import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { SITE_SETTINGS_QUERY, TEAM_MEMBERS_QUERY } from "@/sanity/lib/queries"
import type { SanitySiteSettings, SanityTeamMember } from "@/sanity/types"

export const revalidate = 86400 // 24 hours

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/about",
    locale,
    titleKey: "aboutTitle",
    descriptionKey: "aboutDescription",
    brandName: BRAND_NAME,
  })
}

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
  const stats = settings?.stats ?? []
  const usps = settings?.usps?.length ? settings.usps : null

  return (
    <ContentPageLayout
      title={t("heroTitle")}
      description={t("heroDescription", { brandName: BRAND_NAME })}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: nt("about") }]}
      locale={locale}
    >
      <JsonLdScript
        data={buildJsonLdGraph(
          generateOrganizationJsonLd({
            socialLinks:
              settings?.socialLinks?.filter((l): l is typeof l & { url: string } => !!l.url) ??
              undefined,
            locale,
            ratingValue: settings?.ratingValue,
            ratingCount: settings?.ratingCount,
            bestRating: settings?.bestRating,
            brandName: BRAND_NAME,
            email: BRAND_EMAIL,
          }),
          ...(team ? generatePersonJsonLd(team.map((m) => ({ name: m.name, role: m.role }))) : []),
        )}
        scriptKey="graph"
      />

      <div className="flex flex-col gap-16 sm:gap-24">
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
              <FadeIn direction="right">
                <div className="mb-6 aspect-[4/3] overflow-hidden rounded-xl lg:hidden">
                  {settings?.aboutImage ? (
                    <Image
                      src={urlFor(settings.aboutImage)
                        .width(800)
                        .height(600)
                        .auto("format")
                        .quality(80)
                        .url()}
                      alt={settings.aboutImage?.alt || t("ourStory")}
                      width={800}
                      height={600}
                      className="h-full w-full object-cover"
                      sizes="100vw"
                      {...(settings.aboutLqip
                        ? { placeholder: "blur" as const, blurDataURL: settings.aboutLqip }
                        : {})}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-neutral-200 text-neutral-400">
                      {t("teamPhotoPlaceholder")}
                    </div>
                  )}
                </div>
                <SectionHeader title={t("ourStory")} />
                <div className="mt-6 space-y-4 text-muted-foreground leading-relaxed">
                  <p>{t("storyParagraph1", { brandName: BRAND_NAME })}</p>
                  <p>{t("storyParagraph2")}</p>
                  <p>{t("storyParagraph3", { brandName: BRAND_NAME })}</p>
                </div>
              </FadeIn>
              <FadeIn
                direction="left"
                delay={0.2}
                className="relative hidden aspect-[4/3] overflow-hidden rounded-xl lg:block"
              >
                {settings?.aboutImage ? (
                  <Image
                    src={urlFor(settings.aboutImage)
                      .width(800)
                      .height(600)
                      .auto("format")
                      .quality(80)
                      .url()}
                    alt={settings.aboutImage?.alt || t("ourStory")}
                    fill
                    className="object-cover"
                    sizes="50vw"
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

        <WhyChooseSection usps={usps ?? []} brandName={BRAND_NAME} />

        <StatsStrip stats={stats} />

        {team && (
          <TeamSection
            team={team}
            title={t("meetTheTeam")}
            subtitle={t("meetTheTeamDescription")}
            photoPlaceholder={tc("photo")}
          />
        )}

        <CtaSection
          title={t("ctaTitle")}
          subtitle={t("ctaDescription")}
          primaryLabel={t("ctaButton")}
          primaryHref="/contact"
          secondaryLabel={t("browseCruises")}
          secondaryHref="/cruises"
          className="rounded-2xl bg-emerald-bay/5 p-8 sm:p-12"
        />
      </div>
    </ContentPageLayout>
  )
}
