import { SearchX } from "lucide-react"
import { ClearFiltersButton } from "./clear-filters-button"

interface EmptyStateProps {
  heading: string
  body: string
  clearLabel: string
  /** When true, renders a ClearFiltersButton that resets the URL query string. */
  showClear?: boolean
}

export function EmptyState({ heading, body, clearLabel, showClear = true }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <SearchX className="size-12 text-muted-foreground" />
      <h3 className="text-lg font-semibold">{heading}</h3>
      <p className="text-sm text-muted-foreground text-center max-w-sm">{body}</p>
      {showClear && <ClearFiltersButton label={clearLabel} />}
    </div>
  )
}
