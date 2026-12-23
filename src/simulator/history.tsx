import { Fragment, useState, type ReactNode, type Ref } from "react";
import type { Dictionary } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import { arrived, rowsOf } from "./changes";
import type { Frame, RecordedEvent } from "./scenario";
import styles from "./simulator.module.css";
import { together, WithCode, type Texts } from "./story";

type EventState = keyof Dictionary["simulator"]["states"];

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
  const closed = state === "Completed" || state === "Fired" || state === "Signaled";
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
      {state === "Canceled" && <path d="M5 8h6" stroke="currentColor" strokeWidth="1.75" />}
      {closed && (
        <path d="m5 8.2 2.1 2.1L11 6.2" fill="none" stroke="var(--saved)" strokeWidth="1.75" />
      )}
    </svg>
  );
}

// A value as the code writes it.
export const literal = (value: string | number) =>
  typeof value === "string" ? `'${value}'` : String(value);

// The Event that keeps what createQuote returned. In some runs, nothing returns
// a value.
export const quoteOf = (history: RecordedEvent[]) => history.find((event) => event.result);

// What a step did to the history, in a few words, if it did anything.
export const newsOf = ({ news }: Texts, brought: number[] | undefined, frame: Frame) =>
  brought &&
  [
    brought.length &&
      fill(news.saved[Math.min(brought.length, 3) - 1], {
        first: brought[0],
        last: brought.at(-1)!,
      }),
    frame.compared
      ? fill(news[frame.compared.same ? "same" : "different"], { id: frame.compared.id })
      : frame.reading && fill(news.reading, { id: frame.reading }),
  ]
    .filter(Boolean)
    .join(". ");

export function History({
  t,
  history,
  file,
  frame,
  before,
  moving,
  settle,
  news,
}: {
  t: Texts;
  history: RecordedEvent[];
  // Where it is kept, for a title that says so.
  file: ReactNode;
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
  const rows = rowsOf(history, frame, showAll);
  const { saved, pending, compared, reading } = frame;
  const brought = arrived(rows, before);
  // Where there is no room for all the rows, those the step says nothing about
  // go together in one, except the last two when it speaks of none. Opened, they
  // stay so until another run.
  const [open, setOpen] = useState<RecordedEvent[]>();
  const unfolded = open === history;
  const spoken = rows.filter(
    ({ id }) => brought?.includes(id) || id === reading || id === compared?.id,
  );
  const old = rows.filter((row) => !(spoken.length ? spoken : rows.slice(-2)).includes(row));
  const folded = showAll ? [] : old.map(({ id }) => id);
  // A history that is compared was whole from the start: what comes later stays below.
  const last = compared?.id ?? Infinity;
  // What the step did, for whoever looks down at it.
  const told = newsOf(t, brought, frame);
  const toggle = () => {
    settle();
    setShowAll(!showAll);
  };
  const unfold = () => {
    settle();
    setOpen(unfolded ? undefined : history);
  };
  const fold = (ids: number[]) =>
    ids.length > 0 && (
      <tr className={styles.fold}>
        <td />
        <td colSpan={2}>
          <button type="button" aria-expanded={unfolded} onClick={unfold}>
            {fill(t.already[Math.min(ids.length, 2) - 1], {
              first: ids.slice(0, -1).join(", "),
              last: ids.at(-1)!,
              count: ids.length,
            })}
          </button>
        </td>
      </tr>
    );

  return (
    <div className={styles.saved}>
      <div className={styles.inner}>
        <table data-all={showAll} data-open={unfolded || undefined}>
          <caption>
            <div>
              <span>{fillNodes(t.historyTitle, { file })}</span>
              <span className={styles.short}>{fillNodes(t.historyShort, { file })}</span>
              {/* The story already said it, and the name of the table stays the
                  same. On a phone it has a line of its own, that is there when
                  it says nothing: the rows below stay where they are. */}
              <span className={styles.news} ref={news} aria-hidden="true">
                {brought ? together(told || t.news.none) : "\u00a0"}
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
            {fold(folded.filter((id) => id < last))}
            {rows.map((event) => {
              const { id, type } = event;
              const same = id === compared?.id ? compared.same : undefined;
              const state = type.split(/(?=[A-Z])/).at(-1) as EventState;
              const fresh = brought?.includes(id);
              const arrives = id > (quoteOf(history)?.id ?? 0) ? "next" : "saved";
              return (
                <tr
                  key={id}
                  data-old={folded.includes(id) || undefined}
                  data-reading={id === reading}
                  data-same={same}
                  data-fresh={fresh || undefined}
                  data-new={moving && fresh ? arrives : undefined}
                >
                  <td>{id}</td>
                  <td>
                    <div className={styles.event}>
                      <span>
                        <WithCode text={eventText(t, event)} />
                      </span>
                      <EventType name={type} />
                      {event.result && (
                        <span>
                          {t.result}{" "}
                          <code
                            data-stop="stored"
                            data-fresh={fresh || id === reading || undefined}
                          >
                            {typeof event.result === "string" ? (
                              <>&apos;{event.result}&apos;</>
                            ) : (
                              event.result
                            )}
                          </code>
                        </span>
                      )}
                      {event.attempt! > 1 && (
                        <span>
                          {together(fill(t.retried, { attempt: event.attempt! }))}
                          {event.failure && (
                            <span className={styles.failure}>
                              {" "}
                              {t.failed} <code>{event.failure}</code>
                            </span>
                          )}
                        </span>
                      )}
                      {/* A Workflow Task that failed is not another attempt. */}
                      {event.failure && !event.attempt && (
                        <details>
                          <summary>{t.error}</summary>
                          <code>{event.failure}</code>
                        </details>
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
                    {fresh && <strong className={styles.new}>{t.fresh}</strong>}
                  </td>
                </tr>
              );
            })}
            {fold(folded.filter((id) => id > last))}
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
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {saved === 0 ? (
          <p>{t.emptyHistory}</p>
        ) : (
          <p>
            {fill(t.shown, { shown: rows.length, total: history.slice(0, saved).length })}{" "}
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
