import quote from "./histories/quote.json";
import reminder from "./histories/reminder.json";
import wait from "./histories/wait.json";
import type { Frame, Mark } from "./scenario";

// Recorded on a real server: see examples/typescript/src/record.
// In the order the simulator suggests trying them.
export const histories = { wait, quote, reminder };

// The step of repairWorkflow during which the Worker dies.
export type Crash = keyof typeof histories;

// The three steps of repairWorkflow. "opened" is the last Event saved when the
// step starts, and "result" the Event that holds its outcome.
const stages = [
  { id: "quote", activity: "createQuote", opened: 5, result: 7 },
  { id: "wait", activity: null, opened: 11, result: 12 },
  { id: "reminder", activity: "remindCustomer", opened: 16, result: 18 },
] as const;

export type CrashFrame = Frame & {
  worker: "A" | "B" | null;
  kind: "ready" | "running" | "down" | "idle" | "retry" | "saved" | "replay" | "done";
  // Step of repairWorkflow this frame is about.
  stage: Crash;
};

// Every frame of one execution. Pure: no clock, no randomness, no network.
export function simulate(crash: Crash): CrashFrame[] {
  const at = stages.findIndex((stage) => stage.id === crash);
  const { activity, opened, result } = stages[at];

  // Step 0: nothing has run and nothing is saved.
  const ready: CrashFrame = {
    kind: "ready",
    stage: crash,
    worker: "A",
    line: null,
    saved: 0,
    reading: null,
    pending: null,
    quote: null,
  };
  const run = (worker: "A" | "B") => (stage: (typeof stages)[number]): CrashFrame => ({
    ...ready,
    kind: "running",
    stage: stage.id,
    worker,
    line: stages.indexOf(stage) + 1,
    waits: !stage.activity,
    saved: stage.opened,
    pending: stage.activity && { activity: stage.activity, attempt: 1, state: "running" },
    quote: stage.id === "quote" ? null : "known",
  });
  const down: CrashFrame = {
    ...ready,
    kind: "down",
    worker: null,
    saved: opened,
    pending: activity && { activity, attempt: 1, state: "lost" },
    quote: crash === "quote" ? null : "lost",
    asks: true,
  };
  // The service acts on its own: the Timer fires, or the Activity times out.
  const idle: CrashFrame = activity
    ? { ...down, kind: "idle", asks: false, pending: { activity, attempt: 2, state: "waiting" } }
    : { ...down, kind: "idle", asks: false, saved: result + 1 };
  const retry: CrashFrame[] = activity
    ? [
        {
          ...down,
          kind: "retry",
          asks: false,
          resolves: true,
          worker: "B",
          pending: { activity, attempt: 2, state: "running" },
          quote: null,
        },
        // The moment that matters: from here on, the result cannot be lost.
        { ...ready, kind: "saved", worker: "B", saved: result },
      ]
    : [];
  const replay = stages.slice(0, at + 1).map(
    (stage, index): CrashFrame => ({
      ...ready,
      kind: "replay",
      stage: stage.id,
      worker: "B",
      line: index + 1,
      saved: result + 2,
      reading: stage.result,
      quote: "known",
      // Nothing to retry: reading the history is the first thing Worker B does.
      resolves: !activity && index === 0,
    }),
  );

  return [
    ready,
    ...stages.slice(0, at + 1).map(run("A")),
    down,
    idle,
    ...retry,
    ...replay,
    ...stages.slice(at + 1).map(run("B")),
    { ...ready, kind: "done", worker: "B", saved: histories[crash].length, quote: "known" },
  ];
}

// What each Worker did on each line. "read" took the result from the history.
export type Marks = Record<"A" | "B", Partial<Record<number, Mark>>>;

export function marksAt(frames: CrashFrame[], step: number): Marks {
  const marks: Marks = { A: {}, B: {} };
  frames.slice(0, step + 1).forEach(({ kind, stage, worker }, index) => {
    const line = stages.findIndex(({ id }) => id === stage) + 1;
    if (kind === "running" || kind === "retry") {
      const after = frames[index + 1].kind === "down" ? "died" : "ran";
      marks[worker!][line] = index === step ? "now" : after;
    }
    // The line of an Activity this Worker retried keeps its mark: it did run here.
    if (kind === "replay") marks[worker!][line] ??= "read";
  });
  return marks;
}
