import { useId, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { breakable } from "./code";
import styles from "./question.module.css";
import { shapes } from "./timeline";
import { withUnits } from "./units";

// Names between backticks are set as code, which breaks only between its parts.
// The words around them keep each number with its unit.
export const withCode = (text: string) =>
  text
    .split("`")
    .map((part, index) =>
      index % 2 ? <code key={index}>{breakable(part)}</code> : withUnits(part),
    );

// Choosing an option shows the answer. Plain radio buttons and CSS: it works
// before, or without, JavaScript.
export function Question({
  t,
  ask,
  options,
  right,
  children,
}: {
  t: Dictionary["question"];
  ask: string;
  options: string[];
  // Position of the right option, from 1.
  right: number;
  children: ReactNode;
}) {
  const name = useId();
  return (
    <fieldset className={styles.question}>
      <legend>{withCode(ask)}</legend>
      {options.map((option, index) => (
        <label key={option}>
          <input type="radio" name={name} data-right={index + 1 === right} />
          <span>{withCode(option)}</span>
        </label>
      ))}
      <div aria-live="polite">
        <div className={styles.answer}>
          {/* The marks of the timeline for finished and failed. The words
              already say it to a screen reader. Search leaves the verdicts
              out: every question has both. */}
          <strong className={styles.right} data-pagefind-ignore="">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              {shapes.done}
            </svg>
            {t.right}
          </strong>
          <strong className={styles.wrong} data-pagefind-ignore="">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              {shapes.failed}
            </svg>
            {t.wrong}
          </strong>
          {children}
        </div>
      </div>
    </fieldset>
  );
}
