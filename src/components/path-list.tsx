import Link from "next/link";
import { path, lessons, readyLessons } from "@/content/path";
import { pathTexts } from "@/content/texts";
import { dictionaries, type Locale } from "@/i18n";
import { fill } from "@/i18n/fill";
import styles from "./path-list.module.css";

export function PathList({ lang }: { lang: Locale }) {
  const t = dictionaries[lang];
  const texts = pathTexts[lang];

  return (
    <section id="path" className={styles.path} aria-labelledby="path-title">
      <h2 id="path-title">{t.pathTitle}</h2>
      <p>{fill(t.pathCount, { total: lessons.length, ready: readyLessons.length })}</p>

      {path.map((level) => (
        <section key={level.id} className={styles.level} aria-labelledby={`level-${level.id}`}>
          <div className={styles.about}>
            <h3 id={`level-${level.id}`}>{texts.levels[level.id].name}</h3>
            <p>{texts.levels[level.id].outcome}</p>
            <p className={styles.count}>
              {fill(t.level, { number: level.number })}.{" "}
              {fill(t.levelCount, {
                ready: level.lessons.filter((lesson) => lesson.ready).length,
                total: level.lessons.length,
              })}
            </p>
          </div>
          <ol>
            {level.lessons.map(({ slug, number, ready }) => (
              <li key={slug} data-ready={ready}>
                <span className={styles.number}>{number}</span>
                <div>
                  <Link href={`/${lang}/learn/${slug}/`}>{texts.lessons[slug].title}</Link>
                  <p>{texts.lessons[slug].summary}</p>
                </div>
                <span className={styles.status}>{ready ? t.ready : t.upcoming}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>
  );
}
