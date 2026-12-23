"use client";

import { Fragment, useRef } from "react";
import { fill } from "@/i18n/fill";
import type { Level } from "./levels";
import { longest, useName } from "./name";
import { Sheet, type SheetTexts } from "./sheet";
import { Expired } from "./sign-in";
import { asking, completed, nextLesson } from "./store";
import { useProgress } from "./use-progress";
import styles from "./diploma.module.css";
import shared from "./progress.module.css";

// The diploma page, filled in the browser: the reader's name, the sheet, and a
// way to print it. While there are lessons left, the way on and which ones.
export function Diploma({
  lang,
  levels,
  source,
  t,
}: {
  lang: string;
  levels: Level[];
  source: string;
  t: SheetTexts &
    Record<"start" | "continue" | "nowhere" | "expired" | "signIn" | "google" | "unreachable", string>;
}) {
  const state = useProgress(true);
  const [typed, write, lost] = useName(state?.progress.owner);
  const field = useRef<HTMLInputElement>(null);

  // The name of an account comes from the server, unless it cannot be reached.
  if (!state || asking(state))
    return (
      <p role="status" className={shared.loading}>
        {t.loading}
      </p>
    );

  const { account, progress } = state;
  if (progress.expired)
    return (
      <div className={`${styles.controls} ${styles.lead} ${shared.tall}`}>
        <Expired lang={lang} className={shared.primary} t={t} />
      </div>
    );

  const lessons = levels.flatMap((level) => level.lessons);
  const total = lessons.length;
  const saved = completed(lessons, progress.done);
  const left = total - saved.length;
  const next = nextLesson(lessons, progress.done);
  // Counted in whole letters: cut in two, an emoji is none.
  const written = [...(typed ?? account?.name ?? "")].slice(0, longest).join("");
  const name = written.trim().replace(/\s+/g, " ");

  return (
    <>
      <div className={styles.controls}>
        {/* Said aloud when the name makes Worker B sign. */}
        <p role="status" className={styles.lead}>
          {fill(next ? (left === 1 ? t.leftOne : t.left) : name ? t.signed : t.unnamed, { left, total })}
        </p>
        <div className={styles.field}>
          <label htmlFor="name">{t.name}</label>
          {/* Some browsers check the spelling by sending what is written. */}
          <input
            ref={field}
            id="name"
            type="text"
            value={written}
            maxLength={longest}
            autoComplete="name"
            spellCheck={false}
            aria-describedby="name-help"
            onChange={(event) => write(event.target.value)}
          />
          <p id="name-help" className={shared.note}>
            {typed === undefined && account ? t.fromAccount : lost ? `${t.nowhere}.` : fill(t.kept, { longest })}
          </p>
          <p className={shared.note}>{t.drawn}</p>
        </div>
        <div className={shared.actions}>
          {next ? (
            <a className={shared.primary} href={next.href}>
              {fill(saved.length ? t.continue : t.start, { title: next.title })}
            </a>
          ) : (
            <>
              <button
                type="button"
                className={shared.primary}
                aria-disabled={!name}
                aria-describedby="printing"
                onClick={() => (name ? print() : field.current!.focus())}
              >
                {t.print}
              </button>
              <p id="printing" className={shared.note}>
                {name ? t.printing : t.noName}
              </p>
            </>
          )}
        </div>
      </div>

      <Sheet lang={lang} levels={levels} done={progress.done} name={name} source={source} t={t} />

      {next && (
        <section className={`${styles.missing} ${shared.behind}`} aria-labelledby="missing">
          <h2 id="missing">{t.missing}</h2>
          {levels.map(({ id, number, name, lessons }) => {
            const missing = lessons.filter((lesson) => !saved.includes(lesson));
            return (
              missing.length > 0 && (
                <Fragment key={id}>
                  <h3>
                    {number} · {name}
                  </h3>
                  <ul className={shared.rows} role="list">
                    {missing.map(({ id, number, title, href }) => (
                      <li key={id}>
                        <span>{number}</span>
                        <a href={href}>{title}</a>
                      </li>
                    ))}
                  </ul>
                </Fragment>
              )
            );
          })}
        </section>
      )}
    </>
  );
}
