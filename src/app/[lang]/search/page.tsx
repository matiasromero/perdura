import type { Metadata } from "next";
import { Suspense } from "react";
import { Search } from "@/components/search";
import { SearchForm } from "@/components/search-form";
import { glossaryEs } from "@/content/glossary.es";
import { dictionaries, type Locale } from "@/i18n";
import { fillNodes } from "@/i18n/fill";
import { alternates, social } from "@/metadata";
import column from "@/components/column.module.css";
import styles from "./page.module.css";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/search">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const { title, description } = dictionaries[lang].searchPage;
  return {
    title: `${title} · Perdura`,
    description,
    alternates: alternates(lang, "search/"),
    ...social(lang, "search/"),
  };
}

// The names a Spanish speaker gives the terms of the glossary ("reintento" for
// Retry), by the address of each entry: a section of a lesson with the same id
// is not the term. The English glossary has none.
const names: Record<Locale, Record<string, readonly string[]>> = {
  es: Object.fromEntries(
    Object.entries(glossaryEs).map(([id, { spanish }]) => [`/es/reference/glossary/#${id}`, spanish]),
  ),
  en: {},
};

// The page is the same for every query: the search runs in the browser, which
// reads ?q=. Without JavaScript only the form is there, and a line that says why.
export default async function SearchPage({ params }: PageProps<"/[lang]/search">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  // The island gets only the texts it shows: the description is for the metadata.
  const { noScript, title, description, ...texts } = t.searchPage;
  return (
    <main id="content" className={`${column.column} ${styles.search}`}>
      <h1>{title}</h1>
      <Suspense fallback={<SearchForm lang={lang} label={texts.label} submit={texts.submit} />}>
        <Search lang={lang} t={texts} names={JSON.stringify(names[lang])} />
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
