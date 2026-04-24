"use client"

import { useTranslations } from "next-intl"

interface ProductCardCruiseAreaLabelProps {
  cruiseArea: string | null | undefined
}

// Sanity stores `cruise.cruiseArea` as one of 4 canonical English strings;
// translate via the `cruises.locationXxx` keys so cards render in-locale.
const CRUISE_AREA_KEY_BY_VALUE: Record<string, string> = {
  "Ha Long Bay": "locationHalong",
  "Lan Ha Bay": "locationLanha",
  "Bai Tu Long Bay": "locationBaitulong",
  "Mekong Delta": "locationMekong",
}

// Falls back to the raw value on unknown areas so a newly added enum entry
// still renders something; the dev-only console.warn flags the missing key.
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
