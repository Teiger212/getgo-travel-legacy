import { cn } from "@/lib/utils"

export function GoogleBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-4 w-4 shrink-0"
      >
        <path
          d="M15.68 8.18c0-.57-.05-1.12-.15-1.64H8v3.1h4.3a3.68 3.68 0 0 1-1.6 2.41v2h2.58c1.51-1.4 2.4-3.45 2.4-5.87Z"
          fill="#4285F4"
        />
        <path
          d="M8 16c2.16 0 3.97-.72 5.3-1.94l-2.59-2a5.07 5.07 0 0 1-7.56-2.66H.56v2.06A8 8 0 0 0 8 16Z"
          fill="#34A853"
        />
        <path
          d="M3.15 9.4a4.82 4.82 0 0 1 0-2.8V4.54H.56a8 8 0 0 0 0 6.92l2.59-2.06Z"
          fill="#FBBC05"
        />
        <path
          d="M8 3.18a4.33 4.33 0 0 1 3.07 1.2l2.3-2.3A7.72 7.72 0 0 0 8 0 8 8 0 0 0 .56 4.54l2.59 2.06A4.77 4.77 0 0 1 8 3.18Z"
          fill="#EA4335"
        />
      </svg>
      <span className="text-xs font-medium text-muted-foreground">Google</span>
    </span>
  )
}

export function TripAdvisorBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-4 w-4 shrink-0"
      >
        <circle cx="5" cy="9" r="3.5" stroke="#00AF87" strokeWidth="1.2" fill="none" />
        <circle cx="5" cy="9" r="1.2" fill="#00AF87" />
        <circle cx="11" cy="9" r="3.5" stroke="#00AF87" strokeWidth="1.2" fill="none" />
        <circle cx="11" cy="9" r="1.2" fill="#00AF87" />
        <path d="M8 4.5 4.5 2h7L8 4.5Z" fill="#00AF87" />
        <path d="M1.5 5.5C2.5 4 3.5 3.5 5 3.5" stroke="#00AF87" strokeWidth="1.2" fill="none" />
        <path d="M14.5 5.5C13.5 4 12.5 3.5 11 3.5" stroke="#00AF87" strokeWidth="1.2" fill="none" />
      </svg>
      <span className="text-xs font-medium text-muted-foreground">TripAdvisor</span>
    </span>
  )
}

export function PlatformBadge({
  platform,
  className,
}: { platform: string; className?: string }) {
  if (platform === "google") return <GoogleBadge className={className} />
  if (platform === "tripadvisor") return <TripAdvisorBadge className={className} />
  return null
}
