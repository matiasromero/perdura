import charges from "./histories/charges.json";
import lostAnswer from "./histories/lost-answer.json";
import lostRequest from "./histories/lost-request.json";
import withKey from "./histories/with-key.json";
import type { Frame, Mark, RecordedEvent } from "./scenario";

// Recorded on a real server, against a real payment system: see
// examples/idempotency/record.ts. In the order the simulator suggests trying them.
export const histories = {
  "lost-answer": lostAnswer as RecordedEvent[],
  "lost-request": lostRequest as RecordedEvent[],
  "with-key": withKey as RecordedEvent[],
};

// What the network loses while chargeCard waits for the payment system.
export type Loss = keyof typeof histories;

export type Charge = { id: string; amount: number; key?: string };

// What the payment system had registered when each recording ended.
export const registered: Record<Loss, Charge[]> = charges;

// Where the connection of the first attempt is cut: before the payment system
// reads the request, or after it charged.
export const cuts: Record<Loss, "before" | "after"> = {
  "lost-answer": "after",
  "lost-request": "before",
  "with-key": "after",
};

// In each version of chargeCard, the line that sends the request. The one with
// the key makes it first, and sends it.
export const requestLine = { plain: 1, keyed: 2 };
export const keyLines = [1, 4];

export type LossFrame = Frame & {
  kind: "ready" | "running" | "cut" | "retry" | "answered" | "done";
  where: "before" | "after";
  // The version of chargeCard that sends a key.
  keyed: boolean;
  // The line that sends the request, and what each attempt did on it.
  request: number;
  tries: Mark[];
  // What the Worker got back: an error, or the charge.
  got: string | null;
  // What the payment system has registered by now.
  charges: Charge[];
};

// Every frame of one charge. Pure: no clock, no randomness, no network.
export function simulate(loss: Loss): LossFrame[] {
  const history = histories[loss];
  const scheduled = history.find(({ type }) => type === "ActivityTaskScheduled")!;
  // The attempt that ended it, and how the one before it failed.
  const { attempt, failure } = history.find((event) => event.attempt)!;
  const completed = history.find((event) => event.result)!;
  const where = cuts[loss];
  const all = registered[loss];
  const keyed = loss === "with-key";
  const request = requestLine[keyed ? "keyed" : "plain"];
  const chargeCard = (attempt: number, state: "running" | "backoff") => ({
    activity: "chargeCard",
    attempt,
    state,
  });

  // Step 0: nothing has run, and the card has no charges.
  const ready: LossFrame = {
    kind: "ready",
    where,
    keyed,
    request,
    worker: "A",
    line: null,
    saved: 0,
    reading: null,
    pending: null,
    quote: null,
    tries: [],
    got: null,
    charges: [],
  };
  const first: LossFrame = {
    ...ready,
    kind: "running",
    line: request,
    saved: scheduled.id,
    pending: chargeCard(1, "running"),
    tries: ["now"],
  };
  // The Worker only sees an error. The service waits, and tries again.
  const cut: LossFrame = {
    ...first,
    kind: "cut",
    line: null,
    pending: chargeCard(attempt!, "backoff"),
    tries: ["died"],
    got: failure!,
    charges: all.slice(0, where === "after" ? 1 : 0),
    asks: true,
  };
  const retry: LossFrame = {
    ...cut,
    kind: "retry",
    line: request,
    pending: chargeCard(attempt!, "running"),
    tries: ["died", "now"],
    got: null,
    asks: false,
  };
  // The history has one completed chargeCard, whatever the card has.
  const answered: LossFrame = {
    ...retry,
    kind: "answered",
    line: null,
    saved: completed.id,
    pending: null,
    tries: ["died", "ran"],
    got: completed.result!,
    charges: all,
    answer: all.length === 1,
  };
  const done: LossFrame = { ...answered, kind: "done", saved: history.length, answer: undefined };
  return [ready, first, cut, retry, answered, done];
}
