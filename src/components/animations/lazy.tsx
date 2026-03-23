"use client"

// Re-export animation components directly.
// These are "use client" components that SSR as static HTML and hydrate with Framer Motion.
// Previously wrapped in next/dynamic with ssr:false, which suppressed server rendering
// and caused layout shift (CLS) + degraded LCP.
export { FadeIn } from "./fade-in"
export { StaggerChildren, StaggerItem } from "./stagger-children"
