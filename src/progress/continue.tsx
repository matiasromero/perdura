"use client";

import { fill } from "@/i18n/fill";
import type { Way } from "./continue-script";
import { completed, nextLesson, where } from "./store";
import { useProgress } from "./use-progress";
import styles from "./progress.module.css";

// The home page's way into the path: the first lesson, or, once there is
// progress, the first lesson not completed yet, and the diploma after the last
// one. `note` adds how far the reader is. Without JavaScript, the first lesson.
// The script after it (continueScript) changes both before the page is drawn,
// so nothing moves; React then leaves them as it finds them, piece by piece:
// the pieces are the same whatever they say.
export function Continue({
  className,
  first,
  note,
  way: { lessons, path, diploma, t },
}: {
  className: string;
  first: string;
  note?: boolean;
  way: Way;
}) {
  const state = useProgress();
  const total = lessons.length;
  const done = completed(lessons, state?.progress.done ?? {}).length;
  const next = nextLesson(lessons, state?.progress.done ?? {});
  return (
    <>
      <a className={className} href={next ? next.href : diploma} suppressHydrationWarning>
        {!done ? first : next ? fill(t.continue, { title: next.title }) : t.diploma}
      </a>
      {note && (
        <p className={`${styles.note} ${styles.far}`} hidden={!done} suppressHydrationWarning>
          <span suppressHydrationWarning>{next ? "" : `${fill(t.all, { total })} `}</span>
          <a href={path} suppressHydrationWarning>
            {next ? fill(t.summary, { done, total }) : t.path}
          </a>
          <span suppressHydrationWarning>{state && next ? ` · ${t[where(state)]}` : ""}</span>
        </p>
      )}
    </>
  );
}
