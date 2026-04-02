"use client"

import { useReducedMotion } from "framer-motion"
import { useEffect, useState } from "react"

export function ReadingProgress({ articleSelector }: { articleSelector: string }) {
  const [progress, setProgress] = useState(0)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (reducedMotion) return
    const article = document.querySelector(articleSelector)
    if (!article) return

    const update = () => {
      const rect = article.getBoundingClientRect()
      const articleTop = window.scrollY + rect.top
      const articleHeight = article.scrollHeight
      const scrolled = window.scrollY - articleTop
      const pct = Math.min(
        100,
        Math.max(0, (scrolled / (articleHeight - window.innerHeight)) * 100),
      )
      setProgress(pct)
    }

    // Initialize on mount (handles restored scroll position)
    update()

    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [reducedMotion, articleSelector])

  if (reducedMotion) return null

  return (
    <div
      className="fixed top-0 left-0 h-1 bg-primary z-50 transition-none"
      style={{ width: `${progress}%` }}
      role="progressbar"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
    />
  )
}
