// app/layout.tsx
import type { Metadata, Viewport } from "next";
import { ReactNode } from "react";
import { Manrope, Syne } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { SITE_URL, AUTHOR } from "@/app/lib/seo";
import "./globals.css";

const syne = Syne({ subsets: ["latin"], display: "swap", variable: "--font-syne" });
const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-manrope" });
const iconVersion = "20261203";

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
  verification: {
    google: "google2da5ac569292214b",
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      {
        url: `/favicon.ico?v=${iconVersion}`,
        sizes: "64x64",
        type: "image/x-icon",
      },
      {
        url: `/icon.svg?v=${iconVersion}`,
        type: "image/svg+xml",
      },
    ],
    shortcut: [
      {
        url: `/favicon.ico?v=${iconVersion}`,
        type: "image/x-icon",
      },
    ],
    apple: [
      {
        url: `/apple-touch-icon.png?v=${iconVersion}`,
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${syne.variable} ${manrope.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#0a0a0f] text-[#e8e8f0]">
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
