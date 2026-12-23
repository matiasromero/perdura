import cardDeclined from "@/content/histories/saga/card-declined.json";
import lostAnswerAfter from "@/content/histories/saga/lost-answer-after.json";
import lostAnswerBefore from "@/content/histories/saga/lost-answer-before.json";
import supplier from "./histories/supplier.json";
import type { Frame, Mark, RecordedEvent } from "./scenario";

// The histories the lesson shows, with the names the simulators use. The number
// of an attempt says something only after the first.
type Recorded = { id: number; type: string; name?: string; attempt?: number; failure?: string };
const read = (events: Recorded[]): RecordedEvent[] =>
  events.map(({ id, type, name, attempt = 1, failure }) => ({
    id,
    type,
    activity: name,
    failure,
    ...(attempt > 1 && { attempt, retried: true }),
  }));

// In the order the simulator suggests trying them.
export const histories = {
  "card-declined": read(cardDeclined),
  "lost-answer-before": read(lostAnswerBefore),
  "lost-answer-after": read(lostAnswerAfter),
};

// What goes wrong and, when it is the answer of the supplier, whether the code
// writes down how to undo each step before the step runs or after.
export type Failure = keyof typeof histories;

// The steps, in their order, and what undoes each one.
const undoes: Record<string, string> = {
  reservePart: "releasePart",
  bookTechnician: "cancelTechnician",
  chargeCard: "refundCard",
};
const steps = Object.keys(undoes);

// Lines of the code, from 0. A step has two: one asks for it, and the other
// writes down how to undo it.
const first = 3;
const reverse = 10;
const loop = 11;
const compensate = 12;
const rethrow = 14;

// Where what was chosen happens, and the lines that are in another place when
// each step is written down after.
export const failing: Record<Failure, number> = {
  "card-declined": 8,
  "lost-answer-before": 4,
  "lost-answer-after": 3,
};
export const moved = [4, 6, 8];

// What each system outside of Temporal has.
export type Outside = {
  part: "none" | "reserved" | "released";
  visit: "none" | "booked" | "canceled";
  card: "none" | "declined";
};

export type SagaFrame = Frame & {
  kind: "ready" | "running" | "failed" | "exhausted" | "undoing" | "empty" | "undone" | "done";
  writes: "before" | "after";
  // What happened on each line, and the Event it left, if any.
  marks: Partial<Record<number, [Mark, number?]>>;
  // The list of the code, in its order, and how many of it the catch ran. There
  // is none until the code starts. And how long it gets in this run.
  undo: string[] | null;
  undone: number;
  most: number;
  reversed: boolean;
  outside: Outside;
};

// Every frame of one repair, in the order of its history. Pure: no clock, no
// randomness, no network.
export function simulate(failure: Failure): SagaFrame[] {
  const writes = failure === "lost-answer-after" ? "after" : "before";
  let state: SagaFrame = {
    kind: "ready",
    worker: "A",
    line: null,
    saved: 0,
    reading: null,
    pending: null,
    quote: null,
    writes,
    marks: {},
    undo: null,
    undone: 0,
    most: 0,
    reversed: false,
    outside: { part: "none", visit: "none", card: "none" },
  };
  // What an Event changes lasts. Where the code is and what the service waits
  // for are only of their step.
  const change = (part: Partial<SagaFrame>) => {
    state = { ...state, ...part };
  };
  const mark = (line: number, mark: Mark, event = state.marks[line]?.[1]) =>
    change({ marks: { ...state.marks, [line]: [mark, event] } });
  const outside = (part: Partial<Outside>) => change({ outside: { ...state.outside, ...part } });
  const frames = [state];
  const show = (kind: SagaFrame["kind"], only?: Partial<SagaFrame>) =>
    frames.push({ ...state, kind, ...only });
  // What the supplier printed, a line for each attempt that reached it:
  // "reserved", "already reserved", "released".
  const printed = [...supplier[failure]];
  const answer = () =>
    outside({ part: printed.shift()!.replace("already ", "") as Outside["part"] });

  // Stryker disable next-line StringLiteral: what is no Activity is none of the steps, whatever its name.
  for (const { id, type, activity = "", attempt } of histories[failure]) {
    const step = steps.indexOf(activity);
    const line = step < 0 ? compensate : first + 2 * step + (writes === "before" ? 1 : 0);

    if (type === "ActivityTaskScheduled") {
      if (step < 0) {
        // In the catch.
        if (!state.reversed) change({ undo: [...state.undo!].reverse(), reversed: true });
        mark(reverse, "ran");
      } else if (writes === "before") {
        change({ undo: [...(state.undo ?? []), undoes[activity]] });
        mark(line - 1, "ran");
      } else change({ undo: [] });
      change({ saved: id });
      mark(line, "now", id);
      const pending = { activity, attempt: 1, state: "running" as const };
      show(step < 0 ? "undoing" : "running", { line, pending });
    }

    // A later attempt. The Worker only saw an error, and the code goes on waiting:
    // the service tries again, and saves nothing until the last attempt ends.
    if (attempt) {
      answer();
      const pending = { activity, attempt: 2, state: "backoff" as const };
      show("failed", { line, waits: true, pending, asks: true });
      for (let other = 1; other < attempt; other++) answer();
    }

    if (type === "ActivityTaskFailed") {
      change({ saved: id });
      mark(line, "died");
      if (activity === "chargeCard") {
        outside({ card: "declined" });
        show("failed", { asks: true });
      } else show("exhausted");
    }

    if (type === "ActivityTaskCompleted") {
      change({ saved: id });
      mark(line, "ran");
      if (activity === "bookTechnician") outside({ visit: "booked" });
      else if (activity === "cancelTechnician") outside({ visit: "canceled" });
      else if (activity !== "refundCard") answer();
      if (step < 0) change({ undone: state.undone + 1 });
      if (state.undone === state.undo!.length) show("undone");
    }

    if (type === "WorkflowExecutionFailed") {
      if (!state.reversed) {
        // Nothing to walk: the same task goes on, and has saved nothing yet.
        mark(reverse, "ran");
        mark(loop, "ran");
        show("empty", { line: loop, saved: id - 2 });
      }
      change({ saved: id });
      mark(rethrow, "ran", id);
      show("done");
    }
  }

  // What was predicted is known when the first compensation runs, when the last
  // one ends, or when there is none.
  const known = {
    "card-declined": "undoing",
    "lost-answer-before": "undone",
    "lost-answer-after": "empty",
  };
  frames.find(({ kind }) => kind === known[failure])!.resolves = true;
  // Nothing is ever taken out of the list.
  return frames.map((frame) => ({ ...frame, most: state.undo!.length }));
}
