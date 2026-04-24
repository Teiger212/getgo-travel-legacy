"use client"

import { SaveButton } from "@/components/shortlist/save-button"

interface DetailSaveCtaProps {
  id: string
  slug: string
  productType: "cruise" | "tour"
  name: string
  className?: string
}

export function DetailSaveCta({ id, slug, productType, name, className }: DetailSaveCtaProps) {
  return (
    <SaveButton product={{ id, slug, productType, name }} surface="detail" className={className} />
  )
}
