// app/layout.tsx
import type { Metadata, Viewport } from "next";
import { ReactNode } from "react";
import { Manrope } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { SITE_URL, AUTHOR } from "@/app/lib/seo";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-manrope" });

export const viewport: Viewport = {
  themeColor: "#0a0a0f",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "Hour Bit",
  title: {
    default: "Free Work Hours Tracker and Productivity Tools",
    template: "%s | Hour Bit",
  },
  description: "Track work hours, predict leave time, manage tasks and expenses, practise typing, take quizzes and journal in one productivity workspace.",
  authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
  creator: AUTHOR.name,
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={manrope.variable}>
      <body className="min-h-screen flex flex-col bg-[#0a0a0f] text-[#e8e8f0]">
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
