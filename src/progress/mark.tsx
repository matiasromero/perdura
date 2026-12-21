import styles from "./progress.module.css";

// The marks of the timeline for done and for not yet: a circle filled with a
// tick, and an empty one. The words beside them say the same.
export const Mark = ({ done }: { done: boolean }) => (
  <svg
    className={styles.mark}
    viewBox="0 0 16 16"
    width="16"
    height="16"
    aria-hidden="true"
    data-done={done || undefined}
  >
    <circle cx="8" cy="8" r="6" />
    {done && <path d="m5 8.2 2.1 2.1L11 6.2" />}
  </svg>
);
