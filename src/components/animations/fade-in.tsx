"use client"

import { motion, useReducedMotion, type Variants } from "framer-motion"
import type { ReactNode } from "react"
import type { Direction } from "./types"

interface FadeInProps {
  children: ReactNode
  direction?: Direction
  delay?: number
  duration?: number
  className?: string
  /** Slide distance in pixels. */
  distance?: number
  viewportOnce?: boolean
  viewportMargin?: string
  /**
   * Above-the-fold mode. SSR renders content visible (no opacity:0 flash) and
   * skips the scroll-triggered entrance. Use on hero / first-paint elements.
   */
  eager?: boolean
}

const directionOffset: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: 1 },
  down: { x: 0, y: -1 },
  left: { x: 1, y: 0 },
  right: { x: -1, y: 0 },
  none: { x: 0, y: 0 },
}

export function FadeIn({
  children,
  direction = "up",
  delay = 0,
  duration = 0.5,
  distance = 24,
  className,
  viewportOnce = true,
  viewportMargin = "-64px",
  eager = false,
}: FadeInProps) {
  const prefersReducedMotion = useReducedMotion()
  const offset = directionOffset[direction]
  const skipAnimation = prefersReducedMotion || eager

  const variants: Variants = skipAnimation
    ? {
        hidden: { opacity: 1, x: 0, y: 0 },
        visible: { opacity: 1, x: 0, y: 0 },
      }
    : {
        hidden: {
          opacity: 0,
          x: offset.x * distance,
          y: offset.y * distance,
        },
        visible: {
          opacity: 1,
          x: 0,
          y: 0,
          transition: {
            duration,
            delay,
            ease: [0.25, 0.1, 0.25, 1],
          },
        },
      }

  return (
    <motion.div
      variants={variants}
      initial={skipAnimation ? "visible" : "hidden"}
      whileInView="visible"
      viewport={{ once: viewportOnce, margin: viewportMargin }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
