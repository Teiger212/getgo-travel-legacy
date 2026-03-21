import { Clock, Mail, MapPin, Phone } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { FadeIn } from "@/components/animations"
import { LocalBusinessJsonLd } from "next-seo"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { sanityFetch } from "@/sanity/lib/fetch"
import { SITE_SETTINGS_QUERY } from "@/sanity/lib/queries"
import type { SanitySiteSettings } from "@/sanity/types"

export const revalidate = 60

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
  const canonical =
    locale === "en"
      ? "https://getgotravel.com.vn/contact"
      : `https://getgotravel.com.vn/${locale}/contact`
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
      locale,
      type: "website",
      images: [
        {
          url: "https://getgotravel.com.vn/images/og-contact.jpg",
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

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("contact")
  const nt = await getTranslations("nav")

  const settings = await sanityFetch<SanitySiteSettings | null>({
    query: SITE_SETTINGS_QUERY,
    params: { language: locale },
    tags: ["siteSettings"],
  })

  const contactInfo = buildContactInfo(settings, t)

  return (
    <>
      <LocalBusinessJsonLd
        type="TravelAgency"
        name="GetGo Travel"
        url="https://getgotravel.com.vn"
        email="info@getgotravel.com"
        telephone="+84-862-522-029"
        address={{
          streetAddress: "17D Hang Da",
          addressLocality: "Hoan Kiem, Hanoi",
          addressCountry: "VN",
        }}
        geo={{ latitude: 21.0285, longitude: 105.8542 }}
        openingHoursSpecification={{
          dayOfWeek: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
          opens: "08:00",
          closes: "22:00",
        }}
        priceRange="$$"
        aggregateRating={{ ratingValue: 5.0, ratingCount: 500, bestRating: 5 }}
      />
      <main className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ label: nt("home"), href: "/" }, { label: nt("contact") }]}
            locale={locale}
          />

          {/* Header */}
          <FadeIn direction="up" className="max-w-3xl">
            <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
              {t("pageTitle")}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-neutral-600">{t("pageDescription")}</p>
          </FadeIn>

          <div className="mt-12 grid gap-12 lg:grid-cols-3">
            {/* Contact Form */}
            <FadeIn direction="up" delay={0.1} className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>{t("sendUsAMessage")}</CardTitle>
                  <CardDescription>{t("sendUsAMessageDescription")}</CardDescription>
                </CardHeader>
                <CardContent>
                  <form className="space-y-6">
                    <div className="grid gap-6 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="name">{t("fullName")}</Label>
                        <Input id="name" placeholder={t("namePlaceholder")} autoComplete="name" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">{t("email")}</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder={t("emailPlaceholder")}
                          autoComplete="email"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">
                        {t("phoneWhatsApp")}{" "}
                        <span className="text-neutral-400">({t("optional")})</span>
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder={t("phonePlaceholder")}
                        autoComplete="tel"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message">{t("message")}</Label>
                      <Textarea
                        id="message"
                        placeholder={t("messagePlaceholder")}
                        className="min-h-32"
                      />
                    </div>
                    <Button type="submit" size="lg">
                      {t("sendMessage")}
                    </Button>
                    <p className="text-xs text-neutral-500">{t("privacyNote")}</p>
                  </form>
                </CardContent>
              </Card>
            </FadeIn>

            {/* Contact Info Sidebar */}
            <FadeIn direction="left" delay={0.2} className="space-y-8">
              <div className="space-y-6">
                {contactInfo.map((item) => (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <item.icon className="size-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-neutral-900">{item.label}</p>
                      {item.href ? (
                        <a href={item.href} className="text-sm text-primary hover:underline">
                          {item.value}
                        </a>
                      ) : (
                        <p className="text-sm text-neutral-600">{item.value}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Map Placeholder */}
              <div className="aspect-[4/3] rounded-xl bg-neutral-200 flex items-center justify-center text-sm text-neutral-400">
                <MapPin className="mr-2 size-5" />
                {t("mapPlaceholder")}
              </div>

              <Card className="bg-amber-50/50">
                <CardContent className="pt-6">
                  <p className="text-sm font-medium text-neutral-900">{t("preferToChat")}</p>
                  <p className="mt-1 text-sm text-neutral-600">{t("preferToChatDescription")}</p>
                </CardContent>
              </Card>
            </FadeIn>
          </div>
        </div>
      </main>
    </>
  )
}
