import Image from "next/image"

const VARIANTS = [
  {
    id: "watercolor-sepia",
    label: "Sepia watercolor (bg #f9f5ec)",
    src: "/images/preview-map/watercolor-sepia.png",
  },
  {
    id: "diorama-high",
    label: "Diorama high (bg #f9f5ec)",
    src: "/images/preview-map/diorama-high.png",
  },
  {
    id: "watercolor-sepia-transparent",
    label: "Sepia watercolor (transparent PNG)",
    src: "/images/preview-map/watercolor-sepia-transparent.png",
  },
  {
    id: "diorama-high-transparent",
    label: "Diorama high (transparent PNG)",
    src: "/images/preview-map/diorama-high-transparent.png",
  },
]

export default function PreviewMapPage() {
  return (
    <main className="-mt-16">
      {/* Same hero shell — bg-parchment, full-screen, top padding clears the nav */}
      {Array.from({ length: 1 }).map(() => null)}
      {VARIANTS.map((v) => (
        <section key={v.id} className="relative min-h-screen bg-parchment pt-24 pb-16">
          <div className="mx-auto max-w-7xl px-6 md:px-8">
            <div className="mb-6">
              <p className="text-xs uppercase tracking-widest text-foreground/50">{v.id}</p>
              <h2 className="mt-1 font-serif text-3xl text-foreground md:text-4xl">{v.label}</h2>
              <p className="mt-2 text-sm text-foreground/60">
                Same shell as production hero —{" "}
                <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">bg-parchment</code> →{" "}
                <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">#f9f5ec</code>. If the
                bg-f9f5ec variants blend correctly, the seam between asset and section bg will be
                invisible.
              </p>
            </div>

            <div className="flex flex-col items-center gap-8 md:flex-row md:items-start">
              {/* Left — the asset, sized like the hero video */}
              <div className="w-full max-w-xs aspect-[4/5] overflow-hidden md:w-[38%] md:max-w-none md:aspect-[4/9.3] md:shrink-0">
                <Image
                  src={v.src}
                  alt={v.label}
                  width={1024}
                  height={1536}
                  className="h-full w-full object-contain"
                  priority
                />
              </div>

              {/* Right — placeholder copy matching hero layout to test blending in real context */}
              <div className="mt-4 flex flex-col items-center md:mt-0 md:items-start md:pt-32 md:pl-4 md:flex-1">
                <h1 className="text-center font-serif text-4xl font-bold leading-[1.1] text-foreground md:text-left md:max-w-xl md:text-5xl md:leading-[1.08] lg:text-[64px]">
                  The Vietnam you'll actually remember
                </h1>
                <p className="mt-3 text-center text-base text-muted-foreground md:mt-6 md:ml-8 md:text-left md:text-lg md:leading-relaxed">
                  Hand-crafted itineraries from local guides. Cruise Hạ Long, walk Huế at dawn, eat
                  your way through Saigon.
                </p>
              </div>
            </div>

            {/* Color-strip diagnostic: the bg color, the file's corner pixel, and adjacent watercolor edge */}
            <div className="mt-10 flex items-center gap-4 text-xs text-foreground/60">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-5 w-5 rounded border border-black/10"
                  style={{ background: "#f9f5ec" }}
                />
                <span>section bg (#f9f5ec)</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-5 w-5 rounded border border-black/10"
                  style={{ background: "var(--background)" }}
                />
                <span>--background</span>
              </div>
            </div>
          </div>
        </section>
      ))}
    </main>
  )
}
