"use client"

import dynamic from "next/dynamic"
import type { ComponentProps } from "react"
import type { Counter as CounterType } from "./counter"
import type { FadeIn as FadeInType } from "./fade-in"
import type {
  StaggerChildren as StaggerChildrenType,
  StaggerItem as StaggerItemType,
} from "./stagger-children"

export const FadeIn = dynamic<ComponentProps<typeof FadeInType>>(
  () => import("./fade-in").then((mod) => ({ default: mod.FadeIn })),
  { ssr: false },
)

export const StaggerChildren = dynamic<ComponentProps<typeof StaggerChildrenType>>(
  () => import("./stagger-children").then((mod) => ({ default: mod.StaggerChildren })),
  { ssr: false },
)

export const StaggerItem = dynamic<ComponentProps<typeof StaggerItemType>>(
  () => import("./stagger-children").then((mod) => ({ default: mod.StaggerItem })),
  { ssr: false },
)

export const Counter = dynamic<ComponentProps<typeof CounterType>>(
  () => import("./counter").then((mod) => ({ default: mod.Counter })),
  { ssr: false },
)
