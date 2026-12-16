import type { ReactNode } from "react";
import styles from "./steps.module.css";

// A process split between several places: who does each step, and what it
// writes down for the next one. Nothing here is dark blue: no service saves it.
export function Steps({ children }: { children: ReactNode }) {
  return (
    <ol className={styles.steps} data-wide="">
      {children}
    </ol>
  );
}

export function Step({ by, note, children }: { by: string; note: string; children: ReactNode }) {
  return (
    <li>
      <div className={styles.job}>
        <strong>{by}</strong>
        {children}
      </div>
      <code>{note}</code>
    </li>
  );
}
