"use client"

import dynamic from "next/dynamic"

// Client wrapper — explore/page.tsx is a server component where next/dynamic
// with ssr: false is not allowed. Desktop skips the embla-carousel bundle;
// mobile gets a sized placeholder to prevent layout shift during hydration.
export const RegionCarousel = dynamic(
  () => import("./region-carousel").then((m) => ({ default: m.RegionCarousel })),
  {
    ssr: false,
    loading: () => <div aria-hidden className="h-[240px] lg:hidden" />,
  },
)
