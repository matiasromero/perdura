"use client";

import Link from "next/link";
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { fill } from "@/i18n/fill";
import { arrived, rowsOf } from "./changes";
import { History, literal, newsOf, quoteOf } from "./history";
import type { Action, Answer, Frame, Mark, Scenario } from "./scenario";
import styles from "./simulator.module.css";
import { keep, unchanging, useRuns } from "./runs";
import { Question, Story, together, WithCode, type Texts } from "./story";
import { usePosition } from "./use-position";

const shapes: Record<Mark, ReactNode> = {
  now: <path d="M5 3v10l8-5Z" fill="currentColor" />,
  ran: <circle cx="8" cy="8" r="5" fill="currentColor" />,
  read: <circle cx="8" cy="8" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.75" />,
  died: <path d="m3.5 3.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="2.5" />,
};

// What is fresh stays marked until the next step. What is new also arrives, when
// a press led here.
export function MarkIcon({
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

// In the middle of a sentence.
const lower = (text: string) => text[0].toLowerCase() + text.slice(1);

// Which of the choices this is.
function Run({ t, choices, choice }: { t: Texts; choices: string[]; choice: string }) {
  return (
    <>
      {fill(t.run, { number: choices.indexOf(choice) + 1, total: choices.length })}{" "}
      <strong>
        <WithCode text={lower(t.moments[choice])} />
      </strong>
    </>
  );
}

// What each choice left, all together, and the way to try the rest.
function Results({
  t,
  choices,
  choice,
  tried,
  start,
}: {
  t: Texts;
  choices: string[];
  choice?: string;
  tried: string[];
  // Not in the copies that make room: in them, every choice was tried.
  start?: (choice: string) => void;
}) {
  return (
    <table className={styles.results}>
      <caption className={styles.hidden}>{t.resultsTitle}</caption>
      <tbody>
        {choices.map((other) => (
          <tr key={other} aria-current={other === choice || undefined}>
            <th scope="row">
              <WithCode text={t.moments[other]} />
            </th>
            <td>
              {tried.includes(other) ? (
                <WithCode text={t.results[other]} />
              ) : (
                <button
                  type="button"
                  aria-label={`${t.try}: ${t.moments[other]}`}
                  onClick={() => start!(other)}
                >
                  {t.try}
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// What goes over the button: its hint, if it has one. From the question to the step
// that settles it, the answer stays in sight above, on a line of its own.
function hintsOf(t: Texts, frames: Frame[], step: number, { hint }: Action, answer?: string) {
  const asked = frames.findIndex(({ asks }) => asks);
  const settled = frames.findIndex(({ resolves }) => resolves);
  const open = step >= asked && step < settled;
  return [answer && open && fill(t.predicted, { answer }), hint].filter(
    (one) => typeof one === "string",
  );
}

function Hints({ hints, id }: { hints: string[]; id?: string }) {
  return (
    hints.length > 0 && (
      <p id={id}>
        {hints.map((hint) => (
          <span key={hint}>
            <WithCode text={hint} />
          </span>
        ))}
      </p>
    )
  );
}

// Every step of every run, with what can be asked or offered below it. Nobody
// sees them. The tallest makes the room for the rest: neither the button nor the
// line moves, at any width.
function roomsOf<Choice extends string, F extends Frame>(
  t: Texts,
  { histories, simulate, actionFor }: Scenario<Choice, F>,
) {
  const choices = Object.keys(histories) as Choice[];
  return choices.map((choice) => {
    const frames = simulate(choice);
    const { ask, answers } = t.predictions[choice];
    return t.stories[choice].map((told, step) => {
      const { asks, resolves } = frames[step];
      const last = step === frames.length - 1;
      // The end takes the most once all were tried, with what they say together.
      const action = last ? t.actions.explain : actionFor(frames, step);
      const hints = hintsOf(t, frames, step, action, answers[0].say);
      const offered = (
        <>
          {last && choices.length > 1 && (
            <Results t={t} choices={choices} choice={choice} tried={choices} />
          )}
          <Hints hints={hints} />
          <button type="button">{together(action.label)}</button>
        </>
      );
      const asked = <Question ask={ask} answers={answers} />;
      const whys = resolves ? [told.why, ...answers.map(({ verdict }) => verdict)] : [told.why];
      return whys.map((why) =>
        (asks ? [offered, asked] : [offered]).map((below, index) => (
          <div key={index} className={styles.room} aria-hidden="true">
            <Story {...told} why={why} />
            <div className={styles.action}>{below}</div>
          </div>
        )),
      );
    });
  });
}

// Brings a part of the page to its top: at once, for whoever asked for less motion.
function show(part: HTMLElement) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  part.scrollIntoView({ behavior: still ? "instant" : "smooth" });
}

// After a press that changed the page. When it was the first of a double one, by
// habit, the second does nothing, wherever it falls: it would pass by what the first
// one did, or press what came up in its place. The browser counts the clicks of a
// mouse, as far apart as each person set theirs: a second later, it is another press.
// Those of a finger may all say they are the first, as on an iPhone: only the time
// tells. A key counts as none, however quick.
function once() {
  const since = performance.now();
  const second = (event: MouseEvent) => {
    const { detail, pointerType, timeStamp } = event as PointerEvent;
    const apart = detail > 1 ? 1000 : detail && pointerType !== "mouse" ? 400 : -Infinity;
    // Stryker disable next-line EqualityOperator: exactly then is as well one thing as the other. The comment turns off >= too, which the tests detect.
    if (timeStamp - since < apart) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  addEventListener("click", second, { capture: true, signal: AbortSignal.timeout(1000) });
}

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
  const [said, say] = useState<Answer>();
  const id = useId();
  const rail = useId();

  const historyAt = (at: F) =>
    scenario.history?.(at) ?? { file: "", events: scenario.histories[choice] };
  const frames = scenario.simulate(choice);
  const frame = frames[step];
  // What is marked comes from the step before, whichever way led here.
  const before = frames[step - 1] as F | undefined;
  const { kind, worker, line, quote } = frame;
  const { file, events: history } = historyAt(frame);
  // The step went on to another history.
  const other = before && historyAt(before).file !== file;
  // What happens on that line. While the code waits there, nobody runs it.
  const active = frame.waits ? "wait" : frame.reading || frame.compared ? "read" : "new";
  const last = frames.length - 1;
  // Until the script runs, as without JavaScript, no button would answer.
  // Stryker disable next-line ArrowFunction: for the server, undefined says no as false does.
  const live = useSyncExternalStore(unchanging, () => true, () => false);
  const name = scenario.param ?? "home";
  const runs = useRuns();
  // What the reader predicted in this run: a link can lead to another one, and what was
  // just said is not for it. The home page forgets it, with the step.
  const { answers } = t.predictions[choice];
  const predicted =
    answers.find((answer) => answer === said) ??
    (scenario.param ? answers[Number(runs[`${name}?`]?.[choice])] : undefined);
  const asks = frame.asks && !predicted;
  // The last step seen of each run. A link to a step has seen the ones before it.
  const kept = runs[name];
  const reached = (other: Choice) => {
    const at = Number(kept?.[other]);
    return Math.max(at in scenario.simulate(other) ? at : 0, other === choice ? step : 0);
  };
  const furthest = reached(choice);
  // Until the page is live nobody knows what the tab kept: it would be written over.
  useEffect(() => {
    if (live) keep(name, choice, furthest);
  }, [live, name, choice, furthest]);
  const tried = choices.filter((other) => reached(other) === scenario.simulate(other).length - 1);
  // After the end, the next choice nobody tried yet, in order. Then, the explanation.
  const following = [...choices.slice(choices.indexOf(choice)), ...choices].find(
    (other) => !tried.includes(other),
  );
  const { again, explain } = t.actions;
  const action: Action =
    step < last
      ? scenario.actionFor(frames, step)
      : following
        ? { label: again[following] }
        : explain;
  const hints = hintsOf(t, frames, step, action, predicted?.say);
  const told = t.stories[choice][step];
  // Stryker disable next-line ArrayDeclaration: the page gives both once, and no step makes the rooms again either way.
  const rooms = useMemo(() => roomsOf(t, scenario), [t, scenario]);

  // Only a press that goes forward moves anything. The page already shows the
  // result of the step: the motion, all in CSS, tells how it came to be.
  const [moving, setMoving] = useState(false);
  const stored = quoteOf(history);
  const value = stored && literal(stored.result!);
  const variable = scenario.variable ?? "quote";
  const source = scenario.source?.(frame) ?? 1;
  // The value goes down when it is saved, and up when a Worker gets it: again,
  // when it is that of another history.
  const recalled = before && (before.quote !== "known" || other) && quote === "known";
  const flight =
    moving &&
    before &&
    stored &&
    [before.saved < stored.id && frame.saved >= stored.id && "save", recalled && "recall"]
      .filter(Boolean)
      .join(" ");
  const root = useRef<HTMLDivElement>(null);
  const token = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const box = root.current!.getBoundingClientRect();
    for (const stop of root.current!.querySelectorAll<HTMLElement>("[data-stop]")) {
      const { left, top } = stop.getBoundingClientRect();
      root.current!.style.setProperty(
        `--${stop.dataset.stop}`,
        `${left - box.left}px ${top - box.top}px`,
      );
    }
    // The value waits for its way to be measured: Chrome draws a motion with the
    // places it had when it started, those of the step before or none.
    token.current?.style.removeProperty("display");
  }, [flight, step]);

  const moments = useRef<HTMLFieldSetElement>(null);
  const main = useRef<HTMLElement>(null);
  const run = useRef<HTMLDivElement>(null);
  const story = useRef<HTMLDivElement>(null);
  const news = useRef<HTMLSpanElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  // On a phone, while the title of the history is under the buttons, or further
  // down, what it says beside it is over them too.
  const [under, setUnder] = useState<boolean>();
  const headline = under && newsOf(t, arrived(rowsOf(history, frame), before), frame);
  useEffect(() => {
    const watch = new IntersectionObserver(
      // Stryker disable next-line EqualityOperator: exactly a tenth of it covered is as well one thing as the other. The comment turns off >= too, which the tests detect.
      ([{ intersectionRatio }]) => setUnder(intersectionRatio < 0.9),
      // Over the window it was already read: only what is below counts.
      { rootMargin: `99999px 0px -${controls.current!.offsetHeight}px`, threshold: 0.9 },
    );
    watch.observe(news.current!);
    return () => watch.disconnect();
    // Each step can change how tall the buttons are, with what goes over them.
  }, [choice, step, asks]);
  const pressed = useRef<"start" | "on" | "back">(null);
  // Where a press takes the page: to the choice being tried, where there is room for
  // its line, or to the story.
  const place = () =>
    (!matchMedia("(max-height: 44rem)").matches && run.current) || story.current!;
  // On a phone, a long code is seen through a window, that the keyboard can move too.
  // It starts at the first line with something new, or two rows over the last one. If
  // that one would be under the buttons once a press takes the page to its place, it
  // starts further down, for it to have a row and a half to spare.
  const listing = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const view = listing.current!;
    const watch = new ResizeObserver(() => {
      const { overflowY, lineHeight } = getComputedStyle(view);
      if (overflowY !== "auto") return view.removeAttribute("tabindex");
      view.tabIndex = 0;
      const row = parseFloat(lineHeight);
      const marks = view.querySelectorAll("[data-active] > svg, [data-fresh], [data-soon]");
      const lines = [...marks].map((mark) => mark.parentElement!);
      const last = lines.at(-1)!;
      const start = Math.min(lines[0].offsetTop, last.offsetTop - 2 * row);
      const top = view.getBoundingClientRect().top - place().getBoundingClientRect().top;
      const seen = innerHeight - controls.current!.offsetHeight - top;
      const hidden = last.offsetTop + last.offsetHeight + 1.5 * row - seen;
      const whole = Math.ceil(hidden / row) * row;
      view.scrollTop = Math.min(Math.max(start, whole), last.offsetTop);
    });
    watch.observe(view);
    return () => watch.disconnect();
  }, [choice, step]);

  useEffect(() => {
    if (!pressed.current) return;
    once();
    // A press can remove the control that had the focus: it moves to the next one.
    main.current!.focus({ preventScroll: true });
    // From the start on, the story, the code and the history are read together,
    // under the choice being tried where there is room for its line. After that
    // the page stays where the reader left it, unless a part of what the step
    // did, from the story to the title of the history, is out of sight.
    const panel = controls.current!;
    const covered = getComputedStyle(panel).position === "sticky";
    const end = covered ? panel.getBoundingClientRect().top : innerHeight;
    const inView = [story, news].every((part) => {
      const { top, bottom } = part.current!.getBoundingClientRect();
      // Stryker disable next-line EqualityOperator: a part that is exactly at an edge is whole, and it is as well to go to it.
      return top >= 0 && bottom <= end;
    });
    if (pressed.current === "start" || (pressed.current === "on" && !inView)) show(place());
    pressed.current = null;
    // A press changes one of these. Any other render is not its result.
  }, [choice, step, predicted]);

  const choose = (other: Choice) => {
    say(undefined);
    keep(`${name}?`, other, -1);
    setMoving(false);
    go({ choice: other, step: 0 });
  };
  // From the end of a run, the next one starts with its first button at hand.
  const start = (other: Choice) => {
    pressed.current = "start";
    choose(other);
  };
  const reopen = () => {
    once();
    show(moments.current!);
    moments.current!.querySelector<HTMLInputElement>(":checked")!.focus({ preventScroll: true });
  };
  const forward = () => {
    if (step === last) return start(following!);
    // The home page asks first: answering already brought it into view.
    pressed.current = step === 0 && scenario.param ? "start" : "on";
    setMoving(true);
    go({ choice, step: step + 1 });
  };
  // A step already seen: it is only shown.
  const visit = (seen: number) => {
    setMoving(false);
    go({ choice, step: seen });
  };
  const back = () => {
    if (step === 1) pressed.current = "back";
    visit(step - 1);
  };
  const predict = (answer: Answer) => {
    pressed.current = "on";
    say(answer);
    keep(`${name}?`, choice, answers.indexOf(answer));
  };
  // While the code waits, the Worker does too, unless the lesson has more to say of it.
  const status = (at: F) =>
    together(
      fill((at.waits && t.status.waiting) || t.status[at.kind], {
        worker: String(at.worker),
        file: historyAt(at).file,
      }),
    );
  // What was chosen: where it will happen, in the code, and when, among the steps.
  const sign = scenario.sign ?? <MarkIcon mark="died" />;

  return (
    <div
      className={styles.simulator}
      data-wide=""
      // Its texts are steps and buttons, not what the lesson says: search leaves them out.
      data-pagefind-ignore=""
      ref={root}
      data-kind={kind}
      data-scenario={name}
      data-moving={moving || undefined}
      data-flight={flight || undefined}
    >
      {intro}
      <div className={styles.group} role="group" aria-label={t.label}>
        {choices.length > 1 && (
          <fieldset className={styles.moments} ref={moments}>
            <legend>{t.choose}</legend>
            <div>
              <p className={step > 0 ? styles.room : undefined}>{t.compare}</p>
              <p className={step > 0 ? undefined : styles.room}>{t.chooseHint}</p>
            </div>
            {choices.map((moment) => (
              <label key={moment} data-tried={tried.includes(moment) || undefined}>
                <input
                  type="radio"
                  name={id}
                  checked={moment === choice}
                  onChange={() => choose(moment)}
                />
                <span>
                  <WithCode text={t.moments[moment]} />
                  {/* There is room, from the start, for what it will say at the end. */}
                  <small>
                    <span className={styles.room} aria-hidden="true">
                      <WithCode text={t.results[moment]} />
                    </span>
                    <span>
                      <WithCode text={tried.includes(moment) ? t.results[moment] : t.untried} />
                    </span>
                  </small>
                </span>
              </label>
            ))}
          </fieldset>
        )}

        {/* On a phone the buttons are fixed over this part, never over the choices. */}
        <div className={styles.body}>
          <div className={styles.stage}>
            <div className={styles.guide}>
              {choices.length > 1 && (
                <div className={styles.run} ref={run}>
                  {choices.map((other) => (
                    <p key={other} className={styles.room} aria-hidden="true">
                      <Run t={t} choices={choices} choice={other} />{" "}
                      <button type="button">{t.another}</button>
                    </p>
                  ))}
                  <p>
                    <Run t={t} choices={choices} choice={choice} />{" "}
                    {/* Before the first step they are right above: it only keeps its place. */}
                    <button
                      type="button"
                      className={step > 0 ? undefined : styles.room}
                      onClick={reopen}
                    >
                      {t.another}
                    </button>
                  </p>
                </div>
              )}
              <div className={styles.story}>
                {rooms}
                <div ref={story} aria-live="polite" aria-atomic="true">
                  <span className={styles.hidden}>{fill(t.step, { step, total: last })}. </span>
                  <Story {...told} why={(frame.resolves && predicted?.verdict) || told.why} />
                  {step === last && choices.length > 1 && (
                    <span className={styles.hidden}>
                      {fill(t.counted, { tried: tried.length, total: choices.length })}
                    </span>
                  )}
                </div>
              </div>
              {choices.length > 1 && (
                <noscript>
                  <p>{t.noScript}</p>
                </noscript>
              )}
              <div className={styles.controls} ref={controls}>
                <div className={styles.action}>
                  {step === last && choices.length > 1 && (
                    <Results
                      t={t}
                      choices={choices}
                      choice={choice}
                      tried={tried}
                      start={(other) => start(other as Choice)}
                    />
                  )}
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
                      <Hints id={`${id}-hint`} hints={hints} />
                      {action === explain ? (
                        <Link
                          href={explanation}
                          ref={main as RefObject<HTMLAnchorElement>}
                          aria-describedby={`${id}-hint`}
                        >
                          {together(action.label)}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          ref={main as RefObject<HTMLButtonElement>}
                          aria-describedby={hints.length ? `${id}-hint` : undefined}
                          onClick={forward}
                        >
                          {together(action.label)}
                        </button>
                      )}
                    </>
                  )}
                </div>
                <div className={styles.position}>
                  {step > 0 && (
                    <button type="button" aria-label={t.back} onClick={back}>
                      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                        <path d="m10 3-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="2" />
                      </svg>
                      <span>{t.previous}</span>
                    </button>
                  )}
                  {/* The steps seen can be shown again. The rest have not happened. */}
                  <fieldset className={styles.rail}>
                    <legend className={styles.hidden}>{t.steps}</legend>
                    {frames.map(({ kind }, at) => {
                      const turn = kind === scenario.turn && (
                        <span className={styles.turn}>{sign}</span>
                      );
                      return at > furthest ? (
                        <span key={at} aria-hidden="true">
                          {turn}
                          {at}
                        </span>
                      ) : (
                        <label key={at}>
                          <input
                            type="radio"
                            name={rail}
                            aria-label={`${t.at} ${at}${turn ? `, ${t.turn}` : ""}`}
                            checked={at === step}
                            onChange={() => visit(at)}
                          />
                          {turn}
                          <span className={styles.word}>{t.at} </span>
                          {at}
                        </label>
                      );
                    })}
                  </fieldset>
                </div>
                {headline && (
                  // The story said it to whoever listens.
                  <p className={styles.headline} aria-hidden="true">
                    <strong>{t.news.title}</strong> {together(headline)}
                  </p>
                )}
              </div>
            </div>

            {scenario.world?.(frame, before, moving)}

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
              <pre role="group" aria-label={scenario.file} ref={listing}>
                <code>
                  {scenario.code(frame).map((content, index) => {
                    const soon = step === 0 && scenario.preview?.[choice].includes(index);
                    const notes = scenario.gutter(frames, step, index);
                    const were = before && scenario.gutter(frames, step - 1, index);
                    const fresh = notes.find(
                      (note, column) => note?.mark && were && note.key !== were[column]?.key,
                    );
                    // The mark of a line that a Worker ran stays when it is read.
                    const read = index === line && frame.reading;
                    return (
                      <span
                        key={index}
                        className={styles.line}
                        data-quiet={scenario.quiet(choice).includes(index) || undefined}
                        data-active={index === line ? active : undefined}
                      >
                      {notes.map((note, column) => {
                        const icon = note?.mark && (
                            <MarkIcon
                              key={note.key}
                              mark={note.mark}
                              label={note.label}
                              fresh={note === fresh}
                              moving={moving}
                            />
                        );
                        return icon && !note.text ? (
                          icon
                          ) : (
                          <span key={column}>
                            {icon}
                            {note?.text}
                          </span>
                        );
                      })}
                        <span data-stop={index === source ? "source" : undefined}>{content}</span>
                        {/* The mark has it as its name, and the story said it. The
                            code is copied without it. */}
                        {(soon || read || fresh) && (
                          <span
                            className={styles.tag}
                            data-soon={soon || undefined}
                            data-word={
                              soon ? t.preview[choice] : read ? t.read : t.marks[fresh!.mark!]
                            }
                          />
                        )}
                        {soon && (
                          <span className={styles.soon} role="img" aria-label={t.preview[choice]}>
                            {sign}
                          </span>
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
                        <code>
                          {`${variable} = `}
                          {value}
                        </code>
                        </s>{" "}
                        <span>{t.lost}</span>
                      </>
                    )}
                    {quote === "known" && (
                      <>
                        <code>
                        {`${variable} =`}{" "}
                          <span data-stop="memory" data-fresh={recalled || undefined}>
                            {value}
                          </span>
                        </code>{" "}
                        <small>{together(fill(t.from, { id: stored!.id }))}</small>
                      </>
                    )}
                  </>
                )}
              </p>
            </div>
          </div>

          <History
            t={t}
            history={history}
            file={<span data-fresh={other || undefined}>{file}</span>}
            frame={frame}
            before={before}
            moving={moving}
            settle={() => setMoving(false)}
            news={news}
          />

          <details className={styles.transcript}>
            <summary>{t.transcript}</summary>
            {choices.map((other) => (
              <Fragment key={other}>
                {choices.length > 1 && (
                  <p>
                    <Run t={t} choices={choices} choice={other} />
                  </p>
                )}
                <ol start={0}>
                  {t.stories[other].map((told, index) => (
                    <li key={index}>
                      <Story {...told} />
                    </li>
                  ))}
                </ol>
                {choices.length > 1 && (
                  <p>
                    <strong>{t.result}</strong> <WithCode text={lower(t.results[other])} />
                  </p>
                )}
              </Fragment>
            ))}
          </details>
        </div>
      </div>
      {flight && (
        <code
          key={step}
          ref={token}
          className={styles.token}
          style={{ display: "none" }}
          aria-hidden="true"
        >
          {value}
        </code>
      )}
    </div>
  );
}
