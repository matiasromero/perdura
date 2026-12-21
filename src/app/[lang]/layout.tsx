import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { fontVariables } from "@/fonts";
import { dictionaries, locales, type Locale } from "@/i18n";
import { social } from "@/metadata";
import { siteUrl } from "@/site";
import "../globals.css";

// Any other first segment is a 404, served by global-not-found.
// Stryker disable next-line all: Next.js reads this value without running the code.
export const dynamicParams = false;

// Stryker disable next-line all: mutation tests skip prerendering, the only user of this.
export const generateStaticParams = () => locales.map((lang) => ({ lang }));

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const { title, description } = dictionaries[lang];
  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    // The home page's: every other page sets its own.
    ...social(lang, ""),
    // Remove at launch. robots.txt lets crawlers in, so that they read this.
    robots: { index: false },
  };
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const lang = (await params).lang as Locale;
  const { skip, mainNav, path, nav, languageNav } = dictionaries[lang];
  return (
    <html lang={lang} className={fontVariables}>
      <body>
        <Header
          lang={lang}
          t={{ skip, mainNav, path, nav, languageNav }}
          languages={locales.map((locale) => ({
            locale,
            name: dictionaries[locale].languageName,
          }))}
        />
        {children}
        <Footer t={dictionaries[lang]} />
      </body>
    </html>
  );
}
