import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import styles from "./pieces.module.css";

function Piece({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

// What a program says to the service, pointing at the line it crosses.
function Call({ children }: { children: ReactNode }) {
  return (
    <p className={styles.call}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 2v11M3.5 8.5 8 13l4.5-4.5" />
      </svg>
      {children}
    </p>
  );
}

// The concepts, laid out like the simulator: what can die above the line, what
// the service keeps below it.
export function Pieces({ t }: { t: Dictionary["pieces"] }) {
  return (
    <div className={styles.pieces} data-wide="">
      <div className={styles.top}>
        <dl className={styles.worker}>
          <Piece name="Worker">
            {t.worker}
            <dl className={styles.group}>
              <Piece name="Workflow">{t.workflow}</Piece>
              <Piece name="Activity">{t.activity}</Piece>
            </dl>
          </Piece>
        </dl>
      </div>
      <div className={styles.saved}>
        <dl className={styles.group}>
          <Piece name="Temporal Service">{t.service}</Piece>
          <Piece name="Event History">{t.history}</Piece>
        </dl>
      </div>
    </div>
  );
}

// The same line, seen as who calls whom: both programs call the service.
export function Roles({ t }: { t: Dictionary["roles"] }) {
  return (
    <div className={styles.pieces} data-wide="">
      <div className={`${styles.top} ${styles.programs}`}>
        <dl className={styles.worker}>
          <Piece name="Client">
            {t.client}
            <Call>{t.clientCall}</Call>
          </Piece>
        </dl>
        <dl className={styles.worker}>
          <Piece name="Worker">
            {t.worker}
            <Call>{t.workerCall}</Call>
          </Piece>
        </dl>
      </div>
      <div className={styles.saved}>
        <dl>
          <Piece name="Temporal Service">
            {t.service}
            <dl className={styles.group}>
              <Piece name="Event History">{t.history}</Piece>
              <Piece name="Task Queue">{t.queue}</Piece>
            </dl>
          </Piece>
        </dl>
      </div>
    </div>
  );
}
