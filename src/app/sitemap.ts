import type { MetadataRoute } from "next";
import { lessons } from "@/content/path";
import { lessonPath, stages } from "@/content/stages";
import { locales } from "@/i18n";
import { alternates } from "@/metadata";
import { siteUrl } from "@/site";

// Every page, by its path after the language: the home page, the path, the
// reference, search, the account, privacy and each stage of each lesson. The
// diploma is not for a search engine: whoever comes from one has none yet.
const pages = [
  "",
  "path/",
  "reference/",
  "reference/timeouts-and-retries/",
  "reference/glossary/",
  "reference/versions/",
  "search/",
  "account/",
  "privacy/",
  ...lessons.flatMap(({ slug }) => stages.map((stage) => lessonPath(slug, stage))),
];

// Each page in each language, with the same translations as its <head>.
export default function sitemap(): MetadataRoute.Sitemap {
  return locales.flatMap((lang) =>
    pages.map((page) => {
      const { canonical, languages } = alternates(lang, page);
      return {
        url: `${siteUrl}${canonical}`,
        alternates: {
          languages: Object.fromEntries(
            Object.entries(languages).map(([hreflang, path]) => [hreflang, `${siteUrl}${path}`]),
          ),
        },
      };
    }),
  );
}
