import type { Dictionary } from "@/i18n";
import consoleHistory from "@/content/histories/console.json";
import laptop from "@/content/histories/laptop.json";
import phone from "@/content/histories/phone.json";
import tablet from "@/content/histories/tablet.json";
import styles from "./event-history.module.css";

// Recorded on a real server: see examples/read-an-event-history/record.ts.
const histories = { console: consoleHistory, laptop, phone, tablet };

type Texts = Dictionary["history"];
type RecordedEvent = {
  id: number;
  type: string;
  activity?: string;
  attempt?: number;
  value?: string | number;
  failure?: string;
  wait?: string;
};

const closes = /(ExecutionCompleted|ActivityTaskCompleted)$/;

// Which part of the line of its step an Event is.
function partOf({ type }: RecordedEvent) {
  if (/(ExecutionStarted|ActivityTaskScheduled)$/.test(type)) return "start";
  return closes.test(type) ? "end" : "middle";
}

// "{activity} returned {value}", with what the Event says set as code.
function Sentence({ text, event }: { text: string; event: RecordedEvent }) {
  return text
    .split(/\{(\w+)\}/)
    .map((part, index) =>
      index % 2 ? <code key={index}>{event[part as keyof RecordedEvent]}</code> : part,
    );
}

// What was saved, as the service shows it. Explained: each Event in plain words,
// and a line from what opens a step to what closes it.
export function EventHistory({
  t,
  of,
  explained,
}: {
  t: Texts;
  of: keyof typeof histories;
  explained?: boolean;
}) {
  const events: RecordedEvent[] = histories[of];
  const last = events[events.length - 1];
  return (
    <figure className={styles.history} data-explained={explained}>
      <figcaption>
        <code>repair-{of}</code>
      </figcaption>
      <table aria-label={`repair-${of}`}>
        <thead>
          <tr>
            <th scope="col">{t.columns.id}</th>
            <th scope="col">{t.columns.event}</th>
            <th scope="col">{explained ? t.columns.says : t.columns.data}</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} data-turn={event.type.startsWith("WorkflowTask")}>
              <td>
                {explained && (
                  <>
                    <i data-line={event.type.startsWith("WorkflowExecution") ? partOf(event) : "middle"} />
                    <i data-line={event.activity && partOf(event)} />
                  </>
                )}
                {event.id}
              </td>
              <td>
                <code>
                  {event.type.split(/(?=[A-Z])/).flatMap((word) => [<wbr key={word} />, word])}
                </code>
              </td>
              <td>
                {explained ? (
                  <Sentence text={t.events[event.type as keyof Texts["events"]]} event={event} />
                ) : (
                  <>
                    {event.activity && <code>{event.activity}</code>}{" "}
                    {event.attempt && (
                      <span>
                        <Sentence text={t.attempt} event={event} />
                      </span>
                    )}
                    <code>{event.value ?? event.failure ?? event.wait}</code>
                  </>
                )}
              </td>
            </tr>
          ))}
          {explained && !closes.test(last.type) && (
            <tr>
              <td>
                <i data-line="open" />
                <i data-line="open" />
              </td>
              <td colSpan={2}>
                <Sentence text={t.open} event={last} />
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </figure>
  );
}
