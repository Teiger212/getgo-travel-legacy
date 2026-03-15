export default function CruiseDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Gallery skeleton */}
      <div className="aspect-[16/9] animate-pulse rounded-xl bg-neutral-200" />

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Main content skeleton */}
        <div className="lg:col-span-2 space-y-6">
          <div className="h-10 w-3/4 animate-pulse rounded-lg bg-neutral-200" />
          <div className="h-6 w-1/2 animate-pulse rounded-lg bg-neutral-200" />
          <div className="space-y-3">
            <div className="h-4 animate-pulse rounded bg-neutral-200" />
            <div className="h-4 animate-pulse rounded bg-neutral-200" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-neutral-200" />
          </div>
        </div>

        {/* Sidebar skeleton */}
        <div className="space-y-4">
          <div className="h-48 animate-pulse rounded-xl bg-neutral-200" />
        </div>
      </div>
    </div>
  )
}
