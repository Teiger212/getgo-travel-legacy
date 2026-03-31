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

const fallbackContactInfo = [
  {
    icon: Mail,
    label: "Email",
    value: "info.getgotravel@gmail.com",
    href: "mailto:info.getgotravel@gmail.com",
  },
  {
    icon: Phone,
    label: "Phone / WhatsApp",
    value: "+84 862 522 029",
    href: "tel:+84862522029",
  },
  {
    icon: MapPin,
    label: "Office",
    value: "17D Hang Da, Hoan Kiem, Hanoi, Vietnam",
    href: null,
  },
  {
    icon: Clock,
    label: "Operating Hours",
    value: "Monday - Sunday, 7:00 AM - 10:00 PM (Vietnam Time, GMT+7)",
    href: null,
  },
]

function buildContactInfo(settings: SanitySiteSettings | null, t: (key: string) => string) {
  const items = [
    {
      icon: Mail,
      label: t("emailLabel"),
      value: settings?.contactEmail || fallbackContactInfo[0].value,
      href: settings?.contactEmail
        ? `mailto:${settings.contactEmail}`
        : fallbackContactInfo[0].href,
    },
    {
      icon: Phone,
      label: t("phoneLabel"),
      value: settings?.contactPhone || fallbackContactInfo[1].value,
      href: settings?.contactPhone
        ? `tel:${settings.contactPhone.replace(/\s/g, "")}`
        : fallbackContactInfo[1].href,
    },
    {
      icon: MapPin,
      label: t("officeLabel"),
      value: settings?.officeAddress || fallbackContactInfo[2].value,
      href: null,
    },
    {
      icon: Clock,
      label: t("operatingHoursLabel"),
      value: settings?.operatingHours || fallbackContactInfo[3].value,
      href: null,
    },
  ]

  return items
}

function buildChannels(settings: SanitySiteSettings | null) {
  const phone = settings?.contactPhone || fallbackContactInfo[1].value
  const email = settings?.contactEmail || fallbackContactInfo[0].value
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

  const contactInfo = buildContactInfo(settings, t)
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
          streetAddress: "17D Hang Da",
          addressLocality: "Hoan Kiem, Hanoi",
          addressCountry: "VN",
        }}
        geo={{ latitude: 21.0285, longitude: 105.8542 }}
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
          <FadeIn direction="left" delay={0.2} className="space-y-8">
            <div className="space-y-6">
              {contactInfo.map((item) => (
                <div key={item.label} className="flex min-h-11 items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <item.icon className="size-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    {item.href ? (
                      <a
                        href={item.href}
                        className="break-all text-sm text-primary hover:underline sm:break-normal"
                      >
                        {item.value}
                      </a>
                    ) : (
                      <p className="text-sm text-muted-foreground">{item.value}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Map Placeholder */}
            <div className="aspect-[4/3] rounded-xl bg-muted flex items-center justify-center text-sm text-muted-foreground">
              <MapPin className="mr-2 size-5" />
              {t("mapPlaceholder")}
            </div>

            <Card className="bg-warm-sand/50">
              <CardContent className="pt-6">
                <p className="text-sm font-medium text-foreground">{t("preferToChat")}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t("preferToChatDescription")}</p>
                <div className="mt-4 flex items-start justify-between">
                  {channels.map((ch) => (
                    <a
                      key={ch.labelKey}
                      href={ch.href}
                      className="flex flex-col items-center gap-1"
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
          </FadeIn>
        </div>
      </ListingPageLayout>
    </>
  )
}
