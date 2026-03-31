import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { LocalBusinessJsonLd } from "next-seo"
import { Suspense } from "react"
import { ContactForm } from "@/app/[locale]/(site)/contact/contact-form"
import { FadeIn } from "@/components/animations/fade-in"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { sanityFetch } from "@/sanity/lib/fetch"
import { SITE_SETTINGS_QUERY } from "@/sanity/lib/queries"
import type { SanitySiteSettings } from "@/sanity/types"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("contactTitle")
  const description = t("contactDescription")
  const canonical = locale === "en" ? `${BASE_URL}/contact` : `${BASE_URL}/${locale}/contact`
  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages("/contact"),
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
          url: `${BASE_URL}/images/og-contact.jpg`,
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

function buildContactDetails(settings: SanitySiteSettings | null, t: (key: string) => string) {
  return [
    {
      icon: MapPin,
      label: t("officeLabel"),
      value: settings?.officeAddress || "17D P. Hàng Da, Hàng Bông, Hoàn Kiếm, Hà Nội",
    },
    {
      icon: Clock,
      label: t("operatingHoursLabel"),
      value:
        settings?.operatingHours || "Monday - Sunday, 7:00 AM - 10:00 PM (Vietnam Time, GMT+7)",
    },
  ]
}

function buildChannels(settings: SanitySiteSettings | null) {
  const phone = settings?.contactPhone || "+84 862 522 029"
  const email = settings?.contactEmail || "info.getgotravel@gmail.com"
  return [
    {
      icon: Mail,
      labelKey: "channelEmail" as const,
      href: `mailto:${email}`,
    },
    {
      icon: Phone,
      labelKey: "channelCall" as const,
      href: `tel:${phone.replace(/\s/g, "")}`,
    },
    {
      icon: MessageCircle,
      labelKey: "channelWhatsApp" as const,
      href: `https://wa.me/${phone.replace(/[^0-9]/g, "")}`,
    },
    {
      icon: MessageCircle,
      labelKey: "channelZalo" as const,
      href: `https://zalo.me/${phone.replace(/[^0-9]/g, "")}`,
    },
  ]
}

function ContactFormSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-32 w-full" />
      </div>
      <Skeleton className="h-11 w-36" />
    </div>
  )
}

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)

  const [t, nt, settings] = await Promise.all([
    getTranslations("contact"),
    getTranslations("nav"),
    sanityFetch<SanitySiteSettings | null>({
      query: SITE_SETTINGS_QUERY,
      params: { language: locale },
      tags: ["siteSettings"],
    }),
  ])

  const contactDetails = buildContactDetails(settings, t)
  const channels = buildChannels(settings)

  return (
    <>
      <LocalBusinessJsonLd
        type="TravelAgency"
        name="GetGo Travel"
        url={BASE_URL}
        email={settings?.contactEmail || "info@getgotravel.com"}
        telephone={settings?.contactPhone || "+84-862-522-029"}
        address={{
          streetAddress: "17D P. Hàng Da",
          addressLocality: "Hàng Bông, Hoàn Kiếm, Hà Nội",
          addressCountry: "VN",
        }}
        geo={{ latitude: 21.0303917, longitude: 105.84669 }}
        openingHoursSpecification={{
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
          opens: "08:00",
          closes: "22:00",
        }}
        priceRange="$$"
        aggregateRating={{ ratingValue: 5.0, ratingCount: 500, bestRating: 5 }}
      />
      <ListingPageLayout
        title={t("pageTitle")}
        description={t("pageDescription")}
        breadcrumbs={[{ label: nt("home"), href: "/" }, { label: nt("contact") }]}
        locale={locale}
      >
        <div className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-14">
          {/* Contact Form */}
          <FadeIn direction="up" delay={0.1} className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("sendUsAMessage")}</CardTitle>
                <CardDescription>{t("sendUsAMessageDescription")}</CardDescription>
              </CardHeader>
              <CardContent>
                <Suspense fallback={<ContactFormSkeleton />}>
                  <ContactForm
                    product={(sp.product as string) ?? null}
                    type={(sp.type as string) ?? null}
                    cabin={(sp.cabin as string) ?? null}
                    guests={(sp.guests as string) ?? null}
                    checkin={(sp.checkin as string) ?? null}
                  />
                </Suspense>
                <p className="text-xs text-muted-foreground mt-6">{t("privacyNote")}</p>
              </CardContent>
            </Card>
          </FadeIn>

          {/* Contact Info Sidebar */}
          <FadeIn direction="left" delay={0.2} className="space-y-6">
            {/* Quick contact channels — first thing travelers see */}
            <Card className="bg-warm-sand/30">
              <CardContent className="pt-6">
                <p className="text-base font-medium text-foreground">{t("preferToChat")}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t("preferToChatDescription")}</p>
                <div className="mt-4 flex items-start justify-between">
                  {channels.map((ch) => (
                    <a
                      key={ch.labelKey}
                      href={ch.href}
                      className="flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5"
                    >
                      <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors hover:bg-primary/20">
                        <ch.icon className="size-5" />
                      </span>
                      <span className="text-xs text-muted-foreground">{t(ch.labelKey)}</span>
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Office details */}
            <div className="space-y-4">
              {contactDetails.map((item) => (
                <div key={item.label} className="flex min-h-11 items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <item.icon className="size-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-sm text-muted-foreground">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Google Maps Embed */}
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
              <div className="absolute inset-0 flex items-center justify-center">
                <MapPin className="size-5 animate-pulse text-muted-foreground" />
              </div>
              <iframe
                className="relative z-10"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3724.0!2d105.84669!3d21.0303917!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135ab7005210d8d%3A0xe30bde839e680fd!2sGETGO+TRAVEL!5e0!3m2!1sen!2svn!4v1"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="GetGo Travel Office — 17D P. Hàng Da, Hàng Bông, Hoàn Kiếm, Hà Nội"
              />
            </div>
          </FadeIn>
        </div>
      </ListingPageLayout>
    </>
  )
}
