"use client";

import { Fragment, useState, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { countRuns, histories, simulate, type Crash, type Frame } from "./model";
import styles from "./simulator.module.css";
import { usePosition } from "./use-position";

type Texts = Dictionary["simulator"];
type EventState = keyof Texts["states"];

const activities = ["createQuote", "remindCustomer"] as const;

// Events that only matter to the service. Shown on request.
const internal = /WorkflowTask|ActivityTaskStarted/;

const narrate = (t: Texts, { kind, stage }: Frame) =>
  t.narration[`${kind}-${stage}` as keyof Texts["narration"]];

// Sets Activity names in the code font.
function WithCode({ text }: { text: string }) {
  return text
    .split(/(createQuote|remindCustomer)/)
    .map((part, index) => (index % 2 ? <code key={index}>{part}</code> : part));
}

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

function StateIcon({ state }: { state: EventState | "Pending" }) {
  const closed = state === "Completed" || state === "Fired";
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" data-state={state}>
      <circle
        cx="8"
        cy="8"
        r="6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeDasharray={state === "Pending" ? "3 2.3" : undefined}
        fill={closed ? "currentColor" : "none"}
      />
      {state === "Started" && <path d="M8 2a6 6 0 0 0 0 12Z" fill="currentColor" />}
      {closed && (
        <path d="m5 8.2 2.1 2.1L11 6.2" fill="none" stroke="var(--saved)" strokeWidth="1.75" />
      )}
    </svg>
  );
}

function History({ t, crash, frame }: { t: Texts; crash: Crash; frame: Frame }) {
  const [showAll, setShowAll] = useState(false);
  const saved = histories[crash].slice(0, frame.saved);
  const rows = saved.filter(({ type }) => showAll || !internal.test(type));
  const { pending } = frame;

  return (
    <div className={styles.saved}>
      <div className={styles.inner}>
        <table>
          <caption>{t.historyTitle}</caption>
          <thead>
            <tr>
              <th scope="col">{t.columns.id}</th>
              <th scope="col">{t.columns.event}</th>
              <th scope="col">{t.columns.state}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, type, ...event }) => {
              const activity = "activity" in event ? ` ${event.activity}` : "";
              const state = type.split(/(?=[A-Z])/).at(-1) as EventState;
              return (
                <tr key={id} data-reading={id === frame.reading}>
                  <td>{id}</td>
                  <td>
                    <div className={styles.event}>
                      <span>{t.events[`${type}${activity}` as keyof Texts["events"]]}</span>
                      <EventType name={type} />
                    </div>
                  </td>
                  <td>
                    <span className={styles.state}>
                      <StateIcon state={state} />
                      {id === frame.reading ? t.reading : t.states[state]}
                    </span>
                  </td>
                </tr>
              );
            })}
            {pending && (
              <tr className={styles.pending}>
                <td />
                <td>
                  <WithCode text={fill(t.attempt, pending)} />
                </td>
                <td>
                  <span className={styles.state}>
                    <StateIcon state="Pending" />
                    {t.pending[pending.state]}
                  </span>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {saved.length === 0 ? (
          <p>{t.emptyHistory}</p>
        ) : (
          <p>
            {fill(t.shown, { shown: rows.length, total: saved.length })}{" "}
            <button type="button" className={styles.toggle} onClick={() => setShowAll(!showAll)}>
              {showAll ? t.showMain : t.showAll}
            </button>
          </p>
        )}
        <p>{t.note}</p>
      </div>
    </div>
  );
}

export function Simulator({
  t,
  code,
}: {
  t: Texts;
  // Lines of repairWorkflow, already highlighted.
  code: ReactNode[];
}) {
  const [{ crash, step }, go] = usePosition();
  const [answer, setAnswer] = useState<boolean | null>(null);

  const frames = simulate(crash);
  const frame = frames[step];
  const { kind, worker, line } = frame;
  const canKill = kind === "running" && crash === "none";
  const last = step === frames.length - 1;
  const crashed = frames.findIndex((other) => other.kind === "down");
  const asked = frame.pending?.activity ?? "createQuote";
  const knowsQuote = (line ?? 0) > 1 || kind === "replay";

  const nextLabel =
    (kind === "ready" && t.begin) ||
    (kind === "down" && (frame.pending ? t.waitTimeout : t.waitTimer)) ||
    (kind === "idle" && t.startWorker) ||
    (last ? t.restart : t.next);

  const kill = () => {
    if (!canKill) return;
    setAnswer(null);
    go({ crash: frame.stage, step: step + 1 });
  };
  const next = () => (last ? go({ crash: "none", step: 0 }) : go({ crash, step: step + 1 }));
  const back = () => {
    if (step === 0) return;
    // Going back past the crash undoes it, so another moment can be chosen.
    go({ crash: step <= crashed ? "none" : crash, step: step - 1 });
  };

  return (
    <div className={styles.simulator} data-wide="">
      <div className={styles.top}>
        <div className={styles.stage} role="group" aria-label={t.label}>
          <div className={styles.guide}>
            <p className={styles.narration} aria-live="polite">
              {answer !== null && step === crashed + 2 && (
                <strong>{answer === (kind === "retry") ? t.right : t.wrong} </strong>
              )}
              <WithCode text={narrate(t, frame)} />
            </p>
            <div className={styles.controls}>
              <button type="button" aria-disabled={!canKill} onClick={kill}>
                {t.kill}
              </button>
              <button type="button" onClick={next} data-main={!canKill}>
                {nextLabel}
              </button>
              <button type="button" aria-disabled={step === 0} onClick={back}>
                {t.back}
              </button>
              <span>{fill(t.step, { step, total: frames.length - 1 })}</span>
            </div>
            <p className={styles.runs}>
              {t.runs}{" "}
              {activities.map((activity) => (
                <span key={activity}>
                  <code>{activity}</code> <b>{countRuns(frames, step, activity)}</b>
                </span>
              ))}
            </p>
          </div>

          <div className={styles.panel} data-empty={worker === null}>
            <div className={styles.bar}>
              <code>workflows.ts</code>
              <span>{fill(t.status[kind], { worker: String(worker) })}</span>
            </div>
            <div className={styles.process}>
              <div className={styles.running} aria-hidden={worker === null}>
                <pre tabIndex={worker ? 0 : undefined} aria-label="workflows.ts">
                  <code>
                    {code.map((content, index) => (
                      <span key={index} data-active={index === line}>
                        {content}
                      </span>
                    ))}
                  </code>
                </pre>
                <p>
                  {t.memory} {knowsQuote ? <code>quote = &apos;quote-17&apos;</code> : t.memoryEmpty}
                </p>
              </div>
              {worker === null && (
                <div className={styles.empty}>
                  <p>{t.empty}</p>
                  {kind === "down" && (
                    <fieldset>
                      <legend>
                        <WithCode text={fill(t.question, { activity: asked })} />
                      </legend>
                      {[true, false].map((value) => (
                        <button
                          key={String(value)}
                          type="button"
                          aria-pressed={answer === value}
                          onClick={() => setAnswer(value)}
                        >
                          {value ? t.yes : t.no}
                        </button>
                      ))}
                    </fieldset>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <History t={t} crash={crash} frame={frame} />

      <details className={styles.transcript}>
        <summary>{t.transcript}</summary>
        <ol>
          {simulate("wait").map((other, index) => (
            <li key={index}>
              <WithCode text={narrate(t, other)} />
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
