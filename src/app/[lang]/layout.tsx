import type { Metadata } from "next";
import { fontVariables } from "@/fonts";
import { dictionaries, locales, requireLocale } from "@/i18n";
import { siteUrl } from "@/site";
import "../globals.css";

// Any other first segment is a 404, served by global-not-found.
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const lang = requireLocale((await params).lang);
  const { title, description } = dictionaries[lang];
  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    // Remove at launch: the site has no lessons yet.
    robots: { index: false },
  };
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const lang = requireLocale((await params).lang);
  return (
    <html lang={lang} className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
