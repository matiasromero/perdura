import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { fontVariables } from "@/fonts";
import { dictionaries, locales, type Locale } from "@/i18n";
import { social } from "@/metadata";
import { key } from "@/progress/store";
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
  const { skip, mainNav, path, nav, languageNav, account } = dictionaries[lang];
  return (
    // The first script marks <html> before React reads it.
    <html lang={lang} className={fontVariables} suppressHydrationWarning>
      <body>
        {/* Before anything is drawn, whether this browser is signed in: the
            header's link says so without changing once the page is shown. It
            looks again when another tab signs in or out: on a page without
            progress, nothing else does. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function look(){var data=document.documentElement.dataset;delete data.account;try{if(JSON.parse(localStorage.getItem(${JSON.stringify(key)})).owner)data.account="in"}catch(e){}addEventListener("storage",look)})()`,
          }}
        />
        <Header
          lang={lang}
          t={{ skip, mainNav, path, nav, languageNav, account: { signIn: account.signIn, yours: account.yours } }}
          languages={locales.map((locale) => ({
            locale,
            name: dictionaries[locale].languageName,
          }))}
        />
        {children}
        <Footer lang={lang} t={dictionaries[lang]} />
      </body>
    </html>
  );
}
