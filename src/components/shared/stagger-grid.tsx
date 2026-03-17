"use client"

import { type ReactNode } from "react"
import { motion } from "framer-motion"

interface StaggerGridProps {
  children: ReactNode
  className?: string
}

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const },
  },
}

export function StaggerGrid({ children, className }: StaggerGridProps) {
  return (
    <motion.div
      className={
        className ??
        "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
      }
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-64px" }}
      variants={containerVariants}
    >
      {children}
    </motion.div>
  )
}

export function StaggerGridItem({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <motion.div variants={itemVariants} className={className}>
      {children}
    </motion.div>
  )
}
