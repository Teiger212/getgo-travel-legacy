"use client"

import { motion, useReducedMotion, type Variants } from "framer-motion"
import type { ReactNode } from "react"

type Direction = "up" | "down" | "left" | "right" | "none"

interface StaggerChildrenProps {
  children: ReactNode
  /** Delay between each child animation */
  staggerDelay?: number
  /** Initial delay before the first child */
  delay?: number
  /** Duration of each child's animation */
  duration?: number
  /** Direction children slide in from */
  direction?: Direction
  /** Distance in pixels for the slide effect */
  distance?: number
  className?: string
  viewportOnce?: boolean
  viewportMargin?: string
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
  duration = 0.5,
  direction = "up",
  distance = 24,
  className,
  viewportOnce = true,
  viewportMargin = "-64px",
}: StaggerChildrenProps) {
  const prefersReducedMotion = useReducedMotion()
  const offset = directionOffset[direction]

  // When reduced motion is preferred, skip stagger delays
  const containerVariants: Variants = prefersReducedMotion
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

  const _itemVariants: Variants = prefersReducedMotion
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
    <motion.div
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: viewportOnce, margin: viewportMargin }}
      className={className}
    >
      {/* Re-export itemVariants so children can use them */}
      {children}
    </motion.div>
  )
}

/** Wrap each child that should be staggered */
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
