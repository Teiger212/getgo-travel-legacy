"use client"

import { Headset, ShieldCheck, Star, Users } from "lucide-react"
import { Counter } from "@/components/animations/counter"

interface Stat {
  value?: string | null
  label?: string | null
}

// Stats come from Sanity without icons; assigned by position to match the design.
const STAT_ICONS = [Users, Star, ShieldCheck, Headset]

function parseStatValue(value: string): { number: number; prefix: string; suffix: string } | null {
  const match = value.match(/^([^0-9]*)([0-9,.]+)(.*)$/)
  if (!match) return null
  const num = Number.parseFloat(match[2].replace(/,/g, ""))
  if (Number.isNaN(num)) return null
  return { number: num, prefix: match[1], suffix: match[3] }
}

export function StatsStrip({ stats }: { stats: Stat[] }) {
  if (!stats.length) return null

  return (
    <section
      className="border-b border-border/60 bg-background"
      aria-label="Why travelers trust us"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-6 px-4 py-6 sm:px-6 lg:grid-cols-4 lg:px-8">
        {stats.map((stat, i) => {
          const Icon = STAT_ICONS[i % STAT_ICONS.length]
          const parsed = parseStatValue(stat.value ?? "")
          return (
            <div key={stat.label} className="flex items-center justify-center gap-3">
              <Icon
                className="size-7 shrink-0 text-foreground/70"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-base font-bold leading-tight text-foreground sm:text-lg">
                  {parsed ? (
                    <Counter
                      target={parsed.number}
                      prefix={parsed.prefix}
                      suffix={parsed.suffix}
                      duration={1.8}
                      delay={i * 0.15}
                    />
                  ) : (
                    stat.value
                  )}
                </p>
                <p className="truncate text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
