"use client"

import Image from "next/image"
import { useLocale, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { navLinks } from "@/data/navigation"
import { Link, usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackContactCtaClick } from "@/lib/analytics/events"
import { useBrandName } from "@/lib/brand-client"
import { cn } from "@/lib/utils"

interface MobileNavProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function MobileNav({ open, onOpenChange }: MobileNavProps) {
  const t = useTranslations("nav")
  const locale = useLocale()
  const pathname = usePathname()
  const basePath = pathname.replace(/^\/(en|vi|zh|ko|ja)(\/|$)/, "/")
  const brandName = useBrandName()

  const links = navLinks.map((link) => ({ href: link.href, label: t(link.labelKey) }))

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="flex flex-col gap-0 !duration-200 data-[state=open]:ease-out data-[state=closed]:ease-in [&]:!transition-none motion-reduce:!duration-0"
      >
        <SheetHeader>
          <SheetTitle>
            <Link
              href="/"
              onClick={() => onOpenChange(false)}
              aria-label={`${brandName} — home`}
              className="flex items-center"
            >
              <Image
                src="/images/logo-placeholder.png"
                alt={brandName}
                width={140}
                height={36}
                className="h-9 w-auto object-contain"
              />
            </Link>
          </SheetTitle>
        </SheetHeader>

        <nav className="flex flex-1 flex-col gap-1 px-4" aria-label="Mobile navigation">
          {links.map((link) => {
            const isActive = link.href === "/" ? basePath === "/" : basePath.startsWith(link.href)

            return (
              <SheetClose asChild key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    "rounded-md px-3 py-3 text-base font-medium transition-colors",
                    isActive
                      ? "bg-golden-hour/15 text-golden-hour"
                      : "text-foreground hover:bg-secondary hover:text-emerald-bay",
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  {link.label}
                </Link>
              </SheetClose>
            )
          })}
        </nav>

        <SheetFooter>
          <SheetClose asChild>
            <Button
              asChild
              size="lg"
              className="w-full bg-golden-hour text-white hover:bg-golden-hour/90"
            >
              <Link
                href="/contact"
                onClick={() =>
                  trackContactCtaClick({
                    attribution: readAttributionState(),
                    destinationPath: "/contact",
                    locale,
                    pagePath: pathname,
                    surface: "mobile_nav_contact",
                  })
                }
              >
                {t("contact")}
              </Link>
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
