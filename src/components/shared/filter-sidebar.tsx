"use client"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"

export interface FilterOption {
  value: string
  label: string
}

export interface FilterSection {
  id: string
  label: string
  options: FilterOption[]
  activeValues: string[]
  onChange: (value: string, checked: boolean) => void
}

interface FilterSidebarProps {
  sections: FilterSection[]
  resultsCount: number
  resultsLabel: string
  clearAllLabel: string
  onClearAll: () => void
  hasActiveFilters: boolean
}

export function FilterSidebar({
  sections,
  resultsCount,
  resultsLabel,
  clearAllLabel,
  onClearAll,
  hasActiveFilters,
}: FilterSidebarProps) {
  return (
    <div className="flex flex-col gap-1">
      {hasActiveFilters && (
        <div className="pb-2">
          <button
            type="button"
            onClick={onClearAll}
            className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
          >
            {clearAllLabel}
          </button>
        </div>
      )}

      <Accordion type="multiple" defaultValue={sections.map((s) => s.id)}>
        {sections.map((section) => (
          <AccordionItem key={section.id} value={section.id}>
            <AccordionTrigger className="py-4 text-sm font-semibold hover:no-underline">
              <span className="flex items-center gap-2">
                {section.label}
                {section.activeValues.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {section.activeValues.length}
                  </Badge>
                )}
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="space-y-3">
                {section.options.map((option) => (
                  <div key={option.value} className="flex items-center gap-2">
                    <Checkbox
                      id={`${section.id}-${option.value}`}
                      checked={section.activeValues.includes(option.value)}
                      onCheckedChange={(checked) => section.onChange(option.value, !!checked)}
                    />
                    <label
                      htmlFor={`${section.id}-${option.value}`}
                      className="text-sm cursor-pointer leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      {option.label}
                    </label>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <p className="pt-2 text-sm text-muted-foreground">
        {resultsLabel.replace("{count}", String(resultsCount))}
      </p>
    </div>
  )
}
