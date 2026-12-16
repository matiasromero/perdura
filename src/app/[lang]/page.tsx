import type { Metadata } from "next";
import Link from "next/link";
import { PathList } from "@/components/path-list";
import { Pieces } from "@/components/pieces";
import { repairWorkflow } from "@/components/workflow-code";
import { readyLessons } from "@/content/path";
import { pathTexts } from "@/content/texts";
import { dictionaries, type Locale } from "@/i18n";
import { fill } from "@/i18n/fill";
import { alternates } from "@/metadata";
import { Simulator } from "@/simulator/simulator";
import styles from "./page.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: alternates((await params).lang as Locale, "") };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];

  const first = readyLessons[0];
  const lesson = `/${lang}/learn/${first.slug}/`;

  return (
    <main id="content">
      <Pieces
        t={t.pieces}
        intro={
          <>
            <div className={styles.intro}>
              <h1>
                {t.headline.map((sentence) => (
                  <span key={sentence}>{sentence} </span>
                ))}
              </h1>
              <p>{t.lead}</p>
              <a href="#practice">{t.try}</a>
              <Link href={lesson}>{t.start}</Link>
            </div>
            <div className={styles.idea}>
              <h2>{t.ideaTitle}</h2>
              <p>{t.idea}</p>
            </div>
          </>
        }
      />
      <section id="practice" className={styles.practice} aria-labelledby="practice-title">
        <div className={styles.task}>
          <h2 id="practice-title">{t.practiceTitle}</h2>
          <p>{t.practice}</p>
        </div>
        <Simulator t={t.simulator} code={repairWorkflow} />
        <p className={styles.after}>
          {fill(t.afterPractice, { number: first.number })}{" "}
          <Link href={lesson}>{pathTexts[lang].lessons[first.slug].title}</Link>
        </p>
      </section>
      <PathList lang={lang} />
    </main>
  );
}
