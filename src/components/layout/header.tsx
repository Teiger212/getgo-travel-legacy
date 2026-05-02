"use client"

import { Menu } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useState } from "react"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { MobileNav } from "@/components/layout/mobile-nav"
import { ShortlistBadge } from "@/components/shortlist/shortlist-badge"
import { Button } from "@/components/ui/button"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"
import { navLinks } from "@/data/navigation"
import { Link, usePathname } from "@/i18n/navigation"
import { useBrandName } from "@/lib/brand-client"
import { cn } from "@/lib/utils"

export function Header() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const t = useTranslations("nav")
  const pathname = usePathname()
  const brandName = useBrandName()

  const links = navLinks.map((link) => ({ href: link.href, label: t(link.labelKey) }))

  const handleMobileNavChange = useCallback((open: boolean) => {
    setMobileNavOpen(open)
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <header
      className={cn(
        "fixed top-0 right-0 left-0 z-50 h-16 transition-[background-color,box-shadow] duration-300 ease-out",
        scrolled ? "bg-background/90 shadow-md backdrop-blur-md" : "bg-background shadow-sm",
      )}
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label={`${brandName} — home`}
          className="group flex items-center gap-2.5 transition-[gap] duration-200 ease-out hover:gap-2"
        >
          <Image
            src="/images/logo.svg"
            alt=""
            width={56}
            height={56}
            priority
            className="h-14 w-auto object-contain"
          />
          <span className="font-serif text-lg font-bold tracking-wide text-emerald-bay transition-colors duration-200 ease-out group-hover:text-midnight-karst sm:text-xl">
            {brandName}
          </span>
        </Link>

        <NavigationMenu className="hidden md:flex" viewport={false}>
          <NavigationMenuList className="gap-1">
            {links.map((link) => {
              const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href)

              return (
                <NavigationMenuItem key={link.href}>
                  <NavigationMenuLink asChild>
                    <Link
                      href={link.href}
                      className={cn(
                        "inline-flex h-9 items-center justify-center rounded-md px-3 py-2 text-sm font-medium duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        isActive
                          ? "bg-emerald-bay text-white transition-colors hover:bg-emerald-bay/90"
                          : "text-foreground transition-[color,background-color,transform] hover:-translate-y-px hover:bg-secondary hover:text-emerald-bay motion-reduce:hover:translate-y-0",
                      )}
                      aria-current={isActive ? "page" : undefined}
                    >
                      {link.label}
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              )
            })}
          </NavigationMenuList>
        </NavigationMenu>

        <div className="flex items-center gap-2">
          <ShortlistBadge />
          <LanguageSwitcher />

          <ContactCtaButton
            href="/contact"
            label={t("contact")}
            surface="header_contact"
            buttonProps={{
              className: "hidden h-9 md:inline-flex",
              size: "sm",
              variant: "golden-hour",
            }}
          />

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden size-11 text-foreground hover:bg-secondary"
            onClick={() => setMobileNavOpen(true)}
            aria-label={t("openMenu")}
          >
            <Menu className="size-5" />
          </Button>
        </div>

        <MobileNav open={mobileNavOpen} onOpenChange={handleMobileNavChange} />
      </div>
    </header>
  )
}
