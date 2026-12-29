import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LeaveTimeCalculator from "@/app/components/LeaveTimeCalculator";
import GuestTypingTest from "@/app/components/GuestTypingTest";
import GuestQuiz from "@/app/components/GuestQuiz";
import { JsonLd } from "@/app/components/JsonLd";
import { PUBLIC_PAGES, PUBLIC_PAGE_SLUGS } from "@/app/lib/publicPages";
import { absoluteUrl, pageMetadata, SITE_NAME, AUTHOR } from "@/app/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return PUBLIC_PAGE_SLUGS.map((slug) => ({ slug }));
}

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = PUBLIC_PAGES[slug];
  if (!page) return {};
  return pageMetadata({ title: page.title, description: page.description, path: `/${page.slug}` });
}

export default async function PublicInfoPage({ params }: PageProps) {
  const { slug } = await params;
  const page = PUBLIC_PAGES[slug];
  if (!page) notFound();

  const pageUrl = absoluteUrl(`/${page.slug}`);
  const updatedLabel = page.updated
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${page.updated}T00:00:00.000Z`))
    : null;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        name: page.title,
        description: page.description,
        url: pageUrl,
        isPartOf: { "@id": `${absoluteUrl("/")}#website` },
        author: { "@id": `${AUTHOR.url}#person` },
        publisher: { "@id": `${absoluteUrl("/")}#organization` },
        ...(page.updated ? { dateModified: page.updated } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: page.title, item: pageUrl },
        ],
      },
      ...(["calculator", "typing", "quiz"].includes(page.kind ?? "") ? [{
        "@type": "WebApplication",
        "@id": `${pageUrl}#application`,
        name: page.title,
        url: pageUrl,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any device with a modern web browser",
        browserRequirements: "Requires JavaScript enabled",
        isAccessibleForFree: true,
        author: { "@id": `${AUTHOR.url}#person` },
        publisher: { "@id": `${absoluteUrl("/")}#organization` },
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      }] : []),
      ...(page.faqs?.length ? [{
        "@type": "FAQPage",
        mainEntity: page.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      }] : []),
    ],
  };

  return (
    <article className="min-h-[70vh] bg-background px-5 py-14 text-foreground sm:px-8 sm:py-20">
      <div className="mx-auto max-w-4xl">
        <JsonLd data={structuredData} />
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-muted">
          <Link href="/" className="transition hover:text-foreground">Home</Link>
          <span aria-hidden="true" className="mx-2">/</span>
          <span aria-current="page" className="text-muted">{page.title}</span>
        </nav>
        <header className="max-w-3xl">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.22em] text-primary">{page.eyebrow}</p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">{page.heading}</h1>
          <p className="mt-6 text-base leading-8 text-muted sm:text-lg">{page.intro}</p>
        </header>

        {page.kind === "calculator" && <LeaveTimeCalculator />}
        {page.kind === "typing" && <GuestTypingTest />}
        {page.kind === "quiz" && <GuestQuiz />}

        <div className="mt-12 space-y-10">
          {page.sections.map((section) => (
            <section key={section.heading} className="border-t border-border pt-8">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">{section.heading}</h2>
              {section.paragraphs.length > 0 && (
                <div className="mt-4 space-y-4 text-[15px] leading-8 text-muted">
                  {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </div>
              )}
              {section.steps && section.steps.length > 0 && (
                <ol className="mt-5 list-decimal space-y-2 pl-6 text-[15px] leading-8 text-muted">
                  {section.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              )}
              {section.table && (
                <div role="region" aria-label={section.table.caption || "Comparison table"} tabIndex={0} className="mt-5 overflow-x-auto overscroll-x-contain rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                  <p className="border-b border-border px-4 py-2 text-xs text-muted sm:hidden">Swipe horizontally to see all columns.</p>
                  <table className="w-full min-w-[34rem] text-left text-sm">
                    <caption className="px-4 py-3 text-left text-xs text-muted">{section.table.caption}</caption>
                    <thead className="bg-surface text-foreground">
                      <tr>{section.table.headers.map((header) => <th key={header} scope="col" className="px-4 py-3 font-semibold">{header}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-border text-muted">
                      {section.table.rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {row.map((cell, cellIndex) => cellIndex === 0
                            ? <th key={cellIndex} scope="row" className="px-4 py-3 font-medium text-foreground">{cell}</th>
                            : <td key={cellIndex} className="px-4 py-3">{cell}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {section.bullets && <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {section.bullets.map((item) => <li key={item} className="flex gap-3 rounded-xl border border-border bg-surface p-4 text-sm text-foreground"><span aria-hidden="true" className="text-success">✓</span><span>{item}</span></li>)}
              </ul>}
            </section>
          ))}
        </div>

        {page.faqs && <section className="mt-14 border-t border-border pt-9" aria-labelledby="faq-title">
          <h2 id="faq-title" className="text-2xl font-semibold text-foreground">Frequently asked questions</h2>
          <div className="mt-6 divide-y divide-border">
            {page.faqs.map((faq) => <article key={faq.question} className="py-5"><h3 className="text-base font-semibold text-foreground">{faq.question}</h3><p className="mt-2 text-sm leading-7 text-muted">{faq.answer}</p></article>)}
          </div>
        </section>}

        {page.related && <nav aria-label="Related Hour Bit pages" className="mt-14 border-t border-border pt-9">
          <h2 className="text-xl font-semibold text-foreground">Explore more from Hour Bit</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {page.related.map((relatedSlug) => {
              const related = PUBLIC_PAGES[relatedSlug];
              return related ? <Link key={relatedSlug} href={`/${relatedSlug}`} className="rounded-full border border-border-strong px-4 py-2 text-sm text-foreground transition hover:border-primary hover:text-foreground">{related.title}</Link> : null;
            })}
          </div>
        </nav>}

        {page.kind !== "trust" && <section className="mt-12 rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-foreground">{page.kind === "calculator" ? "Want to keep a daily work record?" : "Bring your daily tools together"}</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
            {page.kind === "calculator"
              ? "Create an account to record work sessions, breaks and attendance history in the Hour Bit dashboard."
              : "Create a free Hour Bit account to use the full dashboard and keep your own records in one workspace."}
          </p>
          <Link href="/auth/register" className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-hover">Create an account</Link>
        </section>}

        <p className="mt-12 text-xs text-muted">
          {updatedLabel && <><span>Updated {updatedLabel} · </span></>}
          Built by <a href={AUTHOR.url} className="underline underline-offset-4 hover:text-foreground">{AUTHOR.name}</a>.
        </p>
      </div>
    </article>
  );
}
