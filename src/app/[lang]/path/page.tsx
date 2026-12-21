import type { Metadata } from "next";
import Link from "next/link";
import { path, lessons } from "@/content/path";
import { lessonPath } from "@/content/stages";
import { pathTexts } from "@/content/texts";
import { dictionaries, type Locale } from "@/i18n";
import { fill } from "@/i18n/fill";
import { alternates, social } from "@/metadata";
import { LessonState, PathSummary } from "@/progress/path";
import styles from "./page.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]/path">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  return {
    title: `${dictionaries[lang].pathTitle} · Perdura`,
    alternates: alternates(lang, "path/"),
    ...social(lang, "path/"),
  };
}

export default async function PathPage({ params }: PageProps<"/[lang]/path">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  const texts = pathTexts[lang];

  return (
    <main id="content" className={styles.path}>
      <h1>{t.pathTitle}</h1>
      <p>{fill(t.pathCount, { total: lessons.length, levels: path.length })}</p>
      <PathSummary total={lessons.length} t={t.progress} />

      {path.map((level) => (
        <section key={level.id} className={styles.level} aria-labelledby={`level-${level.id}`}>
          <div className={styles.about}>
            <h2 id={`level-${level.id}`}>{texts.levels[level.id].name}</h2>
            <p>{texts.levels[level.id].outcome}</p>
            <p className={styles.count}>
              {/* Not a full stop: "Nivel 1. 4" reads as lesson 1.4, listed below. */}
              {fill(t.level, { number: level.number })} ·{" "}
              {fill(t.levelCount, { total: level.lessons.length })}
            </p>
          </div>
          <ol>
            {level.lessons.map(({ slug, number }) => (
              <li key={slug}>
                <span className={styles.number}>{number}</span>
                <div>
                  <Link href={`/${lang}/${lessonPath(slug)}`}>{texts.lessons[slug].title}</Link>
                  <p>{texts.lessons[slug].summary}</p>
                  <LessonState id={slug} t={t.progress} />
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  );
}
