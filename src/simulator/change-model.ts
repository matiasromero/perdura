import longerWait from "./histories/longer-wait.json";
import newStep from "./histories/new-step.json";
import reorder from "./histories/reorder.json";
import type { Frame, Mark, RecordedEvent } from "./scenario";

// Recorded on a real server: see examples/replay-and-determinism/record.ts.
// In the order the simulator suggests trying them.
export const histories = {
  reorder: reorder as RecordedEvent[],
  "longer-wait": longerWait as RecordedEvent[],
  "new-step": newStep as RecordedEvent[],
};

// What changes in repairWorkflow while a repair is open.
export type Change = keyof typeof histories;

// The lines of the new code that are not where they were.
export const changedLines: Record<Change, number[]> = {
  reorder: [2, 3],
  "longer-wait": [2],
  "new-step": [4],
};

export type ChangeFrame = Frame & {
  kind: "ready" | "deployed" | "replay" | "mismatch" | "failed" | "running" | "done";
  // The code the Worker has.
  code: "current" | Change;
  // What happened on each line, and the Event it left or was compared with.
  marks: Partial<Record<number, [Mark, number]>>;
};

// The Events that opened and closed the two steps already done.
const quote = { opened: 5, closed: 7 };
const wait = { opened: 11, closed: 12 };

// Every frame of one change. Pure: no clock, no randomness, no network.
export function simulate(change: Change): ChangeFrame[] {
  const history = histories[change];
  // The repair was already open: Worker A is in the middle of the wait.
  const ready: ChangeFrame = {
    kind: "ready",
    worker: "A",
    code: "current",
    line: 2,
    waits: true,
    saved: wait.opened,
    reading: null,
    pending: null,
    quote: "known",
    marks: { 1: ["ran", quote.opened], 2: ["now", wait.opened] },
  };
  // Nothing happens yet: nobody has asked this Worker for the repair.
  const deployed: ChangeFrame = {
    ...ready,
    kind: "deployed",
    worker: "B",
    code: change,
    line: null,
    waits: false,
    quote: null,
    marks: {},
    asks: true,
  };
  // Runs from the first line, next to the history.
  const reread = (worker: "B" | "C", code: ChangeFrame["code"], saved: number): ChangeFrame[] => {
    const first: ChangeFrame = {
      ...ready,
      kind: "replay",
      worker,
      code,
      line: 1,
      waits: false,
      saved,
      compared: { id: quote.opened, same: true },
      reading: quote.closed,
      marks: { 1: ["read", quote.opened] },
    };
    return [
      first,
      {
        ...first,
        line: 2,
        compared: { id: wait.opened, same: true },
        reading: wait.closed,
        marks: { ...first.marks, 2: ["read", wait.opened] },
        resolves: worker === "B",
      },
    ];
  };
  // Past the history, each step is new.
  const finish = (before: ChangeFrame): ChangeFrame[] => {
    const steps = history.filter(
      ({ id, type }) => id > before.saved && type === "ActivityTaskScheduled",
    );
    const marksUntil = (index: number, last: Mark) =>
      steps.slice(0, index + 1).reduce<ChangeFrame["marks"]>(
        (marks, { id }, at) => ({ ...marks, [at + 3]: [at === index ? last : "ran", id] }),
        before.marks,
      );
    const ending = { compared: undefined, reading: null, resolves: false };
    return [
      ...steps.map(
        ({ id, activity }, index): ChangeFrame => ({
          ...before,
          ...ending,
          kind: "running",
          line: index + 3,
          saved: id,
          pending: { activity: activity!, attempt: 1, state: "running" },
          marks: marksUntil(index, "now"),
        }),
      ),
      {
        ...before,
        ...ending,
        kind: "done",
        line: null,
        saved: history.length,
        marks: marksUntil(steps.length - 1, "ran"),
      },
    ];
  };

  const read = reread("B", change, 14);
  if (change !== "reorder") return [ready, deployed, ...read, ...finish(read[1])];

  // The code asks for one thing and the history has another.
  const mismatch: ChangeFrame = {
    ...read[0],
    kind: "mismatch",
    line: 2,
    reading: null,
    compared: { id: wait.opened, same: false },
    marks: { ...read[0].marks, 2: ["died", wait.opened] },
  };
  const failed: ChangeFrame = {
    ...mismatch,
    kind: "failed",
    line: null,
    saved: 15,
    compared: undefined,
    quote: "lost",
    // The service keeps it and tries again.
    pending: { activity: "Workflow Task", attempt: 2, state: "failing" },
    // Only now is it seen to stay open.
    resolves: true,
  };
  const back = reread("C", "current", 17);
  return [ready, deployed, read[0], mismatch, failed, ...back, ...finish(back[1])];
}
