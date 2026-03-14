import type { Metadata } from "next"
import { Mail, Phone, MapPin, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { sanityFetch } from "@/sanity/lib/fetch"
import { SITE_SETTINGS_QUERY } from "@/sanity/lib/queries"
import type { SanitySiteSettings } from "@/sanity/types"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Contact Us | GetGo Travel",
  description:
    "Get in touch with the GetGo Travel team. Ask about Ha Long Bay cruises, request a custom itinerary, or just say hello. We reply within 2 hours.",
}

const fallbackContactInfo = [
  {
    icon: Mail,
    label: "Email",
    value: "hello@getgo-travel.com",
    href: "mailto:hello@getgo-travel.com",
  },
  {
    icon: Phone,
    label: "Phone / WhatsApp",
    value: "+84 123 456 789",
    href: "tel:+84123456789",
  },
  {
    icon: MapPin,
    label: "Office",
    value: "12 Vuon Dao Street, Bai Chay Ward, Ha Long City, Quang Ninh, Vietnam",
    href: null,
  },
  {
    icon: Clock,
    label: "Operating Hours",
    value: "Monday - Sunday, 7:00 AM - 10:00 PM (Vietnam Time, GMT+7)",
    href: null,
  },
]

function buildContactInfo(settings: SanitySiteSettings | null) {
  if (
    !settings?.contactEmail &&
    !settings?.contactPhone &&
    !settings?.officeAddress &&
    !settings?.operatingHours
  ) {
    return fallbackContactInfo
  }

  return [
    {
      icon: Mail,
      label: "Email",
      value: settings.contactEmail || fallbackContactInfo[0].value,
      href: settings.contactEmail
        ? `mailto:${settings.contactEmail}`
        : fallbackContactInfo[0].href,
    },
    {
      icon: Phone,
      label: "Phone / WhatsApp",
      value: settings.contactPhone || fallbackContactInfo[1].value,
      href: settings.contactPhone
        ? `tel:${settings.contactPhone.replace(/\s/g, "")}`
        : fallbackContactInfo[1].href,
    },
    {
      icon: MapPin,
      label: "Office",
      value: settings.officeAddress || fallbackContactInfo[2].value,
      href: null,
    },
    {
      icon: Clock,
      label: "Operating Hours",
      value: settings.operatingHours || fallbackContactInfo[3].value,
      href: null,
    },
  ]
}

export default async function ContactPage() {
  const settings = await sanityFetch<SanitySiteSettings | null>({
    query: SITE_SETTINGS_QUERY,
    tags: ["siteSettings"],
  })

  const contactInfo = buildContactInfo(settings)

  return (
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            Talk to Our Team
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-neutral-600">
            Have a question about Ha Long Bay cruises? Want help choosing the
            right experience for your group? Or just want to say hello? We are
            real people who live in Ha Long — not a call center. We typically
            reply within 2 hours.
          </p>
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-3">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Send Us a Message</CardTitle>
                <CardDescription>
                  Tell us about your trip and we will help you find the perfect
                  cruise.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-6">
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        placeholder="Your name"
                        autoComplete="name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        autoComplete="email"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">
                      Phone / WhatsApp{" "}
                      <span className="text-neutral-400">(optional)</span>
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+1 234 567 890"
                      autoComplete="tel"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      placeholder="Tell us about your travel plans — dates, group size, interests, budget, or any questions you have."
                      className="min-h-32"
                    />
                  </div>
                  <Button type="submit" size="lg">
                    Send Message
                  </Button>
                  <p className="text-xs text-neutral-500">
                    We will never share your information with third parties.
                    Your inquiry goes directly to our travel specialists in Ha
                    Long.
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Contact Info Sidebar */}
          <div className="space-y-8">
            <div className="space-y-6">
              {contactInfo.map((item) => (
                <div key={item.label} className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <item.icon className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-neutral-900">
                      {item.label}
                    </p>
                    {item.href ? (
                      <a
                        href={item.href}
                        className="text-sm text-primary hover:underline"
                      >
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
              Map placeholder
            </div>

            <Card className="bg-amber-50/50">
              <CardContent className="pt-6">
                <p className="text-sm font-medium text-neutral-900">
                  Prefer to chat live?
                </p>
                <p className="mt-1 text-sm text-neutral-600">
                  Message us on WhatsApp for instant replies during operating
                  hours. We speak English, Vietnamese, Japanese, and Korean.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  )
}
