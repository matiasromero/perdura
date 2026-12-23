import type { CSSProperties } from "react";
import { fill, fillNodes } from "@/i18n/fill";
import type { AccountTexts } from "./account";
import type { Level } from "./levels";
import { ProgressLine } from "./line";
import { Mark } from "./mark";
import { completed, latest, nextLesson, where, type State } from "./store";
import styles from "./account.module.css";
import shared from "./progress.module.css";

// The reader's progress on the account page: how far they are and what comes
// next, each level, and the lessons done with their dates.
export function Overview({
  lang,
  levels,
  state,
  t,
}: {
  lang: string;
  levels: Level[];
  state: State;
  t: AccountTexts;
}) {
  const { done } = state.progress;
  const lessons = levels.flatMap((level) => level.lessons);
  const saved = latest(lessons, done);
  const next = nextLesson(lessons, done);
  const total = lessons.length;
  const kept = where(state);
  // The day it was where the reader is: this is drawn only in the browser.
  const date = (id: string, dateStyle: "medium" | "long") =>
    new Intl.DateTimeFormat(lang, { dateStyle }).format(new Date(done[id]));

  return (
    <div className={styles.overview}>
      <section aria-labelledby="progress">
        <h2 id="progress" className={styles.unseen}>
          {t.progress}
        </h2>
        <p className={styles.figure}>
          {fillNodes(t.figure, { count: <b>{fill(t.count, { done: saved.length, total })}</b> })}
        </p>
        <ProgressLine levels={levels} done={done} next={next?.id} />
        <div className={styles.scale} aria-hidden="true">
          {levels.map(({ id, number, lessons }) => (
            <span key={id} style={{ "--n": lessons.length } as CSSProperties}>
              {number}
            </span>
          ))}
        </div>
        <p className={styles.where}>
          <Mark done={kept !== "nowhere"} />
          {t.places[kept]}
        </p>
        <div className={styles.next}>
          {next ? (
            <>
              <p>
                {saved.length
                  ? fill(t.next, {
                      number: next.number,
                      level: levels.find(({ lessons }) => lessons.includes(next))!.name,
                    })
                  : t.none}
              </p>
              <a className={shared.primary} href={next.href}>
                {fill(saved.length ? t.continue : t.start, { title: next.title })}
              </a>
            </>
          ) : (
            <>
              <p>{fill(t.finished, { total, date: date(saved[0].id, "long") })}</p>
              <a className={shared.primary} href={`/${lang}/diploma/`}>
                {t.diplomaOpen}
              </a>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="levels">
        <h2 id="levels">{t.levels}</h2>
        <ol className={styles.levels} role="list">
          {levels.map((level) => {
            const count = { done: completed(level.lessons, done).length, total: level.lessons.length };
            const whole = count.done === count.total;
            return (
              <li key={level.id}>
                <span className={styles.number} aria-hidden="true">
                  {level.number}
                </span>
                {/* Its name says what the rest of the row shows. */}
                <a
                  href={`/${lang}/path/#level-${level.id}`}
                  aria-label={fill(t.level, { number: level.number, name: level.name, ...count })}
                >
                  {level.name}
                </a>
                <ProgressLine levels={[level]} done={done} />
                <span className={styles.count} data-whole={whole || undefined} aria-hidden="true">
                  {whole && <Mark done />}
                  {fill(t.count, count)}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {saved.length > 0 && (
        <section aria-labelledby="lessons">
          <h2 id="lessons">{t.lessons}</h2>
          <p className={shared.note}>{t.lessonsOrder}</p>
          {/* Saved, so dark blue. */}
          <ol className={styles.lessons} role="list">
            {saved.map(({ id, number, title, href }) => (
              <li key={id}>
                <Mark done />
                <span className={styles.number}>{number}</span>
                <a href={href}>{title}</a>
                <time dateTime={done[id]}>{date(id, "medium")}</time>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
