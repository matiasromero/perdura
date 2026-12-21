"use client";

import { fill } from "@/i18n/fill";
import { Mark } from "./mark";
import { where } from "./store";
import { useProgress } from "./use-progress";
import styles from "./progress.module.css";

type Places = { browser: string; account: string; waiting: string };

// How many lessons are done, and where that is kept. Known only in the
// browser: until then the line holds its place unseen.
export function PathSummary({ total, t }: { total: number; t: Places & { summary: string } }) {
  const state = useProgress();
  // Stryker disable next-line StringLiteral: unseen until known, it only holds the line's place.
  const place = t[state ? where(state) : "browser"];
  return (
    <p className={styles.summary} data-unknown={!state || undefined}>
      {fill(t.summary, { done: state ? Object.keys(state.progress.done).length : 0, total })} · {place}
    </p>
  );
}

// The state of one lesson of the path, in words and with its mark. A done
// lesson was saved: its row turns dark blue (path/page.module.css).
export function LessonState({ id, t }: { id: string; t: { done: string; notDone: string } }) {
  const done = !!useProgress()?.progress.done[id];
  return (
    <p className={styles.state} data-done={done || undefined}>
      <Mark done={done} />
      {done ? t.done : t.notDone}
    </p>
  );
}
