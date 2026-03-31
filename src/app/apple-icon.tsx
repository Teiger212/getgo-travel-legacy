import { ImageResponse } from "next/og"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        fontSize: 88,
        background: "#0F766E",
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 36,
        color: "white",
        fontWeight: 800,
        fontFamily: "sans-serif",
        letterSpacing: "-2px",
      }}
    >
      GT
    </div>,
    { ...size },
  )
}
