import { Skeleton } from "@/components/ui/skeleton"

export default function TourDetailLoading() {
  return (
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Skeleton className="mb-4 h-4 w-48" />
        <Skeleton className="h-[400px] w-full rounded-xl" />
        <div className="mt-8 space-y-4">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </main>
  )
}
