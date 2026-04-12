import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Pick a random element from an array, or null if empty */
export function pickRandomFeaturedCard<T>(arr: T[] | null | undefined): T | null {
  if (!arr?.length) return null
  return arr[Math.floor(Math.random() * arr.length)]
}

/** Extract LQIP string from Sanity asset metadata (typed as {} by typegen) */
export function getLqip(obj: unknown): string | undefined {
  if (obj && typeof obj === "object" && "lqip" in obj && typeof obj.lqip === "string") {
    return obj.lqip
  }
  return undefined
}
