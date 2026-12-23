import type { CSSProperties } from "react";
import { completed, type Progress } from "./store";
import styles from "./line.module.css";

// The path as a line: a segment for each lesson, in its order, and a gap after
// each level. A completed lesson fills its own segment, not the ones before it:
// lessons are done in any order. The words beside the line say the same, so a
// screen reader skips it.
export function ProgressLine({
  levels,
  done,
  next,
}: {
  // The whole path, or one of its levels.
  levels: { id: string; lessons: { id: string }[] }[];
  done: Progress["done"];
  // The lesson that comes next, by its id: its segment has a thicker stroke.
  next?: string;
}) {
  return (
    <div className={styles.line} aria-hidden="true">
      {levels.map(({ id, lessons }) => {
        const saved = completed(lessons, done);
        return (
          <span key={id} style={{ "--n": lessons.length } as CSSProperties}>
            {lessons.map((lesson) => (
              <i
                key={lesson.id}
                data-done={saved.includes(lesson) || undefined}
                data-next={lesson.id === next || undefined}
              />
            ))}
          </span>
        );
      })}
    </div>
  );
}
