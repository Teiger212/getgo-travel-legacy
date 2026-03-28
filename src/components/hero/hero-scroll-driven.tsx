"use client"

import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { MotionPathPlugin } from "gsap/MotionPathPlugin"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useRef, useState } from "react"

gsap.registerPlugin(MotionPathPlugin, ScrollTrigger)

const LANDMARKS = [
  { name: "Sapa", x: 120, y: 55 },
  { name: "Ha Giang", x: 185, y: 25 },
  { name: "Hanoi", x: 210, y: 135 },
  { name: "Ha Long Bay", x: 290, y: 115 },
  { name: "Ninh Binh", x: 195, y: 175 },
  { name: "Phong Nha", x: 210, y: 310 },
  { name: "Hue", x: 250, y: 355 },
  { name: "Hoi An", x: 280, y: 395 },
  { name: "HCMC", x: 235, y: 680 },
  { name: "Mekong Delta", x: 185, y: 730 },
] as const

// Hand-tuned route path that follows Vietnam's geography (stays on land)
const ROUTE_PATH = [
  "M 120 55",
  "C 140 35, 165 20, 185 25",
  "C 200 35, 205 80, 210 135",
  "C 230 120, 270 105, 290 115",
  "C 260 130, 210 155, 195 175",
  "C 180 195, 165 230, 170 260",
  "C 175 280, 195 300, 210 310",
  "C 225 325, 245 340, 250 355",
  "C 260 370, 275 385, 280 395",
  "C 295 420, 310 460, 320 500",
  "C 325 540, 310 580, 295 620",
  "C 275 650, 250 670, 235 680",
  "C 220 700, 195 720, 185 730",
].join(" ")

// Cumulative progress values for each landmark (0-1)
function getLandmarkProgress(): number[] {
  const pts = LANDMARKS
  const dists: number[] = [0]
  let total = 0
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x
    const dy = pts[i].y - pts[i - 1].y
    total += Math.sqrt(dx * dx + dy * dy)
    dists.push(total)
  }
  return dists.map((d) => d / total)
}

const LANDMARK_PROGRESS = getLandmarkProgress()

export function HeroScrollDriven() {
  const sectionRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const routeRef = useRef<SVGPathElement>(null)
  const trailRef = useRef<SVGPathElement>(null)
  const bikeRef = useRef<SVGGElement>(null)
  const landmarkRefs = useRef<(SVGGElement | null)[]>([])
  const [activeLandmark, setActiveLandmark] = useState(0)

  useGSAP(
    () => {
      const route = routeRef.current
      const trail = trailRef.current
      const bike = bikeRef.current
      const section = sectionRef.current
      if (!route || !trail || !bike || !section) return

      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      if (prefersReducedMotion) {
        setActiveLandmark(LANDMARKS.length - 1)
        const length = route.getTotalLength()
        trail.style.strokeDasharray = `${length}`
        trail.style.strokeDashoffset = "0"
        landmarkRefs.current.forEach((ref) => {
          if (ref) ref.style.opacity = "1"
        })
        return
      }

      const totalLength = route.getTotalLength()
      trail.style.strokeDasharray = `${totalLength}`
      trail.style.strokeDashoffset = `${totalLength}`

      // Show first landmark immediately
      if (landmarkRefs.current[0]) {
        landmarkRefs.current[0].style.opacity = "1"
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.5,
          onUpdate: (self) => {
            // Determine which landmark we're closest to
            const progress = self.progress
            let closest = 0
            for (let i = 0; i < LANDMARK_PROGRESS.length; i++) {
              if (progress >= LANDMARK_PROGRESS[i] - 0.02) {
                closest = i
              }
            }
            setActiveLandmark(closest)
          },
        },
      })

      // Bike follows route
      tl.to(
        bike,
        {
          motionPath: {
            path: route,
            align: route,
            alignOrigin: [0.5, 0.5],
            autoRotate: true,
            start: 0,
            end: 1,
          },
          duration: 1,
          ease: "none",
        },
        0,
      )

      // Trail draws
      tl.to(
        trail,
        {
          strokeDashoffset: 0,
          duration: 1,
          ease: "none",
        },
        0,
      )

      // Landmarks appear at their progress points
      LANDMARK_PROGRESS.forEach((progress, i) => {
        if (i === 0) return // first is already visible
        const ref = landmarkRefs.current[i]
        if (!ref) return
        tl.to(
          ref,
          {
            opacity: 1,
            scale: 1,
            duration: 0.03,
            ease: "power2.out",
          },
          Math.max(0, progress - 0.02),
        )
      })
    },
    { scope: sectionRef },
  )

  return (
    <section ref={sectionRef} className="relative" style={{ height: "400vh" }}>
      {/* Pinned map on the left */}
      <div className="sticky top-0 flex h-screen">
        {/* Map side */}
        <div
          ref={mapContainerRef}
          className="flex w-1/2 items-center justify-center bg-[#f5f0e8] p-8"
        >
          <svg
            viewBox="10 -20 380 860"
            className="h-full max-h-[85vh] w-auto"
            role="img"
            aria-label="Animated motorbike route across Vietnam"
          >
            {/* Map outline */}
            <VietnamOutline />

            {/* Trail */}
            <path
              ref={trailRef}
              d={ROUTE_PATH}
              fill="none"
              stroke="#c05a30"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.6"
            />

            {/* Invisible route for MotionPath */}
            <path ref={routeRef} d={ROUTE_PATH} fill="none" stroke="none" />

            {/* Landmarks */}
            {LANDMARKS.map((landmark, i) => (
              <g
                key={landmark.name}
                ref={(el) => {
                  landmarkRefs.current[i] = el
                }}
                opacity={i === 0 ? 1 : 0}
                style={{ transformOrigin: `${landmark.x}px ${landmark.y}px` }}
              >
                <circle
                  cx={landmark.x}
                  cy={landmark.y}
                  r={activeLandmark === i ? 8 : 5}
                  fill={activeLandmark === i ? "#c05a30" : "#c05a30"}
                  stroke="white"
                  strokeWidth="2"
                  style={{ transition: "r 0.3s ease" }}
                />
                {activeLandmark === i && (
                  <circle
                    cx={landmark.x}
                    cy={landmark.y}
                    r="14"
                    fill="none"
                    stroke="#c05a30"
                    strokeWidth="1.5"
                    opacity="0.4"
                  />
                )}
                <text
                  x={landmark.x + 14}
                  y={landmark.y + 4}
                  fontSize="11"
                  fontFamily="system-ui, sans-serif"
                  fontWeight={activeLandmark === i ? "700" : "500"}
                  fill={activeLandmark === i ? "#3d2e1f" : "#6b5e52"}
                  style={{ transition: "fill 0.3s ease" }}
                >
                  {landmark.name}
                </text>
              </g>
            ))}

            {/* Motorbike */}
            <g ref={bikeRef}>
              <circle r="8" fill="#3d2e1f" stroke="white" strokeWidth="2" />
              <circle r="3" cx="5" fill="#c05a30" />
            </g>
          </svg>
        </div>

        {/* Content side - shows current landmark info */}
        <div className="flex w-1/2 flex-col justify-center bg-white px-12">
          <div className="max-w-lg">
            {/* Tagline - always visible */}
            <p className="text-sm font-semibold tracking-wider text-teal-700 uppercase">
              Explore Vietnam
            </p>
            <h1 className="mt-2 text-5xl leading-tight font-bold text-stone-800">
              Your journey
              <br />
              starts here
            </h1>
            <p className="mt-4 text-lg text-stone-500">
              Cruises, tours, and curated travel experiences across Vietnam.
            </p>

            {/* Current landmark highlight */}
            <div className="mt-8 rounded-xl border border-stone-200 bg-stone-50 p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#c05a30] text-sm font-bold text-white">
                  {activeLandmark + 1}
                </span>
                <h2 className="text-2xl font-bold text-stone-800">
                  {LANDMARKS[activeLandmark].name}
                </h2>
              </div>
              <p className="mt-3 text-stone-500">{LANDMARK_DESCRIPTIONS[activeLandmark]}</p>
            </div>

            {/* Progress dots */}
            <div className="mt-6 flex gap-1.5">
              {LANDMARKS.map((_, i) => (
                <div
                  key={LANDMARKS[i].name}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i <= activeLandmark ? "w-6 bg-[#c05a30]" : "w-1.5 bg-stone-200"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              className="mt-8 rounded-lg bg-teal-700 px-8 py-3 font-semibold text-white transition-colors hover:bg-teal-800"
            >
              Browse Tours
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

const LANDMARK_DESCRIPTIONS = [
  "Terraced rice paddies cascading down misty mountain valleys in the northwest highlands.",
  "The legendary motorbike loop through dramatic mountain passes and switchback roads.",
  "Vietnam's ancient capital — Hoan Kiem Lake, street food, and thousand years of history.",
  "Emerald waters dotted with thousands of limestone karsts. Vietnam's most iconic landscape.",
  '"Ha Long Bay on land" — karst formations rising from lush rice paddies and winding rivers.',
  "Home to the world's largest cave, Son Doong, and spectacular underground river systems.",
  "The former Imperial Capital with its UNESCO-listed Citadel and royal tombs.",
  "Lantern-lit ancient streets, yellow-walled heritage buildings, and world-class cuisine.",
  "Vietnam's largest city — a fusion of French colonial architecture and modern energy.",
  "Floating markets, palm-lined canals, and the rhythm of life on the water.",
]

function VietnamOutline() {
  const vietnamMap =
    typeof window !== "undefined"
      ? // eslint-disable-next-line @typescript-eslint/no-require-imports
        require("@svg-maps/vietnam").default
      : null

  if (!vietnamMap) return null

  return (
    <g opacity="0.3">
      {vietnamMap.locations.map((loc: { id: string; path: string; name: string }) => (
        <path key={loc.id} d={loc.path} fill="#b8d4b0" stroke="#8aab82" strokeWidth="0.5" />
      ))}
    </g>
  )
}
