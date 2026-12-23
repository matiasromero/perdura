import seventeen from "./histories/repair-17.json";
import eighteen from "./histories/repair-18.json";
import type { Frame, Mark, RecordedEvent } from "./scenario";

// The two that replay.ts goes through, in its order: see
// examples/replay-in-ci/histories/. Repair 17 is still in the wait.
export const saved = {
  "repair-17": seventeen as RecordedEvent[],
  "repair-18": eighteen as RecordedEvent[],
};

type Repair = keyof typeof saved;

// In the order the simulator suggests trying them. All of them go through both:
// before that, a step shows the one that has every Event.
export const histories = {
  "order-first": eighteen,
  "charge-first": eighteen,
  "higher-price": eighteen,
};

// What can be changed in repairWorkflow before it is deployed.
export type Change = keyof typeof histories;

// What the code asks for with each change, in order and as far as a replay gets:
// the line that does it, and the Activity. The wait has none.
const asks: Record<Change, [line: number, activity?: string][]> = {
  "order-first": [[3, "createQuote"], [4, "orderPart"]],
  "charge-first": [[3, "createQuote"], [4], [5, "chargeCard"]],
  "higher-price": [[3, "createQuote"], [4], [5, "orderPart"], [6, "chargeCard"]],
};

// The line that changes: where it was, and where it is.
export const changedLine: Record<Change, { from: number; to: number }> = {
  "order-first": { from: 5, to: 4 },
  "charge-first": { from: 6, to: 5 },
  "higher-price": { from: 6, to: 6 },
};

export type ReplayFrame = Frame & {
  kind: "ready" | "tested" | "replay" | "passed" | "failed" | "done";
  change: Change;
  // The history in sight.
  repair: Repair;
  // The Activity the code asks for, if it is not the wait.
  activity?: string;
  // On each line, the Event of each history it was compared with.
  marks: Record<Repair, Partial<Record<number, [Mark, number]>>>;
};

// What the code asked for is what a replay compares, one by one. What it got
// is read: what an Activity returned or, in the wait, the Signal.
const asked = /ActivityTaskScheduled|TimerStarted/;
const got = /ActivityTaskCompleted|Signaled/;

// Every frame of one change. Pure: no clock, no randomness, no network.
export function simulate(change: Change): ReplayFrame[] {
  const ready: ReplayFrame = {
    kind: "ready",
    change,
    repair: "repair-18",
    // The one replay.ts makes to run the code: it takes no repairs.
    worker: "A",
    line: null,
    // Both are whole from the start: no Event is ever new.
    saved: Infinity,
    reading: null,
    pending: null,
    quote: null,
    marks: { "repair-17": {}, "repair-18": {} },
  };
  const frames: ReplayFrame[] = [ready, { ...ready, kind: "tested", asks: true }];
  let { marks } = ready;
  for (const repair of Object.keys(saved) as Repair[]) {
    const history = saved[repair];
    const steps = history.filter(({ type }) => asked.test(type));
    for (const [index, { id, activity: recorded }] of steps.entries()) {
      const [line, activity] = asks[change][index];
      const same = activity === recorded;
      marks = { ...marks, [repair]: { ...marks[repair], [line]: [same ? "read" : "died", id] } };
      const more = same && index < steps.length - 1;
      frames.push({
        ...ready,
        kind: more ? "replay" : same ? "passed" : "failed",
        repair,
        line,
        activity,
        compared: { id, same },
        // An id is a place, from 1: these are the Events after it.
        reading: more ? history.slice(id).find(({ type }) => got.test(type))!.id : null,
        quote: "known",
        marks,
        resolves: !more && repair === "repair-18",
      });
      // The first that is not the same ends the replay of that history.
      if (!same) break;
    }
  }
  return [...frames, { ...ready, kind: "done", quote: "known", marks }];
}
