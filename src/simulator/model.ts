import quote from "./histories/quote.json";
import reminder from "./histories/reminder.json";
import wait from "./histories/wait.json";

// Recorded on a real server: see examples/typescript/src/record.
// In the order the simulator suggests trying them.
export const histories = { wait, quote, reminder };

// The step of repairWorkflow during which the Worker dies.
export type Crash = keyof typeof histories;
export const crashes = Object.keys(histories) as Crash[];

// The three steps of repairWorkflow. "opened" is the last Event saved when the
// step starts, and "result" the Event that holds its outcome.
const stages = [
  { id: "quote", activity: "createQuote", opened: 5, result: 7 },
  { id: "wait", activity: null, opened: 11, result: 12 },
  { id: "reminder", activity: "remindCustomer", opened: 16, result: 18 },
] as const;

export type Activity = NonNullable<(typeof stages)[number]["activity"]>;

export type Frame = {
  kind: "ready" | "running" | "down" | "idle" | "retry" | "saved" | "replay" | "done";
  // Step of repairWorkflow this frame is about.
  stage: Crash;
  worker: "A" | "B" | null;
  // Line of the workflow body the Worker is on, from 1.
  line: number | null;
  // How many Events the service has saved.
  saved: number;
  // Event that replay is reading.
  reading: number | null;
  pending: { activity: Activity; attempt: number; state: "running" | "lost" | "waiting" } | null;
  // The variable of the workflow: in the Worker's memory, gone with it, or not there yet.
  quote: "known" | "lost" | null;
};

// Every frame of one execution. Pure: no clock, no randomness, no network.
export function simulate(crash: Crash): Frame[] {
  const at = stages.findIndex((stage) => stage.id === crash);
  const { activity, opened, result } = stages[at];

  // Step 0: nothing has run and nothing is saved.
  const ready: Frame = {
    kind: "ready",
    stage: crash,
    worker: "A",
    line: null,
    saved: 0,
    reading: null,
    pending: null,
    quote: null,
  };
  const run = (worker: "A" | "B") => (stage: (typeof stages)[number]): Frame => ({
    ...ready,
    kind: "running",
    stage: stage.id,
    worker,
    line: stages.indexOf(stage) + 1,
    saved: stage.opened,
    pending: stage.activity && { activity: stage.activity, attempt: 1, state: "running" },
    quote: stage.id === "quote" ? null : "known",
  });
  const down: Frame = {
    ...ready,
    kind: "down",
    worker: null,
    saved: opened,
    pending: activity && { activity, attempt: 1, state: "lost" },
    quote: crash === "quote" ? null : "lost",
  };
  // The service acts on its own: the Timer fires, or the Activity times out.
  const idle: Frame = activity
    ? { ...down, kind: "idle", pending: { activity, attempt: 2, state: "waiting" } }
    : { ...down, kind: "idle", saved: result + 1 };
  const retry: Frame[] = activity
    ? [
        {
          ...down,
          kind: "retry",
          worker: "B",
          pending: { activity, attempt: 2, state: "running" },
          quote: null,
        },
        // The moment that matters: from here on, the result cannot be lost.
        { ...ready, kind: "saved", worker: "B", saved: result },
      ]
    : [];
  const replay = stages.slice(0, at + 1).map(
    (stage, index): Frame => ({
      ...ready,
      kind: "replay",
      stage: stage.id,
      worker: "B",
      line: index + 1,
      saved: result + 2,
      reading: stage.result,
      quote: "known",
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
export type Mark = "now" | "ran" | "read" | "died";
export type Marks = Record<"A" | "B", Partial<Record<number, Mark>>>;

export function marksAt(frames: Frame[], step: number): Marks {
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

export type Position = { crash: Crash; step: number };

// The position lives in the URL, so it can be shared and survives a language change.
export function parsePosition(search: string): Position {
  const params = new URLSearchParams(search);
  const crash = String(params.get("crash"));
  const step = Number(params.get("step"));
  const valid = Object.hasOwn(histories, crash) && step in simulate(crash as Crash);
  return valid ? { crash: crash as Crash, step } : { crash: crashes[0], step: 0 };
}
