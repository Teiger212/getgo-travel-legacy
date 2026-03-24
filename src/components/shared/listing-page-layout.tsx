import type { ReactNode } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import type { BreadcrumbEntry } from "@/components/layout/breadcrumbs"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { cn } from "@/lib/utils"

export interface ListingPageLayoutProps {
  title: string
  description: string
  breadcrumbs: BreadcrumbEntry[]
  locale: string
  children: ReactNode
  className?: string
  headerClassName?: string
}

export function ListingPageLayout({
  title,
  description,
  breadcrumbs,
  locale,
  children,
  className,
  headerClassName,
}: ListingPageLayoutProps) {
  return (
    <main className={cn("py-16 sm:py-20", className)}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={breadcrumbs} locale={locale} />

        {headerClassName ? (
          <div className={cn(headerClassName)}>
            <FadeIn direction="up" className="max-w-3xl">
              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                {title}
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-muted-foreground sm:mt-6">
                {description}
              </p>
            </FadeIn>
          </div>
        ) : (
          <FadeIn direction="up" className="max-w-3xl">
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              {title}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground sm:mt-6">
              {description}
            </p>
          </FadeIn>
        )}

        {children}
      </div>
    </main>
  )
}
