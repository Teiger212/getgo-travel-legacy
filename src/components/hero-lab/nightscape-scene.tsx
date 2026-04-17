// @ts-nocheck
"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { Bloom, EffectComposer } from "@react-three/postprocessing"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { useTimeOfDay } from "@/hooks/use-time-of-day"
import { SceneWrapper } from "./scene-wrapper"
import { WebGpuFallback } from "./webgpu-fallback"

// Time-of-day color palettes
const TIME_PALETTES = {
  dawn: { sky: [0.35, 0.25, 0.45], ambient: 0.15, lanternGlow: 0.8 },
  morning: { sky: [0.55, 0.65, 0.75], ambient: 0.3, lanternGlow: 0.3 },
  afternoon: { sky: [0.45, 0.55, 0.7], ambient: 0.35, lanternGlow: 0.2 },
  golden: { sky: [0.55, 0.35, 0.2], ambient: 0.25, lanternGlow: 1.0 },
  dusk: { sky: [0.2, 0.12, 0.25], ambient: 0.12, lanternGlow: 1.5 },
  night: { sky: [0.05, 0.05, 0.12], ambient: 0.06, lanternGlow: 2.0 },
} as const

const LANTERN_COUNT = 40
const LANTERN_COLORS = [
  new THREE.Color("#D97706"), // golden hour amber
  new THREE.Color("#ef4444"), // red silk
  new THREE.Color("#f59e0b"), // warm yellow
  new THREE.Color("#ea580c"), // deep orange
]

/** Procedural sky gradient background */
function SkyGradient() {
  const timeOfDay = useTimeOfDay()
  const palette = TIME_PALETTES[timeOfDay]
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  const shader = useMemo(
    () => ({
      vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
      fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uBottomColor;
      uniform float uTime;
      varying vec2 vUv;

      // Simple noise for cloud-like variation
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.0;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 top = uTopColor;
        vec3 bottom = uBottomColor * 0.3;
        float grad = smoothstep(0.0, 1.0, vUv.y);
        vec3 sky = mix(bottom, top, grad);

        // Subtle cloud layer
        float clouds = fbm(vUv * 4.0 + uTime * 0.02);
        sky += clouds * 0.06 * (1.0 - grad);

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
      uniforms: {
        uTopColor: { value: new THREE.Vector3(...palette.sky) },
        uBottomColor: { value: new THREE.Vector3(0.02, 0.02, 0.06) },
        uTime: { value: 0 },
      },
    }),
    [palette.sky],
  )

  useFrame(({ clock }) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = clock.elapsedTime
    }
  })

  return (
    <mesh position={[0, 2, -15]}>
      <planeGeometry args={[40, 20]} />
      <shaderMaterial ref={materialRef} {...shader} depthWrite={false} />
    </mesh>
  )
}

/** Instanced lanterns floating above water */
function Lanterns() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const timeOfDay = useTimeOfDay()
  const palette = TIME_PALETTES[timeOfDay]

  const { positions, colors, phases } = useMemo(() => {
    const pos: THREE.Matrix4[] = []
    const col: THREE.Color[] = []
    const ph: number[] = []
    const dummy = new THREE.Object3D()

    for (let i = 0; i < LANTERN_COUNT; i++) {
      const x = (Math.random() - 0.5) * 16
      const y = 0.5 + Math.random() * 3.5
      const z = -2 - Math.random() * 8
      const scale = 0.15 + Math.random() * 0.2
      dummy.position.set(x, y, z)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      pos.push(dummy.matrix.clone())
      col.push(LANTERN_COLORS[Math.floor(Math.random() * LANTERN_COLORS.length)])
      ph.push(Math.random() * Math.PI * 2)
    }
    return { positions: pos, colors: col, phases: ph }
  }, [])

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.elapsedTime
    const dummy = new THREE.Object3D()

    for (let i = 0; i < LANTERN_COUNT; i++) {
      const m = positions[i]
      dummy.matrix.copy(m)
      dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale)

      // Gentle float — bob up/down + slight sway
      dummy.position.y += Math.sin(t * 0.5 + phases[i]) * 0.08
      dummy.position.x += Math.sin(t * 0.3 + phases[i] * 1.5) * 0.03
      dummy.rotation.z = Math.sin(t * 0.4 + phases[i]) * 0.1

      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)

      // Pulsing emissive
      const pulse = 0.7 + 0.3 * Math.sin(t * 1.2 + phases[i])
      const c = colors[i].clone().multiplyScalar(pulse)
      meshRef.current.setColorAt(i, c)
    }

    meshRef.current.instanceMatrix.needsUpdate = true
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, LANTERN_COUNT]}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color="#D97706"
        emissive="#D97706"
        emissiveIntensity={palette.lanternGlow}
        transparent
        opacity={0.9}
        toneMapped={false}
      />
    </instancedMesh>
  )
}

/** Procedural water surface with FBM distortion */
function Water() {
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  const shader = useMemo(
    () => ({
      vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
      fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p *= 2.0;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv * 6.0;

        // Animated distortion
        float distort = fbm(uv + uTime * 0.08);
        float distort2 = fbm(uv * 1.5 - uTime * 0.05 + 100.0);

        // Water color
        vec3 deepWater = vec3(0.02, 0.08, 0.1);
        vec3 surfaceWater = vec3(0.05, 0.18, 0.2);
        vec3 waterColor = mix(deepWater, surfaceWater, distort);

        // Lantern reflections — bright spots that shimmer
        float reflect = smoothstep(0.55, 0.65, distort2);
        vec3 reflectionColor = vec3(0.85, 0.55, 0.15) * reflect * 0.4;

        // Specular-like highlights from wave peaks
        float specular = pow(distort * distort2, 3.0) * 0.3;

        vec3 finalColor = waterColor + reflectionColor + specular;
        gl_FragColor = vec4(finalColor, 0.85);
      }
    `,
      uniforms: {
        uTime: { value: 0 },
      },
    }),
    [],
  )

  useFrame(({ clock }) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = clock.elapsedTime
    }
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, -4]}>
      <planeGeometry args={[30, 20, 1, 1]} />
      <shaderMaterial ref={materialRef} {...shader} transparent depthWrite={false} />
    </mesh>
  )
}

/** Hoi An building silhouettes in background */
function Silhouettes() {
  const buildings = useMemo(() => {
    const result: { x: number; w: number; h: number }[] = []
    let x = -12
    while (x < 12) {
      const w = 0.4 + Math.random() * 1.2
      const h = 0.8 + Math.random() * 2.0
      result.push({ x, w, h })
      x += w + 0.1 + Math.random() * 0.3
    }
    return result
  }, [])

  return (
    <group position={[0, 0, -10]}>
      {buildings.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2 - 0.5, 0]}>
          <boxGeometry args={[b.w, b.h, 0.1]} />
          <meshBasicMaterial color="#0a0a14" />
        </mesh>
      ))}
    </group>
  )
}

/** Slow camera drift */
function CameraDrift() {
  const { camera } = useThree()

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    camera.position.x = Math.sin(t * 0.05) * 0.5
    camera.position.y = 1.5 + Math.sin(t * 0.08) * 0.2
    camera.lookAt(0, 1, -5)
  })

  return null
}

function NightscapeContent() {
  const timeOfDay = useTimeOfDay()
  const palette = TIME_PALETTES[timeOfDay]

  return (
    <>
      <ambientLight intensity={palette.ambient} color="#8899bb" />

      <SkyGradient />
      <Silhouettes />
      <Lanterns />
      <Water />
      <CameraDrift />

      <EffectComposer>
        <Bloom luminanceThreshold={0.4} luminanceSmoothing={0.9} intensity={1.2} mipmapBlur />
      </EffectComposer>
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
