import { Children, useId, type ReactElement, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { withCode } from "./question";
import styles from "./options.module.css";

// Change one thing and see what happens. Plain radio buttons and CSS: it works
// without JavaScript. The first option starts chosen, so there is always
// something to compare with, unless it would answer the question above: then
// the group starts `closed`. <Answers> finds the group by `data-ask`,
// remembers the choice, and marks the cases already seen.
export function Options({
  t,
  ask,
  closed,
  children,
}: {
  t: Dictionary["options"];
  ask: string;
  closed?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const options = children as ReactElement<{ name: string }>[];
  const count = Children.count(options);
  // The CSS has a rule for the panel of each case, up to five.
  // Stryker disable next-line all: only a build that is about to fail gets here.
  if (count > 5) throw new Error(`Options: ${count} cases, 5 at most, in "${ask}"`);
  return (
    <fieldset className={styles.options} data-ask={ask} aria-describedby={id}>
      <legend>{withCode(ask)}</legend>
      <p id={id} className={styles.count} data-pagefind-ignore="">
        {fill(count === 2 ? t.two : t.count, { count })}
      </p>
      <div className={styles.choices}>
        {Children.map(options, ({ props: { name } }, index) => (
          <label>
            <input type="radio" name={id} value={name} defaultChecked={!closed && index === 0} />
            {/* The same name again, bold and hidden (to a screen reader too): a
                name is as tall chosen as not, so choosing moves nothing. */}
            <span className={styles.name}>
              <span>{withCode(name)}</span>
              <span>{withCode(name)}</span>
            </span>
            {/* An eye. It has its place from the start, and shows once the case
                was opened and another one is. */}
            <span className={styles.seen}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M1 8c3.5-5.5 10.5-5.5 14 0-3.5 5.5-10.5 5.5-14 0Z" />
                <circle cx="8" cy="8" r="2" />
              </svg>
              <span>({t.seen})</span>
            </span>
          </label>
        ))}
      </div>
      {/* Only the chosen panel is there, and it is announced. */}
      <div className={styles.panels} aria-live="polite">
        {children}
        {closed && (
          <p className={styles.closed} data-pagefind-ignore="">
            {t.closed}
          </p>
        )}
      </div>
    </fieldset>
  );
}

// Its name is the choice. What it holds shows only when it is chosen, and on
// paper, under its name.
export function Option({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className={styles.panel} data-name={name.replaceAll("`", "")}>
      {children}
    </div>
  );
}
