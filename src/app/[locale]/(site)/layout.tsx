import { getLocale } from "next-intl/server"
import { Suspense } from "react"
import { Footer } from "@/components/layout/footer"
import { Header } from "@/components/layout/header"
import { ShortlistLandingTracker } from "@/components/shortlist/shortlist-landing-tracker"
import { BRAND_EMAIL } from "@/lib/constants"
import {
  FALLBACK_PHONE,
  FALLBACK_SOCIAL_LINKS,
  isValidSocialUrl,
  phoneDigits,
  type SiteContact,
} from "@/lib/contact"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const locale = await getLocale()
  const settings = await getCachedSiteSettings(locale)

  const phone = settings?.contactPhone || FALLBACK_PHONE
  const contact: SiteContact = {
    phone,
    email: settings?.contactEmail || BRAND_EMAIL,
    whatsappUrl: `https://wa.me/${phoneDigits(phone)}`,
    zaloUrl: `https://zalo.me/${phoneDigits(phone)}`,
    socialLinks: (settings?.socialLinks?.length ? settings.socialLinks : FALLBACK_SOCIAL_LINKS)
      .filter(isValidSocialUrl)
      .map((social) => ({ platform: social.platform ?? null, url: social.url ?? "" })),
  }

  return (
    <>
      <Header contact={contact} />
      <div className="pt-(--header-h)">{children}</div>
      <Footer />
      {/* Fires `shortlist_email_click` when landing URL carries utm_source=shortlist. */}
      <Suspense fallback={null}>
        <ShortlistLandingTracker />
      </Suspense>
    </>
  )
}
