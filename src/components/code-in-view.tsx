import { Children, isValidElement, type CSSProperties, type ReactNode } from "react";
import styles from "./code-in-view.module.css";

// The code of a practice and the questions about it, two or more. With room,
// the code stays in sight, on the right, while they are read and answered. In
// the document it always comes first: on a phone, on paper, for the keyboard
// and for a screen reader, the code and then its questions.
export const CodeInView = ({ children }: { children: ReactNode }) => (
  <div
    className={styles.view}
    // What there is between the listings and the last question: a row each.
    style={{ "--rows": Children.toArray(children).filter(isValidElement).length - 2 } as CSSProperties}
  >
    {children}
  </div>
);

// The first thing inside: the code, with the words between its files.
export const Listings = ({ children }: { children: ReactNode }) => (
  <div className={styles.listings}>{children}</div>
);
