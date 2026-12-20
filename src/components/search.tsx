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
const key = (text: string) => text.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

// What Pagefind marked in an excerpt, mark by mark.
const marked = (excerpt: string) => [...excerpt.matchAll(/<mark>(.*?)<\/mark>/g)].map(([, mark]) => mark);
// Whether a word is among some marks, or among the words of a heading: their
// pieces are each one whole, its parts between signs, and those parts cut
// where a small letter meets a capital ("ApplicationFailure.nonRetryable("
// gives "nonRetryable" and "Retryable", "1.28.0" gives "1280"), each as a key.
// A short word must be a piece: "to" is in "Schedule-To-Close", not in "todo",
// and "id" in "Workflow Id", not in "Idempotencia". A longer one only has to
// start like one, as Pagefind finds "reintenta" for "reintentos". A final "s"
// may be a plural of a piece of two letters or more: "apis" is marked by
// "API", but "es" is not by "E".
const holds = (tokens: string[], word: string) => {
  const w = key(word);
  return tokens
    .flatMap((token) => {
      const parts = token.split(/[^\p{L}\p{N}]/u);
      return [token, ...parts, ...parts.flatMap((part) => part.split(/(?<=\p{Ll})(?=\p{Lu})/u))];
    })
    .map(key)
    .some(
      (piece) =>
        (w.length < 4 ? piece === w : piece.startsWith(w.slice(0, 4))) ||
        (piece.length > 1 && `${piece}s` === w),
    );
};

// Pagefind keeps one object for each page and every search writes its marks on
// it, so two searches at once read each other's. A search starts when the one
// before it has ended, whatever its end.
let line: Promise<unknown> = Promise.resolve();
const find = (...args: Parameters<typeof search>) => {
  const answer = line.then(() => search(...args)).catch((error: unknown) => {
    // The next search starts Pagefind again: the network may be back, or the
    // index new.
    started = undefined;
    throw error;
  });
  line = answer.catch(() => {});
  return answer;
};

// The answer to a query: its rows, and the words of it the site does not have.
// `names` holds, as JSON, the Spanish names of each term of the glossary by the
// address of its entry.
const search = async (lang: Locale, q: string, stopWords: string, names: string) => {
  const { pagefind, hash } = await start(lang);
  const pages = async (query: string, filters: { kind?: Kind }) => {
    const { results } = await pagefind.search(query, { filters });
    // A word on most pages would load the fragment of every page. A lesson is
    // four pages, so 32 pages hold at least the eight lessons a group shows.
    return Promise.all(results.slice(0, 32).map((result) => result.data()));
  };
  // The words between white space, each once whatever its case: "Kafka" and
  // "kafka" are one word, the first one typed. A lone sign is not a word.
  const typed = q
    .split(/\s/)
    .filter((word, index, all) => key(word) && all.findIndex((other) => key(other) === key(word)) === index);
  // Pagefind requires every word and ranks by all of them, so a word that says
  // nothing ("que", "the") would push out what the others find. It is left out
  // of the search without a word about it.
  const said = (word: string) => !stopWords.split(" ").includes(key(word));
  const words = typed.filter(said);
  // Pagefind does not drop a word it does not know: it shortens it until
  // something starts like it ("airflow" becomes "ai") and requires that too.
  // So each word is first searched alone, and the site has it when a section
  // marks it. One word after another: their searches share pages, and each
  // must read its own marks.
  const has = async (word: string) =>
    (await pages(word, {})).some(({ sub_results }) =>
      sub_results.some(({ excerpt }) => holds(marked(excerpt), word)),
    );
  const kept: string[] = [];
  const dropped: string[] = [];
  for (const word of words) {
    if (await has(word)) {
      kept.push(word);
      continue;
    }
    // A compound the site writes apart ("at-least-once") is searched by its
    // words, the parts between signs, when the site has every one of them.
    // Otherwise it is left out as typed: some of its parts would find
    // something else. A word without signs is its only part. It is searched
    // twice, and the second time from pages the browser already has.
    const parts = [...word.matchAll(/[\p{L}\p{N}]+/gu)].map(([part]) => part).filter(said);
    let all = parts.length > 0;
    for (const part of parts) all &&= await has(part);
    if (all) kept.push(...parts);
    else dropped.push(word);
  }
  // A search made only of words that say nothing can only mean a heading
  // that is that search ("Who does what"): its words are searched, and only
  // such a heading is a row.
  const only = !words.length;
  const sent = only ? typed : kept;
  // Three searches, one for each group, so each group is ranked on its own.
  // They may run together: each asks for one kind, and a page has one kind,
  // so they never share a page.
  const groups = group(
    typed,
    sent,
    only,
    JSON.parse(names),
    await Promise.all(kinds.map((kind) => (sent.length ? pages(sent.join(" "), { kind }) : []))),
  );
  // A tab left open across a release searches an index that is gone, and
  // finds nothing: that is not an answer.
  if (!Object.values(groups).flat().length && (await published(lang)) !== hash)
    throw new Error();
  return { groups, dropped };
};

// The address of a lesson's first page, from the address of any of its pages.
const firstPage = (url: string) => `${url.split("/").slice(0, 4).join("/")}/`;

// The rows of each group, from the pages Pagefind found for each kind, for
// the words searched and all the words typed.
const group = (
  typed: string[],
  words: string[],
  only: boolean,
  names: Record<string, string[]>,
  [reference, glossary, lesson]: Page[][],
): Groups => {
  // A section's score: how many of the words its excerpt marks.
  const score = (section: Section, list = words) =>
    list.filter((word) => holds(marked(section.excerpt), word)).length;
  // A section is named by its heading, and a term of the glossary by its
  // Spanish names too.
  const named = (section: Section, text: string) =>
    key(section.title) === key(text) || names[section.url]?.some((name) => key(name) === key(text));
  // The search names a section by the words searched or by all the words
  // typed: "política de reintentos" holds a word that says nothing.
  const query = (section: Section) => Number([words, typed].some((list) => named(section, list.join(""))));
  const heading = (section: Section) =>
    words.filter((word) => holds(section.title.split(/\s/), word)).length;
  // The section the search names comes first; then the heading that holds
  // more of its words, a section under a heading before the top of a page,
  // and the top of a lesson's first page, where its row opens, before the top
  // of another of its pages. Then the section that marks more of the words
  // typed: a word left out is still a piece of a mark, as "with" of
  // "Update-With-Start". Then the one with more hits. Pagefind gives the
  // sections of a page in page order, which stays last.
  const opens = (section: Section) => Number(section.url === firstPage(section.url));
  const order = (a: Section, b: Section) =>
    query(b) - query(a) ||
    heading(b) - heading(a) ||
    Number(!!b.anchor) - Number(!!a.anchor) ||
    opens(b) - opens(a) ||
    score(b, typed) - score(a, typed) ||
    b.locations.length - a.locations.length;
  // The rows of a group: its sections that mark the most words, and those
  // `also` takes. In a search of words that say nothing, the sections it names.
  const best = <S extends Section>(sections: S[], also?: (section: S) => boolean) => {
    const top = Math.max(1, ...sections.map((section) => score(section)));
    return sections.filter((section) => (only ? query(section) : score(section) === top || also?.(section)));
  };
  // The sections of the reference and the glossary, each one a row. When no
  // heading holds every word searched, the search may name two things
  // ("signal query"): a section whose heading is one of the words is a row too.
  const sections = (pages: Page[], where?: (page: Page) => string) => {
    const all = pages.flatMap((page) =>
      page.sub_results
        .filter((section) => section.anchor)
        .map((section) => ({ ...section, where: where?.(page) })),
    );
    const several = !all.some((section) => heading(section) === words.length);
    return best(all, (section) => several && words.some((word) => key(section.title) === key(word))).sort(
      order,
    );
  };
  // A lesson is four pages with one title: one row for it, its best section.
  // The top of a page has the lesson's title for heading, and on the first
  // page its number: a lesson whose title names the search opens at its start,
  // and the row names only its number. The lesson whose row the search names
  // comes first, then the one whose row marks more of the words typed (the
  // one that writes "Start-To-Close" before one that holds "start" and "close"
  // apart); between equals, Pagefind's order stays.
  const lessons = best(
    [...new Set(lesson.map(({ meta }) => meta.title))].map(
      (title) =>
        lesson
          .filter(({ meta }) => meta.title === title)
          .flatMap(({ meta, sub_results }) => sub_results.map((section) => ({ ...section, meta })))
          .sort((a, b) => score(b) - score(a) || order(a, b))[0],
    ),
  )
    .sort((a, b) => query(b) - query(a) || score(b, typed) - score(a, typed))
    .map(({ url, title, anchor, excerpt, meta }) => ({
      url: anchor ? url : firstPage(url),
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
  names,
}: {
  lang: Locale;
  t: Omit<Dictionary["searchPage"], "noScript" | "title" | "description">;
  // A string, the same from one render to the next: a new render does not
  // start the search again.
  names: string;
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
    find(lang, q, t.stopWords, names).then(answer, () => answer("failed"));
  }, [lang, q, t.stopWords, names]);
  // The field follows the address, after the browser's Back or a link to
  // another search, only while it still shows the last search. A search lands
  // a moment after Enter, and what the reader types meanwhile is theirs to
  // send: it is never written over. A phone's keyboard may leave a space after
  // the last word, and the query has none, so the field is compared without
  // it. It stays the same field, so the focus stays in it.
  const field = useRef<HTMLInputElement>(null);
  const shown = useRef(q);
  useEffect(() => {
    if (field.current!.value.trim() === shown.current) field.current!.value = q;
    shown.current = q;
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
