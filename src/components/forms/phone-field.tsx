"use client"

import { ChevronsUpDownIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { COUNTRIES, type Country, DEFAULT_COUNTRY_ISO, findCountryByIso } from "@/lib/countries"
import { cn } from "@/lib/utils"

interface PhoneFieldProps {
  id: string
  /** Composed E.164 value, e.g. "+84528983439". Empty string when blank. */
  value: string | undefined
  onChange: (next: string) => void
  onBlur?: () => void
  hasError?: boolean
}

function splitE164(value: string | undefined): { country: Country; local: string } {
  const fallback = findCountryByIso(DEFAULT_COUNTRY_ISO) ?? COUNTRIES[0]
  if (!value || !value.startsWith("+")) return { country: fallback, local: "" }
  const digitsOnly = value.replace(/[\s\-()]/g, "").replace(/^\+/, "")
  // Try longest-prefix match against known dial codes (3-digit, then 2, then 1).
  for (const len of [3, 2, 1]) {
    const head = digitsOnly.slice(0, len)
    const country = COUNTRIES.find((c) => c.dial === head)
    if (country) {
      return { country, local: digitsOnly.slice(len) }
    }
  }
  return { country: fallback, local: digitsOnly }
}

export function PhoneField({ id, value, onChange, onBlur, hasError }: PhoneFieldProps) {
  const initial = splitE164(value)
  const [countryIso, setCountryIso] = useState(initial.country.iso)
  const [local, setLocal] = useState(initial.local)
  const [open, setOpen] = useState(false)
  // Tracks the last value we emitted so a parent-driven re-render of the
  // same value doesn't trigger a re-sync that wipes the country selection
  // when local digits are empty.
  const lastEmitted = useRef<string | undefined>(value)

  // Re-seed only on external resets (e.g. form.reset() after submit), not
  // when the parent state is just echoing what we just emitted.
  useEffect(() => {
    if (value === lastEmitted.current) return
    const split = splitE164(value)
    setCountryIso(split.country.iso)
    setLocal(split.local)
    lastEmitted.current = value
  }, [value])

  const country = findCountryByIso(countryIso) ?? COUNTRIES[0]

  function emit(nextIso: string, nextLocal: string) {
    const c = findCountryByIso(nextIso) ?? COUNTRIES[0]
    const digits = nextLocal.replace(/\D/g, "").replace(/^0+/, "")
    const composed = digits ? `+${c.dial}${digits}` : ""
    lastEmitted.current = composed
    onChange(composed)
  }

  return (
    <div className="flex gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Country"
            aria-expanded={open}
            aria-haspopup="listbox"
            onBlur={onBlur}
            className={cn(
              "flex h-10 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-bay",
              hasError && "border-destructive",
            )}
          >
            <span className="text-base leading-none">{country.flag}</span>
            <span className="font-mono text-xs text-neutral-700">+{country.dial}</span>
            <ChevronsUpDownIcon className="size-3.5 text-neutral-400" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[280px] p-0">
          <Command
            filter={(itemValue, search) => {
              // itemValue is the country's ISO; build a richer haystack.
              const c = COUNTRIES.find((x) => x.iso === itemValue.toUpperCase())
              if (!c) return 0
              const haystack = `${c.iso} ${c.name} +${c.dial}`.toLowerCase()
              return haystack.includes(search.toLowerCase()) ? 1 : 0
            }}
          >
            <CommandInput placeholder="Search country or code..." />
            <CommandList>
              <CommandEmpty>No country found.</CommandEmpty>
              <CommandGroup>
                {COUNTRIES.map((c) => (
                  <CommandItem
                    key={c.iso}
                    value={c.iso}
                    onSelect={() => {
                      setCountryIso(c.iso)
                      emit(c.iso, local)
                      setOpen(false)
                    }}
                  >
                    <span className="text-base">{c.flag}</span>
                    <span className="flex-1">{c.name}</span>
                    <span className="font-mono text-xs text-neutral-500">+{c.dial}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <Input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder={country.iso === "VN" ? "9xx xxx xxx" : "local number"}
        value={local}
        onChange={(e) => {
          setLocal(e.target.value)
          emit(countryIso, e.target.value)
        }}
        onBlur={onBlur}
        aria-invalid={hasError ? "true" : undefined}
        className="flex-1"
      />
    </div>
  )
}
