import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import type { Metadata, Viewport } from "next"
import { Lora, Plus_Jakarta_Sans } from "next/font/google"
import { notFound } from "next/navigation"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getMessages, setRequestLocale } from "next-intl/server"
import { Suspense } from "react"
import { GoogleAnalytics } from "@/components/layout/analytics"
import { AnalyticsProvider } from "@/components/layout/analytics-provider"
import { routing } from "@/i18n/routing"
import { CLIENT_NAMESPACES } from "@/lib/client-namespaces"
import { BASE_URL, BRAND_NAME } from "@/lib/constants"

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
})

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
})

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(BASE_URL),
    title: {
      template: `%s | ${BRAND_NAME}`,
      default: `${BRAND_NAME} — Vietnam Travel Agency`,
    },
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)

  const allMessages = await getMessages()
  // Only ship namespaces used by client components — see src/lib/client-namespaces.ts
  const messages = Object.fromEntries(
    CLIENT_NAMESPACES.map((key) => [key, allMessages[key]]).filter(([, v]) => v != null),
  )

  return (
    <html lang={locale} className={`${plusJakartaSans.variable} ${lora.variable}`}>
      <body className="min-h-screen bg-background font-sans antialiased">
        <GoogleAnalytics />
        <NextIntlClientProvider messages={messages}>
          <Suspense fallback={null}>
            <AnalyticsProvider locale={locale} />
          </Suspense>
          {children}
        </NextIntlClientProvider>
        <Analytics
          beforeSend={(event) => {
            // Drop known bots, crawlers, and headless browsers
            const ua = navigator.userAgent.toLowerCase()
            if (
              /bot|crawl|spider|lighthouse|pagespeed|headless|prerender|seo|check|monitor|uptimerobot|pingdom|gtmetrix|semrush|ahrefs|mj12bot|yandex/.test(
                ua,
              )
            ) {
              return null
            }
            return event
          }}
        />
        <SpeedInsights />
      </body>
    </html>
  )
}
