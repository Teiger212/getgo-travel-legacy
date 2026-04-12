"use client"

import { Button } from "@/components/ui/button"
import { usePathname, useRouter } from "@/i18n/navigation"

export function ClearFiltersButton({ label }: { label: string }) {
  const router = useRouter()
  const pathname = usePathname()
  return (
    <Button variant="outline" onClick={() => router.replace(pathname, { scroll: false })}>
      {label}
    </Button>
  )
}
