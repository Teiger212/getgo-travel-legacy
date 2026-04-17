// @ts-nocheck
"use client"

import { SceneWrapper } from "./scene-wrapper"
import { WebGpuFallback } from "./webgpu-fallback"

function KarstContent() {
  return (
    <>
      <ambientLight intensity={0.2} />
      <directionalLight position={[3, 8, 5]} intensity={0.6} color="#ffeedd" />
      <fog attach="fog" args={["#c8d8e4", 5, 25]} />
      {/* Placeholder karst pillars */}
      {[-2, 0, 2.5].map((x) => (
        <mesh key={x} position={[x, 1, -5]}>
          <coneGeometry args={[0.8, 4, 8]} />
          <meshStandardMaterial color="#6b7280" />
        </mesh>
      ))}
      {/* Water plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#134E4A" transparent opacity={0.7} />
      </mesh>
    </>
  )
}

export function KarstScene() {
  return (
    <SceneWrapper fallback={<WebGpuFallback />}>
      <KarstContent />
    </SceneWrapper>
  )
}
