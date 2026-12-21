"use client";

import Link from "next/link";
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { breakable } from "@/components/code";
import { withUnits } from "@/components/units";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import type { Action, Frame, Mark, RecordedEvent, Scenario } from "./scenario";
import styles from "./simulator.module.css";
import { usePosition } from "./use-position";

type Common = Dictionary["simulator"];
type EventState = keyof Common["states"];

// What every scenario says in its own words.
type Texts = Omit<
  Common,
  "moments" | "results" | "status" | "stories" | "actions" | "events" | "pending"
> & {
  moments: Record<string, string>;
  results: Record<string, string>;
  status: Record<string, string>;
  stories: Record<string, string[]>;
  actions: { again: Record<string, string>; explain: Action };
  events: Record<string, string>;
  pending: Record<string, string>;
};

// Events that only matter to the service. Shown on request.
const internal = /WorkflowTask(?!Failed)|ActivityTaskStarted/;

// Sets Activity names, and what they send and get, in the code font. The words
// around them keep each number with its unit.
function WithCode({ text }: { text: string }) {
  return text
    .split(/(createQuote|remindCustomer|notifyShop|chargeCard|fetch failed|charge-\d|repair-17-charge)/)
    .map((part, index) =>
      index % 2 ? <code key={index}>{breakable(part)}</code> : withUnits(part),
    );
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

function eventText(t: Texts, event: RecordedEvent) {
  const activity = event.activity ? ` ${event.activity}` : "";
  return t.events[`${event.type}${activity}`];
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
      {state === "Failed" && <path d="m5.5 5.5 5 5m0-5-5 5" stroke="currentColor" strokeWidth="1.75" />}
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

// An attempt after one that failed. A failure alone, like a Workflow Task that
// failed, is not a retry.
const retry = (event: RecordedEvent) => Boolean(event.attempt && event.failure);

// The Event that keeps what createQuote returned.
const quoteOf = (history: RecordedEvent[]) => history.find((event) => event.result)!;

function History({
  t,
  history,
  frame,
  before,
  settle,
}: {
  t: Texts;
  history: RecordedEvent[];
  frame: Frame;
  // How many Events there were, when the rest must be seen arriving.
  before: number;
  // Ends any motion: rows that are asked for do not arrive, they were there.
  settle: () => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const saved = history.slice(0, frame.saved);
  // A later attempt is the only trace of a retry: it stays in sight.
  const rows = saved.filter((event) => showAll || !internal.test(event.type) || retry(event));
  const { pending, compared } = frame;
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
              const same = id === compared?.id ? compared.same : undefined;
              const state = type.split(/(?=[A-Z])/).at(-1) as EventState;
              return (
                <tr
                  key={id}
                  data-reading={id === frame.reading}
                  data-same={same}
                  data-new={id <= before ? undefined : id > quoteOf(history).id ? "next" : "saved"}
                >
                  <td>{id}</td>
                  <td>
                    <div className={styles.event}>
                      <span>{eventText(t, event)}</span>
                      <EventType name={type} />
                      {event.result && (
                        <span>
                          {t.result} <code data-stop="stored">&apos;{event.result}&apos;</code>
                        </span>
                      )}
                      {retry(event) && (
                        <span>
                          {fill(t.retried, { attempt: event.attempt! })}{" "}
                          <span className={styles.failure}>
                            {t.failed} <code>{event.failure}</code>
                          </span>
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className={styles.state}>
                      <StateIcon state={same === false ? "Failed" : state} />
                      {same !== undefined
                        ? t.compared[same ? "same" : "different"]
                        : id === frame.reading
                          ? t.reading
                          : t.states[state]}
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

// Stryker disable next-line ArrowFunction: it never calls back, so there is nothing to undo.
const unchanging = () => () => {};

// Choices finished since the page was loaded: going to the explanation and back keeps them.
// No two scenarios have a choice with the same name.
const finished = new Set<string>();

// Goes through an execution step by step, above and below the line. Each scenario
// says what can be chosen and what happens then.
export function Simulator<Choice extends string, F extends Frame>({
  t,
  scenario,
  explanation,
  intro,
}: {
  t: Texts;
  scenario: Scenario<Choice, F>;
  // Where to go after trying every choice.
  explanation: string;
  // What the page says first, beside the simulator where there is room.
  intro?: ReactNode;
}) {
  const choices = Object.keys(scenario.histories) as Choice[];
  const [{ choice, step }, go] = usePosition(scenario);
  const [prediction, setPrediction] = useState<boolean | null>(null);
  const [tried, setTried] = useState(() => [...finished]);
  const id = useId();

  const history = scenario.histories[choice];
  const frames = scenario.simulate(choice);
  const frame = frames[step];
  const { kind, worker, line, quote } = frame;
  const last = frames.length - 1;
  const asks = frame.asks && prediction === null;
  // Until the script runs, as without JavaScript, no button would answer.
  // Stryker disable next-line ArrowFunction: for the server, undefined says no as false does.
  const live = useSyncExternalStore(unchanging, () => true, () => false);
  const activity = frame.pending?.activity ?? "createQuote";
  const question = <WithCode text={fill(t.question, { activity })} />;
  const seen: string[] = step === last ? [...tried, choice] : tried;
  // After the end, the next choice nobody tried yet, in order. Then, the explanation.
  const following = [...choices.slice(choices.indexOf(choice)), ...choices].find(
    (other) => !seen.includes(other),
  );
  const { again, explain } = t.actions;
  const action =
    step < last
      ? scenario.actionFor(frames, step)
      : following
        ? { label: again[following], hint: again.hint }
        : explain;

  // Only a press that goes forward moves anything. The page already shows the
  // result of the step: the motion, all in CSS, tells how it came to be.
  const [moving, setMoving] = useState(false);
  const previous = moving ? frames[step - 1] : null;
  const stored = quoteOf(history);
  const value = `'${stored.result}'`;
  const source = scenario.source?.(frame) ?? 1;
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

  // From here on, the code and the history have to be seen together.
  const show = () => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    story.current!.scrollIntoView({ behavior: still ? "instant" : "smooth" });
  };
  const choose = (other: Choice) => {
    setPrediction(null);
    setMoving(false);
    go({ choice: other, step: 0 });
  };
  const forward = () => {
    pressed.current = true;
    if (step === last) return choose(following!);
    if (step + 1 === last) {
      finished.add(choice);
      setTried([...finished]);
    }
    // The home page asks first, and was brought into view then: nothing may
    // move when its Worker dies.
    if (step === 0 && scenario.param) show();
    setMoving(true);
    go({ choice, step: step + 1 });
  };
  const back = () => {
    pressed.current = step === 1;
    setMoving(false);
    go({ choice, step: step - 1 });
  };
  const predict = (answer: boolean) => {
    pressed.current = true;
    // In one column the code is below the question: the answer brings the
    // story, the code and the buttons together. In two, they already are.
    // Stryker disable next-line StringLiteral: the empty query matches too, as one column.
    if (matchMedia("(max-width: 52rem)").matches) show();
    setPrediction(answer);
  };

  return (
    <div
      className={styles.simulator}
      data-wide=""
      // Its texts are steps and buttons, not what the lesson says: search leaves them out.
      data-pagefind-ignore=""
      ref={root}
      data-kind={kind}
      data-scenario={scenario.param ?? "home"}
      data-moving={moving || undefined}
      data-flight={flight || undefined}
    >
      {intro}
      <div className={styles.top} role="group" aria-label={t.label}>
        {choices.length > 1 && (
          <fieldset className={styles.moments}>
            <legend>{t.choose}</legend>
            <p>{t.chooseHint}</p>
            {choices.map((moment) => (
              <label key={moment}>
                <input
                  type="radio"
                  name={id}
                  checked={moment === choice}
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
        )}

        <div className={styles.stage}>
          <div className={styles.guide}>
            <p className={styles.narration} aria-live="polite" ref={story}>
              {prediction !== null && frame.answer !== undefined && (
                <strong>{prediction === frame.answer ? t.right : t.wrong} </strong>
              )}
              <WithCode text={t.stories[choice][step]} />
            </p>
            <div className={styles.controls}>
              <div className={styles.action}>
                {asks && !live ? (
                  // Without a script, the question leads to where it can be answered.
                  <>
                    <p>
                      {question}
                    </p>
                    <Link href={explanation}>{explain.label}</Link>
                  </>
                ) : asks ? (
                  <fieldset ref={main as RefObject<HTMLFieldSetElement>} tabIndex={-1}>
                    <legend>
                      {question}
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
                      {frame.asks && `${prediction ? t.predicted.yes : t.predicted.no} `}
                      <WithCode text={action.hint} />
                    </p>
                    {action === explain ? (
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
              <code>{scenario.file}</code>
              <span>{fill(t.status[kind], { worker: String(worker) })}</span>
            </div>
            <p className={styles.workers} aria-hidden="true">
              {scenario.heads.map((head) => (
                <span key={head}>{head}</span>
              ))}
            </p>
            <pre aria-label={scenario.file}>
              <code>
                {scenario.code(frame).map((content, index) => (
                  <span
                    key={index}
                    className={styles.line}
                    data-active={index === line ? (frame.reading || frame.compared ? "read" : "new") : undefined}
                  >
                    {scenario.gutter(frames, step, index).map((note, column) =>
                      note?.mark ? (
                        <MarkIcon
                          key={note.key}
                          mark={note.mark}
                          label={note.label}
                          fresh={
                            moving &&
                            note.key !== scenario.gutter(frames, step - 1, index)[column]?.key
                          }
                        />
                      ) : (
                        <span key={column}>{note?.text}</span>
                      ),
                    )}
                    <span data-stop={index === source ? "source" : undefined}>{content}</span>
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
              {scenario.legend}
            </p>
            <p className={styles.memory}>
              {t.memory}{" "}
              {scenario.memory ? (
                scenario.memory(frame)
              ) : (
                <>
                  {quote === "lost" && (
                    <>
                      <s>
                        <code>quote = {value}</code>
                      </s>{" "}
                    </>
                  )}
                  {(worker === null || quote === "lost") && <span>{t.lost}</span>}
                  {worker !== null && quote === null && t.nothing}
                  {quote === "known" && (
                    <>
                      <code>
                        quote = <span data-stop="memory">{value}</span>
                      </code>{" "}
                      <small>{fill(t.from, { id: stored.id })}</small>
                    </>
                  )}
                </>
              )}
            </p>
          </div>

          {scenario.world?.(frame, previous)}
        </div>
      </div>

      <History
        t={t}
        history={history}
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
          {t.stories[choice].map((text, index) => (
            <li key={index}>
              <WithCode text={text} />
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
