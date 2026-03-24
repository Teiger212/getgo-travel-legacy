"use client"

import { motion, useReducedMotion } from "framer-motion"
import type { ReactNode } from "react"

interface StaggerGridProps {
  children: ReactNode
  className?: string
}

const _containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
}

const _itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const },
  },
}

export function StaggerGrid({ children, className }: StaggerGridProps) {
  return (
    <div className={className ?? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8"}>
      {children}
    </div>
  )
}

export function StaggerGridItem({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-64px" }}
      transition={
        prefersReducedMotion ? { duration: 0 } : { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }
      }
      className={className}
    >
      {children}
    </motion.div>
  )
}
