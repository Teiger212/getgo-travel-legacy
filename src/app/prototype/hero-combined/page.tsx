"use client"

import { useSearchParams } from "next/navigation"
import { HeroRouteAnimation } from "@/components/hero/hero-route-animation"

/**
 * Combined responsive hero prototype.
 * Desktop: map left + text/search right (A1 layout)
 * Mobile: map pinned background + content scrolls over it
 *
 * Visit /prototype/hero-combined           → labeled map
 * Visit /prototype/hero-combined?map=clean → clean map
 */
export default function HeroCombinedPage() {
  const searchParams = useSearchParams()
  const mapVariant = (searchParams.get("map") === "clean" ? "clean" : "labeled") as
    | "labeled"
    | "clean"
  const devMode = searchParams.get("dev") === "true"
  return (
    <div className="min-h-screen bg-[#f5f0e8]">
      {/* Proto header */}
      <div className="border-b border-stone-200 bg-white/80 px-4 py-2 backdrop-blur">
        <p className="text-xs font-semibold text-stone-500">
          Phase 7 — Combined Responsive Hero (Desktop: A1 | Mobile: pinned bg)
          {" · "}
          <a
            href="/prototype/hero-combined"
            className={`underline ${mapVariant === "labeled" ? "text-teal-700 font-bold" : ""}`}
          >
            Labeled
          </a>
          {" | "}
          <a
            href="/prototype/hero-combined?map=clean"
            className={`underline ${mapVariant === "clean" ? "text-teal-700 font-bold" : ""}`}
          >
            Clean
          </a>
        </p>
      </div>

      {/* ===== HERO SECTION ===== */}
      <section className="relative">
        {/* MOBILE: Map as pinned background — centered, fits viewport */}
        <div className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center md:hidden">
          <HeroRouteAnimation
            className="max-h-full max-w-full"
            showLabels={false}
            bgOpacity={0.5}
            mapVariant={mapVariant}
            devMode={devMode}
          />
        </div>

        {/* MOBILE: Scrollable content over pinned map */}
        <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 py-20 md:hidden">
          <h1 className="text-center text-4xl font-bold text-stone-800">Explore Vietnam</h1>
          <p className="mt-3 text-center text-base text-stone-500">
            Cruises, tours, and curated travel experiences across Vietnam.
          </p>

          {/* Search bar */}
          <div className="mt-8 w-full max-w-sm">
            <div className="flex items-center rounded-full bg-white/90 shadow-lg transition-shadow focus-within:bg-white focus-within:shadow-xl">
              <svg
                className="ml-4 h-5 w-5 shrink-0 text-stone-400"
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
                className="w-full bg-transparent py-3.5 pl-3 pr-3 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none"
              />
              <button
                type="button"
                className="mr-1.5 shrink-0 rounded-full bg-teal-700 px-5 py-2 text-sm font-semibold text-white"
              >
                Search
              </button>
            </div>
            <p className="mt-2 text-center text-xs text-stone-400">
              Try &quot;family cruise&quot; or &quot;hiking in Sapa&quot;
            </p>
          </div>

          <button
            type="button"
            className="mt-6 rounded-lg bg-teal-700 px-8 py-3 font-semibold text-white transition-colors hover:bg-teal-800"
          >
            Browse Tours
          </button>
        </div>

        {/* DESKTOP: Side-by-side layout — text aligned to map's mid-section */}
        <div className="relative mx-auto hidden max-w-7xl px-8 py-12 md:block">
          {/* Map */}
          <div className="w-[38%]">
            <HeroRouteAnimation className="w-full" mapVariant={mapVariant} devMode={devMode} />
          </div>

          {/* Text + search + CTA — staggered offsets echoing the map coastline */}
          <div className="absolute top-[42%] right-8 left-[42%] flex flex-col gap-5">
            <h1 className="ml-4 text-5xl leading-tight font-bold text-stone-800 lg:text-6xl">
              Explore Vietnam
            </h1>
            <p className="ml-12 text-lg text-stone-500">
              Cruises, tours, and curated travel experiences across Vietnam.
            </p>

            {/* Search bar */}
            <div className="ml-2 mt-1">
              <div className="flex items-center rounded-full bg-white/90 shadow-lg shadow-stone-200/50 transition-shadow focus-within:bg-white focus-within:shadow-xl focus-within:shadow-stone-200/60">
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
              className="ml-8 w-fit rounded-lg bg-teal-700 px-8 py-3 font-semibold text-white transition-colors hover:bg-teal-800"
            >
              Browse All Tours
            </button>
          </div>
        </div>
      </section>

      {/* Placeholder content below hero */}
      <div className="relative z-10 bg-[#f5f0e8]">
        <div className="mx-auto max-w-4xl space-y-12 px-6 py-16">
          {["Featured Tours", "Why GetGo", "Testimonials", "Latest Blog Posts"].map((section) => (
            <div
              key={section}
              className="rounded-xl border-2 border-dashed border-stone-300 p-12 text-center"
            >
              <p className="text-lg font-medium text-stone-400">{section}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
