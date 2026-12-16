import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Pieces } from "@/components/pieces";
import { repairWorkflow, WorkflowCode } from "@/components/workflow-code";
import { bodies } from "@/content/bodies";
import type { Slug } from "@/content/lessons";
import { lessons, readyLessons } from "@/content/path";
import { pathTexts } from "@/content/texts";
import { dictionaries, type Dictionary, type Locale } from "@/i18n";
import { fill } from "@/i18n/fill";
import { alternates } from "@/metadata";
import { Simulator } from "@/simulator/simulator";
import { repositoryUrl } from "@/site";
import styles from "./page.module.css";

type Props = PageProps<"/[lang]/learn/[slug]">;

// Stryker disable next-line all: mutation tests skip prerendering, the only user of this.
export const generateStaticParams = () => lessons.map(({ slug }) => ({ slug }));

async function load(params: Props["params"]) {
  const { lang, slug } = (await params) as { lang: Locale; slug: Slug };
  return { lang, slug, t: dictionaries[lang], texts: pathTexts[lang] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug, texts } = await load(params);
  const { title, summary } = texts.lessons[slug];
  return {
    title: `${title} · Perdura`,
    description: summary,
    alternates: alternates(lang, `learn/${slug}/`),
  };
}

// What a lesson can use in its MDX, besides plain Markdown.
const lessonComponents = (t: Dictionary) => ({
  WorkflowCode,
  Simulator: () => <Simulator t={t.simulator} code={repairWorkflow} />,
  Pieces: () => <Pieces t={t.pieces} />,
  // Everything the reader does, apart from what they read.
  Practice: ({ children }: { children: ReactNode }) => (
    <div className={styles.practice}>{children}</div>
  ),
  Note: ({ children }: { children: ReactNode }) => <div role="note">{children}</div>,
  Check: ({ question, children }: { question: string; children: ReactNode }) => (
    <details className={styles.check}>
      <summary>{question}</summary>
      {children}
    </details>
  ),
  Repository: ({ path, children }: { path: string; children: ReactNode }) => (
    <a href={`${repositoryUrl}/tree/main/${path}`}>{children}</a>
  ),
});

const components = {
  es: lessonComponents(dictionaries.es),
  en: lessonComponents(dictionaries.en),
};

export default async function LessonPage({ params }: Props) {
  const { lang, slug, t, texts } = await load(params);
  const index = lessons.findIndex((lesson) => lesson.slug === slug);
  const { number, levelId, sources } = lessons[index];
  const { title, outcome } = texts.lessons[slug];
  const lesson = bodies[slug];
  const Body = lesson?.body[lang];
  const following = lessons[index + 1];
  const firstReady = readyLessons[0];

  return (
    <main id="content" className={styles.lesson}>
      <h1>{title}</h1>
      <p className={styles.location}>
        <span>{fill(t.lesson.number, { number })}</span>
        <Link href={`/${lang}/#level-${levelId}`}>{texts.levels[levelId].name}</Link>
      </p>
      <p className={styles.outcome}>{fill(t.lesson.outcome, { outcome })}</p>

      {Body ? (
        <Body components={components[lang]} />
      ) : (
        <p className={styles.unwritten}>{t.lesson.unwritten}</p>
      )}

      <h2 id="sources">{lesson ? t.lesson.sources : t.lesson.learnToday}</h2>
      <ul>
        {sources.map((source) => (
          <li key={source}>
            <a href={`https://docs.temporal.io/${source}`}>docs.temporal.io/{source}</a>
          </li>
        ))}
      </ul>
      {lesson && (
        <p className={styles.tested}>
          {t.lesson.tested}{" "}
          {fill(t.lesson.reviewed, {
            date: new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(
              new Date(lesson.reviewed),
            ),
          })}{" "}
          <a
            href={`${repositoryUrl}/issues/new?title=${encodeURIComponent(`${number} (${lang}): `)}`}
          >
            {t.lesson.report}
          </a>
        </p>
      )}

      <nav className={styles.following} aria-label={t.path}>
        {lesson ? (
          following && (
            <p>
              {fill(t.lesson.next, { number: following.number })}:{" "}
              <Link href={`/${lang}/learn/${following.slug}/`}>
                {texts.lessons[following.slug].title}
              </Link>
              {following.ready || <span>{t.upcoming}</span>}
            </p>
          )
        ) : (
          <p>
            {t.lesson.readNow}:{" "}
            <Link href={`/${lang}/learn/${firstReady.slug}/`}>
              {texts.lessons[firstReady.slug].title}
            </Link>
          </p>
        )}
        <p>
          <Link href={`/${lang}/#path`}>{t.lesson.backToPath}</Link>
        </p>
      </nav>
    </main>
  );
}
