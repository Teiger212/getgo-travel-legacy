"use client"

import { Globe } from "lucide-react"
import { useLocale } from "next-intl"
import { useState } from "react"
import { flagIcons } from "@/components/layout/flag-icons"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { usePathname, useRouter } from "@/i18n/navigation"

const languages = [
  { code: "en", label: "English" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "zh", label: "中文" },
  { code: "ko", label: "한국어" },
  { code: "ja", label: "日本語" },
] as const

export function LanguageSwitcher() {
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  const currentLanguage = languages.find((l) => l.code === locale) || languages[0]
  const FlagComponent = flagIcons[currentLanguage.code]

  function onSelectLocale(nextLocale: string) {
    router.replace(pathname, { locale: nextLocale })
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium text-foreground"
        >
          <Globe className="size-4" />
          {FlagComponent && (
            <FlagComponent className="hidden h-4 w-6 shrink-0 overflow-hidden rounded-[2px] sm:inline-block" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-44 p-1">
        {languages.map((lang) => {
          const Flag = flagIcons[lang.code]
          return (
            <button
              type="button"
              key={lang.code}
              onClick={() => onSelectLocale(lang.code)}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-2.5 py-2.5 text-sm transition-colors hover:bg-secondary ${
                locale === lang.code ? "bg-secondary font-medium" : ""
              }`}
            >
              {Flag && <Flag className="h-4 w-6 shrink-0 overflow-hidden rounded-[2px]" />}
              {lang.label}
            </button>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}
