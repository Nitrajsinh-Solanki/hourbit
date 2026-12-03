// app/layout.tsx
import type { Metadata, Viewport } from "next";
import { ReactNode } from "react";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const siteUrl = "https://hourbit-web.vercel.app";

export const viewport: Viewport = {
  themeColor: "#0a0a0f",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Hour Bit",
  title: {
    default: "Free Work Hours Tracker & Productivity Tools",
    template: "%s | Hour Bit",
  },
  description:
    "Track work hours, calculate your leave time, take knowledge quizzes, keep a private diary, test typing speed, and manage daily expenses with Hour Bit.",
  authors: [{ name: "Nitrajsinh Solanki", url: "https://nitrajsinh-solanki.vercel.app/" }],
  creator: "Nitrajsinh Solanki",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#0a0a0f] text-[#e8e8f0]">
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
