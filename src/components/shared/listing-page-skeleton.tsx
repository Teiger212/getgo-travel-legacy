import { Skeleton } from "@/components/ui/skeleton"

/**
 * Shared loading skeleton for product listing pages (cruises, tours).
 * Both pages use the same two-column filter+grid layout.
 */
export function ListingPageSkeleton() {
  return (
    <main className="py-6 sm:py-9">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <Skeleton className="mb-6 h-4 w-40" />

        {/* Page header */}
        <Skeleton className="h-10 w-72" />
        <Skeleton className="mt-4 h-5 w-full max-w-xl" />
        <Skeleton className="mt-2 h-5 w-2/3 max-w-md" />

        {/* Two-column layout — mirrors lg:grid-cols-[260px_1fr] */}
        <div className="mt-8 lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
          {/* Desktop sidebar */}
          <aside className="hidden space-y-6 lg:block">
            <Skeleton className="h-9 w-full rounded-md" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-2.5">
                <Skeleton className="h-5 w-28" />
                {[1, 2, 3].map((j) => (
                  <div key={j} className="flex items-center gap-2 pl-1">
                    <Skeleton className="h-4 w-4 rounded-sm" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                ))}
              </div>
            ))}
          </aside>

          {/* Main content */}
          <div className="space-y-6">
            {/* Mobile filter bar */}
            <div className="flex gap-2 lg:hidden">
              <Skeleton className="h-9 flex-1 rounded-md" />
              <Skeleton className="h-9 w-28 rounded-md" />
            </div>

            {/* Featured hero card */}
            <Skeleton className="h-52 w-full rounded-xl" />

            {/* Product grid */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
