import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/app/lib/seo";
import { PUBLIC_PAGES, PUBLIC_PAGE_SLUGS } from "@/app/lib/publicPages";

const PUBLIC_PATHS = ["/", ...PUBLIC_PAGE_SLUGS.map((slug) => `/${slug}`)];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => {
    const slug = path.slice(1);
    const updated = slug ? PUBLIC_PAGES[slug]?.updated : undefined;
    return {
      url: absoluteUrl(path),
      ...(updated ? { lastModified: new Date(`${updated}T00:00:00.000Z`) } : {}),
    };
  });
}
