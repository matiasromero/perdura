import type { Metadata } from "next";
import { date, referenceTexts } from "@/components/reference";
import { SearchForm } from "@/components/search-form";
import { terms } from "@/content/glossary";
import { lessons } from "@/content/path";
import { sheet } from "@/content/reference";
import { checked, headings, latest, sections, tested } from "@/content/versions";
import { dictionaries, type Locale } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import { alternates, social } from "@/metadata";
import column from "@/components/column.module.css";
import styles from "./page.module.css";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/reference">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const { title, description } = dictionaries[lang].referencePage;
  return {
    title: `${title} · Perdura`,
    description,
    alternates: alternates(lang, "reference/"),
    ...social(lang, "reference/"),
  };
}

// What each page of the reference answers, and the search over all of it.
export default async function ReferencePage({ params }: PageProps<"/[lang]/reference">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  const path = <a href={`/${lang}/path/`}>{t.inSentence.path}</a>;
  const page = (name: string) => `/${lang}/reference/${name}/`;

  return (
    <main id="content" className={`${column.column} ${styles.reference}`}>
      <h1>{t.referencePage.title}</h1>
      <p className={column.lead}>{t.referencePage.lead}</p>
      <SearchForm lang={lang} label={t.searchPage.label} submit={t.searchPage.submit} />
      <noscript>
        <p className={styles.hint}>{fillNodes(t.referencePage.noScript, { path })}</p>
      </noscript>
      {/* role="list": the CSS takes the bullets away, and Safari then stops
          saying these are lists. */}
      <ul className={styles.rows} role="list">
        <li>
          <h2>
            <a href={page("timeouts-and-retries")}>{t.sheet.title}</a>
          </h2>
          <p>{t.referencePage.timeouts}</p>
          <ul className={styles.inline} role="list">
            {sheet.map(({ id }) => (
              <li key={id}>
                <a href={`${page("timeouts-and-retries")}#${id}`}>
                  {referenceTexts[lang].sections[id]}
                </a>
              </li>
            ))}
          </ul>
        </li>
        <li>
          <h2>
            <a href={page("glossary")}>{t.glossary.title}</a>
          </h2>
          <p>
            {fill(t.referencePage.glossary, {
              count: terms.length,
              first: terms[0].name,
              last: terms[terms.length - 1].name,
            })}
          </p>
        </li>
        <li>
          <h2>
            <a href={page("versions")}>{t.versions.title}</a>
          </h2>
          <p className={styles.facts}>
            {fill(t.referencePage.versions, {
              ...tested,
              count: lessons.filter((lesson) => lesson.tested).length,
              total: lessons.length,
              date: date(lang, checked, { dateStyle: "long" }),
              latestServer: latest.server.version,
              latestCli: latest.cli.version,
            })}
          </p>
          <ul className={styles.inline} role="list">
            {sections.map((id) => (
              <li key={id}>
                <a href={`${page("versions")}#${id}`}>{headings[lang][id]}</a>
              </li>
            ))}
          </ul>
        </li>
      </ul>
      <p className={styles.closing}>{fillNodes(t.referencePage.closing, { path })}</p>
    </main>
  );
}
