import { Suspense } from "react"
import { Footer } from "@/components/layout/footer"
import { Header } from "@/components/layout/header"
import { ShortlistLandingTracker } from "@/components/shortlist/shortlist-landing-tracker"

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <>
      <Header />
      <div className="pt-16">{children}</div>
      <Footer />
      {/* Fires `shortlist_email_click` when landing URL carries utm_source=shortlist. */}
      <Suspense fallback={null}>
        <ShortlistLandingTracker />
      </Suspense>
    </>
  )
}
