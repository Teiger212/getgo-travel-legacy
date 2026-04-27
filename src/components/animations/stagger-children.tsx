"use client"

import { motion, useReducedMotion, type Variants } from "framer-motion"
import type { ReactNode } from "react"
import type { Direction } from "./types"

interface StaggerChildrenProps {
  children: ReactNode
  staggerDelay?: number
  delay?: number
  duration?: number
  direction?: Direction
  distance?: number
  className?: string
  viewportOnce?: boolean
  viewportMargin?: string
  /**
   * Above-the-fold mode. SSR renders children visible (no opacity:0 flash) and
   * skips the staggered entrance.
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

export function StaggerChildren({
  children,
  staggerDelay = 0.1,
  delay = 0,
  duration: _duration = 0.5,
  direction: _direction = "up",
  distance: _distance = 24,
  className,
  viewportOnce = true,
  viewportMargin = "-64px",
  eager = false,
}: StaggerChildrenProps) {
  const prefersReducedMotion = useReducedMotion()
  const skipAnimation = prefersReducedMotion || eager

  const containerVariants: Variants = skipAnimation
    ? {
        hidden: {},
        visible: { transition: { staggerChildren: 0, delayChildren: 0 } },
      }
    : {
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
            delayChildren: delay,
          },
        },
      }

  return (
    <motion.div
      variants={containerVariants}
      initial={skipAnimation ? "visible" : "hidden"}
      whileInView="visible"
      viewport={{ once: viewportOnce, margin: viewportMargin }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
  direction = "up",
  distance = 24,
  duration = 0.5,
}: {
  children: ReactNode
  className?: string
  direction?: Direction
  distance?: number
  duration?: number
}) {
  const prefersReducedMotion = useReducedMotion()
  const offset = directionOffset[direction]

  const itemVariants: Variants = prefersReducedMotion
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
            ease: [0.25, 0.1, 0.25, 1],
          },
        },
      }

  return (
    <motion.div variants={itemVariants} className={className}>
      {children}
    </motion.div>
  )
}
