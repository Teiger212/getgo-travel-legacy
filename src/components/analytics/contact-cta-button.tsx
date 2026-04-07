"use client"

import { useLocale } from "next-intl"
import type { ComponentProps } from "react"
import { Button } from "@/components/ui/button"
import { Link, usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackContactCtaClick } from "@/lib/analytics/events"

interface ContactCtaButtonProps {
  href: string
  label: string
  surface: string
  product?: string
  inquiryType?: string
  cabin?: string
  guests?: string
  checkin?: string
  buttonProps?: Omit<ComponentProps<typeof Button>, "asChild" | "children">
}

export function ContactCtaButton({
  buttonProps,
  cabin,
  checkin,
  guests,
  href,
  inquiryType,
  label,
  product,
  surface,
}: ContactCtaButtonProps) {
  const locale = useLocale()
  const pathname = usePathname()

  return (
    <Button {...buttonProps} asChild>
      <Link
        href={href}
        onClick={() =>
          trackContactCtaClick({
            attribution: readAttributionState(),
            cabin,
            checkin,
            destinationPath: href,
            guests,
            inquiryType,
            locale,
            pagePath: pathname,
            product,
            surface,
          })
        }
      >
        {label}
      </Link>
    </Button>
  )
}
