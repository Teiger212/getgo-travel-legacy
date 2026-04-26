"use client"

import { Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface GuestCounterFieldProps {
  id?: string
  value: number | undefined
  onChange: (next: number) => void
  min?: number
  max?: number
  hasError?: boolean
  /** Stand-in label when value is undefined; defaults to `min`. */
  defaultValue?: number
  decreaseAriaLabel?: string
  increaseAriaLabel?: string
}

/**
 * Stepper-style guest counter — same UI pattern as the cruise/tour
 * inquiry sidebars. `−` button on the left, count in the middle, `+`
 * button on the right. Disables itself at the min/max bounds.
 */
export function GuestCounterField({
  id,
  value,
  onChange,
  min = 1,
  max = 50,
  hasError,
  defaultValue,
  decreaseAriaLabel = "Decrease",
  increaseAriaLabel = "Increase",
}: GuestCounterFieldProps) {
  const current = value ?? defaultValue ?? min

  return (
    <div
      id={id}
      className={cn(
        "flex h-10 items-center justify-between rounded-md border border-input bg-white px-2",
        hasError && "border-destructive",
      )}
      role="group"
      aria-invalid={hasError ? "true" : undefined}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8"
        onClick={() => onChange(Math.max(min, current - 1))}
        disabled={current <= min}
        aria-label={decreaseAriaLabel}
      >
        <Minus className="size-3.5" />
      </Button>
      <span
        className="min-w-8 text-center text-sm font-semibold"
        aria-live="polite"
        aria-atomic="true"
      >
        {current}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8"
        onClick={() => onChange(Math.min(max, current + 1))}
        disabled={current >= max}
        aria-label={increaseAriaLabel}
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  )
}
