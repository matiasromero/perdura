import type { Slug } from "@/content/lessons";
import { lessons, path } from "@/content/path";
import { lessonPath } from "@/content/stages";
import { pathTexts } from "@/content/texts";
import { dictionaries, type Locale } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import styles from "./progress.module.css";

// The end of the path: what each level leaves, and one more thing to do with
// all of it. Drawn on the server for every recap, because any lesson can be the
// last one completed; Complete shows it there. `current` is the lesson it ends.
export function Closing({ lang, current }: { lang: Locale; current: Slug }) {
  const t = dictionaries[lang];
  const { slug, number } = lessons.find(({ slug }) => slug === "architecture-review")!;
  const review = `/${lang}/${lessonPath(slug, "recap")}#apply`;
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
        {/* Loaded in full, so that the section it leads to is marked. */}
        {current === slug
          ? fillNodes(t.progress.reviewHere, { section: <a href={review}>{t.progress.reviewSection}</a> })
          : fillNodes(t.progress.review, {
              lesson: <a href={review}>{fill(t.lesson.reference, { number })}</a>,
            })}
      </p>
    </section>
  );
}
