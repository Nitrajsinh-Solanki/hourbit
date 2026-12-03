// app/(public)/page.tsx
import type { Metadata } from "next";
import HomePage from "../components/HomePage";
import AutoRedirect from "../components/AutoRedirect";

const siteUrl = "https://hourbit-web.vercel.app";
const portfolioUrl = "https://nitrajsinh-solanki.vercel.app/";

export const metadata: Metadata = {
  title: "Free Work Hours Tracker, Leave Calculator & Productivity Tools",
  description:
    "Hour Bit brings together a work hours tracker with leave-time estimates, knowledge quizzes, a private diary, typing speed tests, and an expense tracker in one simple app.",
  authors: [{ name: "Nitrajsinh Solanki", url: portfolioUrl }],
  creator: "Nitrajsinh Solanki",
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Hour Bit",
    title: "Hour Bit — Work Smarter. Track Your Day.",
    description:
      "Track work hours, calculate leave time, take quizzes, write privately, test typing speed, and manage expenses.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Hour Bit — Work smarter. Track your day.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Hour Bit — Work Smarter. Track Your Day.",
    description:
      "Work hours, quizzes, diary, typing tests, and expenses in one productivity app.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${portfolioUrl}#person`,
      name: "Nitrajsinh Solanki",
      url: portfolioUrl,
      sameAs: [
        portfolioUrl,
        "https://github.com/Nitrajsinh-Solanki",
        "https://www.linkedin.com/in/nitrajsinh-solanki-647b11293",
        "https://x.com/Nitrajsinh_S",
      ],
    },
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "Hour Bit",
      url: siteUrl,
      logo: `${siteUrl}/apple-touch-icon.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "Hour Bit",
      url: siteUrl,
      publisher: { "@id": `${siteUrl}/#organization` },
      description:
        "A productivity app for work-hour tracking, quizzes, journaling, typing practice, and expense tracking.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${siteUrl}/#application`,
      name: "Hour Bit",
      url: siteUrl,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any device with a modern web browser",
      description:
        "A web-based productivity app with work-hour tracking, leave-time estimates, quizzes, a private diary, typing tests, and expense tracking.",
      author: { "@id": `${portfolioUrl}#person` },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      publisher: { "@id": `${siteUrl}/#organization` },
    },
  ],
};

export default function Page() {
  return (
    <>
      <AutoRedirect />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <HomePage />
    </>
  );
}
