"use client"

import { type ReactNode, useCallback, useEffect, useState } from "react"
import { useWebGpu } from "@/hooks/use-webgpu"

const SCENES = ["nightscape", "living-map", "karst", "watercolor"] as const
type SceneId = (typeof SCENES)[number]

const SCENE_LABELS: Record<SceneId, string> = {
  nightscape: "Nightscape",
  "living-map": "Living Map",
  karst: "Karst & Water",
  watercolor: "Watercolor",
}

interface HeroLabShellProps {
  scenes: Record<SceneId, ReactNode>
  overlay: ReactNode
}

export function HeroLabShell({ scenes, overlay }: HeroLabShellProps) {
  const [active, setActive] = useState<SceneId>("nightscape")
  const [showDebug, setShowDebug] = useState(false)
  const { tier } = useWebGpu()

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "d") {
        setShowDebug((prev) => !prev)
        return
      }
      const idx = SCENES.indexOf(active)
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault()
        setActive(SCENES[(idx + 1) % SCENES.length])
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault()
        setActive(SCENES[(idx - 1 + SCENES.length) % SCENES.length])
      } else if (e.key >= "1" && e.key <= "4") {
        setActive(SCENES[Number(e.key) - 1])
      }
    },
    [active],
  )

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleKeyDown])

  return (
    <div className="-mt-16 relative h-dvh w-full overflow-hidden">
      {/* Active scene (canvas) */}
      {scenes[active]}

      {/* Content overlay */}
      <div className="relative z-10 flex h-full flex-col">
        <div className="flex flex-1 flex-col items-center justify-center px-4">{overlay}</div>
      </div>

      {/* Scene navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 flex justify-center gap-2 bg-black/40 px-4 py-3 backdrop-blur-sm">
        {SCENES.map((id, i) => (
          <button
            key={id}
            type="button"
            onClick={() => setActive(id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              active === id ? "bg-white text-gray-900" : "bg-white/20 text-white hover:bg-white/30"
            }`}
          >
            <span className="mr-1.5 text-xs opacity-60">{i + 1}</span>
            {SCENE_LABELS[id]}
          </button>
        ))}
      </nav>

      {/* Debug panel */}
      {showDebug && (
        <div className="fixed right-4 top-4 z-30 rounded-lg bg-black/80 px-4 py-3 font-mono text-xs text-green-400">
          <div>GPU Tier: {tier}</div>
          <div>Scene: {active}</div>
          <div className="mt-1 text-gray-500">Press 'd' to toggle</div>
        </div>
      )}
    </div>
  )
}
