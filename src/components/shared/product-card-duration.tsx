"use client"

import { useTranslations } from "next-intl"
import { formatDuration } from "@/lib/format-duration"

interface ProductCardDurationProps {
  days: number | null | undefined
  nights: number | null | undefined
}

// Client subcomponent so the server-rendered ProductCard can stay server.
// Uses the `durationFormat` namespace — `duration` collides with filter-label
// keys under `cruises.duration` / `tours.duration`.
export function ProductCardDuration({ days, nights }: ProductCardDurationProps) {
  const t = useTranslations("durationFormat")
  const label = formatDuration(days, nights, t)
  if (!label) return null
  return <span>{label}</span>
}
