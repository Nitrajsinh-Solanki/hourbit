import { ImageResponse } from "next/og";

export const alt = "Hour Bit — Your daily workspace.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", padding: "88px", background: "#F8F9FC", color: "#14162B", fontFamily: "Arial, sans-serif" }}>
        <div style={{ width: 184, height: 184, borderRadius: 44, background: "#EEF0FF", border: "2px solid #E3E6EF", display: "flex", alignItems: "center", justifyContent: "center", marginRight: 54 }}>
          <div style={{ width: 112, height: 112, borderRadius: 56, background: "#FFFFFF", border: "9px solid #4F46E5", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
            <div style={{ width: 8, height: 42, borderRadius: 8, background: "#4F46E5", position: "absolute", top: 12 }} />
            <div style={{ width: 38, height: 8, borderRadius: 8, background: "#4F46E5", position: "absolute", right: 7, top: 49 }} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 770 }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2 }}>Hour Bit</div>
          <div style={{ width: 150, height: 7, borderRadius: 7, background: "#4F46E5", marginTop: 26, marginBottom: 32 }} />
          <div style={{ fontSize: 36, fontWeight: 600, lineHeight: 1.2 }}>Your daily workspace.</div>
          <div style={{ fontSize: 23, color: "#5B6078", marginTop: 22, lineHeight: 1.5 }}>Work hours · Tasks · Diary · Quizzes · Typing · Expenses</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
