import type { ReactNode } from "react";

export type Mark = "now" | "ran" | "read" | "died";

export type RecordedEvent = {
  id: number;
  type: string;
  activity?: string;
  // What an Activity returned.
  result?: string | number;
  // The attempt an ActivityTaskStarted is about and, when it is not the
  // first, how the one before it ended.
  attempt?: number;
  failure?: string;
  // A later attempt whose recording does not have how the one before it ended.
  retried?: true;
};

// What the simulator shows at each step, whatever the scenario.
export type Frame = {
  kind: string;
  worker: "A" | "B" | "C" | null;
  // Line of the workflow body the Worker is on, from 1.
  line: number | null;
  // The code waits on that line: until the time comes, nobody runs it.
  waits?: boolean;
  // How many Events the service has saved.
  saved: number;
  // Event that replay is reading.
  reading: number | null;
  // Event that replay compares with what the code asks for.
  compared?: { id: number; same: boolean };
  pending: {
    activity: string;
    attempt: number;
    state: "running" | "lost" | "waiting" | "failing" | "backoff";
  } | null;
  // The variable of the workflow: in the Worker's memory, gone with it, or not there yet.
  quote: "known" | "lost" | null;
  // Here the reader predicts, and here they learn whether it was so: one step
  // of each kind in every run.
  asks?: boolean;
  resolves?: boolean;
};

// A press. Its hint says what its label cannot, if anything.
export type Action = { label: string; hint?: string };

// What the page says of a step: the press in the past, up to three places it
// changed, each before a colon, and why. Eight words, thirteen and sixteen.
export type Told = { did: string; changed: string[]; why?: string };

// What the reader is asked, and what each answer is told.
export type Answer = { say: string; verdict: string };
export type Prediction = { ask: string; answers: Answer[] };

// What the reader can choose, and how each choice goes.
export type Scenario<Choice extends string, F extends Frame> = {
  // Its name in the URL. The home page's simulator has none: its step is the
  // reader's alone, and the page around it never moves.
  param?: string;
  // In the order the simulator suggests trying them.
  histories: Record<Choice, RecordedEvent[]>;
  // When a run goes through more than one: the one each step is on, by its file.
  history?: (frame: F) => { file: string; events: RecordedEvent[] };
  simulate: (choice: Choice) => F[];
  // The kind of step where what was chosen happens, how it is drawn when it is
  // not a cross, and the lines of the code where it will, from 0.
  turn: F["kind"];
  sign?: ReactNode;
  preview?: Record<Choice, number[]>;
  // The lines that do nothing in that run, from 0: a phone leaves them out.
  quiet: (choice: Choice) => number[];
  // The only way forward from each step but the last.
  actionFor: (frames: F[], step: number) => Action;
  code: (frame: F) => ReactNode[];
  // The file the code comes from.
  file: string;
  // Above the two columns next to the code, and what they say about each line.
  heads: [string, string];
  gutter: (frames: F[], step: number, line: number) => Note[];
  // The line the saved value comes from, when it is not the first one in the body.
  source?: (frame: F) => number;
  // Explains something else about the code, after the marks.
  legend?: ReactNode;
  // The name of the variable of the workflow, when it is not quote.
  variable?: string;
  // What the Worker knows, when it is not the variable of the workflow. With
  // the frame before it, to mark what is new.
  memory?: (frame: F, before?: F) => ReactNode;
  // Outside of Temporal, what the code changed. It moves only when a press led
  // here.
  world?: (frame: F, before: F | undefined, moving: boolean) => ReactNode;
};

export type Note = { key: string; mark?: Mark; label?: string; text?: string } | null;

export type Position<Choice extends string> = { choice: Choice; step: number };

// The position lives in the URL, so it can be shared and survives a language change.
export function parsePosition<Choice extends string, F extends Frame>(
  { param, histories, simulate }: Pick<Scenario<Choice, F>, "param" | "histories" | "simulate">,
  search: string,
): Position<Choice> {
  const params = new URLSearchParams(search);
  const choice = String(params.get(param ?? "")) as Choice;
  const step = Number(params.get("step"));
  const valid = Object.hasOwn(histories, choice) && step in simulate(choice);
  return valid ? { choice, step } : { choice: Object.keys(histories)[0] as Choice, step: 0 };
}
