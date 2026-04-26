import type { Metadata } from "next"

export const metadata: Metadata = {
  // Studio is staff-only via Sanity's own auth. Don't index — keeps the
  // login screen out of search results and reduces drive-by discovery.
  robots: { index: false, follow: false, nocache: true },
  title: "GetGo Studio",
}

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
