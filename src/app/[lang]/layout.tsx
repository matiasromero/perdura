import type { Metadata } from "next";
import { fontVariables } from "@/fonts";
import { dictionaries, locales, type Locale } from "@/i18n";
import { siteUrl } from "@/site";
import "../globals.css";

// Any other first segment is a 404, served by global-not-found.
// Stryker disable next-line all: Next.js reads this value without running the code.
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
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
  const lang = (await params).lang as Locale;
  return (
    <html lang={lang} className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
