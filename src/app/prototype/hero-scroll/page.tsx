import { HeroScrollDriven } from "@/components/hero/hero-scroll-driven"

/**
 * Prototype page for the scroll-driven hero variant.
 * Visit /prototype/hero-scroll to see it in action.
 * Scroll down to advance the motorbike along the route.
 */
export default function HeroScrollPrototypePage() {
  return (
    <div className="bg-white">
      {/* Header bar */}
      <div className="fixed top-0 right-0 left-0 z-50 border-b border-stone-200 bg-white/90 px-6 py-2 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-sm font-semibold text-stone-600">
              Phase 7 Prototype — Scroll-Driven Hero
            </h1>
            <p className="text-xs text-stone-400">
              Scroll down to advance the motorbike. Map stays pinned.
            </p>
          </div>
          <a href="/prototype/hero" className="text-xs text-teal-700 underline">
            ← Auto-play variants
          </a>
        </div>
      </div>

      {/* Spacer for fixed header */}
      <div className="h-12" />

      {/* Scroll-driven hero */}
      <HeroScrollDriven />

      {/* Content that follows after the scroll-driven section */}
      <div className="mx-auto max-w-4xl space-y-16 px-6 py-24">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-stone-800">Continue browsing</h2>
          <p className="mt-2 text-stone-500">
            The hero scroll section is complete. Below would be the rest of the homepage content —
            featured tours, testimonials, etc.
          </p>
        </div>

        {/* Placeholder content blocks */}
        {["Featured Tours", "Why GetGo", "Testimonials", "Latest Blog Posts"].map((section) => (
          <div
            key={section}
            className="rounded-xl border-2 border-dashed border-stone-200 p-12 text-center"
          >
            <p className="text-lg font-medium text-stone-400">{section}</p>
            <p className="text-sm text-stone-300">Placeholder section</p>
          </div>
        ))}
      </div>
    </div>
  )
}
