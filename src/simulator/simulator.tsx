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
  type Ref,
  type RefObject,
} from "react";
import { breakable } from "@/components/code";
import { withUnits } from "@/components/units";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { changes, inSight, retry } from "./changes";
import type {
  Action,
  Frame,
  Mark,
  Prediction,
  RecordedEvent,
  Scenario,
  Told,
} from "./scenario";
import styles from "./simulator.module.css";
import { usePosition } from "./use-position";

type Common = Dictionary["simulator"];
type EventState = keyof Common["states"];

// What every scenario says in its own words.
type Texts = Omit<
  Common,
  "moments" | "results" | "status" | "stories" | "predictions" | "actions" | "events" | "pending"
> & {
  moments: Record<string, string>;
  results: Record<string, string>;
  status: Record<string, string>;
  stories: Record<string, Told[]>;
  predictions: Record<string, Prediction>;
  actions: { again: Record<string, string>; explain: Action };
  events: Record<string, string>;
  pending: Record<string, string>;
};

const names =
  /(quote = 'quote-17'|'(?:quote-17|charge-\d|\d days)'|createQuote|remindCustomer|notifyShop|chargeCard|fetch failed|charge-\d|repair-17-charge)/;

// The letter or the number that says which one it is, on the same line as its name.
const which = /(?<=\b(?:Events?|Worker|líneas?|lines?|intento|attempt)) (?=(?:[ABC]|\d+)\b)/g;

// Sets Activity names, and what they send and get, in the code font. The words
// around them keep each number with its unit.
function WithCode({ text }: { text: string }) {
  return text
    .split(names)
    .map((part, index) =>
      index % 2 ? (
        <code key={index}>{breakable(part)}</code>
      ) : (
        withUnits(part).replace(which, "\u00a0")
      ),
    );
}

// What a step did: the press, what changed in each place, and why.
function Story({ did, changed, why }: Told) {
  return (
    <>
      <p className={styles.did}>
        <WithCode text={did} />
      </p>
      <ul>
        {changed.map((line) => {
          const [place] = line.split(": ", 1);
          return (
            <li key={place}>
              <strong>{place}:</strong>
              <WithCode text={line.slice(place.length + 1)} />
            </li>
          );
        })}
      </ul>
      {why && (
        <p>
          <WithCode text={why} />
        </p>
      )}
    </>
  );
}

function Question({
  ask,
  answers,
  predict,
  ref,
}: Prediction & { predict: (answer: number) => void; ref?: Ref<HTMLFieldSetElement> }) {
  return (
    <fieldset ref={ref} tabIndex={-1}>
      <legend>
        <WithCode text={ask} />
      </legend>
      {answers.map(({ say }, index) => (
        <button key={say} type="button" onClick={() => predict(index)}>
          <WithCode text={say} />
        </button>
      ))}
    </fieldset>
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

// What is fresh stays marked until the next step. What is new also arrives, when
// a press led here.
function MarkIcon({
  mark,
  label,
  fresh,
  moving,
}: {
  mark: Mark;
  label?: string;
  fresh?: boolean;
  moving?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      data-mark={mark}
      data-fresh={fresh || undefined}
      data-new={(moving && fresh) || undefined}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {shapes[mark]}
    </svg>
  );
}

const longest = (texts: string[]) =>
  texts.reduce((one, other) => (other.length > one.length ? other : one));

// The Event that keeps what createQuote returned.
const quoteOf = (history: RecordedEvent[]) => history.find((event) => event.result)!;

function History({
  t,
  history,
  frame,
  before,
  moving,
  settle,
  news,
}: {
  t: Texts;
  history: RecordedEvent[];
  frame: Frame;
  before: Frame | undefined;
  // The rows that the step brought have to be seen arriving.
  moving: boolean;
  // Ends any motion: rows that are asked for do not arrive, they were there.
  settle: () => void;
  // The words beside the title.
  news: Ref<HTMLSpanElement>;
}) {
  const [showAll, setShowAll] = useState(false);
  const saved = history.slice(0, frame.saved);
  const rows = saved.filter((event) => showAll || inSight(event));
  const { pending, compared, reading } = frame;
  const changed = changes(rows, before, frame);
  // What the step did to the history, for whoever looks down at it.
  const told = changed && [
    changed.saved.length &&
      fill(t.news.saved[Math.min(changed.saved.length, 3) - 1], {
        first: changed.saved[0],
        last: changed.saved.at(-1)!,
      }),
    compared
      ? fill(t.news[compared.same ? "same" : "different"], { id: compared.id })
      : reading && fill(t.news.reading, { id: reading }),
  ].filter(Boolean);
  const toggle = () => {
    settle();
    setShowAll(!showAll);
  };

  return (
    <div className={styles.saved}>
      <div className={styles.inner}>
        <table data-all={showAll}>
          <caption>
            <div>
              {t.historyTitle}
              {/* The story already said it, and the name of the table stays the
                  same. On a phone it has a line of its own, that is there when
                  it says nothing: the rows below stay where they are. */}
              <span className={styles.news} ref={news} aria-hidden="true">
                {told ? told.join(". ") || t.news.none : "\u00a0"}
              </span>
            </div>
          </caption>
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
              const fresh = changed?.saved.includes(id);
              const arrives = id > quoteOf(history).id ? "next" : "saved";
              return (
                <tr
                  key={id}
                  data-reading={id === reading}
                  data-same={same}
                  data-fresh={fresh || undefined}
                  data-new={moving && fresh ? arrives : undefined}
                >
                  <td>{id}</td>
                  <td>
                    <div className={styles.event}>
                      <span>{eventText(t, event)}</span>
                      <EventType name={type} />
                      {event.result && (
                        <span>
                          {t.result}{" "}
                          <code
                            data-stop="stored"
                            data-fresh={fresh || id === reading || undefined}
                          >
                            &apos;{event.result}&apos;
                          </code>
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
                        : id === reading
                          ? t.reading
                          : t.states[state]}
                    </span>
                    {fresh && <strong className={styles.new}>{t.fresh.new}</strong>}
                  </td>
                </tr>
              );
            })}
            {pending && (
              <tr
                key={`${pending.activity} ${pending.state}`}
                className={styles.pending}
                data-new={moving ? "next" : undefined}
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
                  {changed && (
                    <strong className={styles.new}>{t.fresh[changed.pending]}</strong>
                  )}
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
  // Which of the answers the reader gave.
  const [prediction, setPrediction] = useState<number | null>(null);
  const [tried, setTried] = useState(() => [...finished]);
  const id = useId();

  const history = scenario.histories[choice];
  const frames = scenario.simulate(choice);
  const frame = frames[step];
  // What is marked comes from the step before, whichever way led here.
  const before = frames[step - 1] as F | undefined;
  const { kind, worker, line, quote } = frame;
  const last = frames.length - 1;
  const asks = frame.asks && prediction === null;
  // Until the script runs, as without JavaScript, no button would answer.
  // Stryker disable next-line ArrowFunction: for the server, undefined says no as false does.
  const live = useSyncExternalStore(unchanging, () => true, () => false);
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

  const settles = (all: Frame[]) => all.findIndex(({ resolves }) => resolves);
  // What goes over the button. From the question to the step that settles it,
  // the answer stays in sight.
  const hintOf = (all: Frame[], at: number, { hint }: Action, answer?: string) => {
    const open = at >= all.findIndex(({ asks }) => asks) && at < settles(all);
    return [answer && open && fill(t.predicted, { answer }), hint].filter(Boolean).join(" ");
  };
  const predicted = prediction === null ? undefined : t.predictions[choice].answers[prediction];
  const hint = hintOf(frames, step, action, predicted?.say);
  const told = t.stories[choice][step];
  // Every text the story may have, and every one the button may, whatever is
  // chosen and answered.
  const runs = choices.map((other) => {
    const all = scenario.simulate(other);
    const { answers } = t.predictions[other];
    const answer = longest(answers.map(({ say }) => say));
    const actions = all.slice(1).map((_, at) => scenario.actionFor(all, at));
    return {
      stories: [
        ...t.stories[other],
        ...answers.map(({ verdict }) => ({ ...t.stories[other][settles(all)], why: verdict })),
      ],
      hints: actions.map((action, at) => hintOf(all, at, action, answer)),
      labels: actions.map(({ label }) => label),
    };
  });

  // Only a press that goes forward moves anything. The page already shows the
  // result of the step: the motion, all in CSS, tells how it came to be.
  const [moving, setMoving] = useState(false);
  const stored = quoteOf(history);
  const value = `'${stored.result}'`;
  const source = scenario.source?.(frame) ?? 1;
  // The value goes down when it is saved, and up when a Worker gets it.
  const recalled = before && before.quote !== "known" && quote === "known";
  const flight =
    moving &&
    [before!.saved < stored.id && frame.saved >= stored.id && "save", recalled && "recall"]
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

  const main = useRef<HTMLElement>(null);
  const story = useRef<HTMLDivElement>(null);
  const news = useRef<HTMLSpanElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const pressed = useRef<"start" | "on" | "back">(null);
  useEffect(() => {
    if (!pressed.current) return;
    // A press can remove the control that had the focus: it moves to the next one.
    main.current!.focus({ preventScroll: true });
    // From the start on, the story, the code and the history are read together.
    // After that the page stays where the reader left it, unless a part of what
    // the step did, from the story to the title of the history, is out of sight.
    const panel = controls.current!;
    const covered = getComputedStyle(panel).position === "sticky";
    const end = covered ? panel.getBoundingClientRect().top : innerHeight;
    const inView = [story, news].every((part) => {
      const { top, bottom } = part.current!.getBoundingClientRect();
      return top >= 0 && bottom <= end;
    });
    if (pressed.current === "start" || (pressed.current === "on" && !inView)) {
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      story.current!.scrollIntoView({ behavior: still ? "instant" : "smooth" });
    }
    pressed.current = null;
  });

  const choose = (other: Choice) => {
    setPrediction(null);
    setMoving(false);
    go({ choice: other, step: 0 });
  };
  const forward = () => {
    // The home page asks first: answering already brought it into view.
    pressed.current = step === 0 && scenario.param ? "start" : "on";
    if (step === last) return choose(following!);
    if (step + 1 === last) {
      finished.add(choice);
      setTried([...finished]);
    }
    setMoving(true);
    go({ choice, step: step + 1 });
  };
  const back = () => {
    if (step === 1) pressed.current = "back";
    setMoving(false);
    go({ choice, step: step - 1 });
  };
  const predict = (answer: number) => {
    pressed.current = "on";
    setPrediction(answer);
  };
  const status = ({ kind, worker }: Frame) => fill(t.status[kind], { worker: String(worker) });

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
            {/* The tallest text makes the room for all of them, and so does
                what is asked or said below: the line does not move, at any width. */}
            <div className={styles.story} ref={story}>
              {runs
                .flatMap(({ stories }) => stories)
                .map((other, index) => (
                  <div key={index} className={styles.room} aria-hidden="true">
                    <Story {...other} />
                  </div>
                ))}
              <div aria-live="polite" aria-atomic="true">
                <span className={styles.hidden}>{fill(t.step, { step, total: last })}. </span>
                <Story {...told} why={(frame.resolves && predicted?.verdict) || told.why} />
              </div>
            </div>
            <div className={styles.controls} ref={controls}>
              <div className={styles.action}>
                {choices.map((other) => (
                  <div key={other} className={styles.room} aria-hidden="true">
                    <Question {...t.predictions[other]} predict={predict} />
                  </div>
                ))}
                <div className={styles.room} aria-hidden="true">
                  <p>
                    <WithCode text={longest(runs.flatMap(({ hints }) => hints))} />
                  </p>
                  <button type="button">{longest(runs.flatMap(({ labels }) => labels))}</button>
                </div>
                <div>
                  {asks && !live ? (
                    // Without a script, the question leads to where it can be answered.
                    <>
                      <p>
                        <WithCode text={t.predictions[choice].ask} />
                      </p>
                      <Link href={explanation}>{explain.label}</Link>
                    </>
                  ) : asks ? (
                    <Question
                      {...t.predictions[choice]}
                      predict={predict}
                      ref={main as RefObject<HTMLFieldSetElement>}
                    />
                  ) : (
                    <>
                      {hint && (
                        <p id={`${id}-hint`}>
                          <WithCode text={hint} />
                        </p>
                      )}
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
                          aria-describedby={hint ? `${id}-hint` : undefined}
                          onClick={forward}
                        >
                          {action.label}
                        </button>
                      )}
                    </>
                  )}
                </div>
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
              <span data-fresh={(before && status(before) !== status(frame)) || undefined}>
                {status(frame)}
              </span>
            </div>
            <p className={styles.workers} aria-hidden="true">
              {scenario.heads.map((head) => (
                <span key={head}>{head}</span>
              ))}
            </p>
            <pre aria-label={scenario.file}>
              <code>
                {scenario.code(frame).map((content, index) => {
                  const notes = scenario.gutter(frames, step, index);
                  const were = before && scenario.gutter(frames, step - 1, index);
                  const fresh = notes.find(
                    (note, column) => note?.mark && were && note.key !== were[column]?.key,
                  );
                  // The mark of a line that a Worker ran stays when it is read.
                  const read = fresh?.mark === "read" || (index === line && frame.reading);
                  return (
                    <span
                      key={index}
                      className={styles.line}
                      data-active={index === line ? (frame.reading || frame.compared ? "read" : "new") : undefined}
                    >
                      {notes.map((note, column) =>
                        note?.mark ? (
                          <MarkIcon
                            key={note.key}
                            mark={note.mark}
                            label={note.label}
                            fresh={note === fresh}
                            moving={moving}
                          />
                        ) : (
                          <span key={column}>{note?.text}</span>
                        ),
                      )}
                      <span data-stop={index === source ? "source" : undefined}>{content}</span>
                      {/* The mark has it as its name, and the story said it. The
                          code is copied without it. */}
                      {(read || fresh) && (
                        <span
                          className={styles.tag}
                          data-word={read ? t.read : t.marks[fresh!.mark!]}
                        />
                      )}
                    </span>
                  );
                })}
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
                scenario.memory(frame, before)
              ) : (
                <>
                  {quote === null && t.nothing}
                  {quote === "lost" && (
                    <>
                      <s>
                        <code>quote = {value}</code>
                      </s>{" "}
                      <span>{t.lost}</span>
                    </>
                  )}
                  {quote === "known" && (
                    <>
                      <code>
                        quote ={" "}
                        <span data-stop="memory" data-fresh={recalled || undefined}>
                          {value}
                        </span>
                      </code>{" "}
                      <small>{fill(t.from, { id: stored.id })}</small>
                    </>
                  )}
                </>
              )}
            </p>
          </div>

          {scenario.world?.(frame, before, moving)}
        </div>
      </div>

      <History
        t={t}
        history={history}
        frame={frame}
        before={before}
        moving={moving}
        settle={() => setMoving(false)}
        news={news}
      />

      {flight && (
        <code key={step} className={styles.token} aria-hidden="true">
          {value}
        </code>
      )}

      <details className={styles.transcript}>
        <summary>{t.transcript}</summary>
        <ol start={0}>
          {t.stories[choice].map((told, index) => (
            <li key={index}>
              <Story {...told} />
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
