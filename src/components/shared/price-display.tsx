import { cn } from "@/lib/utils"

export interface PriceDisplayProps {
  price: number
  prefix?: string
  suffix?: string
  size?: "sm" | "md" | "lg"
  className?: string
}

const sizeMap: Record<NonNullable<PriceDisplayProps["size"]>, string> = {
  sm: "text-xl",
  md: "text-2xl",
  lg: "text-3xl",
}

export function PriceDisplay({
  price,
  prefix,
  suffix,
  size = "sm",
  className,
}: PriceDisplayProps) {
  return (
    <div className={cn("flex items-baseline gap-1", className)}>
      {prefix && <span className="text-sm text-muted-foreground">{prefix}</span>}
      <span className={cn("font-bold text-foreground", sizeMap[size])}>${price}</span>
      {suffix && <span className="text-sm font-normal text-muted-foreground">{suffix}</span>}
    </div>
  )
}
