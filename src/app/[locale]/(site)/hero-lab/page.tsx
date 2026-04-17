"use client"

import dynamic from "next/dynamic"
import { useTranslations } from "next-intl"
import { HeroGuidedSelector } from "@/components/hero/hero-guided-selector"
import { HeroLabShell } from "@/components/hero-lab/hero-lab-shell"

const NightscapeScene = dynamic(
  () => import("@/components/hero-lab/nightscape-scene").then((m) => m.NightscapeScene),
  { ssr: false },
)
const LivingMapScene = dynamic(
  () => import("@/components/hero-lab/living-map-scene").then((m) => m.LivingMapScene),
  { ssr: false },
)
const KarstScene = dynamic(
  () => import("@/components/hero-lab/karst-scene").then((m) => m.KarstScene),
  { ssr: false },
)
const WatercolorScene = dynamic(
  () => import("@/components/hero-lab/watercolor-scene").then((m) => m.WatercolorScene),
  { ssr: false },
)

function HeroOverlay() {
  const t = useTranslations("homepage")

  return (
    <div className="max-w-2xl text-center">
      <h1 className="font-lora text-4xl font-bold leading-tight text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
        {t("heroHeadline")}
      </h1>
      <p className="mx-auto mt-4 max-w-lg text-lg text-white/90 drop-shadow-md">
        {t("heroSubheadline")}
      </p>
      <div className="mt-8">
        <HeroGuidedSelector />
      </div>
    </div>
  )
}

export default function HeroLabPage() {
  return (
    <HeroLabShell
      scenes={{
        nightscape: <NightscapeScene />,
        "living-map": <LivingMapScene />,
        karst: <KarstScene />,
        watercolor: <WatercolorScene />,
      }}
      overlay={<HeroOverlay />}
    />
  )
}
