"use client";

import { fill } from "@/i18n/fill";
import { nextLesson } from "./store";
import { useProgress } from "./use-progress";

import type { Lesson } from "./continue-script";

// The home page's way into the path: the first lesson, or, once there is
// progress, the first lesson not completed yet. Without JavaScript, the first
// lesson. The script after it (continueScript) changes it before the page is
// drawn, so nothing moves; React then leaves the link as it finds it.
export function Continue({
  className,
  first,
  lessons,
  t,
}: {
  className: string;
  first: string;
  lessons: Lesson[];
  t: string;
}) {
  const done = useProgress()?.progress.done ?? {};
  const next = Object.keys(done).length ? nextLesson(lessons, done) : undefined;
  return (
    <a className={className} href={(next ?? lessons[0]).href} suppressHydrationWarning>
      {next ? fill(t, { title: next.title }) : first}
    </a>
  );
}

