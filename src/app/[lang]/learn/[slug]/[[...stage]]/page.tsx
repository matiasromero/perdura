import type { Metadata } from "next";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { EventHistory } from "@/components/event-history";
import { Compare, ExampleCode, repairVersions, repairWorkflow } from "@/components/example-code";
import { Option, Options } from "@/components/options";
import { Call, Diagram, Piece, Program, Programs, Service } from "@/components/pieces";
import { Question } from "@/components/question";
import { Step, Steps } from "@/components/steps";
import { Moment, Span, Timeline, Track } from "@/components/timeline";
import { bodies } from "@/content/bodies";
import type { Slug } from "@/content/lessons";
import { lessons, readyLessons } from "@/content/path";
import { lessonPath, stages, type Stage } from "@/content/stages";
import { pathTexts } from "@/content/texts";
import { dictionaries, type Dictionary, type Locale } from "@/i18n";
import { fill } from "@/i18n/fill";
import { alternates } from "@/metadata";
import { ChangeSimulator } from "@/simulator/change";
import { CrashSimulator } from "@/simulator/crash";
import { repositoryUrl } from "@/site";
import styles from "./page.module.css";

type Props = PageProps<"/[lang]/learn/[slug]/[[...stage]]">;

// An unwritten lesson has one page. The rest have one per stage.
// Stryker disable next-line all: mutation tests skip prerendering, the only user of this.
export const generateStaticParams = () => lessons.flatMap(({ slug, ready }) => [{ slug, stage: [] }, ...(ready ? stages.slice(1).map((stage) => ({ slug, stage: [stage] })) : [])]);

async function load(params: Props["params"]) {
  const { lang, slug, stage } = (await params) as {
    lang: Locale;
    slug: Slug;
    stage?: [Stage];
  };
  return { lang, slug, stage: stage?.[0] ?? "idea", t: dictionaries[lang], texts: pathTexts[lang] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug, stage, t, texts } = await load(params);
  const { title, summary } = texts.lessons[slug];
  return {
    title: `${stage === "idea" ? "" : `${t.stages[stage]}: `}${title} · Perdura`,
    description: summary,
    alternates: alternates(lang, lessonPath(slug, stage)),
  };
}

// What a lesson can use in its MDX, besides plain Markdown.
const lessonComponents = (t: Dictionary, current: Stage, explanation: string) => ({
  // A lesson is one file. Each page shows the part it is about.
  Stage: ({ name, children }: { name: Stage; children: ReactNode }) => name === current && children,
  ExampleCode,
  Compare,
  Simulator: () => (
    <CrashSimulator t={t.simulator} code={repairWorkflow} explanation={explanation} />
  ),
  ChangeSimulator: () => (
    <ChangeSimulator
      t={{ ...t.simulator, ...t.change }}
      code={repairVersions}
      explanation={explanation}
    />
  ),
  EventHistory: (props: Omit<ComponentProps<typeof EventHistory>, "t">) => (
    <EventHistory t={t.history} {...props} />
  ),
  Diagram,
  Programs,
  Program,
  Service,
  Piece,
  Call,
  Timeline: (props: Omit<ComponentProps<typeof Timeline>, "t">) => (
    <Timeline t={t.timeline} {...props} />
  ),
  Track: (props: Omit<ComponentProps<typeof Track>, "t">) => <Track t={t.timeline} {...props} />,
  Span: (props: Omit<ComponentProps<typeof Span>, "t">) => <Span t={t.timeline} {...props} />,
  Moment,
  Options,
  Option,
  Steps,
  Step,
  Question: (props: Omit<ComponentProps<typeof Question>, "t">) => (
    <Question t={t.question} {...props} />
  ),
  Note: ({ children }: { children: ReactNode }) => <div role="note">{children}</div>,
  Repository: ({ path, children }: { path: string; children: ReactNode }) => (
    <a href={`${repositoryUrl}/tree/main/${path}`}>{children}</a>
  ),
  // Long lines scroll, so the keyboard has to reach them.
  pre: (props: ComponentProps<"pre">) => <pre tabIndex={0} {...props} />,
});

export default async function LessonPage({ params }: Props) {
  const { lang, slug, stage, t, texts } = await load(params);
  const index = lessons.findIndex((lesson) => lesson.slug === slug);
  const { number, levelId, sources } = lessons[index];
  const { title, outcome } = texts.lessons[slug];
  const lesson = bodies[slug];
  const Body = lesson?.body[lang];
  const position = stages.indexOf(stage);
  const previousStage = stages[position - 1];
  const nextStage = stages[position + 1];
  // Skips what is not written yet, unless nothing else is ready.
  const next = lessons.slice(index + 1).find(({ ready }) => ready) ?? lessons[index + 1];
  const firstReady = readyLessons[0];

  return (
    <main id="content" className={styles.lesson} data-stage={stage}>
      <h1>{title}</h1>
      {stage === "idea" && (
        <>
          <p className={styles.location}>
            <span>{fill(t.lesson.number, { number })}</span>
            <Link href={`/${lang}/path/#level-${levelId}`}>{texts.levels[levelId].name}</Link>
          </p>
          <p className={styles.outcome}>{fill(t.lesson.outcome, { outcome })}</p>
        </>
      )}

      {Body ? (
        <>
          <nav className={styles.stages} aria-label={t.stagesNav}>
            <ol>
              {stages.map((name) => (
                <li key={name}>
                  <Link
                    href={`/${lang}/${lessonPath(slug, name)}`}
                    aria-current={name === stage ? "page" : undefined}
                  >
                    {t.stages[name]}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <Body components={lessonComponents(t, stage, `/${lang}/${lessonPath(slug, "explanation")}`)} />
        </>
      ) : (
        <p className={styles.unwritten}>{t.lesson.unwritten}</p>
      )}

      {(stage === "recap" || !lesson) && (
        <>
          <h2 id="sources">{lesson ? t.lesson.sources : t.lesson.learnToday}</h2>
          <ul>
            {sources.map((source) => (
              <li key={source}>
                <a href={`https://docs.temporal.io/${source}`}>docs.temporal.io/{source}</a>
              </li>
            ))}
          </ul>
        </>
      )}
      {lesson && stage === "recap" && (
        <p className={styles.tested}>
          {lesson.tested && `${t.lesson.tested} `}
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

      <nav className={styles.following} aria-label={t.lesson.following}>
        {lesson ? (
          <>
            {nextStage && (
              <Link className={styles.forward} href={`/${lang}/${lessonPath(slug, nextStage)}`}>
                {t.goTo[position]}
              </Link>
            )}
            {!nextStage && next.ready && (
              <Link className={styles.forward} href={`/${lang}/${lessonPath(next.slug)}`}>
                {fill(t.lesson.next, { number: next.number, title: texts.lessons[next.slug].title })}
              </Link>
            )}
            {!nextStage && !next.ready && (
              <p>
                {fill(t.lesson.nextUnwritten, {
                  number: next.number,
                  title: texts.lessons[next.slug].title,
                })}
              </p>
            )}
            {previousStage && (
              <Link href={`/${lang}/${lessonPath(slug, previousStage)}`}>
                {t.backTo[position - 1]}
              </Link>
            )}
          </>
        ) : (
          <p>
            {t.lesson.readNow}:{" "}
            <Link href={`/${lang}/${lessonPath(firstReady.slug)}`}>
              {texts.lessons[firstReady.slug].title}
            </Link>
          </p>
        )}
        {!nextStage || !lesson ? <Link href={`/${lang}/path/`}>{t.lesson.backToPath}</Link> : null}
      </nav>
    </main>
  );
}
