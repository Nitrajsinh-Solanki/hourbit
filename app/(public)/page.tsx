// app/(public)/page.tsx
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";
import HomePage, { HOME_FAQS } from "@/app/components/HomePage";
import { AUTHOR, absoluteUrl } from "@/app/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Hour Bit — Free Work Hours Tracker & Leave Time Calculator" },
  description: "Track work hours, predict leave time, manage tasks and expenses, practise typing, take quizzes and journal in one free account.",
  authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
  creator: AUTHOR.name,
  alternates: { canonical: absoluteUrl("/") },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: absoluteUrl("/"),
    siteName: "Hour Bit",
    title: "Hour Bit — Work Smarter. Track Your Day.",
    description: "Track work hours, calculate leave time, plan tasks, take quizzes, write privately and manage expenses.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Hour Bit — Work smarter. Track your day." }],
  },
  twitter: {
    card: "summary_large_image",
    creator: "@Nitrajsinh_S",
    title: "Hour Bit — Work Smarter. Track Your Day.",
    description: "Work hours, tasks, quizzes, diary, typing practice and expense tracking in one workspace.",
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
      description: "A productivity workspace for work-hour tracking, tasks, quizzes, journaling, typing practice and expense tracking.",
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
      description: "A web-based productivity app with work-hour tracking, leave-time estimates, tasks, quizzes, a private diary, typing tests and expense tracking.",
      featureList: [
        "Work hours tracking and leave-time prediction",
        "Brain Quiz with categories, levels and XP",
        "Private online diary",
        "Typing speed test and history",
        "Personal expense tracking",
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
  // A valid session cookie should skip the public landing page entirely.
  const token = (await cookies()).get("token")?.value;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
        role?: string;
      };
      redirect(decoded.role === "admin" ? "/admin" : "/dashboard");
    } catch (error) {
      // Next.js redirect() throws internally; rethrow it rather than swallowing it.
      if (error && typeof error === "object" && "digest" in error && String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")) {
        throw error;
      }
      // Expired/invalid token: render the public landing page normally.
    }
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <HomePage />
    </>
  );
}
