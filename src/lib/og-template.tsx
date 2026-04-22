import { readFileSync } from "node:fs"
import path from "node:path"
import { ImageResponse } from "next/og"

// OG image spec
export const OG_SIZE = { width: 1200, height: 630 } as const
export const OG_CONTENT_TYPE = "image/png"

// Brand tokens — see docs/DESIGN.md
const EMERALD = "#0F766E"
const GOLDEN = "#D97706"
const PARCHMENT = "#f5f0e8"
const MIDNIGHT = "#134E4A"
const NEUTRAL_DARK = "#1c1c1c"
const NEUTRAL_MID = "#4b5563"

// Assets inlined at render time so ImageResponse (satori) can draw them.
// Fonts are vendored in /public/fonts/og/ because the upstream Google Fonts
// gstatic URLs rotate version segments (v35 → v37, etc.) and 404 without notice,
// which makes satori parse the 404 HTML as OpenType and crash every OG route.
const LOGO_PATH = path.join(process.cwd(), "public/images/logo.svg")
const LORA_BOLD_PATH = path.join(process.cwd(), "public/fonts/og/Lora-Bold.ttf")
const JAKARTA_MEDIUM_PATH = path.join(process.cwd(), "public/fonts/og/PlusJakartaSans-Medium.ttf")

function readLogo(): string {
  try {
    return readFileSync(LOGO_PATH, "utf8")
  } catch {
    return ""
  }
}

function loadFonts() {
  const loraBold = readFileSync(LORA_BOLD_PATH)
  const jakartaMedium = readFileSync(JAKARTA_MEDIUM_PATH)
  return [
    { name: "Lora", data: loraBold, style: "normal" as const, weight: 700 as const },
    { name: "Jakarta", data: jakartaMedium, style: "normal" as const, weight: 500 as const },
  ]
}

interface RenderOgOptions {
  title: string
  subtitle?: string
  brandName: string
  accentLabel?: string
}

export async function renderOgImage({
  title,
  subtitle,
  brandName,
  accentLabel,
}: RenderOgOptions): Promise<ImageResponse> {
  const fonts = loadFonts()
  const logoSvg = readLogo()
  const logoDataUri = logoSvg
    ? `data:image/svg+xml;base64,${Buffer.from(logoSvg).toString("base64")}`
    : null

  const displayTitle = title.length > 90 ? `${title.slice(0, 87).trim()}…` : title
  const displaySubtitle = subtitle
    ? subtitle.length > 180
      ? `${subtitle.slice(0, 177).trim()}…`
      : subtitle
    : undefined

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "row",
        backgroundColor: PARCHMENT,
        fontFamily: "Jakarta",
        position: "relative",
      }}
    >
      {/* Left content column */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "80px",
          width: "720px",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            textTransform: "uppercase",
            letterSpacing: "3px",
            color: EMERALD,
            fontSize: "18px",
            fontWeight: 500,
          }}
        >
          <span>{brandName}</span>
          {accentLabel ? (
            <span style={{ color: NEUTRAL_MID, letterSpacing: "2px" }}>{accentLabel}</span>
          ) : null}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          <h1
            style={{
              fontFamily: "Lora",
              fontWeight: 700,
              fontSize: displayTitle.length > 50 ? "56px" : "68px",
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
              color: NEUTRAL_DARK,
              margin: 0,
            }}
          >
            {displayTitle}
          </h1>
          {displaySubtitle ? (
            <p
              style={{
                fontSize: "24px",
                lineHeight: 1.4,
                color: NEUTRAL_MID,
                margin: 0,
                fontWeight: 500,
              }}
            >
              {displaySubtitle}
            </p>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "18px",
            color: MIDNIGHT,
            fontWeight: 500,
          }}
        >
          <span
            style={{ width: "40px", height: "2px", backgroundColor: GOLDEN, display: "flex" }}
          />
          <span>Vietnam · curated by a local team</span>
        </div>
      </div>

      {/* Right mark column */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          flex: 1,
          gap: "28px",
          paddingRight: "48px",
        }}
      >
        {logoDataUri ? (
          // biome-ignore lint/performance/noImgElement: ImageResponse only supports <img>
          <img src={logoDataUri} width={320} height={320} alt={brandName} />
        ) : (
          <div
            style={{
              width: "320px",
              height: "320px",
              borderRadius: "9999px",
              backgroundColor: EMERALD,
              display: "flex",
            }}
          />
        )}
      </div>

      {/* Bottom accent bar */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: "8px",
          backgroundColor: GOLDEN,
          display: "flex",
        }}
      />
    </div>,
    {
      ...OG_SIZE,
      fonts,
    },
  )
}
