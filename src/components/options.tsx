import { Children, useId, type ReactElement, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { withCode } from "./question";
import styles from "./options.module.css";

// Change one thing and see what happens. Plain radio buttons and CSS: it works
// without JavaScript. The first option starts chosen, so there is always
// something to compare with, unless it would answer the question above: then
// the group starts `closed`.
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
  return (
    <fieldset className={styles.options} aria-describedby={id}>
      <legend>{withCode(ask)}</legend>
      <p id={id} className={styles.count} data-pagefind-ignore="">
        {fill(t.count, { count: Children.count(options) })}
      </p>
      <div className={styles.choices}>
        {Children.map(options, ({ props: { name } }, index) => (
          <label>
            <input type="radio" name={id} defaultChecked={!closed && index === 0} />
            {/* The same name again, bold and hidden (to a screen reader too): a
                name is as tall chosen as not, so choosing moves nothing. */}
            <span className={styles.name}>
              <span>{withCode(name)}</span>
              <span>{withCode(name)}</span>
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
