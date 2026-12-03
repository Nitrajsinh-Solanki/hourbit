import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/app/lib/seo";
import { PUBLIC_PAGE_SLUGS } from "@/app/lib/publicPages";

const PUBLIC_PATHS = ["/", ...PUBLIC_PAGE_SLUGS.map((slug) => `/${slug}`)];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: absoluteUrl(path) }));
}
