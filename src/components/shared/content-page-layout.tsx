import type { ReactNode } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import type { BreadcrumbEntry } from "@/components/layout/breadcrumbs"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { cn } from "@/lib/utils"

export interface ContentPageLayoutProps {
  title: string
  description?: string
  breadcrumbs: BreadcrumbEntry[]
  locale: string
  children: ReactNode
  className?: string
}

export function ContentPageLayout({
  title,
  description,
  breadcrumbs,
  locale,
  children,
  className,
}: ContentPageLayoutProps) {
  return (
    <main className={cn("py-6 sm:py-9", className)}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={breadcrumbs} locale={locale} />

        <FadeIn direction="up" className="max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            {title}
          </h1>
          {description && (
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground sm:mt-6">
              {description}
            </p>
          )}
        </FadeIn>

        {children}
      </div>
    </main>
  )
}
