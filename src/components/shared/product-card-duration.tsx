"use client"

import { useTranslations } from "next-intl"
import { formatDuration } from "@/lib/format-duration"

interface ProductCardDurationProps {
  days: number | null | undefined
  nights: number | null | undefined
}

/**
 * Renders a localized duration string from numeric day/night fields.
 *
 * Tiny client subcomponent so that the server-rendered ProductCard can embed
 * it without becoming a client component itself. Uses the `durationFormat`
 * i18n namespace (NOT `duration` — that collides with existing filter label
 * keys under `cruises.duration` / `tours.duration`).
 */
export function ProductCardDuration({ days, nights }: ProductCardDurationProps) {
  const t = useTranslations("durationFormat")
  const label = formatDuration(days, nights, t)
  if (!label) return null
  return <span>{label}</span>
}
