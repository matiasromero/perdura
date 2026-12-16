import { Fragment } from "react";
import type { Dictionary } from "@/i18n/es";
import styles from "./event-history.module.css";

type State = keyof Dictionary["states"];

// Documented sequence for one Activity followed by a Timer.
// Phase 2 replaces it with a history recorded from a real server.
const events: {
  id: number;
  type: string;
  label: keyof Dictionary["events"];
  state: State;
}[] = [
  { id: 1, type: "WorkflowExecutionStarted", label: "workflowStarted", state: "started" },
  { id: 5, type: "ActivityTaskScheduled", label: "quoteScheduled", state: "scheduled" },
  { id: 7, type: "ActivityTaskCompleted", label: "quoteCompleted", state: "completed" },
  { id: 11, type: "TimerStarted", label: "timerStarted", state: "started" },
];

// Lets long event names wrap between words on narrow screens.
function EventType({ name }: { name: string }) {
  return (
    <code>
      {name.split(/(?=[A-Z])/).map((word, index) => (
        <Fragment key={index}>
          {index > 0 && <wbr />}
          {word}
        </Fragment>
      ))}
    </code>
  );
}

function StateIcon({ state }: { state: State }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" data-state={state}>
      <circle
        cx="8"
        cy="8"
        r="6"
        stroke="currentColor"
        strokeWidth="1.75"
        fill={state === "completed" ? "currentColor" : "none"}
      />
      {state === "started" && <path d="M8 2a6 6 0 0 0 0 12Z" fill="currentColor" />}
      {state === "completed" && (
        <path d="m5 8.2 2.1 2.1L11 6.2" fill="none" stroke="var(--saved)" strokeWidth="1.75" />
      )}
    </svg>
  );
}

export function EventHistory({ t }: { t: Dictionary }) {
  return (
    <section className={styles.saved} aria-labelledby="history-title">
      <div className={styles.inner}>
        <h2 id="history-title">{t.historyTitle}</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">{t.columns.id}</th>
              <th scope="col">{t.columns.event}</th>
              <th scope="col">{t.columns.state}</th>
            </tr>
          </thead>
          <tbody>
            {events.map(({ id, type, label, state }) => (
              <tr key={id}>
                <td>{id}</td>
                <td>
                  <div className={styles.event}>
                    <span>{t.events[label]}</span>
                    <EventType name={type} />
                  </div>
                </td>
                <td>
                  <span className={styles.state}>
                    <StateIcon state={state} />
                    {t.states[state]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>{t.historyNote}</p>
      </div>
    </section>
  );
}
