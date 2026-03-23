"use client"

import { SearchX } from "lucide-react"
import { Button } from "@/components/ui/button"

interface EmptyStateProps {
  heading: string
  body: string
  clearLabel: string
  onClearFilters?: () => void
}

export function EmptyState({ heading, body, clearLabel, onClearFilters }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <SearchX className="size-12 text-muted-foreground" />
      <h3 className="text-lg font-semibold">{heading}</h3>
      <p className="text-sm text-muted-foreground text-center max-w-sm">{body}</p>
      {onClearFilters && (
        <Button variant="outline" onClick={onClearFilters}>
          {clearLabel}
        </Button>
      )}
    </div>
  )
}
