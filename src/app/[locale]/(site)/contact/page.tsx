import { SiWhatsapp, SiZalo } from "@icons-pack/react-simple-icons"
import { ChevronDown, Clock, Mail, MapPin, Phone } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { LocalBusinessJsonLd } from "next-seo"
import { Suspense } from "react"
import { ContactForm } from "@/app/[locale]/(site)/contact/contact-form"
import { FadeIn } from "@/components/animations/fade-in"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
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

const CHANNEL_ICONS = [
  { Icon: Mail, labelKey: "channelEmail" },
  { Icon: Phone, labelKey: "channelCall" },
  { Icon: SiWhatsapp, labelKey: "channelWhatsApp" },
  { Icon: SiZalo, labelKey: "channelZalo" },
] as const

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
  const email = settings?.contactEmail || "info.getgotravel@gmail.com"
  const phone = settings?.contactPhone || "+84 862 522 029"
  const phoneDigits = phone.replace(/[^0-9]/g, "")
  const channelHrefs: Record<string, string> = {
    channelEmail: `mailto:${email}`,
    channelCall: `tel:${phoneDigits}`,
    channelWhatsApp: `https://wa.me/${phoneDigits}`,
    channelZalo: `https://zalo.me/${phoneDigits}`,
  }

  const ChannelSection = (
    <div>
      <p className="text-base font-medium text-foreground">{t("preferToChat")}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t("preferToChatDescription")}</p>
      <div className="mt-4 flex items-start justify-between [&_svg]:size-5">
        {CHANNEL_ICONS.map(({ Icon, labelKey }) => (
          <a
            key={labelKey}
            href={channelHrefs[labelKey]}
            className="flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5"
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors hover:bg-primary/20">
              <Icon />
            </span>
            <span className="text-xs text-muted-foreground">{t(labelKey)}</span>
          </a>
        ))}
      </div>
    </div>
  )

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
        {/* Mobile-only channels strip — appears above the form */}
        <div className="mb-8 block lg:hidden">{ChannelSection}</div>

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
                <p className="mt-6 text-xs text-muted-foreground">{t("privacyNote")}</p>
              </CardContent>
            </Card>
          </FadeIn>

          {/* Contact Info Sidebar */}
          <FadeIn direction="left" delay={0.2} className="flex flex-col gap-6">
            {/* Quick contact channels — desktop only (mobile shown above) */}
            <div className="hidden lg:block">{ChannelSection}</div>

            {/* Office details: collapsible on mobile, always visible on desktop */}
            <div>
              {/* Mobile: collapsible */}
              <div className="block lg:hidden">
                <Collapsible>
                  <CollapsibleTrigger className="flex w-full items-center justify-between py-2">
                    <span className="text-sm font-medium text-foreground">
                      {t("officeDetails")}
                    </span>
                    <ChevronDown className="size-4 text-muted-foreground" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mt-2 space-y-4">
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
                  </CollapsibleContent>
                </Collapsible>
              </div>

              {/* Desktop: always visible */}
              <div className="hidden lg:block lg:space-y-4">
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
            </div>

            {/* Google Maps Embed — always visible */}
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
