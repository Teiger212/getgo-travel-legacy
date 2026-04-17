// @ts-nocheck
"use client"

import { useEffect, useState } from "react"

export type GpuTier = "webgpu" | "webgl2" | "none"

interface WebGpuState {
  tier: GpuTier
  ready: boolean
}

export function useWebGpu(): WebGpuState {
  const [state, setState] = useState<WebGpuState>({ tier: "none", ready: false })

  useEffect(() => {
    async function detect() {
      // Tier 1: WebGPU
      if ("gpu" in navigator) {
        try {
          const adapter = await (navigator as Navigator & { gpu: GPU }).gpu.requestAdapter()
          if (adapter) {
            setState({ tier: "webgpu", ready: true })
            return
          }
        } catch {
          // requestAdapter failed — fall through to WebGL2
        }
      }

      // Tier 2: WebGL2
      const canvas = document.createElement("canvas")
      const gl = canvas.getContext("webgl2")
      if (gl) {
        setState({ tier: "webgl2", ready: true })
        return
      }

      // Tier 3: No GPU support
      setState({ tier: "none", ready: true })
    }

    detect()
  }, [])

  return state
}
