"use client";

import Link from "next/link";
import { Fragment, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { crashes, histories, simulate, type Crash, type Frame } from "./model";
import styles from "./simulator.module.css";
import { usePosition } from "./use-position";

type Texts = Dictionary["simulator"];
type EventState = keyof Texts["states"];

// Events that only matter to the service. Shown on request.
const internal = /WorkflowTask|ActivityTaskStarted/;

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

type RecordedEvent = (typeof histories)[Crash][number];

function eventText(t: Texts, event: RecordedEvent) {
  const activity = "activity" in event ? ` ${event.activity}` : "";
  return t.events[`${event.type}${activity}` as keyof Texts["events"]];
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
            {rows.map((event) => {
              const { id, type } = event;
              const state = type.split(/(?=[A-Z])/).at(-1) as EventState;
              return (
                <tr key={id} data-reading={id === frame.reading}>
                  <td>{id}</td>
                  <td>
                    <div className={styles.event}>
                      <span>{eventText(t, event)}</span>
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

// The only way forward from each step: what the reader does, or lets happen.
function actionFor(t: Texts, crash: Crash, frames: Frame[], step: number, tried: Crash[]) {
  const { kind, stage, worker, pending } = frames[step];
  const { again, follow, ...actions } = t.actions;
  if (kind === "done") {
    // The next crash nobody tried yet, in order. After the last one, the explanation.
    const following = [...crashes.slice(crashes.indexOf(crash)), ...crashes].find(
      (other) => !tried.includes(other),
    );
    return following ? { label: again[following], hint: again.hint, following } : actions.explain;
  }
  if (kind === "ready") return actions.begin;
  if (kind === "idle") return actions.start;
  if (kind === "saved" || kind === "replay") {
    // Replay and new work must not look the same.
    const next = frames[step + 1].kind;
    const hint = next === "replay" ? follow.saved : next === "done" ? follow.end : follow.fresh;
    return { label: follow.label, hint };
  }
  if (worker === "A" && stage === crash) return actions.kill;
  if (pending === null) return actions.timer;
  const { label, hint } = kind === "down" ? actions.timeout : actions.finish;
  return { label: fill(label, pending), hint: fill(hint, pending) };
}

// Crashes finished since the page was loaded: going to the explanation and back keeps them.
const finished = new Set<Crash>();

export function Simulator({
  t,
  code,
  explanation,
}: {
  t: Texts;
  // Where to go after trying every crash.
  explanation: string;
  // Lines of repairWorkflow, already highlighted.
  code: ReactNode[];
}) {
  const [{ crash, step }, go] = usePosition();
  const [prediction, setPrediction] = useState<boolean | null>(null);
  const [tried, setTried] = useState(() => [...finished]);
  const id = useId();

  const frames = simulate(crash);
  const frame = frames[step];
  const { kind, worker, line } = frame;
  const last = frames.length - 1;
  const asks = kind === "down" && prediction === null;
  const activity = frame.pending?.activity ?? "createQuote";
  const knowsQuote = (line ?? 0) > 1 || kind === "replay" || kind === "done";
  const seen = step === last ? [...tried, crash] : tried;
  const action = actionFor(t, crash, frames, step, seen);
  // On a phone the history is below the fold: this says what changed in it.
  const latest = histories[crash]
    .slice(0, frame.reading ?? frame.saved)
    .findLast(({ type }) => !internal.test(type));

  // A press can remove the control that had the focus: it moves to the next one.
  const main = useRef<HTMLElement>(null);
  const pressed = useRef(false);
  useEffect(() => {
    if (pressed.current) main.current?.focus();
    pressed.current = false;
  });

  const choose = (other: Crash) => {
    setPrediction(null);
    go({ crash: other, step: 0 });
  };
  const forward = () => {
    pressed.current = true;
    if ("following" in action) return choose(action.following);
    if (step + 1 === last) {
      finished.add(crash);
      setTried([...finished]);
    }
    go({ crash, step: step + 1 });
  };
  const back = () => {
    pressed.current = step === 1;
    go({ crash, step: step - 1 });
  };
  const predict = (answer: boolean) => {
    pressed.current = true;
    setPrediction(answer);
  };

  return (
    <div className={styles.simulator} data-wide="">
      <div className={styles.top} role="group" aria-label={t.label}>
        <fieldset className={styles.moments}>
          <legend>{t.choose}</legend>
          <p>{t.chooseHint}</p>
          {crashes.map((moment) => (
            <label key={moment}>
              <input
                type="radio"
                name={id}
                checked={moment === crash}
                onChange={() => choose(moment)}
              />
              <span>
                <WithCode text={t.moments[moment]} />
                <small>
                  <WithCode
                    text={
                      seen.includes(moment) ? t.results[moment] : t.untried
                    }
                  />
                </small>
              </span>
            </label>
          ))}
        </fieldset>

        <div className={styles.stage}>
          <div className={styles.guide}>
            <p className={styles.narration} aria-live="polite">
              {prediction !== null && frames[step - 1]?.kind === "idle" && (
                <strong>{prediction === (crash !== "wait") ? t.right : t.wrong} </strong>
              )}
              <WithCode text={t.stories[crash][step]} />
            </p>
            <p className={styles.latest}>
              {frame.reading ? t.reading : t.latest}:{" "}
              {latest ? `${eventText(t, latest)} (Event ${latest.id})` : t.nothing}
            </p>
            <div className={styles.action}>
              {asks ? (
                <fieldset ref={main as RefObject<HTMLFieldSetElement>} tabIndex={-1}>
                  <legend>
                    <WithCode text={fill(t.question, { activity })} />
                  </legend>
                  <button type="button" onClick={() => predict(true)}>
                    {t.yes}
                  </button>
                  <button type="button" onClick={() => predict(false)}>
                    {t.no}
                  </button>
                </fieldset>
              ) : (
                <>
                  <p id={`${id}-hint`}>
                    {kind === "down" && `${prediction ? t.predicted.yes : t.predicted.no} `}
                    <WithCode text={action.hint} />
                  </p>
                  {action === t.actions.explain ? (
                    <Link
                      href={explanation}
                      ref={main as RefObject<HTMLAnchorElement>}
                      aria-describedby={`${id}-hint`}
                    >
                      {action.label}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      ref={main as RefObject<HTMLButtonElement>}
                      aria-describedby={`${id}-hint`}
                      onClick={forward}
                    >
                      {action.label}
                    </button>
                  )}
                </>
              )}
            </div>
            <p className={styles.position}>
              <span>{fill(t.step, { step, total: last })}</span>
              {step > 0 && (
                <button type="button" onClick={back}>
                  {t.back}
                </button>
              )}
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
                  {t.memory} {knowsQuote ? <code>quote = &apos;quote-17&apos;</code> : t.nothing}
                </p>
              </div>
              {worker === null && <p className={styles.empty}>{t.empty}</p>}
            </div>
          </div>
        </div>
      </div>

      <History t={t} crash={crash} frame={frame} />

      <details className={styles.transcript}>
        <summary>{t.transcript}</summary>
        <ol>
          {t.stories.wait.map((text, index) => (
            <li key={index}>
              <WithCode text={text} />
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
