import { Children, useId, type ReactElement, type ReactNode } from "react";
import { withCode } from "./question";
import styles from "./options.module.css";

// Change one thing and see what happens. Plain radio buttons and CSS: it works
// without JavaScript. The first option starts chosen, so there is always
// something to compare with.
export function Options({ ask, children }: { ask: string; children: ReactNode }) {
  const name = useId();
  return (
    <fieldset className={styles.options}>
      <legend>{withCode(ask)}</legend>
      <div className={styles.choices}>
        {Children.map(children as ReactElement<{ name: string }>[], (option, index) => (
          <label>
            <input type="radio" name={name} defaultChecked={index === 0} />
            <span>{withCode(option.props.name)}</span>
          </label>
        ))}
      </div>
      {/* All the panels share one place: the one chosen is announced. */}
      <div className={styles.panels} aria-live="polite">
        {children}
      </div>
    </fieldset>
  );
}

// Its name is the choice. What it holds shows only when it is chosen.
export function Option({ children }: { name: string; children: ReactNode }) {
  return <div className={styles.panel}>{children}</div>;
}
