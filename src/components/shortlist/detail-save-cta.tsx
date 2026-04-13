"use client"

import { SaveButton } from "@/components/shortlist/save-button"

interface DetailSaveCtaProps {
  id: string
  slug: string
  productType: "cruise" | "tour"
  name: string
  className?: string
}

/**
 * Client wrapper so server detail pages can render a prominent detail-surface
 * save button without turning the whole page into a client component.
 */
export function DetailSaveCta({ id, slug, productType, name, className }: DetailSaveCtaProps) {
  return (
    <SaveButton product={{ id, slug, productType, name }} surface="detail" className={className} />
  )
}
