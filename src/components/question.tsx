import { useId, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import styles from "./question.module.css";

// Names between backticks are set as code.
export const withCode = (text: string) =>
  text.split("`").map((part, index) => (index % 2 ? <code key={index}>{part}</code> : part));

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
          <strong className={styles.right}>{t.right}</strong>
          <strong className={styles.wrong}>{t.wrong}</strong>
          {children}
        </div>
      </div>
    </fieldset>
  );
}
