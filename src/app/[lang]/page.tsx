import type { Metadata } from "next";
import Link from "next/link";
import { lessons, path, readyLessons } from "@/content/path";
import { lessonPath } from "@/content/stages";
import { dictionaries, type Locale } from "@/i18n";
import { fill } from "@/i18n/fill";
import { alternates } from "@/metadata";
import styles from "./page.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: alternates((await params).lang as Locale, "") };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  const { first, second, saved, savedTitle } = t.drawing;

  return (
    <main id="content">
      <div className={styles.top}>
        <div className={styles.intro}>
          <h1>
            {t.headline.map((sentence) => (
              <span key={sentence}>{sentence} </span>
            ))}
          </h1>
          <p>{t.lead}</p>
          <Link href={`/${lang}/${lessonPath(readyLessons[0].slug)}`}>
            {fill(t.start, { number: readyLessons[0].number })}
          </Link>
          <Link href={`/${lang}/${lessonPath("durable-execution", "practice")}`}>{t.try}</Link>
        </div>
        {[first, second].map(({ name, text }) => (
          <p key={name} className={styles.process}>
            <strong>{name}</strong> {text}
          </p>
        ))}
      </div>
      <div className={styles.saved}>
        <h2>{savedTitle}</h2>
        <ol>
          {saved.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
      <p className={styles.path}>
        {fill(t.pathSummary, {
          total: lessons.length,
          levels: path.length,
          ready: readyLessons.length,
        })}{" "}
        <Link href={`/${lang}/path/`}>{t.seePath}</Link>
      </p>
    </main>
  );
}
