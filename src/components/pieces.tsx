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

// The concepts, laid out like the simulator: what can die above the line, what
// the service keeps below it.
export function Pieces({ t, intro }: { t: Dictionary["pieces"]; intro?: ReactNode }) {
  return (
    <div className={styles.pieces} data-wide="">
      <div className={styles.top} data-intro={intro !== undefined}>
        {intro}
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
