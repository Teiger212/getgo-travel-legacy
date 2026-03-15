import type { Metadata } from "next"
import { NextIntlClientProvider, hasLocale } from "next-intl"
import { getMessages, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { Plus_Jakarta_Sans } from "next/font/google"
import { routing } from "@/i18n/routing"
import { GoogleAnalytics } from "@/components/analytics"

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
  metadataBase: new URL("https://getgotravel.com.vn"),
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
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
