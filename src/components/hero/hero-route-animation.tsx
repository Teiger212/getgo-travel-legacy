"use client"

import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { MotionPathPlugin } from "gsap/MotionPathPlugin"
import { useCallback, useEffect, useRef, useState } from "react"

gsap.registerPlugin(MotionPathPlugin)

// 8 sprite angles (degrees) mapped to image files
const SPRITE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const
const SPRITE_SRCS = SPRITE_ANGLES.map((deg) => `/images/hero/motorbike-angle-${deg}.webp`)

// 10 landmarks with positions on 380x880 viewBox
const DEFAULT_LANDMARKS = [
  { id: "sapa", name: "Sapa", x: 128, y: 94 },
  { id: "hagiang", name: "Ha Giang", x: 178, y: 70 },
  { id: "hanoi", name: "Hanoi", x: 187, y: 146 },
  { id: "halong", name: "Ha Long Bay", x: 244, y: 155 },
  { id: "ninhbinh", name: "Ninh Binh", x: 194, y: 208 },
  { id: "phongnha", name: "Phong Nha", x: 211, y: 334 },
  { id: "hue", name: "Hue", x: 263, y: 401 },
  { id: "hoian", name: "Hoi An", x: 295, y: 441 },
  { id: "hochiminh", name: "HCMC", x: 225, y: 672 },
  { id: "mekong", name: "Mekong Delta", x: 178, y: 746 },
]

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
const ROUTE_PATH = [
  "M 128 94", // Sapa
  "C 145 78, 162 68, 178 70", // → Ha Giang (through highlands)
  "C 185 75, 188 110, 187 146", // → Hanoi (descend south)
  "C 200 140, 225 148, 244 155", // → Ha Long Bay (east to coast)
  "C 225 170, 200 195, 194 208", // → Ninh Binh (back west)
  "C 170 235, 160 265, 170 290", // → through Thanh Hoa (hug inland)
  "C 180 310, 198 325, 211 334", // → Phong Nha (continue south inland)
  "C 230 355, 252 380, 263 401", // → Hue (toward coast)
  "C 275 415, 288 430, 295 441", // → Hoi An (short coastal hop)
  "C 310 465, 320 500, 325 540", // → through Quy Nhon (hug coast)
  "C 325 580, 310 620, 290 650", // → through Nha Trang / Phan Thiet
  "C 265 660, 240 668, 225 672", // → HCMC
  "C 210 690, 190 720, 178 746", // → Mekong Delta
].join(" ")
const TOTAL_DURATION = 30 // seconds
const BIKE_SIZE = 32

/** Convert GSAP autoRotate angle to nearest sprite index */
function angleToSpriteIndex(rotationDeg: number): number {
  // GSAP autoRotate: 0° = right, 90° = down, etc.
  // Normalize to 0-360
  const angle = ((rotationDeg % 360) + 360) % 360
  // Find the nearest 45° increment
  const index = Math.round(angle / 45) % 8
  return index
}

interface HeroRouteAnimationProps {
  className?: string
  showLabels?: boolean
  bgOpacity?: number
  mapVariant?: "labeled" | "clean"
  devMode?: boolean
}

export function HeroRouteAnimation({
  className,
  showLabels = true,
  bgOpacity,
  mapVariant,
  devMode = false,
}: HeroRouteAnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const routeRef = useRef<SVGPathElement>(null)
  const trailRef = useRef<SVGPathElement>(null)
  const bikeRef = useRef<SVGGElement>(null)
  const bikeImageRef = useRef<SVGImageElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [visibleLandmarks, setVisibleLandmarks] = useState<Set<number>>(new Set())
  const [landmarks, setLandmarks] = useState(DEFAULT_LANDMARKS)
  const [dragging, setDragging] = useState<number | null>(null)
  const lastSpriteIndex = useRef(0)

  const mapSrc = `/images/hero/vietnam-map-${mapVariant ?? "labeled"}.webp`

  // Preload sprite images
  useEffect(() => {
    for (const src of SPRITE_SRCS) {
      const img = new Image()
      img.src = src
    }
  }, [])

  const handleMouseDown = useCallback(
    (i: number) => {
      if (!devMode) return
      setDragging(i)
    },
    [devMode],
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (!devMode || dragging === null || !svgRef.current) return
      const svg = svgRef.current
      const pt = svg.createSVGPoint()
      pt.x = e.clientX
      pt.y = e.clientY
      const svgPt = pt.matrixTransform(svg.getScreenCTM()!.inverse())
      setLandmarks((prev) => {
        const next = [...prev]
        next[dragging] = { ...next[dragging], x: Math.round(svgPt.x), y: Math.round(svgPt.y) }
        return next
      })
    },
    [devMode, dragging],
  )

  const handleMouseUp = useCallback(() => {
    if (!devMode || dragging === null) return
    setDragging(null)
    console.log("\n// Updated LANDMARKS coordinates:")
    console.log("const LANDMARKS = [")
    for (const lm of landmarks) {
      console.log(`  { id: "${lm.id}", name: "${lm.name}", x: ${lm.x}, y: ${lm.y} },`)
    }
    console.log("]")
  }, [devMode, dragging, landmarks])

  useGSAP(
    () => {
      const route = routeRef.current
      const trail = trailRef.current
      const bike = bikeRef.current
      const bikeImage = bikeImageRef.current
      if (!route || !trail || !bike || !bikeImage) return

      // Check prefers-reduced-motion
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      if (prefersReducedMotion || devMode) {
        setVisibleLandmarks(new Set(DEFAULT_LANDMARKS.map((_, i) => i)))
        const length = route.getTotalLength()
        trail.style.strokeDasharray = `${length}`
        trail.style.strokeDashoffset = "0"
        const endPoint = route.getPointAtLength(length)
        bike.setAttribute("transform", `translate(${endPoint.x}, ${endPoint.y})`)
        return
      }

      const totalLength = route.getTotalLength()

      // Calculate cumulative segment durations based on speed
      const segmentLengths: number[] = []
      for (let i = 1; i < DEFAULT_LANDMARKS.length; i++) {
        const p1 = DEFAULT_LANDMARKS[i - 1]
        const p2 = DEFAULT_LANDMARKS[i]
        const dist = Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2)
        segmentLengths.push(dist)
      }
      const totalDist = segmentLengths.reduce((a, b) => a + b, 0)

      const rawDurations = segmentLengths.map((len, i) => len / SEGMENT_SPEEDS[i])
      const rawTotal = rawDurations.reduce((a, b) => a + b, 0)
      const segmentDurations = rawDurations.map((d) => (d / rawTotal) * TOTAL_DURATION)

      const cumulativeDist: number[] = [0]
      let runningDist = 0
      for (let i = 0; i < segmentLengths.length; i++) {
        runningDist += segmentLengths[i]
        cumulativeDist.push(runningDist / totalDist)
      }

      // Main timeline
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 1 })

      trail.style.strokeDasharray = `${totalLength}`
      trail.style.strokeDashoffset = `${totalLength}`

      // Animate bike along path with variable speed per segment
      let timeOffset = 0
      for (let i = 0; i < DEFAULT_LANDMARKS.length - 1; i++) {
        const startProgress = cumulativeDist[i]
        const endProgress = cumulativeDist[i + 1]
        const duration = segmentDurations[i]

        // Animate bike along path — autoRotate gives us heading angle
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
            onUpdate() {
              // Read the rotation GSAP applied to the group
              const rot = gsap.getProperty(bike, "rotation") as number
              // Swap sprite based on heading
              const idx = angleToSpriteIndex(rot)
              if (idx !== lastSpriteIndex.current) {
                lastSpriteIndex.current = idx
                bikeImage.setAttribute("href", SPRITE_SRCS[idx])
              }
              // Counter-rotate the image so it stays upright
              // (the <g> rotates for path-following, image cancels it)
              bikeImage.setAttribute("transform", `rotate(${-rot}, 0, 0)`)
            },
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

        // Landmark reveal
        const landmarkIndex = i + 1
        tl.call(
          () => {
            setVisibleLandmarks((prev) => new Set([...prev, landmarkIndex]))
          },
          [],
          timeOffset + duration * 0.8,
        )

        if (i < DEFAULT_LANDMARKS.length - 2) {
          timeOffset += duration + 0.4
        } else {
          timeOffset += duration
        }
      }

      // Reveal first landmark immediately
      setVisibleLandmarks(new Set([0]))

      // Fade out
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
      // Reposition bike to start WHILE still invisible, then fade in
      tl.call(() => {
        const startPoint = route.getPointAtLength(0)
        gsap.set(bike, { x: startPoint.x, y: startPoint.y, rotation: 0 })
        bikeImage.setAttribute("href", SPRITE_SRCS[0])
        lastSpriteIndex.current = 0
      })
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
        ref={svgRef}
        viewBox="0 -30 400 900"
        className="h-full w-full"
        style={{ overflow: "visible" }}
        role="img"
        aria-label="Animated motorbike route across Vietnam"
        onMouseMove={devMode ? handleMouseMove : undefined}
        onMouseUp={devMode ? handleMouseUp : undefined}
        onMouseLeave={devMode ? handleMouseUp : undefined}
      >
        {/* Watercolor map background */}
        <image
          href={mapSrc}
          x="-20"
          y="-40"
          width="440"
          height="960"
          opacity={bgOpacity ?? 1}
          preserveAspectRatio="xMidYMid meet"
          style={{ border: "none" }}
        />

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
        {landmarks.map((landmark, i) => (
          <g
            key={landmark.id}
            opacity={devMode ? 1 : visibleLandmarks.has(i) ? 1 : 0}
            style={{
              transition: devMode ? "none" : "opacity 0.4s ease-out",
              cursor: devMode ? "grab" : "default",
            }}
            onMouseDown={() => handleMouseDown(i)}
          >
            {/* Dot */}
            <circle
              cx={landmark.x}
              cy={landmark.y}
              r={devMode ? 8 : 6}
              fill={dragging === i ? "#ff4444" : "#c05a30"}
              stroke="white"
              strokeWidth="2"
            />
            {/* Pulse ring */}
            <circle
              cx={landmark.x}
              cy={landmark.y}
              r={devMode ? 14 : 10}
              fill="none"
              stroke="#c05a30"
              strokeWidth="1"
              opacity="0.4"
            />
            {/* Dev mode: show name + coords */}
            {devMode && (
              <text
                x={landmark.x + 16}
                y={landmark.y + 5}
                fontSize="11"
                fontWeight="600"
                fill="#c05a30"
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                {landmark.name} ({landmark.x},{landmark.y})
              </text>
            )}
          </g>
        ))}

        {/* Motorbike sprite — swaps image based on heading angle */}
        <g ref={bikeRef}>
          <image
            ref={bikeImageRef}
            href={SPRITE_SRCS[0]}
            width={BIKE_SIZE}
            height={BIKE_SIZE}
            x={-BIKE_SIZE / 2}
            y={-BIKE_SIZE / 2}
          />
        </g>
      </svg>
    </div>
  )
}
