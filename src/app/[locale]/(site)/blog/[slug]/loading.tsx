export default function BlogPostLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      {/* Title skeleton */}
      <div className="h-10 w-3/4 animate-pulse rounded-lg bg-neutral-200" />
      <div className="mt-4 h-6 w-1/3 animate-pulse rounded-lg bg-neutral-200" />

      {/* Featured image skeleton */}
      <div className="mt-8 aspect-[16/9] animate-pulse rounded-xl bg-neutral-200" />

      {/* Body skeleton */}
      <div className="mt-8 space-y-4">
        <div className="h-4 animate-pulse rounded bg-neutral-200" />
        <div className="h-4 animate-pulse rounded bg-neutral-200" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-neutral-200" />
        <div className="h-4 animate-pulse rounded bg-neutral-200" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-neutral-200" />
      </div>
    </div>
  )
}
