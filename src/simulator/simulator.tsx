"use client";

import Link from "next/link";
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { crashes, histories, marksAt, simulate, type Crash, type Frame, type Mark } from "./model";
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

const shapes: Record<Mark, ReactNode> = {
  now: <path d="M5 3v10l8-5Z" fill="currentColor" />,
  ran: <circle cx="8" cy="8" r="5" fill="currentColor" />,
  read: <circle cx="8" cy="8" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.75" />,
  died: <path d="m3.5 3.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="2.5" />,
};

function MarkIcon({ mark, label, fresh }: { mark: Mark; label?: string; fresh?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      data-mark={mark}
      data-new={fresh || undefined}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {shapes[mark]}
    </svg>
  );
}

// The Event that keeps what createQuote returned.
const quoteOf = (crash: Crash) => histories[crash].find((event) => "result" in event)!;

function History({
  t,
  crash,
  frame,
  before,
  settle,
}: {
  t: Texts;
  crash: Crash;
  frame: Frame;
  // How many Events there were, when the rest must be seen arriving.
  before: number;
  // Ends any motion: rows that are asked for do not arrive, they were there.
  settle: () => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const saved = histories[crash].slice(0, frame.saved);
  const rows = saved.filter(({ type }) => showAll || !internal.test(type));
  const { pending } = frame;
  const toggle = () => {
    settle();
    setShowAll(!showAll);
  };

  return (
    <div className={styles.saved}>
      <div className={styles.inner}>
        <table data-all={showAll}>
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
                <tr
                  key={id}
                  data-reading={id === frame.reading}
                  data-new={id <= before ? undefined : id > quoteOf(crash).id ? "next" : "saved"}
                >
                  <td>{id}</td>
                  <td>
                    <div className={styles.event}>
                      <span>{eventText(t, event)}</span>
                      <EventType name={type} />
                      {"result" in event && (
                        <span>
                          {t.result} <code data-stop="stored">&apos;{event.result}&apos;</code>
                        </span>
                      )}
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
              <tr
                key={`${pending.activity} ${pending.state}`}
                className={styles.pending}
                data-new={before < Infinity ? "next" : undefined}
              >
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
            <button type="button" className={styles.toggle} onClick={toggle}>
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
  const { kind, worker, line, quote } = frame;
  const last = frames.length - 1;
  const asks = kind === "down" && prediction === null;
  const activity = frame.pending?.activity ?? "createQuote";
  const seen = step === last ? [...tried, crash] : tried;
  const action = actionFor(t, crash, frames, step, seen);
  const marks = marksAt(frames, step);

  // Only a press that goes forward moves anything. The page already shows the
  // result of the step: the motion, all in CSS, tells how it came to be.
  const [moving, setMoving] = useState(false);
  const previous = moving ? frames[step - 1] : null;
  const marked = marksAt(frames, step - 1);
  const stored = quoteOf(crash);
  const value = `'${stored.result}'`;
  // The value goes down when it is saved, and up when a Worker gets it.
  const flight =
    previous &&
    [
      previous.saved < stored.id && frame.saved >= stored.id && "save",
      previous.quote !== "known" && quote === "known" && "recall",
    ]
      .filter(Boolean)
      .join(" ");
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = root.current!.getBoundingClientRect();
    for (const stop of root.current!.querySelectorAll<HTMLElement>("[data-stop]")) {
      const { left, top } = stop.getBoundingClientRect();
      root.current!.style.setProperty(
        `--${stop.dataset.stop}`,
        `${left - box.left}px ${top - box.top}px`,
      );
    }
  }, [flight]);

  // A press can remove the control that had the focus: it moves to the next one.
  const main = useRef<HTMLElement>(null);
  const story = useRef<HTMLParagraphElement>(null);
  const pressed = useRef(false);
  useEffect(() => {
    if (pressed.current) main.current!.focus();
    pressed.current = false;
  });

  const choose = (other: Crash) => {
    setPrediction(null);
    setMoving(false);
    go({ crash: other, step: 0 });
  };
  const forward = () => {
    pressed.current = true;
    if ("following" in action) return choose(action.following);
    if (step + 1 === last) {
      finished.add(crash);
      setTried([...finished]);
    }
    // From here on, the code and the history have to be seen together.
    if (kind === "ready") {
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      story.current!.scrollIntoView({ behavior: still ? "instant" : "smooth" });
    }
    setMoving(true);
    go({ crash, step: step + 1 });
  };
  const back = () => {
    pressed.current = step === 1;
    setMoving(false);
    go({ crash, step: step - 1 });
  };
  const predict = (answer: boolean) => {
    pressed.current = true;
    setPrediction(answer);
  };

  return (
    <div
      className={styles.simulator}
      data-wide=""
      ref={root}
      data-kind={kind}
      data-moving={moving || undefined}
      data-flight={flight || undefined}
    >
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
            <p className={styles.narration} aria-live="polite" ref={story}>
              {prediction !== null && frames[step - 1]?.kind === "idle" && (
                <strong>{prediction === (crash !== "wait") ? t.right : t.wrong} </strong>
              )}
              <WithCode text={t.stories[crash][step]} />
            </p>
            <div className={styles.controls}>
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
          </div>

          <div className={styles.panel} data-empty={worker === null}>
            <div className={styles.bar}>
              <code>workflows.ts</code>
              <span>{fill(t.status[kind], { worker: String(worker) })}</span>
            </div>
            <p className={styles.workers} aria-hidden="true">
              <span>A</span>
              <span>B</span>
            </p>
            <pre aria-label="workflows.ts">
              <code>
                {code.map((content, index) => (
                  <span
                    key={index}
                    className={styles.line}
                    data-active={index === line ? (kind === "replay" ? "read" : "new") : undefined}
                  >
                    {(["A", "B"] as const).map((name) => {
                      const mark = marks[name][index];
                      return mark ? (
                        <MarkIcon
                          key={`${name} ${mark}`}
                          mark={mark}
                          label={`Worker ${name}: ${t.marks[mark]}`}
                          fresh={moving && mark !== marked[name][index]}
                        />
                      ) : (
                        <span key={name} />
                      );
                    })}
                    <span data-stop={index === 1 ? "source" : undefined}>{content}</span>
                  </span>
                ))}
              </code>
            </pre>
            <p className={styles.legend} aria-hidden="true">
              {(Object.keys(shapes) as Mark[]).map((mark) => (
                <span key={mark}>
                  <MarkIcon mark={mark} /> {t.marks[mark]}
                </span>
              ))}
            </p>
            <p className={styles.memory}>
              {t.memory}{" "}
              {quote === "lost" && (
                <>
                  <s>
                    <code>quote = {value}</code>
                  </s>{" "}
                </>
              )}
              {worker === null && <span>{t.lost}</span>}
              {worker !== null && quote === null && t.nothing}
              {quote === "known" && (
                <>
                  <code>
                    quote = <span data-stop="memory">{value}</span>
                  </code>{" "}
                  <small>{fill(t.from, { id: stored.id })}</small>
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      <History
        t={t}
        crash={crash}
        frame={frame}
        before={previous?.saved ?? Infinity}
        settle={() => setMoving(false)}
      />

      {flight && (
        <code key={step} className={styles.token} aria-hidden="true">
          {value}
        </code>
      )}

      <details className={styles.transcript}>
        <summary>{t.transcript}</summary>
        <ol>
          {t.stories[crash].map((text, index) => (
            <li key={index}>
              <WithCode text={text} />
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
