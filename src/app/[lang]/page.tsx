import type { Metadata } from "next";
import Link from "next/link";
import { ExampleCode, repairWorkflow } from "@/components/example-code";
import { SearchForm } from "@/components/search-form";
import { lessons, path } from "@/content/path";
import { lessonPath, stages } from "@/content/stages";
import { pathTexts } from "@/content/texts";
import { tested } from "@/content/versions";
import { dictionaries, type Locale } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import { alternates } from "@/metadata";
import { Continue } from "@/progress/continue";
import { continueScript, wayIn } from "@/progress/continue-script";
import { HomeSimulator } from "@/simulator/crash";
import styles from "./page.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: alternates((await params).lang as Locale, "") };
}

// What a first visit needs: what Temporal is, the crash it survives, the code
// it replaces, the course, and where to start.
export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  const { home } = t;
  const texts = pathTexts[lang];
  const first = lessons[0].slug;
  const reference = (page: string) => `/${lang}/reference/${page}/`;
  const way = wayIn(lang);
  // The first lesson, or with progress, the next one to do.
  const start = (className: string, note?: boolean) => (
    <>
      <Continue
        className={className}
        first={fill(home.start, { title: texts.lessons[first].title })}
        note={note}
        way={way}
      />
      <script dangerouslySetInnerHTML={{ __html: continueScript(way) }} />
    </>
  );

  return (
    <main id="content">
      <HomeSimulator
        t={{
          ...t.simulator,
          ...home.simulator,
          actions: { ...t.simulator.actions, ...home.simulator.actions },
        }}
        code={repairWorkflow}
        explanation={`/${lang}/${lessonPath("durable-execution", "practice")}`}
        intro={
          <div className={styles.intro}>
            <h1>
              {t.headline.map((sentence) => (
                <span key={sentence}>{sentence} </span>
              ))}
            </h1>
            <p>{home.lead}</p>
            <p>{home.site}</p>
            {/* The simulator's button is the one to press first. */}
            {start(styles.secondary, true)}
          </div>
        }
      />

      <section className={styles.compare} aria-labelledby="compare">
        <h2 id="compare">{home.compare.title}</h2>
        <p>{home.compare.lead}</p>
        <div className={styles.usual}>
          <h3>{home.compare.usual}</h3>
          {/* Nothing here is dark blue: no service saves it. */}
          <ol>
            {home.compare.steps.map(({ by, text, note }) => (
              <li key={by}>
                <p>
                  <strong>{by}</strong> {text}
                </p>
                <code>{note}</code>
              </li>
            ))}
          </ol>
          <p>{home.compare.usualDies}</p>
        </div>
        <div className={styles.temporal}>
          <h3>{home.compare.temporal}</h3>
          <ExampleCode file="typescript/src/workflows.ts" only="repairWorkflow" />
          <p>{home.compare.temporalDies}</p>
        </div>
        <p className={styles.cost}>
          {fillNodes(home.compare.cost, {
            lesson: (
              <Link href={`/${lang}/${lessonPath("when-not-to-use-temporal")}`}>
                {texts.lessons["when-not-to-use-temporal"].title}
              </Link>
            ),
          })}
        </p>
      </section>

      <section className={styles.course} aria-labelledby="course">
        <h2 id="course">{home.course.title}</h2>
        <p>
          {fillNodes(home.course.facts, {
            ...tested,
            count: lessons.filter((lesson) => lesson.tested).length,
            total: lessons.length,
            // Few open it from here: its code is not fetched ahead.
            diploma: (
              <Link href={`/${lang}/diploma/`} prefetch={false}>
                {home.course.diploma}
              </Link>
            ),
          })}
        </p>
        <div className={styles.levels}>
          <h3>{fill(home.course.levels, { count: path.length })}</h3>
          <ol>
            {path.map(({ id, number, lessons: inLevel }) => (
              <li key={id}>
                <span>{number}</span>
                <p>
                  <Link href={`/${lang}/path/#level-${id}`}>{texts.levels[id].name}</Link>{" "}
                  {texts.levels[id].outcome}
                </p>
                <span>{fill(t.levelCount, { total: inLevel.length })}</span>
              </li>
            ))}
          </ol>
          <Link href={`/${lang}/path/`}>{t.lesson.backToPath}</Link>
        </div>
        <div className={styles.stages}>
          <h3>{fill(home.course.stages, { count: stages.length })}</h3>
          <ol>
            {stages.map((stage) => (
              <li key={stage}>
                <p>
                  <strong>{t.stages[stage]}</strong> {home.course.about[stage]}
                </p>
              </li>
            ))}
          </ol>
        </div>
        <div className={styles.reference}>
          <h3>
            <Link href={`/${lang}/reference/`}>{t.referencePage.title}</Link>
          </h3>
          <p>{t.referencePage.lead}</p>
          <ul role="list">
            <li>
              <Link href={reference("glossary")}>{t.glossary.title}</Link>
            </li>
            <li>
              <Link href={reference("timeouts-and-retries")}>{t.sheet.title}</Link>
            </li>
            <li>
              <Link href={reference("versions")}>{t.versions.title}</Link>
            </li>
          </ul>
          <SearchForm lang={lang} label={t.searchPage.label} submit={t.searchPage.submit} />
        </div>
      </section>

      <section className={styles.begin} aria-labelledby="begin">
        <h2 id="begin">{home.begin}</h2>
        <p>{texts.lessons[first].summary}</p>
        {start(styles.primary)}
      </section>
    </main>
  );
}
