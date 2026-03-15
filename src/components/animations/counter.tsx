"use client"

import { useEffect, useRef, useState } from "react"
import { motion, useInView } from "framer-motion"

interface CounterProps {
  /** Target number to count up to */
  target: number
  /** Suffix to append (e.g., "+", "%") */
  suffix?: string
  /** Prefix to prepend (e.g., "$") */
  prefix?: string
  /** Duration of the count animation in seconds */
  duration?: number
  /** Delay before starting */
  delay?: number
  className?: string
}

export function Counter({
  target,
  suffix = "",
  prefix = "",
  duration = 2,
  delay = 0,
  className,
}: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true, margin: "-64px" })
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!isInView) return

    // Check prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    if (prefersReducedMotion) {
      setCount(target)
      return
    }

    const timeout = setTimeout(() => {
      const startTime = performance.now()

      function update(currentTime: number) {
        const elapsed = (currentTime - startTime) / 1000
        const progress = Math.min(elapsed / duration, 1)
        // Ease out cubic for natural deceleration
        const eased = 1 - Math.pow(1 - progress, 3)
        setCount(Math.round(eased * target))

        if (progress < 1) {
          requestAnimationFrame(update)
        }
      }

      requestAnimationFrame(update)
    }, delay * 1000)

    return () => clearTimeout(timeout)
  }, [isInView, target, duration, delay])

  return (
    <motion.span
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.4, delay }}
    >
      {prefix}
      {count.toLocaleString()}
      {suffix}
    </motion.span>
  )
}
