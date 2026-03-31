"use client"

import { motion, useInView, useReducedMotion } from "framer-motion"
import { Star } from "lucide-react"
import { useRef } from "react"

interface AnimatedStarsProps {
  count: number
  size?: "sm" | "md"
  delay?: number
}

export function AnimatedStars({ count, size = "md", delay = 0 }: AnimatedStarsProps) {
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: "-64px" })
  const prefersReducedMotion = useReducedMotion()

  const sizeClass = size === "sm" ? "size-3.5" : "size-5"

  return (
    <div ref={ref} className="flex gap-0.5">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.3 }}
          animate={
            isInView
              ? { opacity: 1, scale: 1 }
              : prefersReducedMotion
                ? { opacity: 1, scale: 1 }
                : {}
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : {
                  duration: 0.3,
                  delay: delay + i * 0.1,
                  ease: [0.34, 1.56, 0.64, 1],
                }
          }
        >
          <Star className={`${sizeClass} fill-golden-hour text-golden-hour`} />
        </motion.div>
      ))}
    </div>
  )
}
