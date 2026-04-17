// @ts-nocheck
"use client"

import { SceneWrapper } from "./scene-wrapper"
import { WebGpuFallback } from "./webgpu-fallback"

function WatercolorContent() {
  return (
    <>
      <ambientLight intensity={0.5} />
      {/* Placeholder — will be replaced with watercolor shader */}
      <mesh position={[0, 0, -2]}>
        <planeGeometry args={[16, 9]} />
        <meshStandardMaterial color="#f5f0e8" />
      </mesh>
      {/* Ink outline hint */}
      <mesh position={[0, 0, -1.9]}>
        <planeGeometry args={[14, 7]} />
        <meshStandardMaterial color="#0F766E" wireframe />
      </mesh>
    </>
  )
}

export function WatercolorScene() {
  return (
    <SceneWrapper fallback={<WebGpuFallback />}>
      <WatercolorContent />
    </SceneWrapper>
  )
}
