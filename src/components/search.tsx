"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "@/app/[lang]/search/page.module.css";
import type { Dictionary, Locale } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import { SearchForm } from "./search-form";

// What this code reads of Pagefind's browser module and of its results.
type Section = { title: string; url: string; excerpt: string; anchor?: object };
type Page = { meta: Record<string, string>; sub_results: Section[] };
type Pagefind = {
  options: (options: { excerptEllipsis: string }) => Promise<void>;
  init: () => Promise<void>;
  destroy: () => Promise<void>;
  search: (
    query: string,
    options: { filters: { kind: Kind } },
  ) => Promise<{ results: { data: () => Promise<Page> }[] }>;
};

// The groups, in the order they are shown: the reference before the lessons.
const kinds = ["reference", "glossary", "lesson"] as const;
type Kind = (typeof kinds)[number];
const caps = { reference: 5, glossary: 5, lesson: 8 };

type Row = { url: string; title: string; where?: string; excerpt: string };
type Groups = Record<Kind, Row[]>;

// Pagefind picks the index of <html lang> when it starts, and the language
// switch changes it without a reload: in another language it starts again.
let started: { lang: Locale; pagefind: Promise<Pagefind> } | undefined;
const start = (lang: Locale) => {
  if (started?.lang !== lang) started = { lang, pagefind: load() };
  return started.pagefind;
};
const load = async () => {
  const pagefind: Pagefind = await import(
    // Stryker disable next-line all: the bundle is written after the build; the URL is not code.
    /* webpackIgnore: true */ "/pagefind/pagefind.js" as string
  );
  // Forgets the language and the options of an earlier start.
  await pagefind.destroy();
  // A cut excerpt says it is cut.
  await pagefind.options({ excerptEllipsis: "…" });
  await pagefind.init();
  return pagefind;
};

// Three searches, one for each group, so each group is ranked on its own.
const find = async (lang: Locale, q: string) => {
  const pagefind = await start(lang);
  return Promise.all(
    kinds.map(async (kind) => {
      const { results } = await pagefind.search(q, { filters: { kind } });
      // Stryker disable next-line MethodExpression: the cap only limits how many fragments load; the rows shown are the same without it.
      return Promise.all(results.slice(0, 32).map((result) => result.data()));
    }),
  );
};

// Accents, case, hyphens and dots do not matter: "Schedule-To-Close",
// "schedule to close" and "scheduletoclose" are the same key, as "búsqueda"
// and "busqueda".
// Stryker disable next-line MethodExpression: both sides go through this function, so upper case works too.
const key = (text: string) => text.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

// The rows of each group, from the pages Pagefind found for each kind.
const group = (q: string, pages: Page[][]) => {
  const [reference, glossary, lesson] = pages;
  const words = q.split(/\s+/);
  const marks = (excerpt: string) =>
    [...excerpt.matchAll(/<mark>(.*?)<\/mark>/g)].map(([, mark]) => key(mark));
  // Pagefind falls back to a prefix for an unknown word ("airflow" marks "a").
  // A row stays when one of its marks starts like a word of the query.
  const found = (word: string, excerpt: string) =>
    marks(excerpt).some((mark) => mark.startsWith(key(word).slice(0, 4)));
  const matches = (section: Section) => words.some((word) => found(word, section.excerpt));
  // The words no section has: Pagefind left them out because they are nowhere on the site.
  const dropped = words.filter(
    (word) =>
      !pages.flat().some((page) => page.sub_results.some(({ excerpt }) => found(word, excerpt))),
  );
  // A heading that holds every word the site has comes first; otherwise
  // Pagefind's order, most hits first, stays.
  const named = (title: string) =>
    words.every((word) => dropped.includes(word) || key(title).includes(key(word)));
  const order = (a: Section, b: Section) => Number(named(b.title)) - Number(named(a.title));
  // The sections of the reference and the glossary, each one a row.
  const sections = (pages: Page[], where?: (page: Page) => string) =>
    pages
      .flatMap((page) =>
        page.sub_results
          .filter((section) => section.anchor && matches(section))
          .map((section) => ({ ...section, where: where?.(page) })),
      )
      .sort(order);
  // A lesson is four pages: one row for it, from the first page with a section
  // that matches, and its best section.
  const lessons = lesson
    .flatMap(({ meta, sub_results }) =>
      sub_results
        .filter(matches)
        .sort(order)
        .slice(0, 1)
        .map((section) => ({
          url: section.url,
          title: meta.title,
          where: [meta.lesson, ...(section.anchor ? [section.title] : [])].join(" · "),
          excerpt: section.excerpt,
        })),
    )
    .filter((row, index, rows) => rows.findIndex(({ title }) => title === row.title) === index);
  const groups: Groups = {
    reference: sections(reference, (page) => page.meta.title),
    glossary: sections(glossary),
    lesson: lessons,
  };
  return { groups, dropped };
};

type Answer = ReturnType<typeof group> | "loading" | "failed";

// The search page's results, below its form. It searches what ?q= holds, in
// the browser: the page itself is the same for every query.
export function Search({
  lang,
  t,
}: {
  lang: Locale;
  t: Omit<Dictionary["searchPage"], "noScript">;
}) {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  // Each query keeps its answer: one that comes late cannot show for another.
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  useEffect(() => {
    if (!q) return;
    const answer = (value: Answer) => setAnswers((answers) => ({ ...answers, [q]: value }));
    // After the first render, which leaves the status empty: a live region
    // that is in the page empty and then changes is announced, one that comes
    // with its text often is not.
    queueMicrotask(() => answer("loading"));
    find(lang, q).then(
      (pages) => answer(group(q, pages)),
      () => answer("failed"),
    );
  }, [lang, q]);

  const answer = answers[q];
  const found = typeof answer === "object" && answer;
  const counts = kinds.map(
    (kind) => [kind, Math.min(found ? found.groups[kind].length : 0, caps[kind])] as const,
  );
  const parts = counts
    .filter(([, n]) => n)
    .map(([kind, n]) => fill(t.part, { n, group: t.groups[kind] }));
  const status =
    answer === "loading"
      ? fill(t.loading, { q })
      : answer === "failed"
        ? t.unavailable
        : !found
          ? ""
          : !parts.length
            ? fill(t.none, { q })
            : [
                fill(t.results, { q, parts: parts.join(", ") }),
                ...(found.dropped.length
                  ? [fill(t.dropped, { words: found.dropped.map((word) => fill(t.word, { word })).join(", ") })]
                  : []),
              ].join(" ");
  const [first, second, third] = t.examples.map((example) => (
    <Link key={example} href={`/${lang}/search/?q=${example}`}>
      {example}
    </Link>
  ));

  return (
    <>
      <SearchForm lang={lang} label={t.label} submit={t.submit} query={q} focus={!q} />
      <p role="status" className={styles.status}>
        {status}
      </p>
      {!q && (
        <p className={styles.hint}>
          {fillNodes(t.hint, { examples: <>{first}, {second} {t.or} {third}</> })}
        </p>
      )}
      {answer === "failed" && (
        <>
          <p>{t.unavailableHelp}</p>
          <p className={styles.links}>
            <a href={`/${lang}/search/?${params}`}>{t.retry}</a>{" "}
            <a href={`/${lang}/reference/`}>{t.toReference}</a>
          </p>
        </>
      )}
      {found && !parts.length && (
        <>
          <p>{t.noneHelp}</p>
          <p className={styles.links}>
            <a href={`/${lang}/reference/glossary/`}>{t.glossaryLink}</a>{" "}
            <a href="https://docs.temporal.io/">{t.docs}</a>
          </p>
        </>
      )}
      {found &&
        counts.map(
          ([kind, n]) =>
            n > 0 && (
              <section key={kind} aria-labelledby={`group-${kind}`}>
                <h2 id={`group-${kind}`}>{t.groups[kind]}</h2>
                <ol className={styles.results}>
                  {found.groups[kind].slice(0, n).map(({ url, title, where, excerpt }) => (
                    <li key={url}>
                      <a href={url}>{title}</a>
                      {where && <p className={styles.where}>{where}</p>}
                      {/* Pagefind escapes the text of an excerpt and adds only <mark>. */}
                      <p className={styles.excerpt} dangerouslySetInnerHTML={{ __html: excerpt }} />
                    </li>
                  ))}
                </ol>
                {n < found.groups[kind].length && (
                  <p className={styles.more}>{fill(t.more, { n })}</p>
                )}
              </section>
            ),
        )}
    </>
  );
}
