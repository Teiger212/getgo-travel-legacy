// @ts-nocheck
"use client"

import { SceneWrapper } from "./scene-wrapper"
import { WebGpuFallback } from "./webgpu-fallback"

function LivingMapContent() {
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[5, 10, 5]} intensity={0.8} />
      {/* Placeholder terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]}>
        <planeGeometry args={[10, 15, 64, 64]} />
        <meshStandardMaterial color="#0F766E" wireframe />
      </mesh>
    </>
  )
}

export function LivingMapScene() {
  return (
    <SceneWrapper fallback={<WebGpuFallback />}>
      <LivingMapContent />
    </SceneWrapper>
  )
}
