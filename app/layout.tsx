// app/layout.tsx
import type { Metadata, Viewport } from "next";
import { ReactNode } from "react";
import { Manrope } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { SITE_URL, AUTHOR } from "@/app/lib/seo";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-manrope" });

export const viewport: Viewport = {
  themeColor: "#4F46E5",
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

const themeBootstrap = `try{var t=localStorage.getItem("hourbit-theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={manrope.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
