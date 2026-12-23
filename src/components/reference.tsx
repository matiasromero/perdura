import { Fragment, type ComponentProps, type ReactNode } from "react";
import { terms, type TermId } from "@/content/glossary";
import { glossaryEn } from "@/content/glossary.en";
import { glossaryEs } from "@/content/glossary.es";
import type { Slug } from "@/content/lessons";
import { lessons } from "@/content/path";
import {
  checkedSdk,
  releases,
  reviewed,
  sheet,
  unstable,
  type ReferenceText,
  type ReleaseId,
} from "@/content/reference";
import { referenceEn } from "@/content/reference.en";
import { referenceEs } from "@/content/reference.es";
import { lessonPath } from "@/content/stages";
import { checked, latest, patches, tested } from "@/content/versions";
import { dictionaries, type Locale } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import { issueUrl } from "@/site";
import { code } from "./code-block";
import { codeComponents } from "./example-code";
import { withCode } from "./question";
import { Table } from "./table";
import { keepUnits, Paragraph } from "./units";
import column from "./column.module.css";
import styles from "./reference.module.css";

export const referenceTexts: Record<Locale, ReferenceText> = { es: referenceEs, en: referenceEn };

// Only the Spanish glossary says how each term is said in Spanish.
export const glossaryTexts: Record<
  Locale,
  Record<TermId, { definition: string; spanish?: readonly string[] }>
> = { es: glossaryEs, en: glossaryEn };

// Each lesson's number, as "2.3", by its slug.
export const lessonNumber = Object.fromEntries(
  lessons.map(({ slug, number }) => [slug, number]),
) as Record<Slug, string>;

// A day of versions.ts in words. An ISO date is midnight UTC, and a build
// west of UTC would print the day before.
export const date = (lang: Locale, iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(lang, { ...options, timeZone: "UTC" }).format(new Date(iso));

// Items one after another, between commas.
export const list = (items: ReactNode[]) =>
  items.map((item, index) => (
    <Fragment key={index}>
      {index > 0 && ", "}
      {item}
    </Fragment>
  ));

// "Revisado el 19 de diciembre de 2026." The date stands apart, to move to the
// next line whole.
const reviewedOn = (lang: Locale, iso: string) =>
  fillNodes(dictionaries[lang].lesson.reviewed, {
    date: <span>{date(lang, iso, { dateStyle: "long" })}</span>,
  });

// The sheet's line under its lead: what was run, and what was read.
export function Tested({ lang }: { lang: Locale }) {
  const t = dictionaries[lang];
  return (
    <p className={column.tested} data-pagefind-ignore="">
      <a href={`/${lang}/reference/versions/#tested`}>{fill(t.sheet.tested, tested)}</a>{" "}
      {fill(t.sheet.checked, { sdk: checkedSdk })} {reviewedOn(lang, reviewed)}
    </p>
  );
}

// Where to say a page is wrong: a link to a new issue on GitHub about it, and
// what that asks of the reader. It closes the line that says when the page was
// checked, or is a line of its own where there is none. `title` names the page
// in the issue, and `path` is its address after the host.
export function Report({ lang, title, path }: { lang: Locale; title: string; path: string }) {
  const { report, reportAccount } = dictionaries[lang].lesson;
  return (
    <>
      <a className={styles.report} href={issueUrl(title, path)}>
        {report}
      </a>{" "}
      {reportAccount}
    </>
  );
}

// The last line of a reference page: when it was checked, and where to say it
// is wrong. The sheet and the glossary were read on `reviewed`; the versions
// page gives the day it read the releases. `page` is its path after the language.
export function Reviewed({
  lang,
  title,
  page,
  on = reviewed,
}: {
  lang: Locale;
  title: string;
  page: string;
  on?: string;
}) {
  return (
    <p className={column.tested} data-pagefind-ignore="">
      {reviewedOn(lang, on)} <Report lang={lang} title={title} path={`/${lang}/${page}`} />
    </p>
  );
}

// The sections of a page, under its lead. Like every nav, not for search.
export const Contents = ({ label, items }: { label: string; items: [string, string][] }) => (
  <nav className={styles.toc} aria-label={label} data-pagefind-ignore="">
    <ol>
      {items.map(([id, title]) => (
        <li key={id}>
          <a href={`#${id}`}>{title}</a>
        </li>
      ))}
    </ol>
  </nav>
);

// A release stage, or the Experimental marker, as a plain link to what it
// means. The name stays in English, as Temporal writes it.
export const Label = ({ lang, id }: { lang: Locale; id: ReleaseId }) => (
  <a className={styles.release} href={`/${lang}/reference/versions/#${id}`}>
    {releases[id]}
  </a>
);

// The recap's way into the reference, from the data: the words the lesson
// teaches, the sections of the sheet it explains and what it uses that is not
// stable yet. A list with nothing in it is left out, and so is the block when
// all three are. Plain links: a client navigation would not mark the target.
export function ReferenceBlock({ lang, slug }: { lang: Locale; slug: Slug }) {
  const t = dictionaries[lang];
  const text = referenceTexts[lang];
  const words = terms.filter(({ taught }) => taught === slug);
  const sections = sheet.filter(({ lesson }) => lesson === slug);
  const uses = unstable.filter(({ lessons }) => (lessons as readonly Slug[]).includes(slug));
  const groups = [
    {
      title: t.lesson.newTerms,
      count: words.length,
      items: list(
        words.map(({ id, name }) => {
          const word = glossaryTexts[lang][id].spanish?.[0];
          return (
            <Fragment key={id}>
              <a href={`/${lang}/reference/glossary/#${id}`}>{name}</a>
              {word && ` (${word})`}
            </Fragment>
          );
        }),
      ),
    },
    {
      title: fill(t.lesson.sheet, { sheet: t.sheet.title }),
      count: sections.length,
      items: (
        <ul>
          {sections.map(({ id }) => (
            <li key={id}>
              <a href={`/${lang}/reference/timeouts-and-retries/#${id}`}>{text.sections[id]}</a>
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: t.lesson.unstable,
      count: uses.length,
      items: (
        <ul>
          {uses.map(({ id, release }) => (
            <li key={id}>
              <a href={`/${lang}/reference/versions/#unstable`}>{withCode(text.unstable[id].name)}</a>
              : <Label lang={lang} id={release} />
            </li>
          ))}
        </ul>
      ),
    },
  ];
  const shown = groups.filter(({ count }) => count > 0);
  if (!shown.length) return null;
  return (
    <>
      <h2 id="reference" data-pagefind-ignore="">
        {t.lesson.inReference}
      </h2>
      <dl className={styles.refs} data-pagefind-ignore="">
        {shown.map(({ title, items }) => (
          <Fragment key={title}>
            <dt>{title}</dt>
            <dd>{items}</dd>
          </Fragment>
        ))}
      </dl>
    </>
  );
}

// A lesson by its number, as a plain link. Every link of the reference is a
// plain <a>, on purpose: most point at an anchor, which a client navigation
// would not mark as the target, and one kind of link keeps the pages simple.
const lessonLink = (lang: Locale, slug: Slug, text: ReactNode = lessonNumber[slug]) => (
  <a href={`/${lang}/${lessonPath(slug)}`}>{text}</a>
);

// The title of each row with an anchor: a search result names it, and the
// glossary links to it. The release stages keep their English names.
const rowTitles = (lang: Locale): Record<string, string> => ({
  ...referenceTexts[lang].rows,
  ...releases,
});

// British English writes no comma before "and", as the site does.
const listLocale = { es: "es", en: "en-GB" };

// What the MDX of the sheet and of the versions page can use besides plain
// Markdown: not the lessons' components, whose simulators would bring their
// code to these pages. `headings` are the titles of the page's sections.
export const referenceComponents = (lang: Locale, headings: Record<string, string>) => {
  const t = dictionaries[lang];
  const text = referenceTexts[lang];
  const titles = rowTitles(lang);
  const versions = (
    <a href={`/${lang}/reference/versions/#tested`}>{t.versions.title}</a>
  );
  // A latest release, as a link to its page.
  const release = ({ version, url }: { version: string; url: string }) => (
    <a key={url} href={url}>
      {version}
    </a>
  );
  const medium = (iso: string) => date(lang, iso, { dateStyle: "medium" });
  return {
    SheetHeading: ({ id }: { id: string }) => <h2 id={id}>{headings[id]}</h2>,
    Row: ({ id, children }: { id: string; children?: ReactNode }) => (
      <tr id={id} data-pagefind-title={titles[id]}>
        {children}
      </tr>
    ),
    // The last line of a section: the pages of the documentation it comes
    // from, the lesson that explains it, and anything else the MDX adds.
    Source: ({
      section,
      docs,
      children,
    }: {
      section?: string;
      docs?: string[];
      children?: ReactNode;
    }) => {
      const slug = sheet.find(({ id }) => id === section)?.lesson;
      // The parts the line has, one space between two of them.
      const parts = [
        docs && (
          <>
            {docs.length > 1 ? t.sourceLine.docsMany : t.sourceLine.docs}{" "}
            {docs.map((doc, index) => (
              <Fragment key={doc}>
                {index > 0 && " · "}
                <a href={`https://docs.temporal.io/${doc}`}>{doc.split("#")[0]}</a>
              </Fragment>
            ))}
            .
          </>
        ),
        slug &&
          fillNodes(t.sourceLine.lesson, {
            lesson: lessonLink(lang, slug, fill(t.sourceLine.link, { number: lessonNumber[slug] })),
          }),
        children,
      ].filter(Boolean);
      return (
        <p className={column.source} data-pagefind-ignore="">
          {parts.map((part, index) => (
            <Fragment key={index}>
              {index > 0 && " "}
              {part}
            </Fragment>
          ))}
        </p>
      );
    },
    Note: ({ children, ...attributes }: ComponentProps<"p">) => (
      <p role="note" {...attributes}>
        {keepUnits(children)}
      </p>
    ),
    // A fact that holds for one version, and where to see the others. Search
    // finds the fact, not the words every note repeats around it.
    VersionNote: ({ children }: { children?: ReactNode }) => (
      <p role="note">
        <strong data-pagefind-ignore="">{t.versionNote.label}</strong> {keepUnits(children)}{" "}
        <span data-pagefind-ignore="">
          {t.versionNote.other} {versions}
        </span>
      </p>
    ),
    Label: ({ id }: { id: ReleaseId }) => <Label lang={lang} id={id} />,
    // What the code was tested with, and the latest releases. The cells of
    // the MDX name the versions and dates of versions.ts, so they are written
    // once.
    TestedTable: ({
      caption,
      head,
      rows,
    }: {
      caption: string;
      head: string[];
      rows: string[][];
    }) => {
      const nodes = {
        ...tested,
        latestCli: release(latest.cli),
        latestServer: release(latest.server),
        latestUi: release(latest.ui),
        latestSdk: release(latest.sdk),
        cliDate: medium(latest.cli.date),
        serverDate: medium(latest.server.date),
        uiDate: medium(latest.ui.date),
        sdkDate: medium(latest.sdk.date),
        // The parts are a version, what joins it to the next, a version…
        patches: new Intl.ListFormat(listLocale[lang])
          .formatToParts(patches.map(({ version }) => version))
          .map((part, index) => (index % 2 ? part.value : release(patches[index / 2]))),
        patchDate: date(lang, patches[0].date, { day: "numeric", month: "short" }),
        checked: date(lang, checked, { dateStyle: "long" }),
      };
      const untested = lessons.filter((lesson) => !lesson.tested).map(({ number }) => number);
      return (
        <>
          <p>
            <strong>
              {fill(t.versions.testedCode, {
                ...tested,
                count: lessons.length - untested.length,
                total: lessons.length,
              })}
            </strong>{" "}
            {fill(t.versions.untested, {
              list: new Intl.ListFormat(listLocale[lang]).format(untested),
            })}{" "}
            {fill(t.versions.notYet, {
              latestServer: latest.server.version,
              latestCli: latest.cli.version,
              date: date(lang, latest.server.date, { dateStyle: "long" }),
            })}
          </p>
          <Table code={code}>
            <caption>{fillNodes(caption, nodes)}</caption>
            <thead>
              <tr>
                {head.map((name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([name, ...cells]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {cells.map((cell, index) => (
                    <td key={index}>{fillNodes(cell, nodes)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      );
    },
    // What the lessons use that is not stable yet, from reference.ts.
    UnstableTable: ({ head }: { head: string[] }) => (
      <Table code={code}>
        <thead>
          <tr>
            {head.map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {unstable.map(({ id, release, lessons }) => (
            <tr key={id}>
              <th scope="row">{withCode(text.unstable[id].name)}</th>
              <td>
                <Label lang={lang} id={release} />
                {text.unstable[id].note && `; ${text.unstable[id].note}`}
              </td>
              <td>{list(lessons.map((slug) => lessonLink(lang, slug)))}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    ),
    ...codeComponents(t.code),
    // Words keep each number with its unit. Code keeps its spaces as they are.
    p: Paragraph,
    li: ({ children }: { children?: ReactNode }) => <li>{keepUnits(children)}</li>,
    strong: ({ children }: { children?: ReactNode }) => <strong>{keepUnits(children)}</strong>,
    code,
    Table: ({ wide, children }: { wide?: boolean; children: ReactNode }) => (
      <Table code={code} wide={wide}>
        {children}
      </Table>
    ),
  };
};
