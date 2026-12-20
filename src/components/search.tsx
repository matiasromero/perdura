"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import styles from "@/app/[lang]/search/page.module.css";
import type { Dictionary, Locale } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import { SearchForm } from "./search-form";

// What this code reads of Pagefind's browser module and of its results.
type Section = { title: string; url: string; excerpt: string; anchor?: object; locations: number[] };
type Page = { meta: Record<string, string>; sub_results: Section[] };
type Pagefind = {
  options: (options: { excerptEllipsis: string }) => Promise<void>;
  init: () => Promise<void>;
  destroy: () => Promise<void>;
  search: (
    query: string,
    options: { filters: { kind?: Kind } },
  ) => Promise<{ results: { data: () => Promise<Page> }[] }>;
};

// The groups, in the order they are shown: the reference before the lessons.
const kinds = ["reference", "glossary", "lesson"] as const;
type Kind = (typeof kinds)[number];
const caps = { reference: 5, glossary: 5, lesson: 8 };

type Row = { url: string; title: string; where?: string; excerpt: string };
type Groups = Record<Kind, Row[]>;

// The index the site publishes now, named by the hash of its language.
const published = async (lang: Locale): Promise<string> =>
  (await (await fetch("/pagefind/pagefind-entry.json")).json()).languages[lang].hash;

// Pagefind picks the index of <html lang> when it starts, and the language
// switch changes it without a reload: in another language it starts again.
let started: { lang: Locale; ready: ReturnType<typeof load> } | undefined;
const start = (lang: Locale) => {
  if (started?.lang !== lang) started = { lang, ready: load(lang) };
  return started.ready;
};
const load = async (lang: Locale) => {
  const pagefind: Pagefind = await import(
    /* webpackIgnore: true */ "/pagefind/pagefind.js" as string
  );
  // Forgets the language and the options of an earlier start.
  await pagefind.destroy();
  // A cut excerpt says it is cut.
  await pagefind.options({ excerptEllipsis: "…" });
  await pagefind.init();
  // The index it started with, to tell later that a release replaced it.
  return { pagefind, hash: await published(lang) };
};

// Accents, case, hyphens and dots do not matter: "búsqueda" and "busqueda"
// are the same key.
// Stryker disable next-line MethodExpression: both sides go through this function, so upper case works too.
const key = (text: string) => text.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

// The pieces of what Pagefind marked in an excerpt: each mark whole, its parts
// between signs, and those parts cut where a small letter meets a capital.
// "ApplicationFailure.nonRetryable(" gives "nonRetryable" and "Retryable",
// "1.28.0" gives "1280", each as a key.
const pieces = (excerpt: string) =>
  [...excerpt.matchAll(/<mark>(.*?)<\/mark>/g)].flatMap(([, mark]) => {
    const parts = mark.split(/[^\p{L}\p{N}]/u);
    return [mark, ...parts, ...parts.flatMap((part) => part.split(/(?<=\p{Ll})(?=\p{Lu})/u))]
      .map(key)
      .filter(Boolean);
  });
// Whether an excerpt marks a word. A short word must be a piece: "to" is in
// "Schedule-To-Close", not in "todo". A longer one only has to start like one,
// as Pagefind finds "reintenta" for "reintentos". A final "s" may be a plural:
// "apis" is marked by "API".
const marks = (excerpt: string, word: string) => {
  const w = key(word);
  return pieces(excerpt).some(
    (piece) => (w.length < 4 ? piece === w : piece.startsWith(w.slice(0, 4))) || `${piece}s` === w,
  );
};

// The answer to a query: its rows, and the words of it the site does not have.
const find = async (lang: Locale, q: string) => {
  const { pagefind, hash } = await start(lang);
  const pages = async (query: string, filters: { kind?: Kind }) => {
    const { results } = await pagefind.search(query, { filters });
    // Stryker disable next-line MethodExpression: the cap only limits how many fragments load; the rows shown are the same without it.
    return Promise.all(results.slice(0, 32).map((result) => result.data()));
  };
  // The words between white space, each once. A lone sign is not a word.
  const words = [...new Set(q.split(/\s/).filter(key))];
  // Pagefind does not drop a word it does not know: it shortens it until
  // something starts like it ("airflow" becomes "ai") and requires that too.
  // So each word is first searched alone, and the site has it when a section
  // marks it.
  const on = await Promise.all(
    words.map(async (word) =>
      (await pages(word, {})).some(({ sub_results }) =>
        sub_results.some(({ excerpt }) => marks(excerpt, word)),
      ),
    ),
  );
  const kept = words.filter((_, index) => on[index]);
  // Three searches, one for each group, so each group is ranked on its own.
  const groups = group(
    kept,
    await Promise.all(kinds.map((kind) => (kept.length ? pages(kept.join(" "), { kind }) : []))),
  );
  // A tab left open across a release searches an index that is gone, and
  // finds nothing: that is not an answer.
  if (!Object.values(groups).flat().length && (await published(lang)) !== hash)
    throw new Error();
  return { groups, dropped: words.filter((_, index) => !on[index]) };
};

// The rows of each group, from the pages Pagefind found for each kind.
const group = (words: string[], [reference, glossary, lesson]: Page[][]): Groups => {
  // The words that decide which sections are rows: those of four letters or
  // more, as a short word is everywhere, or all of them when none is that long.
  const long = words.filter((word) => key(word).length >= 4);
  const deciding = long.length ? long : words;
  const marked = (section: Section, list = deciding) =>
    list.filter((word) => marks(section.excerpt, word)).length;
  const query = (section: Section) => Number(key(section.title) === key(words.join("")));
  const heading = (section: Section) =>
    deciding.filter((word) => key(section.title).includes(key(word))).length;
  // The section whose heading is the query comes first; then the heading that
  // holds more deciding words, the section that marks more words of the query,
  // and the one with more hits. Pagefind gives the sections of a page in page
  // order, which stays last.
  const order = (a: Section, b: Section) =>
    query(b) - query(a) ||
    heading(b) - heading(a) ||
    marked(b, words) - marked(a, words) ||
    b.locations.length - a.locations.length;
  // The rows of a group: its sections that mark the most deciding words.
  const best = <S extends Section>(sections: S[]) => {
    const top = Math.max(1, ...sections.map((section) => marked(section)));
    return sections.filter((section) => marked(section) === top);
  };
  // The sections of the reference and the glossary, each one a row.
  const sections = (pages: Page[], where?: (page: Page) => string) =>
    best(
      pages.flatMap((page) =>
        page.sub_results
          .filter((section) => section.anchor)
          .map((section) => ({ ...section, where: where?.(page) })),
      ),
    ).sort(order);
  // A lesson is four pages with one title: one row for it, its best section.
  // One under a heading goes before the top of a page, which holds only the
  // title, and on the first page the number: that row opens the lesson at its
  // start and names only its number. The lessons keep Pagefind's order.
  const lessons = best(
    [...new Set(lesson.map(({ meta }) => meta.title))].map(
      (title) =>
        lesson
          .filter(({ meta }) => meta.title === title)
          .flatMap(({ meta, sub_results }) => sub_results.map((section) => ({ ...section, meta })))
          .sort(
            (a, b) =>
              marked(b) - marked(a) || Number(!!b.anchor) - Number(!!a.anchor) || order(a, b),
          )[0],
    ),
  ).map(({ url, title, anchor, excerpt, meta }) => ({
    url: anchor ? url : `${url.split("/").slice(0, 4).join("/")}/`,
    title: meta.title,
    where: anchor ? `${meta.lesson} · ${title}` : meta.lesson.split(" · ")[0],
    excerpt,
  }));
  return {
    reference: sections(reference, (page) => page.meta.title),
    glossary: sections(glossary),
    lesson: lessons,
  };
};

type Answer = Awaited<ReturnType<typeof find>> | "loading" | "failed";

// The search page's results, below its form. It searches what ?q= holds, in
// the browser: the page itself is the same for every query.
export function Search({
  lang,
  t,
}: {
  lang: Locale;
  t: Omit<Dictionary["searchPage"], "noScript" | "title" | "description">;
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
    find(lang, q).then(answer, () => {
      // The next query starts again: the network may be back, or the index new.
      started = undefined;
      answer("failed");
    });
  }, [lang, q]);
  // The field shows what the address holds, after a search and after the
  // browser's Back. It stays the same field, so the focus stays in it.
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    field.current!.value = q;
  }, [q]);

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
    <Link key={example} href={`/${lang}/search/?q=${encodeURIComponent(example)}`}>
      {example}
    </Link>
  ));

  return (
    <>
      <SearchForm lang={lang} label={t.label} submit={t.submit} query={q} focus={!q} field={field} />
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
                <ol className={styles.results} role="list">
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
