import type { MetadataRoute } from "next";
import { siteUrl } from "@/site";

// Crawlers may read every page, and find them all in the sitemap. Until launch
// the layout's `robots` meta asks them not to index any: a crawler that obeys
// the meta has to load the page to see it, so this file keeps nothing out. At
// launch, removing that meta is enough for the pages to be indexed; this file
// and the sitemap stay as they are.
// A rule that names no crawler is for all of them: Next.js writes it as
// "User-Agent: *".
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
