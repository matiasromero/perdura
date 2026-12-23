import { useSyncExternalStore } from "react";

// How far the reader got in every run: its last step seen, by simulator and
// choice. And, by the simulator's name with a question mark, the place of the
// answer to its question. The tab keeps them, so the page can be loaded again, in
// either language, or left for the explanation, and nothing is lost.
const key = "perdura.runs";

type Runs = Record<string, Record<string, number>>;

const none: Runs = {};
let runs: Runs | undefined;

function getSnapshot() {
  if (!runs) {
    let saved = none;
    // Storage may be off, or hold something else.
    try {
      saved = { ...JSON.parse(sessionStorage.getItem(key)!) };
    } catch {}
    runs = saved;
  }
  return runs;
}

// Stryker disable next-line ArrowFunction: it never calls back, so there is nothing to undo.
export const unchanging = () => () => {};

// Read once the page is live: the server knows of none. Nobody is told of a
// change, because the step that is kept is already on the screen.
export const useRuns = () => useSyncExternalStore(unchanging, getSnapshot, () => none);

export function keep(simulator: string, choice: string, place: number) {
  const before = getSnapshot();
  runs = { ...before, [simulator]: { ...before[simulator], [choice]: place } };
  try {
    sessionStorage.setItem(key, JSON.stringify(runs));
  } catch {}
}
