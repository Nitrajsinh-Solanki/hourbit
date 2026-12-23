import { ImageResponse } from "next/og";
import { PUBLIC_PAGES } from "@/app/lib/publicPages";

export const runtime = "edge";
export const alt = "Hour Bit productivity tool";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type ImageProps = {
  params: Promise<{ slug: string }>;
};

export default async function OpenGraphImage({ params }: ImageProps) {
  const { slug } = await params;
  const page = PUBLIC_PAGES[slug];
  const title = page?.title ?? "Hour Bit";
  const description = page?.description ?? "A productivity workspace for everyday work and personal tools.";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "#0E1020",
          color: "#ECEEFB",
          fontFamily: "Arial, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: "680px",
            height: "680px",
            right: "-180px",
            top: "-300px",
            borderRadius: "50%",
            background: "color-mix(in srgb, #818CF8 20%, transparent)",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: "18px", zIndex: 1 }}>
          <div
            style={{
              width: "58px",
              height: "58px",
              borderRadius: "18px",
              background: "#818CF8",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "34px",
              fontWeight: 800,
            }}
          >
            H
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
            <span style={{ fontSize: "30px", fontWeight: 800, letterSpacing: "-1px" }}>Hour Bit</span>
            <span style={{ fontSize: "16px", color: "#9AA0C0", letterSpacing: "3px", textTransform: "uppercase" }}>Work and everyday tools</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "1000px", zIndex: 1 }}>
          <div style={{ fontSize: title.length > 42 ? "48px" : "58px", lineHeight: 1.08, fontWeight: 800, letterSpacing: "-2px" }}>
            {title}
          </div>
          <div style={{ fontSize: "25px", lineHeight: 1.35, color: "#ECEEFB", maxHeight: "112px", overflow: "hidden" }}>
            {description}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #2A2E4A", paddingTop: "24px", color: "#9AA0C0", fontSize: "19px", zIndex: 1 }}>
          <span>Free productivity workspace</span>
          <span>hourbit-web.vercel.app</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
