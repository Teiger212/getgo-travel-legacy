"use client"

import { useTranslations } from "next-intl"

interface ProductCardLocationLabelProps {
  regionId: string | null | undefined
}

// Pairs with ProductCardData's raw `regionId` field: mappers stay pure (no
// translator parameter) and translation happens here at the render site.
export function ProductCardLocationLabel({ regionId }: ProductCardLocationLabelProps) {
  const t = useTranslations("explore")
  if (!regionId) return null
  return <>{t(`region_${regionId}`)}</>
}
