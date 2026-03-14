import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "GetGo Studio",
}

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <div className="min-h-screen">{children}</div>
}
