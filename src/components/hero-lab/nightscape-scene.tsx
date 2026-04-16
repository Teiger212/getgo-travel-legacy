"use client"

import { SceneWrapper } from "./scene-wrapper"
import { WebGpuFallback } from "./webgpu-fallback"

function NightscapeContent() {
  return (
    <>
      <ambientLight intensity={0.1} />
      <pointLight position={[0, 5, 0]} intensity={1} color="#D97706" />
      <mesh position={[0, 0, -2]}>
        <planeGeometry args={[20, 10]} />
        <meshStandardMaterial color="#1a1a2e" />
      </mesh>
      {/* Placeholder lantern */}
      <mesh position={[0, 1, 0]}>
        <octahedronGeometry args={[0.3]} />
        <meshStandardMaterial color="#D97706" emissive="#D97706" emissiveIntensity={2} />
      </mesh>
    </>
  )
}

export function NightscapeScene() {
  return (
    <SceneWrapper fallback={<WebGpuFallback />}>
      <NightscapeContent />
    </SceneWrapper>
  )
}
