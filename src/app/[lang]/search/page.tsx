import type { Metadata } from "next";
import { Suspense } from "react";
import { Search } from "@/components/search";
import { SearchForm } from "@/components/search-form";
import { dictionaries, type Locale } from "@/i18n";
import { fillNodes } from "@/i18n/fill";
import { alternates } from "@/metadata";
import column from "@/components/column.module.css";
import styles from "./page.module.css";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/search">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const { title, description } = dictionaries[lang].searchPage;
  return { title: `${title} · Perdura`, description, alternates: alternates(lang, "search/") };
}

// The page is the same for every query: the search runs in the browser, which
// reads ?q=. Without JavaScript only the form is there, and a line that says why.
export default async function SearchPage({ params }: PageProps<"/[lang]/search">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  const { noScript, ...texts } = t.searchPage;
  return (
    <main id="content" className={`${column.column} ${styles.search}`}>
      <h1>{texts.title}</h1>
      <Suspense fallback={<SearchForm lang={lang} label={texts.label} submit={texts.submit} />}>
        <Search lang={lang} t={texts} />
      </Suspense>
      <noscript>
        <p className={styles.hint}>
          {fillNodes(noScript, {
            reference: <a href={`/${lang}/reference/`}>{t.inSentence.reference}</a>,
            path: <a href={`/${lang}/path/`}>{t.inSentence.path}</a>,
          })}
        </p>
      </noscript>
    </main>
  );
}
