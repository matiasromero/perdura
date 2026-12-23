import { useId, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fillNodes } from "@/i18n/fill";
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
// before, or without, JavaScript. <Answers> finds the group by `data-ask`,
// remembers the choice, and by `data-right` keeps the arrow keys from answering.
export function Question({
  t,
  ask,
  options,
  right,
  why,
  children,
}: {
  t: Dictionary["question"];
  ask: string;
  options: string[];
  // Position of the right option, from 1.
  right: number;
  // What each option gets right or wrong, in the order of the options. Only
  // that of the chosen one shows.
  why?: string[];
  // What holds whatever was chosen. With a `why` it may be left out.
  children?: ReactNode;
}) {
  // Stryker disable next-line all: only a build that is about to fail gets here.
  if (why && why.length !== options.length) throw new Error(`Question: ${why.length} texts in why for ${options.length} options, in "${ask}"`);
  // The CSS has a rule for the reason of each option, up to five.
  // Stryker disable next-line all: the same.
  if (options.length > 5) throw new Error(`Question: ${options.length} options, 5 at most, in "${ask}"`);
  const name = useId();
  return (
    <fieldset className={styles.question} data-ask={ask}>
      <legend>{withCode(ask)}</legend>
      {options.map((option, index) => (
        <label key={option}>
          <input type="radio" name={name} value={option} data-right={index + 1 === right} />
          <span>{withCode(option)}</span>
        </label>
      ))}
      {/* Read as a whole: a second try can change the reason and not the verdict. */}
      <div aria-live="polite" aria-atomic="true">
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
          {why && (
            <div className={styles.why}>
              {/* Search reads the reason of the right option only. */}
              {why.map((reason, index) => (
                <p key={index} data-pagefind-ignore={index + 1 === right ? undefined : ""}>
                  {withCode(reason)}
                </p>
              ))}
            </div>
          )}
          <div className={styles.correct} data-pagefind-ignore="">
            {fillNodes(t.correct, { option: <b>{withCode(options[right - 1])}</b> })}
          </div>
          {children}
        </div>
      </div>
    </fieldset>
  );
}
