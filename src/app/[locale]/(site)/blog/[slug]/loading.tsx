import { Skeleton } from "@/components/ui/skeleton"

export default function BlogPostLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      {/* Title skeleton */}
      <Skeleton className="h-10 w-3/4 rounded-lg" />
      <Skeleton className="mt-4 h-6 w-1/3 rounded-lg" />

      {/* Featured image skeleton */}
      <Skeleton className="mt-8 aspect-video rounded-xl" />

      {/* Body skeleton */}
      <div className="mt-8 space-y-4">
        <Skeleton className="h-4" />
        <Skeleton className="h-4" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  )
}
