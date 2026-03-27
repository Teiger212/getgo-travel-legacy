import { Check, X } from "lucide-react"

interface InclusionsExclusionsProps {
  includes?: string[] | null
  excludes?: string[] | null
  includesLabel: string
  excludesLabel: string
}

export function InclusionsExclusions({
  includes,
  excludes,
  includesLabel,
  excludesLabel,
}: InclusionsExclusionsProps) {
  if ((!includes || includes.length === 0) && (!excludes || excludes.length === 0)) {
    return null
  }

  return (
    <div className="grid gap-8 sm:grid-cols-2">
      {includes && includes.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-foreground">{includesLabel}</h3>
          <ul className="mt-3 space-y-2">
            {includes.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
      {excludes && excludes.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-foreground">{excludesLabel}</h3>
          <ul className="mt-3 space-y-2">
            {excludes.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <X className="mt-0.5 size-4 shrink-0 text-red-500" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
