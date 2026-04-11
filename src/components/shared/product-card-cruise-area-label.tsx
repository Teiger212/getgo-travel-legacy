"use client"

import { useTranslations } from "next-intl"

interface ProductCardCruiseAreaLabelProps {
  cruiseArea: string | null | undefined
}

// Sanity stores `cruise.cruiseArea` as one of 4 canonical English strings.
// Translate via the `cruises.locationXxx` keys already used by the filter UI
// so cards render in the active locale (vi/zh/ko/ja), not raw English.
const CRUISE_AREA_KEY_BY_VALUE: Record<string, string> = {
  "Ha Long Bay": "locationHalong",
  "Lan Ha Bay": "locationLanha",
  "Bai Tu Long Bay": "locationBaitulong",
  "Mekong Delta": "locationMekong",
}

/**
 * Renders a localized cruise embarkation area label from the raw English
 * cruiseArea value stored in Sanity. Falls back to the raw value if no
 * translation key is registered (so new areas added to the enum still render
 * something instead of going blank — monitor the console warning and add the
 * key when that happens).
 */
export function ProductCardCruiseAreaLabel({ cruiseArea }: ProductCardCruiseAreaLabelProps) {
  const t = useTranslations("cruises")
  if (!cruiseArea) return null
  const key = CRUISE_AREA_KEY_BY_VALUE[cruiseArea]
  if (!key) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[ProductCardCruiseAreaLabel] No translation key for "${cruiseArea}"`)
    }
    return <>{cruiseArea}</>
  }
  return <>{t(key)}</>
}
