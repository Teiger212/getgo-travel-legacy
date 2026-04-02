import type { Metadata } from "next"
import Image from "next/image"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { FadeIn } from "@/components/animations/fade-in"
import { WhyChooseSection } from "@/components/home/why-choose-section"
import { ContentPageLayout } from "@/components/shared/content-page-layout"
import { CtaSection } from "@/components/shared/cta-section"
import { SectionHeader } from "@/components/shared/section-header"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import {
  buildJsonLdGraph,
  generateOrganizationJsonLd,
  generatePersonJsonLd,
} from "@/lib/structured-data"
import { cn } from "@/lib/utils"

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
  return buildPageMetadata({
    path: "/about",
    locale,
    titleKey: "aboutTitle",
    descriptionKey: "aboutDescription",
    ogImagePath: "/images/og-about.jpg",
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
      description={t("heroDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: nt("about") }]}
      locale={locale}
    >
      <JsonLdScript
        data={buildJsonLdGraph(
          generateOrganizationJsonLd(),
          ...(team ? generatePersonJsonLd(team.map((m) => ({ name: m.name, role: m.role }))) : []),
        )}
        scriptKey="graph"
      />

      {/* Story */}
      <section className="bg-neutral-50 py-16 sm:py-24 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 mt-16">
        <div className="mx-auto max-w-7xl">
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
                  alt={settings.aboutImage?.alt || t("ourStory")}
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

      {/* Why Choose Us -- reused from homepage */}
      <div className="py-16 sm:py-24">
        <WhyChooseSection usps={usps ?? []} stats={stats} />
      </div>

      {/* Team */}
      {team && (
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <SectionHeader
              title={t("meetTheTeam")}
              subtitle={t("meetTheTeamDescription")}
              centered
            />
            <div className="mt-14 space-y-16 lg:space-y-24">
              {team.map((member, index) => (
                <FadeIn key={member._id} direction="up" delay={index * 0.1}>
                  <div
                    className={cn(
                      "flex flex-col gap-8 lg:flex-row lg:items-center lg:gap-16",
                      index % 2 !== 0 && "lg:flex-row-reverse",
                    )}
                  >
                    {/* Photo -- large, rectangular, rounded corners */}
                    {member.photo ? (
                      <div className="relative h-64 w-full overflow-hidden rounded-xl lg:h-auto lg:w-2/5 lg:shrink-0 lg:aspect-[3/4]">
                        <Image
                          src={urlFor(member.photo)
                            .width(600)
                            .height(800)
                            .auto("format")
                            .quality(80)
                            .url()}
                          alt={member.photo?.alt || member.name}
                          fill
                          className="object-cover"
                          sizes="(max-width: 1024px) 100vw, 40vw"
                          {...(member.photoLqip
                            ? { placeholder: "blur" as const, blurDataURL: member.photoLqip }
                            : {})}
                        />
                      </div>
                    ) : (
                      <div className="flex h-64 w-full items-center justify-center rounded-xl bg-neutral-200 text-neutral-400 lg:h-auto lg:w-2/5 lg:shrink-0 lg:aspect-[3/4]">
                        {tc("photo")}
                      </div>
                    )}
                    {/* Bio */}
                    <div className="flex-1">
                      <h3 className="text-2xl font-semibold text-foreground">{member.name}</h3>
                      {member.role && (
                        <p className="mt-1 text-base text-primary">{member.role}</p>
                      )}
                      <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                        {member.bio}
                      </p>
                    </div>
                  </div>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <CtaSection
        title={t("ctaTitle")}
        subtitle={t("ctaDescription")}
        primaryLabel={t("ctaButton")}
        primaryHref="/contact"
        secondaryLabel={t("browseCruises")}
        secondaryHref="/cruises"
        className="mt-8 rounded-2xl bg-emerald-bay/5 p-8 sm:p-12"
      />
    </ContentPageLayout>
  )
}
