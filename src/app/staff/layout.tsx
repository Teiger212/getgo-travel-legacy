import "../globals.css"
import type { Metadata, Viewport } from "next"

export const viewport: Viewport = { width: "device-width", initialScale: 1 }
export const metadata: Metadata = { robots: "noindex" }

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}
