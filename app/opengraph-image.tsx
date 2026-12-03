import { ImageResponse } from "next/og";

export const alt = "Hour Bit — Work smarter. Track your day.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: "96px",
          background: "linear-gradient(135deg, #0a0a0f 0%, #151326 100%)",
          color: "#f5f6ff",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            width: 190,
            height: 190,
            borderRadius: 48,
            background: "#11111e",
            border: "2px solid #302b59",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginRight: 56,
          }}
        >
          <div
            style={{
              width: 112,
              height: 112,
              borderRadius: 56,
              background: "#f5f6ff",
              border: "10px solid #7c6ef3",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            <div style={{ width: 8, height: 38, borderRadius: 8, background: "#22d3a0", position: "absolute", top: 12 }} />
            <div style={{ width: 34, height: 8, borderRadius: 8, background: "#7c6ef3", position: "absolute", right: 8, top: 48 }} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 78, fontWeight: 700, letterSpacing: -2 }}>Hour Bit</div>
          <div style={{ width: 172, height: 8, borderRadius: 8, background: "#7c6ef3", marginTop: 28, marginBottom: 36 }} />
          <div style={{ fontSize: 34, color: "#c4c4d8" }}>Work smarter. Track your day.</div>
          <div style={{ fontSize: 23, color: "#85859f", marginTop: 24 }}>
            Work hours · Quizzes · Diary · Typing · Expenses
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
