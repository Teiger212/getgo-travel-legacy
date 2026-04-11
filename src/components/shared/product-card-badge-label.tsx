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

/**
 * Renders a localized editorial badge label from a canonical enum ID.
 *
 * Badge IDs are the ones declared in `src/sanity/schemas/fields/badge.ts` as
 * `BADGE_OPTIONS`. Display strings come from the `badge.*` namespace in
 * `messages/{locale}.json`. If a badge ID appears that isn't in the enum
 * (e.g. legacy free-form string data from before the enum conversion), it's
 * logged in dev mode and rendered as the raw value so the card isn't blank.
 */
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
