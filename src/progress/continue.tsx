"use client";

import { fill } from "@/i18n/fill";
import type { Way } from "./continue-script";
import { completed, nextLesson, where } from "./store";
import { useProgress } from "./use-progress";
import styles from "./progress.module.css";

// The home page's way into the path: the first lesson, or, once there is
// progress, the first lesson not completed yet, and the diploma after the last
// one. Once the account's session expired, only the account knows: it leads there.
// `note` adds how far the reader is. Without JavaScript, the first lesson.
// The script after it (continueScript) changes both before the page is drawn,
// so nothing moves; React then leaves them as it finds them, piece by piece:
// the pieces are the same whatever they say.
export function Continue({
  className,
  first,
  note,
  way: { lessons, path, diploma, account, notice, t },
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
  const expired = state?.progress.expired;
  // The note: its link, and what goes before and after it.
  const [before, link, after] = expired
    ? [notice[0], t.signIn, notice[1]]
    : next
      ? ["", fill(t.summary, { done, total }), state ? ` · ${t[where(state)]}` : ""]
      : [`${fill(t.all, { total })} `, t.path, ""];
  return (
    <>
      <a
        className={className}
        href={expired ? account : next ? next.href : diploma}
        suppressHydrationWarning
      >
        {expired ? t.enter : !done ? first : next ? fill(t.continue, { title: next.title }) : t.diploma}
      </a>
      {note && (
        <p className={`${styles.note} ${styles.far}`} hidden={!done && !expired} suppressHydrationWarning>
          <span suppressHydrationWarning>{before}</span>
          <a href={expired ? account : path} suppressHydrationWarning>
            {link}
          </a>
          <span suppressHydrationWarning>{after}</span>
        </p>
      )}
    </>
  );
}
