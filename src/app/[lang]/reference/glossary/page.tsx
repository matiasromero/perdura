import type { Metadata } from "next";
import { Fragment } from "react";
import { code } from "@/components/code-block";
import { withCode } from "@/components/question";
import { lessonNumber, list, referenceTexts, Reviewed } from "@/components/reference";
import { terms, type TermId } from "@/content/glossary";
import { glossaryEn } from "@/content/glossary.en";
import { glossaryEs } from "@/content/glossary.es";
import { lessonPath } from "@/content/stages";
import { dictionaries, type Locale } from "@/i18n";
import { fill } from "@/i18n/fill";
import { alternates, social } from "@/metadata";
import column from "@/components/column.module.css";
import styles from "./page.module.css";

type Props = PageProps<"/[lang]/reference/glossary">;

// Only the Spanish page says how each term is said in Spanish.
const glossary: Record<Locale, Record<TermId, { definition: string; spanish?: readonly string[] }>> =
  { es: glossaryEs, en: glossaryEn };

// The terms by their first letter. The data is in alphabetical order already.
const letters = Object.entries(Object.groupBy(terms, ({ name }) => name[0]));

const names = Object.fromEntries(terms.map(({ id, name }) => [id, name]));

// Its path after the language.
const page = "reference/glossary/";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const { title, description } = dictionaries[lang].glossary;
  return {
    title: `${title} · Perdura`,
    description: fill(description, { count: terms.length }),
    alternates: alternates(lang, page),
    ...social(lang, page),
  };
}

export default async function GlossaryPage({ params }: Props) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  const text = referenceTexts[lang];
  // A term can point at a section of the sheet or at one row of its tables.
  const sheetTitles: Record<string, string> = { ...text.sections, ...text.rows };

  return (
    <main
      id="content"
      className={`${column.column} ${styles.glossary}`}
      data-pagefind-body=""
      data-pagefind-filter="kind:glossary"
    >
      <h1>{t.glossary.title}</h1>
      <p className={column.lead}>
        {fill(t.glossary.lead, {
          count: terms.length,
          first: terms[0].name,
          last: terms[terms.length - 1].name,
        })}
      </p>
      {/* Back here from every letter: on a phone the page is very long. Pagefind
          skips a nav by itself; the attribute says so where the page is read. */}
      <nav
        id="letters"
        className={styles.letters}
        aria-label={t.glossary.letters}
        data-pagefind-ignore=""
      >
        <ul>
          {letters.map(([letter]) => (
            <li key={letter}>
              <a href={`#letter-${letter.toLowerCase()}`}>{letter}</a>
            </li>
          ))}
        </ul>
      </nav>
      <nav className={styles.index} aria-label={t.glossary.terms} data-pagefind-ignore="">
        <ul>
          {terms.map(({ id, name }) => (
            <li key={id}>
              <a href={`#${id}`}>{name}</a>
            </li>
          ))}
        </ul>
      </nav>
      {letters.map(([letter, group]) => (
        <section key={letter} id={`letter-${letter.toLowerCase()}`} className={styles.letter}>
          {/* A letter is no part of the term before it, which search would join it to. */}
          <h2 data-pagefind-ignore="">{letter}</h2>
          {group!.map((term) => {
            const { definition, spanish = [] } = glossary[lang][term.id];
            return (
              <Fragment key={term.id}>
                <h3 id={term.id}>{term.name}</h3>
                {(spanish.length > 0 || term.code.length > 0) && (
                  <p className={styles.names}>
                    {spanish.length > 0 && `${t.glossary.spanish} ${spanish.join(", ")}. `}
                    {term.code.length > 0 && (
                      <>
                        {t.glossary.code} {list(term.code.map((name) => code({ children: name })))}.
                      </>
                    )}
                  </p>
                )}
                <p>{withCode(definition)}</p>
                <p className={styles.about} data-pagefind-ignore="">
                  {t.glossary.taught}
                  {" "}
                  <a href={`/${lang}/${lessonPath(term.taught)}`}>{lessonNumber[term.taught]}</a>
                  .{" "}
                  {"sheet" in term && (
                    <>
                      {t.glossary.sheet}{" "}
                      <a href={`/${lang}/reference/timeouts-and-retries/#${term.sheet}`}>
                        {sheetTitles[term.sheet]}
                      </a>
                      {/* A question keeps its own mark, with no full stop after it. */}
                      {sheetTitles[term.sheet].endsWith("?") ? "" : "."}{" "}
                    </>
                  )}
                  {t.glossary.related}{" "}
                  {list(term.related.map((id) => <a key={id} href={`#${id}`}>{names[id]}</a>))}.{" "}
                  {/* Every term's link says the same: its name tells them apart in a list of links. */}
                  <a
                    href={`https://docs.temporal.io/${term.doc}`}
                    aria-label={`${t.glossary.doc}: ${term.name}`}
                  >
                    {t.glossary.doc}
                  </a>
                </p>
              </Fragment>
            );
          })}
          <p className={styles.toLetters} data-pagefind-ignore="">
            <a href="#letters">{t.glossary.toLetters}</a>
          </p>
        </section>
      ))}
      <Reviewed lang={lang} title={t.glossary.title} page={page} />
    </main>
  );
}
