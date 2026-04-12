"use client"

import type { ReactNode } from "react"
import { useEffect, useRef, useState } from "react"
import { TOURS_PAGE_SIZE } from "@/lib/constants"
import { StaggerGrid } from "./stagger-grid"

interface RevealableGridProps {
  cards: ReactNode[]
  pageSize?: number
  className?: string
}

export function RevealableGrid({
  cards,
  pageSize = TOURS_PAGE_SIZE,
  className,
}: RevealableGridProps) {
  const [visible, setVisible] = useState(pageSize)
  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (visible >= cards.length) return
    const el = sentinelRef.current
    if (!el) return
    let root: Element | null = null
    let parent = el.parentElement
    while (parent) {
      const { overflowY } = window.getComputedStyle(parent)
      if (overflowY === "auto" || overflowY === "scroll") {
        root = parent
        break
      }
      parent = parent.parentElement
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible((v) => Math.min(v + pageSize, cards.length))
      },
      { threshold: 0, root },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [visible, cards.length, pageSize])

  return (
    <StaggerGrid className={className}>
      {cards.slice(0, visible)}
      {visible < cards.length && <div ref={sentinelRef} className="col-span-full py-16" />}
    </StaggerGrid>
  )
}
