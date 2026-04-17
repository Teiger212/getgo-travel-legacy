// @ts-nocheck
"use client"

import { Canvas } from "@react-three/fiber"
import { type ReactNode, useEffect, useReducer, useRef } from "react"
import { useWebGpu } from "@/hooks/use-webgpu"

interface SceneWrapperProps {
  children: ReactNode
  fallback?: ReactNode
}

export function SceneWrapper({ children, fallback }: SceneWrapperProps) {
  const { tier, ready } = useWebGpu()
  const [reducedMotion, setReducedMotion] = useReducer(() => true, false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (mq.matches) setReducedMotion()
    mq.addEventListener("change", (e) => {
      if (e.matches) setReducedMotion()
    })
  }, [])

  if (!ready) {
    return <div className="absolute inset-0 bg-[#f5f0e8]" aria-hidden="true" />
  }

  if (tier === "none" || reducedMotion) {
    return (
      <div className="absolute inset-0" aria-hidden="true">
        {fallback ?? <div className="h-full w-full bg-[#f5f0e8]" />}
      </div>
    )
  }

  return (
    <div ref={containerRef} className="absolute inset-0" aria-hidden="true">
      <Canvas
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        style={{ width: "100%", height: "100%" }}
        dpr={[1, 2]}
      >
        {children}
      </Canvas>
    </div>
  )
}
