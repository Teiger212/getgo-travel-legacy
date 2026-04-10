"use client"

import dynamic from "next/dynamic"

// Mobile-only carousel (self-hides via lg:hidden). Desktop visitors should not
// ship the embla-carousel runtime at all — hence ssr: false. This thin client
// wrapper exists because explore/page.tsx is a server component and
// next/dynamic with ssr: false isn't allowed there.
export const RegionCarousel = dynamic(
  () => import("./region-carousel").then((m) => ({ default: m.RegionCarousel })),
  { ssr: false },
)
