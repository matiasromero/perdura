import { useSyncExternalStore } from "react";

// How far the reader got in every run: its last step seen, by simulator and
// choice. The tab keeps it, so the page can be loaded again, or left for the
// explanation, and nothing is lost.
const key = "perdura.runs";

type Runs = Record<string, Record<string, number>>;

const none: Runs = {};
let runs: Runs | undefined;
const listeners = new Set<() => void>();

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

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Stryker disable next-line ArrowFunction: a leftover listener changes nothing on screen.
  return () => listeners.delete(listener);
}

// Read once the page is live: the server knows of none.
export const useRuns = () => useSyncExternalStore(subscribe, getSnapshot, () => none);

export function keep(simulator: string, choice: string, step: number) {
  const before = getSnapshot();
  runs = { ...before, [simulator]: { ...before[simulator], [choice]: step } };
  try {
    sessionStorage.setItem(key, JSON.stringify(runs));
  } catch {}
  for (const listener of listeners) listener();
}
