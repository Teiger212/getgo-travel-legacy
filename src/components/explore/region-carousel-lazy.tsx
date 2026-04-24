"use client"

import dynamic from "next/dynamic"

// `ssr: false` isn't allowed in the server-component explore page, so wrap here.
// Desktop skips the embla bundle; mobile gets a sized placeholder to avoid CLS.
export const RegionCarousel = dynamic(
  () => import("./region-carousel").then((m) => ({ default: m.RegionCarousel })),
  {
    ssr: false,
    loading: () => <div aria-hidden className="h-[240px] lg:hidden" />,
  },
)
