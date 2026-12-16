import type { Metadata } from "next";
import type { Locale } from "./i18n";

// Canonical URL and translations of a page. `page` is its path after the language.
export function alternates(lang: Locale, page: string): Metadata["alternates"] {
  return {
    canonical: `/${lang}/${page}`,
    languages: { es: `/es/${page}`, en: `/en/${page}`, "x-default": page ? `/en/${page}` : "/" },
  };
}
