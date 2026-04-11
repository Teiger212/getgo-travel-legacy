"use client"

import dynamic from "next/dynamic"

// Mobile-only carousel (self-hides via lg:hidden). Desktop visitors skip the
// embla-carousel runtime entirely via ssr: false. On mobile the carousel is
// the only visible map content, so we reserve matching vertical space with a
// sized placeholder to prevent layout shift while the chunk hydrates.
// The placeholder height matches a 75%-width slide at aspect-[3/2] plus the
// dot pagination row (~240 px on phones).
// This thin client wrapper exists because explore/page.tsx is a server
// component, where next/dynamic with ssr: false is not allowed.
export const RegionCarousel = dynamic(
  () => import("./region-carousel").then((m) => ({ default: m.RegionCarousel })),
  {
    ssr: false,
    loading: () => <div aria-hidden className="h-[240px] lg:hidden" />,
  },
)
