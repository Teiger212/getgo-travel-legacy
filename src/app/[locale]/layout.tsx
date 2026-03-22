import type { Metadata } from "next"
import { Plus_Jakarta_Sans } from "next/font/google"
import { notFound } from "next/navigation"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getMessages, setRequestLocale } from "next-intl/server"
import { GoogleAnalytics } from "@/components/layout/analytics"
import { BASE_URL } from "@/lib/constants"
import { routing } from "@/i18n/routing"

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
})

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: "GetGo Travel | Ha Long Bay Cruises",
  description:
    "Discover unforgettable Ha Long Bay cruise tours. Compare trusted vessels, explore stunning limestone karsts, and book your perfect Vietnam cruise experience with GetGo Travel.",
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

  const messages = await getMessages()

  return (
    <html lang={locale} className={plusJakartaSans.variable}>
      <body className="min-h-screen bg-background font-sans antialiased">
        <GoogleAnalytics />
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
