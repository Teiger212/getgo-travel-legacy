"use client"

import { useEffect, useState } from "react"
import type { TocHeading } from "@/lib/portable-text-toc"
import { cn } from "@/lib/utils"

interface TableOfContentsProps {
  headings: TocHeading[]
  label: string
  className?: string
}

export function TableOfContents({ headings, label, className }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string | null>(null)

  useEffect(() => {
    if (headings.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the topmost heading currently in view; fall back to the last one
        // we passed if nothing is in view.
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) {
          setActiveId(visible[0].target.id)
        }
      },
      { rootMargin: "-96px 0px -70% 0px", threshold: [0, 1] },
    )
    for (const h of headings) {
      const el = document.getElementById(h.id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [headings])

  if (headings.length < 3) return null

  return (
    <nav aria-label={label} className={className}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </p>
      <ul className="mt-3 space-y-2 border-l border-border">
        {headings.map((h) => {
          const isActive = activeId === h.id
          return (
            <li key={h.id} className={cn(h.level === 3 && "pl-4")}>
              <a
                href={`#${h.id}`}
                className={cn(
                  "block -ml-px border-l-2 border-transparent py-1 pl-4 text-sm leading-snug transition-colors",
                  isActive
                    ? "border-primary text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {h.text}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
