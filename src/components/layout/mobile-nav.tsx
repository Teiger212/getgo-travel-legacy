"use client"

import { usePathname as useNextPathname } from "next/navigation"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"

interface MobileNavProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function MobileNav({ open, onOpenChange }: MobileNavProps) {
  const t = useTranslations("nav")
  const pathname = useNextPathname()
  const basePath = pathname.replace(/^\/(en|vi|zh|ko|ja)(\/|$)/, "/")

  const navLinks = [
    { href: "/", label: t("home") },
    { href: "/cruises", label: t("cruises") },
    { href: "/tours", label: t("tours") },
    { href: "/explore", label: t("explore") },
    { href: "/about", label: t("about") },
    { href: "/blog", label: t("blog") },
    { href: "/contact", label: t("contact") },
  ]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="flex flex-col">
        <SheetHeader>
          <SheetTitle>
            <Link
              href="/"
              onClick={() => onOpenChange(false)}
              className="text-xl font-bold tracking-tight text-emerald-bay"
            >
              GetGo Travel
            </Link>
          </SheetTitle>
        </SheetHeader>

        <nav
          className="flex flex-1 flex-col gap-1 px-4"
          aria-label="Mobile navigation"
        >
          {navLinks.map((link) => {
            const isActive = link.href === "/"
              ? basePath === "/"
              : basePath.startsWith(link.href)

            return (
              <SheetClose asChild key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    "rounded-md px-3 py-3 text-base font-medium transition-colors",
                    isActive
                      ? "bg-golden-hour/15 text-golden-hour"
                      : "text-foreground hover:bg-secondary hover:text-emerald-bay"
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
              <Link href="/book">{t("bookNow")}</Link>
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
