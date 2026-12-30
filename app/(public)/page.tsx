// app/(public)/page.tsx
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAuth } from "@/app/lib/authGuard";
import HomePage, { HOME_FAQS } from "@/app/components/HomePage";
import { AUTHOR, absoluteUrl } from "@/app/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Hour Bit — Free Work Hours Tracker & Leave Time Calculator" },
  description: "Track work hours, predict leave time, chat with Hourbit AI, review expenses with AI, manage tasks, practise typing, take quizzes and journal in one free account.",
  authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
  creator: AUTHOR.name,
  alternates: { canonical: absoluteUrl("/") },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: absoluteUrl("/"),
    siteName: "Hour Bit",
    title: "Hour Bit — Work Smarter. Track Your Day.",
    description: "Track work hours, calculate leave time, chat with Hourbit AI, review expenses with AI, plan tasks, take quizzes and journal.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Hour Bit — Work smarter. Track your day." }],
  },
  twitter: {
    card: "summary_large_image",
    creator: "@Nitrajsinh_S",
    title: "Hour Bit — Work Smarter. Track Your Day.",
    description: "Work hours, Hourbit AI chat, AI expense reviews, tasks, quizzes, diary and typing practice in one workspace.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${AUTHOR.url}#person`,
      name: AUTHOR.name,
      url: AUTHOR.url,
      sameAs: [
        AUTHOR.url,
        "https://github.com/Nitrajsinh-Solanki",
        "https://www.linkedin.com/in/nitrajsinh-solanki-647b11293",
        "https://x.com/Nitrajsinh_S",
      ],
    },
    {
      "@type": "Organization",
      "@id": `${absoluteUrl("/")}#organization`,
      name: "Hour Bit",
      url: absoluteUrl("/"),
      logo: absoluteUrl("/icon.svg"),
      sameAs: ["https://github.com/Nitrajsinh-Solanki/hourbit"],
    },
    {
      "@type": "WebSite",
      "@id": `${absoluteUrl("/")}#website`,
      name: "Hour Bit",
      url: absoluteUrl("/"),
      publisher: { "@id": `${absoluteUrl("/")}#organization` },
      description: "A productivity workspace for work-hour tracking, Hourbit AI chat, AI expense reviews, tasks, quizzes, journaling and typing practice.",
    },
    {
      "@type": "FAQPage",
      "@id": `${absoluteUrl("/")}#faq`,
      mainEntity: HOME_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${absoluteUrl("/")}#application`,
      name: "Hour Bit",
      url: absoluteUrl("/"),
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any device with a modern web browser",
      description: "A web-based productivity app with work-hour tracking, leave-time estimates, Hourbit AI chat, AI-powered monthly expense reviews, tasks, quizzes, a private diary and typing tests.",
      featureList: [
        "Work hours tracking and leave-time prediction",
        "Brain Quiz with categories, levels and XP",
        "Private online diary",
        "Typing speed test and history",
        "Personal expense tracking",
        "AI-powered monthly expense review and budgeting observations",
        "Hourbit AI chat assistant",
        "Daily To-Do List",
        "Public leave-time calculator",
      ],
      author: { "@id": `${AUTHOR.url}#person` },
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@id": `${absoluteUrl("/")}#organization` },
    },
  ],
};

export default async function Page() {
  // Validate the full session (including account status, device ban and token version)
  // before showing the public landing page. This runs server-side, so there is no
  // client-side sign-in flash or click required for an existing session.
  const auth = await requireAuth();
  if (auth.ok) {
    redirect(auth.payload.role === "admin" ? "/admin" : "/dashboard");
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <HomePage />
    </>
  );
}
