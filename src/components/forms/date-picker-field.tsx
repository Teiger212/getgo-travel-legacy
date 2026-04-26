"use client"

import { format } from "date-fns"
import { CalendarIcon, XIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface DatePickerFieldProps {
  id: string
  /** ISO date string `yyyy-MM-dd`, or empty when no date selected. */
  value: string | undefined
  onChange: (next: string) => void
  onBlur?: () => void
  hasError?: boolean
  placeholder?: string
  /** When true, blocks past dates. Default: true (travel forms always look forward). */
  disablePast?: boolean
}

function parseISODate(value: string | undefined): Date | undefined {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

export function DatePickerField({
  id,
  value,
  onChange,
  onBlur,
  hasError,
  placeholder = "Pick a date",
  disablePast = true,
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false)
  const selected = parseISODate(value)

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return (
    <div className="flex gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            onBlur={onBlur}
            aria-invalid={hasError ? "true" : undefined}
            className={cn(
              "h-10 flex-1 justify-start text-left font-normal",
              !selected && "text-muted-foreground",
              hasError && "border-destructive",
            )}
          >
            <CalendarIcon className="mr-2 size-4" />
            {selected ? format(selected, "PPP") : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selected}
            onSelect={(date) => {
              onChange(date ? format(date, "yyyy-MM-dd") : "")
              setOpen(false)
            }}
            disabled={disablePast ? (date) => date < today : undefined}
          />
        </PopoverContent>
      </Popover>
      {selected && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onChange("")}
          aria-label="Clear date"
          className="h-10 shrink-0"
        >
          <XIcon className="size-4" />
        </Button>
      )}
    </div>
  )
}
