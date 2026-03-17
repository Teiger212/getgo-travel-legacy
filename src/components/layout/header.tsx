"use client"

import { useCallback, useEffect, useState } from "react"
import { usePathname as useNextPathname } from "next/navigation"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { Menu } from "lucide-react"
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuLink,
} from "@/components/ui/navigation-menu"
import { Button } from "@/components/ui/button"
import { MobileNav } from "@/components/layout/mobile-nav"
import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { cn } from "@/lib/utils"

// Pages with dark full-bleed heroes get transparent header
const TRANSPARENT_PATHS = ["/", "/en", "/vi", "/zh", "/ko", "/ja"]

export function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const t = useTranslations("nav")
  const pathname = useNextPathname()

  // Auto-detect: homepage gets transparent header, all others solid
  const variant = TRANSPARENT_PATHS.includes(pathname) ? "transparent" : "solid"
  const isTransparent = variant === "transparent" && !scrolled

  const navLinks = [
    { href: "/", label: t("home") },
    { href: "/cruises", label: t("cruises") },
    { href: "/tours", label: t("tours") },
    { href: "/explore", label: t("explore") },
    { href: "/about", label: t("about") },
    { href: "/blog", label: t("blog") },
    { href: "/contact", label: t("contact") },
  ]

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 10)
    }

    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const handleMobileNavChange = useCallback((open: boolean) => {
    setMobileNavOpen(open)
  }, [])

  return (
    <header
      className={cn(
        "fixed top-0 right-0 left-0 z-50 transition-[background-color,box-shadow] duration-300",
        scrolled
          ? "bg-white/95 shadow-sm backdrop-blur-sm"
          : variant === "transparent"
            ? "bg-transparent"
            : "bg-white"
      )}
      role="banner"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className={cn(
            "text-xl font-bold tracking-tight transition-colors",
            isTransparent ? "text-white" : "text-emerald-bay"
          )}
        >
          GetGo Travel
        </Link>

        {/* Desktop navigation */}
        <NavigationMenu
          className="hidden md:flex"
          viewport={false}
        >
          <NavigationMenuList>
            {navLinks.map((link) => {
              // Check if this nav link is active
              // Strip locale prefix to get the base path
              const basePath = pathname.replace(/^\/(en|vi|zh|ko|ja)(\/|$)/, "/")
              const isActive = link.href === "/"
                ? basePath === "/"
                : basePath.startsWith(link.href)

              return (
                <NavigationMenuItem key={link.href}>
                  <NavigationMenuLink asChild>
                    <Link
                      href={link.href}
                      className={cn(
                        "inline-flex h-9 items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        isActive
                          ? "bg-golden-hour/15 text-golden-hour"
                          : isTransparent
                            ? "text-white/90 hover:text-white hover:bg-white/10"
                            : "text-foreground hover:bg-secondary hover:text-emerald-bay"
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

        {/* Right side actions */}
        <div className="flex items-center gap-2">
          {/* Language switcher */}
          <LanguageSwitcher isTransparent={isTransparent} />

          {/* Book Now CTA (desktop) */}
          <Button
            asChild
            size="sm"
            className="hidden bg-golden-hour text-white hover:bg-golden-hour/90 md:inline-flex"
          >
            <Link href="/book">{t("bookNow")}</Link>
          </Button>

          {/* Mobile hamburger */}
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "md:hidden",
              isTransparent
                ? "text-white hover:bg-white/10"
                : "text-foreground hover:bg-secondary"
            )}
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </Button>
        </div>
      </div>

      {/* Mobile navigation sheet */}
      <MobileNav open={mobileNavOpen} onOpenChange={handleMobileNavChange} />
    </header>
  )
}
