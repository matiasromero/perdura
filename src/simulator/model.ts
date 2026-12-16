import none from "./histories/none.json";
import quote from "./histories/quote.json";
import reminder from "./histories/reminder.json";
import wait from "./histories/wait.json";

// Recorded on a real server: see examples/typescript/src/record.
export const histories = { none, quote, wait, reminder };

export type Crash = keyof typeof histories;
export type Stage = Exclude<Crash, "none">;

// The three steps of repairWorkflow. "opened" is the last Event saved when the
// step starts, and "result" the Event that holds its outcome.
const stages = [
  { id: "quote", activity: "createQuote", opened: 5, result: 7 },
  { id: "wait", activity: null, opened: 11, result: 12 },
  { id: "reminder", activity: "remindCustomer", opened: 16, result: 18 },
] as const;

export type Activity = NonNullable<(typeof stages)[number]["activity"]>;

export type Frame = {
  kind: "ready" | "running" | "down" | "idle" | "retry" | "replay" | "done";
  stage: Crash;
  worker: "A" | "B" | null;
  // Line of the workflow body the Worker is on, from 1.
  line: number | null;
  // How many Events the service has saved.
  saved: number;
  // Event that replay is reading.
  reading: number | null;
  pending: { activity: Activity; attempt: number; state: "running" | "lost" | "waiting" } | null;
  // Activity that starts in this frame.
  runs: Activity | null;
};

// Every frame of one execution. Pure: no clock, no randomness, no network.
export function simulate(crash: Crash): Frame[] {
  const at = stages.findIndex((stage) => stage.id === crash);

  const running = (index: number, worker: "A" | "B"): Frame => {
    const { id, activity, opened } = stages[index];
    return {
      kind: "running",
      stage: id,
      worker,
      line: index + 1,
      saved: opened,
      reading: null,
      pending: activity && { activity, attempt: 1, state: "running" },
      runs: activity,
    };
  };
  // Step 0: nothing has run and nothing is saved.
  const ready: Frame = {
    kind: "ready",
    stage: "none",
    worker: "A",
    line: null,
    saved: 0,
    reading: null,
    pending: null,
    runs: null,
  };
  const done: Frame = {
    kind: "done",
    stage: crash,
    // Stryker disable next-line StringLiteral: this step does not show the name.
    worker: "B",
    line: null,
    saved: histories[crash].length,
    reading: null,
    pending: null,
    runs: null,
  };

  if (at < 0) return [ready, running(0, "A"), running(1, "A"), running(2, "A"), done];

  const { activity, opened, result } = stages[at];
  const down: Frame = {
    kind: "down",
    stage: crash,
    worker: null,
    line: null,
    saved: opened,
    reading: null,
    pending: activity && { activity, attempt: 1, state: "lost" },
    runs: null,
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
          runs: activity,
        },
      ]
    : [];
  const replay = stages.slice(0, at + 1).map(
    (stage, index): Frame => ({
      kind: "replay",
      stage: stage.id,
      worker: "B",
      line: index + 1,
      saved: result + 2,
      reading: stage.result,
      pending: null,
      runs: null,
    }),
  );

  return [
    ready,
    ...stages.slice(0, at + 1).map((_, index) => running(index, "A")),
    down,
    idle,
    ...retry,
    ...replay,
    ...stages.slice(at + 1).map((_, index) => running(at + 1 + index, "B")),
    done,
  ];
}

// Times each Activity has run up to a step.
export function countRuns(frames: Frame[], step: number, activity: Activity) {
  return frames.slice(0, step + 1).filter((frame) => frame.runs === activity).length;
}

export type Position = { crash: Crash; step: number };

// The position lives in the URL, so it can be shared and survives a language change.
export function parsePosition(search: string): Position {
  const params = new URLSearchParams(search);
  const crash = String(params.get("crash"));
  const step = Number(params.get("step"));
  const valid = Object.hasOwn(histories, crash) && step in simulate(crash as Crash);
  return valid ? { crash: crash as Crash, step } : { crash: "none", step: 0 };
}
