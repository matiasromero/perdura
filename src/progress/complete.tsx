"use client";

import { useRef, useState, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import type { Level } from "./levels";
import { ProgressLine } from "./line";
import { Mark } from "./mark";
import { Expired, SignIn } from "./sign-in";
import { asking, complete, completed, dismiss, latest, where } from "./store";
import { useProgress } from "./use-progress";
import styles from "./progress.module.css";

type Texts = Dictionary["progress"];

// The end of a recap: one button marks the lesson as completed, by its id.
// Progress lives in the browser, so without JavaScript there is nothing here.
export function Complete({
  id,
  lang,
  levels,
  closing,
  t,
}: {
  id: string;
  lang: string;
  levels: Level[];
  // What the last lesson to be completed adds, whichever it is: closing.tsx.
  closing: ReactNode;
  t: Texts & { privacyLink: string; google: string; unreachable: string };
}) {
  const state = useProgress();
  const line = useRef<HTMLParagraphElement>(null);
  // The one that completed the path was completed here, on this page.
  const [here, setHere] = useState(false);
  const progress = state?.progress;
  // How far the reader is, only the account knows: nothing is counted here.
  const expired = progress?.expired;
  const lessons = levels.flatMap((level) => level.lessons);
  const total = lessons.length;
  const saved = latest(lessons, progress?.done ?? {});
  const done = saved.some((lesson) => lesson.id === id);
  const all = saved.length === total;
  // Later, it is the one with the last date. Now, no clock says which it is:
  // this device's may be behind the one the other lessons were completed on.
  const last = all && (here || saved[0].id === id);
  const diploma = `/${lang}/diploma/`;
  return (
    <div className={styles.complete} data-completed={done || undefined}>
      {state &&
        (done ? (
          // Saved, so dark blue: unless nothing could keep it.
          <div className={styles.saved} data-nowhere={where(state) === "nowhere" || undefined}>
            <p ref={line} tabIndex={-1}>
              <Mark done />
              <span>
                {t.completed} {t[where(state)]}.{" "}
                {!last && !expired && (
                  <span className={styles.tally}>{fill(t.tally, { done: saved.length, total })}</span>
                )}{" "}
                {all && !last && <a href={diploma}>{t.diploma}</a>}
              </span>
            </p>
            {!expired && <ProgressLine levels={levels} done={state.progress.done} />}
            {last && (
              <>
                <p className={styles.finished}>{fill(t.finished, { total })}</p>
                <a className={styles.primary} href={diploma}>
                  {t.diploma}
                </a>
              </>
            )}
          </div>
        ) : (
          <button
            type="button"
            className={styles.primary}
            onClick={() => {
              setHere(saved.length === total - 1);
              void complete(id);
              // The button gives way to the line that says the lesson is saved.
              // Stryker disable next-line OptionalChaining: the line is there by the next frame.
              requestAnimationFrame(() => line.current?.focus());
            }}
          >
            {t.complete}
          </button>
        ))}
      {last && closing}
      {expired && !asking(state!) && (
        <div className={styles.invite}>
          <Expired lang={lang} className={styles.secondary} t={t} />
        </div>
      )}
      {/* Once, after a lesson completed without an account, until it is closed. */}
      {done && !expired && !progress!.owner && !progress!.dismissed && (
        <div className={styles.invite}>
          <p>{t.invite}</p>
          <div className={styles.actions}>
            <SignIn lang={lang} className={styles.secondary} t={t} />
            <button
              type="button"
              className={styles.quiet}
              onClick={() => {
                dismiss();
                line.current!.focus();
              }}
            >
              {t.dismiss}
            </button>
          </div>
          <p className={styles.note}>
            {fillNodes(t.invitePrivacy, {
              privacy: <a href={`/${lang}/privacy/`}>{t.privacyLink}</a>,
            })}
          </p>
        </div>
      )}
    </div>
  );
}

// The last lesson of the path says so (`children`), and what was left behind:
// lessons are done in any order. Someone who completed none is not asked for
// them, and a list longer than ten is better seen on the path, linked below.
export function LastLesson({
  id,
  levels,
  children,
  t,
}: {
  id: string;
  levels: Level[];
  children: string;
  t: Texts;
}) {
  const progress = useProgress()?.progress;
  const lessons = levels.flatMap((level) => level.lessons);
  const saved = completed(lessons, progress?.done ?? {});
  const left = lessons.filter((lesson) => lesson.id !== id && !saved.includes(lesson));
  if (progress?.expired || !saved.length || !left.length) return <p>{children}</p>;
  const few = left.length <= 10;
  return (
    <div className={styles.behind}>
      <p>
        {children} {left.length > 1 ? fill(t.left, { left: left.length }) : t.leftOne}
        {few ? ":" : "."}
      </p>
      {few && (
        <ul className={styles.rows} role="list">
          {left.map(({ id, number, title, href }) => (
            <li key={id}>
              <span>{number}</span> <a href={href}>{title}</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
