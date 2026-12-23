import type { Metadata } from "next";
import { dictionaries, locales, type Locale } from "./i18n";

// Canonical URL and translations of a page. `page` is its path after the language.
export function alternates(lang: Locale, page: string) {
  return {
    canonical: `/${lang}/${page}`,
    languages: { es: `/es/${page}`, en: `/en/${page}`, "x-default": page ? `/en/${page}` : "/" },
  };
}

// A language as Open Graph writes it: language and territory. The Spanish of
// the site is that of Argentina.
const openGraphLocales: Record<Locale, string> = { es: "es_AR", en: "en_US" };

// What a link to the page shows where it is pasted (a chat, a social network):
// the site, the page's address and language, and the picture of that language,
// made by app/[lang]/share.png/route.tsx. The title and the description are the
// page's own: Next.js fills them in from its metadata. Every page names the
// picture: one that sets `openGraph` replaces the layout's whole object.
export function social(lang: Locale, page: string): Pick<Metadata, "openGraph" | "twitter"> {
  const { headline, title } = dictionaries[lang];
  return {
    openGraph: {
      type: "website",
      siteName: "Perdura",
      url: `/${lang}/${page}`,
      locale: openGraphLocales[lang],
      alternateLocale: locales.filter((other) => other !== lang).map((other) => openGraphLocales[other]),
      images: [
        {
          url: `/${lang}/share.png`,
          width: 1200,
          height: 630,
          type: "image/png",
          // What the picture says.
          alt: `${headline.join(" ")} ${title}`,
        },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}
