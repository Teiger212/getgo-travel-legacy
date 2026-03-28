import { HeroRouteAnimation } from "@/components/hero/hero-route-animation"

/**
 * Prototype page for the hero route animation.
 * Visit /prototype/hero to see it in action.
 * This page is temporary and will be removed before production.
 */
export default function HeroPrototypePage() {
  return (
    <div className="min-h-screen bg-[#f5f0e8]">
      {/* Header */}
      <div className="border-b border-stone-200 bg-white/80 px-6 py-3 backdrop-blur">
        <h1 className="text-sm font-semibold text-stone-600">
          Phase 7 Prototype — Hero Route Animation
        </h1>
        <p className="text-xs text-stone-400">
          Placeholder graphics. Watercolor artwork will replace the SVG provinces.
        </p>
      </div>

      {/* Variant A: Map left, text right — NO search bar */}
      <section className="border-b-2 border-stone-300">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <h2 className="text-xs font-bold tracking-wider text-stone-400 uppercase">
            Variant A — Map Left + Text Right (no search)
          </h2>
        </div>
        <div className="mx-auto flex max-w-7xl items-center gap-8 px-6 pb-12">
          <div className="w-[40%] shrink-0">
            <HeroRouteAnimation className="aspect-[380/780] w-full" />
          </div>
          <div className="flex flex-col gap-6">
            <h2 className="font-display text-5xl leading-tight font-bold text-stone-800">
              Explore Vietnam
            </h2>
            <p className="text-lg text-stone-500">
              Cruises, tours, and curated travel experiences across Vietnam.
            </p>
            <button
              type="button"
              className="w-fit rounded-lg bg-teal-700 px-8 py-3 font-semibold text-white transition-colors hover:bg-teal-800"
            >
              Browse Tours
            </button>
          </div>
        </div>
      </section>

      {/* Variant A1: Map left, text + search bar right */}
      <section className="border-b-2 border-stone-300">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <h2 className="text-xs font-bold tracking-wider text-stone-400 uppercase">
            Variant A1 — Map Left + Text + Search Bar Right
          </h2>
        </div>
        <div className="mx-auto flex max-w-7xl items-center gap-8 px-6 pb-12">
          <div className="w-[40%] shrink-0">
            <HeroRouteAnimation className="aspect-[380/780] w-full" />
          </div>
          <div className="flex flex-col gap-5">
            <h2 className="font-display text-5xl leading-tight font-bold text-stone-800">
              Explore Vietnam
            </h2>
            <p className="text-lg text-stone-500">
              Cruises, tours, and curated travel experiences across Vietnam.
            </p>
            {/* Search bar */}
            <div className="relative mt-2">
              <div className="flex items-center rounded-full border border-stone-200 bg-white shadow-lg shadow-stone-200/50 transition-shadow focus-within:shadow-xl focus-within:border-teal-300">
                <svg
                  className="ml-5 h-5 w-5 shrink-0 text-stone-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" strokeLinecap="round" />
                </svg>
                <input
                  type="text"
                  placeholder="Where do you want to go?"
                  className="w-full bg-transparent py-4 pl-3 pr-4 text-base text-stone-700 placeholder:text-stone-400 focus:outline-none"
                />
                <button
                  type="button"
                  className="mr-2 shrink-0 rounded-full bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
                >
                  Search
                </button>
              </div>
              <p className="mt-2 pl-5 text-xs text-stone-400">
                Try &quot;family cruise with balcony&quot; or &quot;adventure tour in the
                north&quot;
              </p>
            </div>
            <button
              type="button"
              className="w-fit rounded-lg bg-teal-700 px-8 py-3 font-semibold text-white transition-colors hover:bg-teal-800"
            >
              Browse All Tours
            </button>
          </div>
        </div>
      </section>

      {/* Variant A2: Map left, text right, search bar full-width below */}
      <section className="border-b-2 border-stone-300">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <h2 className="text-xs font-bold tracking-wider text-stone-400 uppercase">
            Variant A2 — Map Left + Text Right + Search Below Hero
          </h2>
        </div>
        <div className="mx-auto flex max-w-7xl items-center gap-8 px-6 pb-8">
          <div className="w-[40%] shrink-0">
            <HeroRouteAnimation className="aspect-[380/780] w-full" />
          </div>
          <div className="flex flex-col gap-6">
            <h2 className="font-display text-5xl leading-tight font-bold text-stone-800">
              Explore Vietnam
            </h2>
            <p className="text-lg text-stone-500">
              Cruises, tours, and curated travel experiences across Vietnam.
            </p>
            <button
              type="button"
              className="w-fit rounded-lg bg-teal-700 px-8 py-3 font-semibold text-white transition-colors hover:bg-teal-800"
            >
              Browse Tours
            </button>
          </div>
        </div>
        {/* Search bar strip below hero */}
        <div className="pb-8">
          <div className="mx-auto max-w-3xl px-6">
            <div className="relative">
              <div className="flex items-center rounded-full bg-white/90 shadow-md transition-shadow focus-within:shadow-lg focus-within:bg-white">
                <svg
                  className="ml-5 h-5 w-5 shrink-0 text-stone-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" strokeLinecap="round" />
                </svg>
                <input
                  type="text"
                  placeholder="Where do you want to go? Try &quot;3 day cruise&quot; or &quot;hiking in Sapa&quot;"
                  className="w-full bg-transparent py-4 pl-3 pr-4 text-base text-stone-700 placeholder:text-stone-400 focus:outline-none"
                />
                <button
                  type="button"
                  className="mr-2 shrink-0 rounded-full bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
                >
                  Search
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Variant B: Full-bleed map with text overlay */}
      <section className="border-b-2 border-stone-300">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <h2 className="text-xs font-bold tracking-wider text-stone-400 uppercase">
            Variant B — Full-Bleed Map + Text Overlay
          </h2>
        </div>
        <div className="relative mx-auto max-w-5xl px-6 pb-12">
          <HeroRouteAnimation className="aspect-[380/780] w-full" showLabels={false} />
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-24">
            <div className="rounded-xl bg-white/80 px-10 py-6 text-center backdrop-blur-sm">
              <h2 className="text-4xl font-bold text-stone-800">Explore Vietnam</h2>
              <p className="mt-2 text-stone-500">Cruises, tours, and curated experiences</p>
              <button
                type="button"
                className="mt-4 rounded-lg bg-teal-700 px-8 py-3 font-semibold text-white transition-colors hover:bg-teal-800"
              >
                Browse Tours
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Variant C: Contained map centered, text above */}
      <section className="border-b-2 border-stone-300">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <h2 className="text-xs font-bold tracking-wider text-stone-400 uppercase">
            Variant C — Text Above + Centered Map
          </h2>
        </div>
        <div className="mx-auto max-w-3xl px-6 pb-12 text-center">
          <h2 className="text-5xl font-bold text-stone-800">Explore Vietnam</h2>
          <p className="mt-3 text-lg text-stone-500">
            Cruises, tours, and curated travel experiences across Vietnam.
          </p>
          <button
            type="button"
            className="mt-5 rounded-lg bg-teal-700 px-8 py-3 font-semibold text-white transition-colors hover:bg-teal-800"
          >
            Browse Tours
          </button>
          <div className="mt-8">
            <HeroRouteAnimation className="mx-auto aspect-[380/780] max-w-md" />
          </div>
        </div>
      </section>

      {/* Info */}
      <div className="mx-auto max-w-3xl px-6 py-12 text-sm text-stone-500">
        <h3 className="font-semibold text-stone-700">Notes</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Province outlines are placeholders — final version uses watercolor artwork</li>
          <li>Motorbike is a dot — final version uses a watercolor-style icon</li>
          <li>Route trail will have a fading brushstroke effect</li>
          <li>Landmark markers will be watercolor vignettes</li>
          <li>Scroll-driven variant (Variant D) needs a full-page prototype — coming next</li>
          <li>Animation: ~30s loop, variable speed, 10 stops</li>
        </ul>
      </div>
    </div>
  )
}
