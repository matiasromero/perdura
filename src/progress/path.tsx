"use client";

import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import type { Level } from "./levels";
import { ProgressLine } from "./line";
import { Mark } from "./mark";
import { completed, nextLesson, where } from "./store";
import { useProgress } from "./use-progress";
import styles from "./progress.module.css";

type Texts = Dictionary["progress"];

// How far the reader is. It is known only in the browser: until then, as if
// nothing were done. Nor is it `known` once the account's session expired: only
// what was completed in this browser is.
function usePath(levels: Level[]) {
  const state = useProgress();
  const lessons = levels.flatMap((level) => level.lessons);
  const done = state?.progress.done ?? {};
  const expired = state?.progress.expired;
  return { state, expired, known: state && !expired, lessons, done, next: nextLesson(lessons, done) };
}

// The whole path: its line, how many lessons are done and where that is kept,
// and what comes next. Until it is known, it holds its place unseen.
export function PathSummary({ lang, levels, t }: { lang: string; levels: Level[]; t: Texts }) {
  const { state, expired, lessons, done, next } = usePath(levels);
  const total = lessons.length;
  if (expired)
    return (
      <div className={styles.whole}>
        <p>{fillNodes(t.expired, { signIn: <a href={`/${lang}/account/`}>{t.signIn}</a> })}</p>
      </div>
    );
  // Stryker disable next-line StringLiteral: unseen until known, it only holds the line's place.
  const place = t[state ? where(state) : "browser"];
  return (
    <div className={styles.whole} data-unknown={!state || undefined}>
      <ProgressLine levels={levels} done={done} next={next?.id} />
      <p>
        <strong>{fill(t.summary, { done: completed(lessons, done).length, total })}</strong> · {place}
      </p>
      <p>
        {next ? (
          fillNodes(t.next, { lesson: <a href={next.href}>{`${next.number} ${next.title}`}</a> })
        ) : (
          <>
            {fill(t.all, { total })}{" "}
            <a className={styles.together} href={`/${lang}/diploma/`}>
              {t.diploma}
            </a>
          </>
        )}
      </p>
    </div>
  );
}

// One level: its piece of the line, and how many of its lessons are done.
// `children` says how many it has: all that is known without JavaScript.
export function LevelState({
  levels,
  number,
  className,
  children,
  t,
}: {
  levels: Level[];
  number: number;
  className: string;
  children: ReactNode;
  t: Texts;
}) {
  const { known, done, next } = usePath(levels);
  const level = levels[number];
  return (
    <>
      <div className={styles.level} data-unknown={!known || undefined}>
        <ProgressLine levels={[level]} done={done} next={next?.id} />
      </div>
      <p className={className}>
        {known
          ? fill(t.level, {
              number,
              done: completed(level.lessons, done).length,
              total: level.lessons.length,
            })
          : children}
      </p>
    </>
  );
}

// The state of one lesson of the path, in words and with its mark. A done
// lesson was saved: its row turns dark blue (path/page.module.css).
export function LessonState({
  id,
  levels,
  t,
}: {
  id: string;
  levels: Level[];
  t: Texts;
}) {
  const { state, expired, lessons, done, next } = usePath(levels);
  const lesson = lessons.find((lesson) => lesson.id === id)!;
  const saved = completed(lessons, done).includes(lesson);
  return (
    <p className={styles.state} data-done={saved || undefined} data-unknown={(expired && !saved) || undefined}>
      <Mark done={saved} />
      {saved ? t.done : state && lesson === next ? t.nextUp : t.notDone}
    </p>
  );
}
