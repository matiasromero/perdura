import type { ReactNode } from "react";
import styles from "./reveal.module.css";

// What the reader looks at after trying: a solution, or what a step had to
// show. The browser opens and closes it, without JavaScript too.
export const Reveal = ({ title, children }: { title: string; children: ReactNode }) => (
  <details className={styles.reveal}>
    <summary>{title}</summary>
    {children}
  </details>
);
