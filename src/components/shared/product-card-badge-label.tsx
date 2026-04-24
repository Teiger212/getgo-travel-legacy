"use client"

import { useTranslations } from "next-intl"

type BadgeValue =
  | "bestSeller"
  | "topRated"
  | "newArrival"
  | "limitedTime"
  | "familyOwned"
  | "smallGroup"
  | "authenticExperience"
  | "ecoFriendly"

interface ProductCardBadgeLabelProps {
  badge: string | null | undefined
}

const KNOWN_BADGES: readonly BadgeValue[] = [
  "bestSeller",
  "topRated",
  "newArrival",
  "limitedTime",
  "familyOwned",
  "smallGroup",
  "authenticExperience",
  "ecoFriendly",
]

function isKnownBadge(value: string): value is BadgeValue {
  return (KNOWN_BADGES as readonly string[]).includes(value)
}

// Legacy Sanity data may still carry free-form strings instead of enum IDs
// (see BADGE_OPTIONS in src/sanity/schemas/fields/badge.ts); render raw on a
// miss so the card isn't blank, with a dev warning to flag bad data.
export function ProductCardBadgeLabel({ badge }: ProductCardBadgeLabelProps) {
  const t = useTranslations("badge")
  if (!badge) return null
  if (!isKnownBadge(badge)) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[ProductCardBadgeLabel] Unknown badge value "${badge}"`)
    }
    return <>{badge}</>
  }
  return <>{t(badge)}</>
}
