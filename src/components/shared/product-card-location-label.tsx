"use client"

import { useTranslations } from "next-intl"

interface ProductCardLocationLabelProps {
  regionId: string | null | undefined
}

/**
 * Renders a localized region label from a raw region ID (e.g. "halong" → "Ha Long Bay").
 *
 * Mappers return the raw region ID on ProductCardData instead of a pre-translated
 * label so they can stay pure (no `t` parameter) and callers from server actions
 * (tours/actions.ts) don't need to thread translations through. Translation happens
 * at the render site via this client subcomponent.
 */
export function ProductCardLocationLabel({ regionId }: ProductCardLocationLabelProps) {
  const t = useTranslations("explore")
  if (!regionId) return null
  return <>{t(`region_${regionId}`)}</>
}
