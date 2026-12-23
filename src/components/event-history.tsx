import { Fragment, type CSSProperties } from "react";
import type { Dictionary } from "@/i18n";
import { breakable } from "./code";
import styles from "./event-history.module.css";

type Texts = Dictionary["history"];
type RecordedEvent = {
  id: number;
  type: string;
  name?: string;
  value?: string | number;
  failure?: string;
  timeout?: string;
  attempt?: number;
  wait?: string;
  opener?: number;
};

// Recorded on a real server with examples/record-history.ts. A lesson names
// its file, so there is no list to keep.
// Stryker disable all: Turbopack reads these arguments as it builds, so they
// cannot change while it runs.
const histories = import.meta.glob<RecordedEvent[]>("../content/histories/*/*.json", {
  eager: true,
  import: "default",
});
// Stryker restore all

// What opens a step: the execution, an Activity, a Timer, a child Workflow, a
// Signal or a cancellation sent to another Workflow, a Nexus operation, an
// Update. \b leaves out a child's Events, which say "ChildWorkflowExecution".
const opens =
  /\bWorkflowExecutionStarted|(?<!WorkflowTask)Scheduled|TimerStarted|Initiated|UpdateAccepted/;
// What closes the execution, whose line opens with the first Event. Again,
// not a child or another Workflow: "SignalExternalWorkflowExecutionFailed".
const ends = /\bWorkflowExecution(Completed|Failed|TimedOut|Canceled|Terminated|ContinuedAsNew)/;
// What belongs to a step without closing it.
const continues = /Started|(Task|Operation)CancelRequest/;

// Where each row meets each line: the execution's first, and then one for each
// step, from the Event that opens it to the one that closes it. A step takes
// the first line that is free.
function linesOf(events: RecordedEvent[]) {
  // The Event that opened each line, or 0 when it is free.
  const open: number[] = [];
  const rows = events.map(({ id, type, opener }) => {
    const parts: (string | undefined)[] = open.map((line) => (line ? "middle" : undefined));
    // -1 when it closes nothing: no line reads that index.
    const closed = open.indexOf(ends.test(type) ? 1 : (opener ?? -1));
    if (!continues.test(type)) {
      parts[closed] = "end";
      open[closed] = 0;
    }
    if (opens.test(type)) {
      const free = [...open, 0].indexOf(0);
      parts[free] = "start";
      open[free] = id;
    }
    return parts;
  });
  return { rows, open };
}

// The histories of a lesson. Shown as options of one group, each leaves the
// room that the one that needs most does, so that changing the option moves no
// column.
const inLesson = (lesson: string) =>
  Object.entries(histories)
    .filter(([path]) => path.startsWith(`../content/histories/${lesson}/`))
    .map(([, events]) => events);

function Lines({ parts, count }: { parts: (string | undefined)[]; count: number }) {
  return (
    <span className={styles.lines}>
      {Array.from({ length: count }, (_, line) => (
        <i key={line} data-line={parts[line]} />
      ))}
    </span>
  );
}

// A value this short moves to the next line whole, on the narrowest phone too.
// Stryker disable next-line EqualityOperator: the values and pieces of 16 characters, cancelTechnician and "part":"screen"}, have no space, and breakable() moves such a one to the next line whole too; none follows a colon.
const short = (value: string) => value.length <= 16;

// What the Event says. A short value is never cut, not even at a space. A long
// one breaks after a comma, so that a key keeps its value, and breaks as code
// does only in a piece that is longer than a short value. A comma followed by a
// quote is no place to break by itself, so each piece after the first starts
// with one.
function Value({ value }: { value: string }) {
  return value.split(/(?<=,)/).map((piece, index) => (
    <Fragment key={index}>
      {index > 0 && <wbr />}
      {short(piece) ? <span className={styles.whole}>{piece}</span> : breakable(piece)}
    </Fragment>
  ));
}

// "{name} returned {value}", with what the Event says set as code. A part in
// brackets needs what it names: "It started[: {value}]".
function Sentence({
  text,
  event,
}: {
  text: string;
  event: { [key: string]: string | number | undefined };
}) {
  const parts = text
    .replace(/\[([^\]]*\{(\w+)\}[^\]]*)\]/g, (_, part, key) => (key in event ? part : ""))
    .split(/\{(\w+)\}/);
  return parts.map((part, index) => {
    if (index % 2)
      return (
        <code key={index}>
          <Value value={String(event[part])} />
        </code>
      );
    // A short value keeps the colon before it, as a number keeps the word it
    // counts: "started: 17" is never cut there. After a colon, a long one may
    // start a line.
    const glued = part.endsWith(": ") && short(String(event[parts[index + 1]]));
    return glued ? `${part.slice(0, -1)}\u00a0` : part;
  });
}

// A history may have any Event, and each one needs its text.
function textOf(t: Texts, type: string) {
  const text = (t.events as Record<string, string | undefined>)[type];
  // Stryker disable next-line all: only a build that is about to fail gets here.
  if (!text) throw new Error(`EventHistory: ${type} has no text in history.events of src/i18n`);
  return text;
}

// What was saved, as the service shows it. Explained: each Event in plain words,
// and a line from what opens each step to what closes it. Brief: without the
// Worker's turns. Deployed after an Event, or after 0, before the first one: a
// row says where the new code came in.
export function EventHistory({
  t,
  of,
  caption,
  explained,
  brief,
  deployedAfter,
}: {
  t: Texts;
  of: `${string}/${string}`;
  caption?: string;
  explained?: boolean;
  brief?: boolean;
  deployedAfter?: number;
}) {
  const recorded = histories[`../content/histories/${of}.json`];
  // Stryker disable next-line all: only a build that is about to fail gets here.
  if (!recorded) throw new Error(`EventHistory: no history at src/content/histories/${of}.json`);
  const events = recorded.filter(({ type }) => !(brief && type.startsWith("WorkflowTask")));
  const { rows, open } = linesOf(events);
  const last = events.findIndex(({ id }) => id === deployedAfter);
  // Stryker disable next-line all: only a build that is about to fail gets here.
  if (deployedAfter && last < 0) throw new Error(`EventHistory: ${of} does not show Event ${deployedAfter}`);
  // The service does not save a deployment: this row is no Event, and has no id.
  const deployment = deployedAfter !== undefined && (
    <tr className={styles.deployed}>
      <td />
      <td colSpan={2}>{t.deployed}</td>
    </tr>
  );
  const [lesson, file] = of.split("/");
  const others = inLesson(lesson);
  // Each piece of data the Event has, an em space apart.
  const data = `[{name}\u2003][${t.attempt}\u2003][{value}\u2003][{failure}\u2003][{timeout}\u2003][{wait}]`;
  return (
    <figure
      className={styles.history}
      data-explained={explained}
      style={
        {
          "--lines": open.length,
          "--longest": Math.max(...events.map(({ type }) => type.length)),
          "--lesson-lines": Math.max(...others.map((events) => linesOf(events).open.length)),
          "--lesson-type": Math.max(...others.flat().map(({ type }) => type.length)),
        } as CSSProperties
      }
    >
      <figcaption>{caption ?? <code>{file}</code>}</figcaption>
      <table aria-label={caption ?? file}>
        <thead>
          <tr>
            <th scope="col">{t.columns.id}</th>
            <th scope="col">{t.columns.event}</th>
            <th scope="col">{explained ? t.columns.says : t.columns.data}</th>
          </tr>
        </thead>
        <tbody>
          {deployedAfter === 0 && deployment}
          {events.map((event, index) => {
            const says = textOf(t, event.type);
            return (
              <Fragment key={event.id}>
                <tr data-turn={event.type.startsWith("WorkflowTask")}>
                  <td>
                    {explained && <Lines parts={rows[index]} count={open.length} />}
                    {event.id}
                  </td>
                  <td>
                    <code>
                      {event.type
                        .split(/(?=[A-Z])/)
                        .flatMap((word, part) => [<wbr key={part} />, word])}
                    </code>
                  </td>
                  <td>
                    <Sentence text={explained ? says : data} event={event} />
                  </td>
                </tr>
                {index === last && deployment}
              </Fragment>
            );
          })}
          {explained && open[0] ? (
            <tr>
              <td>
                <Lines
                  parts={open.map((line) => (line ? "open" : undefined))}
                  count={open.length}
                />
              </td>
              <td colSpan={2}>
                {t.open}
                {events
                  .filter(({ id }) => id > 1 && open.includes(id))
                  .map((step) => (
                    <Fragment key={step.id}>
                      , <Sentence text={step.wait ? t.timer : "{name}"} event={step} />
                    </Fragment>
                  ))}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      {brief && (
        <p>
          <Sentence text={t.left} event={{ count: recorded.length - events.length }} />
        </p>
      )}
    </figure>
  );
}
