"use client"

import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { MotionPathPlugin } from "gsap/MotionPathPlugin"
import { useRef, useState } from "react"

gsap.registerPlugin(MotionPathPlugin)

// 10 landmarks with positions on 812x873 viewBox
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

// Speed multipliers per segment (lower = slower, higher = faster)
// Mountains slow, coast/plains fast
const SEGMENT_SPEEDS = [
  0.7, // Sapa → Ha Giang (mountain roads, slow)
  0.8, // Ha Giang → Hanoi (descending, moderate)
  1.2, // Hanoi → Ha Long Bay (highway, fast)
  1.0, // Ha Long Bay → Ninh Binh (moderate)
  1.3, // Ninh Binh → Phong Nha (long stretch, fast)
  1.1, // Phong Nha → Hue (coastal, moderate-fast)
  1.4, // Hue → Hoi An (short, fast)
  1.3, // Hoi An → HCMC (long highway, fast)
  1.2, // HCMC → Mekong Delta (short, fast)
]

// Hand-tuned route path that follows Vietnam's geography (stays on land)
// Waypoints added between Ninh Binh→Phong Nha to avoid cutting through the Gulf of Tonkin
const ROUTE_PATH = [
  "M 120 55", // Sapa
  "C 140 35, 165 20, 185 25", // → Ha Giang (through highlands)
  "C 200 35, 205 80, 210 135", // → Hanoi (descend south)
  "C 230 120, 270 105, 290 115", // → Ha Long Bay (east to coast)
  "C 260 130, 210 155, 195 175", // → Ninh Binh (back west)
  "C 180 195, 165 230, 170 260", // → through Thanh Hoa (hug inland)
  "C 175 280, 195 300, 210 310", // → Phong Nha (continue south inland)
  "C 225 325, 245 340, 250 355", // → Hue (toward coast)
  "C 260 370, 275 385, 280 395", // → Hoi An (short coastal hop)
  "C 295 420, 310 460, 320 500", // → through Quy Nhon (hug coast)
  "C 325 540, 310 580, 295 620", // → through Nha Trang / Phan Thiet
  "C 275 650, 250 670, 235 680", // → HCMC
  "C 220 700, 195 720, 185 730", // → Mekong Delta
].join(" ")
const TOTAL_DURATION = 30 // seconds

interface HeroRouteAnimationProps {
  className?: string
  showLabels?: boolean
  showOutline?: boolean
  bgOpacity?: number
}

export function HeroRouteAnimation({
  className,
  showLabels = true,
  showOutline = true,
  bgOpacity,
}: HeroRouteAnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const routeRef = useRef<SVGPathElement>(null)
  const trailRef = useRef<SVGPathElement>(null)
  const bikeRef = useRef<SVGGElement>(null)
  const [visibleLandmarks, setVisibleLandmarks] = useState<Set<number>>(new Set())

  useGSAP(
    () => {
      const route = routeRef.current
      const trail = trailRef.current
      const bike = bikeRef.current
      if (!route || !trail || !bike) return

      // Check prefers-reduced-motion
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      if (prefersReducedMotion) {
        // Show everything static
        setVisibleLandmarks(new Set(LANDMARKS.map((_, i) => i)))
        const length = route.getTotalLength()
        trail.style.strokeDasharray = `${length}`
        trail.style.strokeDashoffset = "0"
        // Position bike at end
        const endPoint = route.getPointAtLength(length)
        bike.setAttribute("transform", `translate(${endPoint.x}, ${endPoint.y})`)
        return
      }

      const totalLength = route.getTotalLength()

      // Calculate cumulative segment durations based on speed
      const segmentLengths: number[] = []
      for (let i = 1; i < LANDMARKS.length; i++) {
        const p1 = LANDMARKS[i - 1]
        const p2 = LANDMARKS[i]
        const dist = Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2)
        segmentLengths.push(dist)
      }
      const totalDist = segmentLengths.reduce((a, b) => a + b, 0)

      // Weighted durations (inverse of speed = more time)
      const rawDurations = segmentLengths.map((len, i) => len / SEGMENT_SPEEDS[i])
      const rawTotal = rawDurations.reduce((a, b) => a + b, 0)
      const segmentDurations = rawDurations.map((d) => (d / rawTotal) * TOTAL_DURATION)

      // Cumulative progress for each landmark (0-1)
      const cumulativeDist: number[] = [0]
      let runningDist = 0
      for (let i = 0; i < segmentLengths.length; i++) {
        runningDist += segmentLengths[i]
        cumulativeDist.push(runningDist / totalDist)
      }

      // Main timeline
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 1 })

      // Trail drawing - synced with bike
      trail.style.strokeDasharray = `${totalLength}`
      trail.style.strokeDashoffset = `${totalLength}`

      // Fade trail - a second trail that fades
      const fadeProxy = { progress: 0 }

      // Animate bike along path with variable speed per segment
      let timeOffset = 0
      for (let i = 0; i < LANDMARKS.length - 1; i++) {
        const startProgress = cumulativeDist[i]
        const endProgress = cumulativeDist[i + 1]
        const duration = segmentDurations[i]

        // Bike movement for this segment
        tl.to(
          bike,
          {
            motionPath: {
              path: route,
              align: route,
              alignOrigin: [0.5, 0.5],
              autoRotate: true,
              start: startProgress,
              end: endProgress,
            },
            duration,
            ease: "power1.inOut",
          },
          timeOffset,
        )

        // Trail drawing for this segment
        tl.to(
          trail,
          {
            strokeDashoffset: totalLength * (1 - endProgress),
            duration,
            ease: "power1.inOut",
          },
          timeOffset,
        )

        // Landmark reveal at start of each segment
        const landmarkIndex = i + 1 // reveal next landmark when arriving
        tl.call(
          () => {
            setVisibleLandmarks((prev) => new Set([...prev, landmarkIndex]))
          },
          [],
          timeOffset + duration * 0.8,
        )

        // Pause at landmark (except last)
        if (i < LANDMARKS.length - 2) {
          timeOffset += duration + 0.4 // 0.4s pause at each stop
        } else {
          timeOffset += duration
        }
      }

      // Reveal first landmark immediately
      setVisibleLandmarks(new Set([0]))

      // Fade out route, landmarks, and bike — map stays visible
      tl.to(trail, { opacity: 0, duration: 1, ease: "power2.inOut" }, timeOffset + 0.5)
      tl.to(bike, { opacity: 0, duration: 1, ease: "power2.inOut" }, timeOffset + 0.5)
      tl.call(
        () => {
          setVisibleLandmarks(new Set())
        },
        [],
        timeOffset + 0.5,
      )
      // Reset for next loop
      tl.call(
        () => {
          trail.style.strokeDashoffset = `${totalLength}`
          trail.style.opacity = "0.6"
        },
        [],
        timeOffset + 1.8,
      )
      tl.set(bike, { opacity: 1 })
      tl.call(() => {
        setVisibleLandmarks(new Set([0]))
      })
    },
    { scope: containerRef },
  )

  return (
    <div ref={containerRef} className={className}>
      <svg
        viewBox="10 -20 380 860"
        className="h-full w-full"
        role="img"
        aria-label="Animated motorbike route across Vietnam"
      >
        {/* Map outline */}
        {showOutline && <VietnamOutline opacity={bgOpacity} />}

        {/* Route trail (fading brushstroke effect) */}
        <path
          ref={trailRef}
          d={ROUTE_PATH}
          fill="none"
          stroke="#c05a30"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.6"
        />

        {/* Invisible route for MotionPath to follow */}
        <path ref={routeRef} d={ROUTE_PATH} fill="none" stroke="none" />

        {/* Landmark markers */}
        {LANDMARKS.map((landmark, i) => (
          <g
            key={landmark.name}
            opacity={visibleLandmarks.has(i) ? 1 : 0}
            style={{
              transition: "opacity 0.4s ease-out",
            }}
          >
            {/* Dot */}
            <circle
              cx={landmark.x}
              cy={landmark.y}
              r="6"
              fill="#c05a30"
              stroke="white"
              strokeWidth="2"
            />
            {/* Pulse ring */}
            <circle
              cx={landmark.x}
              cy={landmark.y}
              r="10"
              fill="none"
              stroke="#c05a30"
              strokeWidth="1"
              opacity="0.4"
            />
            {/* Label */}
            {showLabels && (
              <text
                x={landmark.x + 14}
                y={landmark.y + 4}
                fontSize="12"
                fontFamily="system-ui, sans-serif"
                fontWeight="600"
                fill="#3d2e1f"
              >
                {landmark.name}
              </text>
            )}
          </g>
        ))}

        {/* Motorbike (simple icon placeholder) */}
        <g ref={bikeRef}>
          {/* Circle body */}
          <circle r="8" fill="#3d2e1f" stroke="white" strokeWidth="2" />
          {/* Direction indicator */}
          <circle r="3" cx="5" fill="#c05a30" />
        </g>
      </svg>
    </div>
  )
}

/** Simplified Vietnam outline from @svg-maps/vietnam */
function VietnamOutline({ opacity }: { opacity?: number }) {
  // We render all provinces as a single group with light fill
  // In the final version this will be replaced by watercolor artwork
  const vietnamMap =
    typeof window !== "undefined"
      ? // eslint-disable-next-line @typescript-eslint/no-require-imports
        require("@svg-maps/vietnam").default
      : null

  if (!vietnamMap) return null

  return (
    <g opacity={opacity ?? 0.3}>
      {vietnamMap.locations.map((loc: { id: string; path: string; name: string }) => (
        <path key={loc.id} d={loc.path} fill="#b8d4b0" stroke="#8aab82" strokeWidth="0.5" />
      ))}
    </g>
  )
}
