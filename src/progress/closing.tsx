import { lessons, path } from "@/content/path";
import { lessonPath } from "@/content/stages";
import { pathTexts } from "@/content/texts";
import { dictionaries, type Locale } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import styles from "./progress.module.css";

// The end of the path: what each level leaves, and one more thing to do with
// all of it. Drawn on the server for every recap, because any lesson can be the
// last one completed; Complete shows it there.
export function Closing({ lang }: { lang: Locale }) {
  const t = dictionaries[lang];
  const { slug, number } = lessons.find(({ slug }) => slug === "architecture-review")!;
  return (
    <section className={styles.closing} aria-labelledby="now">
      <h2 id="now">{t.progress.now}</h2>
      <ul className={styles.rows} role="list">
        {path.map(({ id }) => (
          <li key={id}>
            <strong>{pathTexts[lang].levels[id].name}</strong> <span>{pathTexts[lang].levels[id].outcome}</span>
          </li>
        ))}
      </ul>
      <p>
        {fillNodes(t.progress.review, {
          lesson: (
            // Loaded in full, so that the section it leads to is marked.
            <a href={`/${lang}/${lessonPath(slug, "recap")}#apply`}>{fill(t.lesson.reference, { number })}</a>
          ),
        })}
      </p>
    </section>
  );
}
