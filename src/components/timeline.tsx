import type { CSSProperties, ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { withCode } from "./question";
import styles from "./timeline.module.css";
import { keepUnits } from "./units";

type Texts = Dictionary["timeline"];
type Kind = "wait" | "failed" | "done" | "lost" | "cut" | "skipped";

const kinds: Kind[] = ["wait", "failed", "done", "lost", "cut", "skipped"];

// Waiting has no icon: its bar is dashed and empty.
export const shapes: Record<Kind, ReactNode> = {
  wait: null,
  failed: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="m5.5 5.5 5 5m0-5-5 5" />
    </>
  ),
  done: (
    <>
      <circle cx="8" cy="8" r="6" data-fill="" />
      <path d="m5 8.2 2.1 2.1L11 6.2" data-cut="" />
    </>
  ),
  // Finished, but nothing was written down: the outline of something pending.
  lost: (
    <>
      <circle cx="8" cy="8" r="6" strokeDasharray="3 2.3" />
      <path d="m5 8.2 2.1 2.1L11 6.2" />
    </>
  ),
  // Its Worker died halfway: half of the disc, and the outline of what is missing.
  cut: (
    <>
      <path d="M8 2a6 6 0 0 0 0 12Z" data-fill="" />
      <path d="M8 2a6 6 0 0 1 0 12" strokeDasharray="3 2.3" />
    </>
  ),
  // It never began, and nothing went wrong: a closed circle with a bar across.
  skipped: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="M5 8h6" />
    </>
  ),
};

function Icon({ kind }: { kind: Kind }) {
  return (
    <svg className={styles.icon} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      {shapes[kind]}
    </svg>
  );
}

// What happens while time passes, at scale. Each span gets its own row, with
// its words next to or above its bar, so none of them can overlap. Numbers
// travel as custom properties and CSS turns them into positions.
export function Timeline({
  t,
  title,
  end,
  ticks,
  unit,
  children,
}: {
  t: Texts;
  title: string;
  // Length of the axis, in any unit.
  end: number;
  // Labels spread evenly from 0 to the end.
  ticks: string[];
  // Said after every time: "5–15 s".
  unit: string;
  children: ReactNode;
}) {
  return (
    <figure
      className={styles.timeline}
      style={{ "--end": end, "--unit": JSON.stringify(unit) } as CSSProperties}
    >
      <figcaption>{withCode(title)}</figcaption>
      {/* Each span says its kind to a screen reader by itself. Search skips
          the legend and the axis too: they repeat on every timeline. */}
      <ul className={styles.legend} aria-hidden="true" data-pagefind-ignore="">
        {kinds.map((kind) => (
          <li key={kind} data-as={kind}>
            <Icon kind={kind} />
            {t[kind]}
          </li>
        ))}
      </ul>
      <div className={styles.chart}>
        <div
          className={styles.axis}
          aria-hidden="true"
          data-pagefind-ignore=""
          style={{ "--ticks": ticks.length } as CSSProperties}
        >
          {ticks.map((tick, index) => (
            <span key={tick} style={{ "--tick": index } as CSSProperties}>
              {tick}
            </span>
          ))}
        </div>
        <div className={styles.tracks}>{children}</div>
      </div>
    </figure>
  );
}

// A row with a name. A saved one is what the service counts or keeps: it goes
// below the line, after the others.
export function Track({
  t,
  name,
  saved,
  children,
}: {
  t: Texts;
  name: string;
  saved?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={styles.track} data-saved={saved || undefined}>
      <p className={styles.name}>
        {withCode(name)}
        {saved && <span className={styles.hidden}>, {t.saved}</span>}
      </p>
      <ol className={styles.spans}>{children}</ol>
    </div>
  );
}

// A lesson writes 12.3; a Spanish page reads 12,3. Positions keep the point.
const time = (t: Texts, value: number) => String(value).replace(".", t.decimal);

// From one moment to another. Without a kind, something runs.
export function Span({
  t,
  from,
  to,
  as,
  children,
}: {
  t: Texts;
  from: number;
  to: number;
  as?: Kind;
  children?: ReactNode;
}) {
  return (
    <li
      className={styles.row}
      data-as={as}
      style={{ "--from": from, "--to": to } as CSSProperties}
    >
      <span className={styles.label}>
        {as && (
          <>
            <span className={styles.hidden}>{t[as]}: </span>
            <Icon kind={as} />
          </>
        )}
        {keepUnits(children)}
      </span>{" "}
      <span className={styles.time}>
        {from === to ? time(t, from) : `${time(t, from)}–${time(t, to)}`}
      </span>
      <span className={styles.plot} aria-hidden="true">
        <span className={styles.bar} />
      </span>
    </li>
  );
}

// An instant that crosses every track: a Worker dies, a deadline passes.
export function Moment({ t, at, children }: { t: Texts; at: number; children: ReactNode }) {
  return (
    <p
      className={`${styles.row} ${styles.moment}`}
      style={{ "--from": at, "--to": at } as CSSProperties}
    >
      <span className={styles.label}>{children}</span>{" "}
      <span className={styles.time}>{time(t, at)}</span>
      <span className={styles.plot} aria-hidden="true">
        <span className={styles.bar} />
      </span>
    </p>
  );
}
