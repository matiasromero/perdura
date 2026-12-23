import type { MDXContent } from "mdx/types";
import type { Metadata } from "next";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Answers } from "@/components/answers";
import { breakable } from "@/components/code";
import { code } from "@/components/code-block";
import { CodeInView, Listings } from "@/components/code-in-view";
import { EventHistory } from "@/components/event-history";
import {
  chargeVersions,
  codeComponents,
  Compare,
  repairVersions,
  repairWorkflow,
  sagaVersions,
  testedVersions,
} from "@/components/example-code";
import { Option, Options } from "@/components/options";
import { Call, Diagram, Piece, Program, Programs, Service } from "@/components/pieces";
import { Question } from "@/components/question";
import { Label, ReferenceBlock, Report } from "@/components/reference";
import { Reveal } from "@/components/reveal";
import { Step, Steps } from "@/components/steps";
import { Table } from "@/components/table";
import { Definitions, Term } from "@/components/term";
import { Moment, Span, Timeline, Track } from "@/components/timeline";
import { keepUnits, Paragraph } from "@/components/units";
import type { Slug } from "@/content/lessons";
import { lessons } from "@/content/path";
import type { ReleaseId } from "@/content/reference";
import { lessonPath, stages, type Stage } from "@/content/stages";
import { pathTexts } from "@/content/texts";
import { describeVersionChecked, tested as versions } from "@/content/versions";
import { dictionaries, type Dictionary, type Locale } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import { alternates, social } from "@/metadata";
import { Closing } from "@/progress/closing";
import { Complete, LastLesson } from "@/progress/complete";
import { levelsOf } from "@/progress/levels";
import {
  ChangeSimulator,
  CrashSimulator,
  LostAnswerSimulator,
  ReplayTestSimulator,
  SagaSimulator,
} from "@/simulator/lazy";
import { repositoryUrl } from "@/site";
// Before the lesson's own rules, which win where both set the same thing.
// components/reference loads it first, so the CSS of the steps and of the
// simulators comes after it and wins a tie too.
import column from "@/components/column.module.css";
import styles from "./page.module.css";

type Props = PageProps<"/[lang]/learn/[slug]/[[...stage]]">;

// One page per stage of every lesson. Any other one is a 404.
// Stryker disable next-line all: mutation tests skip prerendering, the only user of this.
export const generateStaticParams = () => lessons.flatMap(({ slug }) => [{ slug, stage: [] }, ...stages.slice(1).map((stage) => ({ slug, stage: [stage] }))]);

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
    // The lesson first: it is what tells one tab from another.
    title: `${title}${stage === "idea" ? "" : ` · ${t.stages[stage]}`} · Perdura`,
    description: summary,
    alternates: alternates(lang, lessonPath(slug, stage)),
    ...social(lang, lessonPath(slug, stage)),
  };
}

// What a lesson can use in its MDX, besides plain Markdown.
const lessonComponents = (lang: Locale, t: Dictionary, current: Stage, explanation: string) => ({
  // A lesson is one file. Each page shows the part it is about.
  Stage: ({ name, children }: { name: Stage; children: ReactNode }) =>
    name === current && (
      <>
        {children}
        <Definitions lang={lang} stage={children} />
      </>
    ),
  Term,
  ...codeComponents(t.code),
  Compare,
  CodeInView,
  Listings,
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
  LostAnswerSimulator: () => (
    <LostAnswerSimulator
      t={{ ...t.simulator, ...t.lostAnswer }}
      code={chargeVersions}
      explanation={explanation}
    />
  ),
  SagaSimulator: () => (
    <SagaSimulator
      t={{ ...t.simulator, ...t.saga }}
      code={sagaVersions}
      explanation={explanation}
    />
  ),
  ReplayTestSimulator: () => (
    <ReplayTestSimulator
      t={{ ...t.simulator, ...t.replayTest }}
      code={testedVersions}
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
  Moment: (props: Omit<ComponentProps<typeof Moment>, "t">) => (
    <Moment t={t.timeline} {...props} />
  ),
  Options: (props: Omit<ComponentProps<typeof Options>, "t">) => (
    <Options t={t.options} {...props} />
  ),
  Option,
  Steps,
  Step,
  Reveal,
  Question: (props: Omit<ComponentProps<typeof Question>, "t">) => (
    <Question t={t.question} {...props} />
  ),
  Note: ({ children }: { children: ReactNode }) => <div role="note">{keepUnits(children)}</div>,
  // A release stage, as a link to what it means.
  Label: ({ id }: { id: ReleaseId }) => <Label lang={lang} id={id} />,
  // `describe-version` still worked, deprecated, with the CLI it was last run on.
  DeprecatedNote: () => (
    <div role="note">
      {fillNodes(t.versionNote.workerVersioning, {
        cli: describeVersionChecked,
        command: code({ children: "describe-version" }),
        versions: <a href={`/${lang}/reference/versions/#what-changed`}>{t.versions.title}</a>,
      })}
    </div>
  ),
  // Another lesson, by its number: a link, so it cannot point at the wrong one.
  Lesson: ({ to, children }: { to: Slug; children?: ReactNode }) => (
    <Link href={`/${lang}/${lessonPath(to)}`}>
      {children ??
        fill(t.lesson.reference, { number: lessons.find(({ slug }) => slug === to)!.number })}
    </Link>
  ),
  // A path breaks where a name does, never inside a word. Every lesson gives it one string.
  Repository: ({ path, children }: { path: string; children: string }) => (
    <a href={`${repositoryUrl}/tree/main/${path}`}>{breakable(children)}</a>
  ),
  // Words keep each number with its unit. Code keeps its spaces as they are.
  p: Paragraph,
  li: ({ children }: { children?: ReactNode }) => <li>{keepUnits(children)}</li>,
  strong: ({ children }: { children?: ReactNode }) => <strong>{keepUnits(children)}</strong>,
  em: ({ children }: { children?: ReactNode }) => <em>{keepUnits(children)}</em>,
  code,
  // A table knows which of its cells hold nothing but code.
  Table: ({ children }: { children: ReactNode }) => <Table code={code}>{children}</Table>,
});

export default async function LessonPage({ params }: Props) {
  const { lang, slug, stage, t, texts } = await load(params);
  const index = lessons.findIndex((lesson) => lesson.slug === slug);
  const { number, levelId, sources, reviewed, tested } = lessons[index];
  const { title, outcome } = texts.lessons[slug];
  // Each lesson is its own pair of files, so an author touches nothing else.
  // Stryker disable next-line all: the bundler finds every lesson by this path while it builds.
  const Body: MDXContent = (await import(`@/content/lessons/${slug}.${lang}.mdx`)).default;
  const position = stages.indexOf(stage);
  const previousStage = stages[position - 1];
  const nextStage = stages[position + 1];
  const next = lessons[index + 1];
  // The date stands apart from the words around it, to move to the next line whole.
  const [reviewedBefore, reviewedAfter] = t.lesson.reviewed.split("{date}");
  // The issue names the lesson and the stage, and holds this page's address.
  const report = (
    <Report
      lang={lang}
      title={`${number} ${title}, ${t.stages[stage]}`}
      path={`/${lang}/${lessonPath(slug, stage)}`}
    />
  );

  return (
    <main
      id="content"
      className={`${column.column} ${styles.lesson}`}
      data-stage={stage}
      // Search finds every stage, and tells them apart by the lesson's number
      // and the stage: the four share their title. One key, because Pagefind
      // reads everything after the first colon as its value.
      data-pagefind-body=""
      data-pagefind-filter="kind:lesson"
      data-pagefind-meta={`lesson:${fill(t.lesson.number, { number })} · ${t.stages[stage]}`}
    >
      <h1>{title}</h1>
      {stage === "idea" && (
        <>
          <p className={styles.location}>
            <span>{fill(t.lesson.number, { number })}</span>{" "}
            <Link href={`/${lang}/path/#level-${levelId}`}>{texts.levels[levelId].name}</Link>
          </p>
          <p className={styles.outcome}>{fill(t.lesson.outcome, { outcome })}</p>
        </>
      )}

      {/* The stages and the ways on are the same on every page: search leaves
          them out. Pagefind skips a nav by itself; the attribute says so here. */}
      <nav className={styles.stages} aria-label={t.stagesNav} data-pagefind-ignore="">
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
      <Body
        components={lessonComponents(lang, t, stage, `/${lang}/${lessonPath(slug, "explanation")}`)}
      />
      <Answers page={`${slug}/${stage}`} />

      {stage === "recap" && (
        <>
          <ReferenceBlock lang={lang} slug={slug} />
          {/* Names and addresses that every recap repeats: search leaves them out. */}
          <h2 id="sources" data-pagefind-ignore="">
            {t.lesson.sources}
          </h2>
          <ul data-pagefind-ignore="">
            {sources.map((source) => (
              <li key={source}>
                <a href={`https://docs.temporal.io/${source}`}>
                  {breakable(`docs.temporal.io/${source}`)}
                </a>
              </li>
            ))}
          </ul>
          <p className={styles.tested} data-pagefind-ignore="">
            {tested && (
              <>
                <a href={`/${lang}/reference/versions/#tested`}>{fill(t.lesson.tested, versions)}</a>{" "}
              </>
            )}
            {reviewedBefore}
            <span>
              {new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(
                new Date(reviewed),
              )}
            </span>
            {reviewedAfter} {report}
          </p>
        </>
      )}
      {/* The other stages have no line of their own about the lesson: the link
          to report a mistake makes one. */}
      {stage !== "recap" && (
        <p className={styles.tested} data-pagefind-ignore="">
          {report}
        </p>
      )}

      {stage === "recap" && (
        <Complete
          id={slug}
          lang={lang}
          levels={levelsOf(lang)}
          closing={<Closing lang={lang} current={slug} />}
          t={{
            ...t.progress,
            privacyLink: t.account.privacyLink,
            google: t.account.google,
            unreachable: t.account.unreachable,
          }}
        />
      )}

      <nav className={styles.following} aria-label={t.lesson.following} data-pagefind-ignore="">
        {nextStage && (
          <Link className={styles.forward} href={`/${lang}/${lessonPath(slug, nextStage)}`}>
            {t.goTo[position]}
          </Link>
        )}
        {!nextStage &&
          (next ? (
            <Link className={styles.forward} href={`/${lang}/${lessonPath(next.slug)}`}>
              {fill(t.lesson.next, { number: next.number, title: texts.lessons[next.slug].title })}
            </Link>
          ) : (
            <LastLesson id={slug} levels={levelsOf(lang)} t={t.progress}>
              {t.lesson.last}
            </LastLesson>
          ))}
        {/* The ways back go together, beside the button or under it. */}
        {previousStage && (
          <div className={styles.back}>
            <Link href={`/${lang}/${lessonPath(slug, previousStage)}`}>
              {t.backTo[position - 1]}
            </Link>
            {!nextStage && <Link href={`/${lang}/path/`}>{t.lesson.backToPath}</Link>}
          </div>
        )}
      </nav>
    </main>
  );
}
