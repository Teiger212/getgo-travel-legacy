import { ImageResponse } from "next/og"

export const runtime = "edge"

export async function GET() {
  return new ImageResponse(
    <div
      style={{
        fontSize: 96,
        background: "white",
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 32,
        color: "#0F766E",
        fontWeight: 800,
        fontFamily: "sans-serif",
        letterSpacing: "-2px",
      }}
    >
      GT
    </div>,
    { width: 192, height: 192 },
  )
}
