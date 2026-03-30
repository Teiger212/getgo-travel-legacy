"use client"

import { Globe } from "lucide-react"
import { useLocale } from "next-intl"
import { useState } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { usePathname, useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

const languages = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "vi", label: "Tiếng Việt", flag: "🇻🇳" },
  { code: "zh", label: "中文", flag: "🇨🇳" },
  { code: "ko", label: "한국어", flag: "🇰🇷" },
  { code: "ja", label: "日本語", flag: "🇯🇵" },
] as const

export function LanguageSwitcher() {
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  const currentLanguage = languages.find((l) => l.code === locale) || languages[0]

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
          <span className="hidden text-xl leading-none sm:inline">{currentLanguage.flag}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-44 p-1">
        {languages.map((lang) => (
          <button
            type="button"
            key={lang.code}
            onClick={() => onSelectLocale(lang.code)}
            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-2.5 py-2.5 text-sm transition-colors hover:bg-secondary ${
              locale === lang.code ? "bg-secondary font-medium" : ""
            }`}
          >
            <span className="text-xl leading-none">{lang.flag}</span>
            {lang.label}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}
