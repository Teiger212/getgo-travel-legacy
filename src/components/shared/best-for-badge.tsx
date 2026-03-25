import { Badge } from "@/components/ui/badge"

interface BestForBadgeProps {
  label: string
}

export function BestForBadge({ label }: BestForBadgeProps) {
  return (
    <Badge
      variant="outline"
      className="border-jade-mist bg-jade-mist/20 text-emerald-bay hover:bg-jade-mist/20"
    >
      {label}
    </Badge>
  )
}
