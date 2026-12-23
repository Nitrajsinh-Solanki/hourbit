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
          background: "linear-gradient(135deg, #0E1020 0%, #171A2E 100%)",
          color: "#ECEEFB",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            width: 190,
            height: 190,
            borderRadius: 48,
            background: "#171A2E",
            border: "2px solid #2A2E4A",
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
              background: "#ECEEFB",
              border: "10px solid #818CF8",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            <div style={{ width: 8, height: 38, borderRadius: 8, background: "#818CF8", position: "absolute", top: 12 }} />
            <div style={{ width: 34, height: 8, borderRadius: 8, background: "#818CF8", position: "absolute", right: 8, top: 48 }} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 78, fontWeight: 700, letterSpacing: -2 }}>Hour Bit</div>
          <div style={{ width: 172, height: 8, borderRadius: 8, background: "#818CF8", marginTop: 28, marginBottom: 36 }} />
          <div style={{ fontSize: 34, color: "#ECEEFB" }}>Work smarter. Track your day.</div>
          <div style={{ fontSize: 23, color: "#9AA0C0", marginTop: 24 }}>
            Work hours · Quizzes · Diary · Typing · Expenses
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
