import type { CSSProperties } from "react";
import type { Dictionary } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import type { Level } from "./levels";
import { ProgressLine } from "./line";
import { Mark } from "./mark";
import { signature } from "./signature";
import { latest, type Progress } from "./store";
import styles from "./diploma.module.css";

export type SheetTexts = Omit<Dictionary["diploma"], "title" | "description" | "noScript">;

// How wide a text is, in times the size of its letters and a little over: in
// the headings' typeface a capital takes more than a small letter, and what
// comes from Chinese, Japanese or Korean, or is an emoji, takes a whole one.
const wide = (text: string) =>
  [...text].reduce(
    // Stryker disable next-line EqualityOperator: \u2e7f is no letter, so >= changes no name. The comment turns off <= and !== too, which the tests detect.
    (sum, letter) => sum + (letter > "\u2e7f" ? 1 : letter === letter.toLowerCase() ? 0.6 : 0.75),
    0,
  );

// The diploma: what the page shows and what comes out of the printer. Worker B
// signs it once every lesson is completed and it has a name.
export function Sheet({
  lang,
  levels,
  done,
  name,
  source,
  t,
}: {
  lang: string;
  levels: Level[];
  done: Progress["done"];
  // As it goes on the sheet: without spaces left over. Empty, if there is none.
  name: string;
  // The site and its version.
  source: string;
  t: SheetTexts;
}) {
  const lessons = levels.flatMap((level) => level.lessons);
  const saved = latest(lessons, done);
  const count = { done: saved.length, total: lessons.length };
  const whole = count.done === count.total;
  const signed = whole && name;
  const strong = (text: string) => <strong>{fill(text, count)}</strong>;

  return (
    <article className={styles.sheet} aria-label={name ? fill(t.sheet, { name }) : t.kind}>
      {/* The page it is printed on. In a stylesheet it would stay for the pages
          opened after this one, and WebKit knows none with a name. */}
      <style>{"@page{size:A4 landscape;margin:0}"}</style>
      <div className={styles.above}>
        <div className={styles.head}>
          <p className={styles.brand}>Perdura</p>
          <p className={styles.kind}>{signed ? t.kind : t.unsigned}</p>
        </div>
        <p className={styles.states}>{t.states}</p>
        {name ? (
          <p
            className={styles.name}
            style={
              {
                "--wide": wide(name),
                "--word": Math.max(...name.split(" ").map(wide)),
              } as CSSProperties
            }
          >
            {name}
          </p>
        ) : (
          <p className={`${styles.name} ${styles.place}`} aria-hidden="true" />
        )}
        <p className={styles.what}>
          {fillNodes(whole ? t.completed : t.underWay, {
            training: strong(t.training),
            all: strong(t.all),
            some: strong(t.some),
          })}
        </p>
      </div>

      {/* What was saved, so dark blue. */}
      <div className={styles.below}>
        <p className={styles.label}>{t.saved}</p>
        <ProgressLine levels={levels} done={done} />
        <div className={styles.scale} aria-hidden="true">
          {levels.map(({ id, number, name, lessons }) => (
            <span key={id} style={{ "--n": lessons.length } as CSSProperties}>
              {number} <span>{name}</span>
            </span>
          ))}
        </div>
        <p className={styles.levels}>
          {fill(t.levels, {
            count: levels.length,
            names: new Intl.ListFormat(lang).format(levels.map(({ name }) => name)),
          })}
        </p>
        <dl className={styles.facts}>
          <div>
            <dt>{t.finished}</dt>
            <dd>
              {whole ? (
                // The day it was where the reader is: this is drawn only in the browser.
                <time dateTime={done[saved[0].id]}>
                  {new Intl.DateTimeFormat(lang, { dateStyle: "long" }).format(new Date(done[saved[0].id]))}
                </time>
              ) : (
                t.notYet
              )}
            </dd>
          </div>
          <div>
            <dt>{t.status}</dt>
            <dd className={styles.status}>
              <Mark done={whole} />
              {fill(whole ? t.whole : t.part, count)}
            </dd>
          </div>
          <div className={styles.signature}>
            <dt>{t.signature}</dt>
            <dd>
              {signed ? (
                <>
                  <svg viewBox="0 0 200 64" role="img" aria-label={t.drawing}>
                    <path d={signature(name)} />
                  </svg>
                  <b>Worker&nbsp;B</b>
                  <span>{t.role}</span>
                </>
              ) : (
                <>
                  <span className={styles.place} aria-hidden="true" />
                  <span>{fill(whole ? t.signsNamed : t.signs, count)}</span>
                </>
              )}
            </dd>
          </div>
        </dl>
        <div className={styles.foot}>
          <p className={styles.legal}>
            {fillNodes(t.legal, { standing: strong(t.standing), says: fill(whole ? t.says : t.saysPart, count) })}
          </p>
          <p className={styles.source}>{source}</p>
        </div>
      </div>
    </article>
  );
}
