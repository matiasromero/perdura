import { useSyncExternalStore } from "react";
import { parsePosition, type Position } from "./model";

// Stryker disable next-line StringLiteral: any name works.
const changed = "simulator-position";

function subscribe(onChange: () => void) {
  window.addEventListener(changed, onChange);
  // Stryker disable next-line ArrowFunction: a leftover listener changes nothing on screen.
  return () => window.removeEventListener(changed, onChange);
}

export function usePosition(initialStep: number) {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    // Stryker disable next-line all: no position on the server, and any invalid one is the same.
    () => "",
  );
  const go = ({ crash, step }: Position) => {
    // Stryker disable next-line StringLiteral: browsers ignore the title.
    window.history.replaceState(null, "", `?crash=${crash}&step=${step}`);
    window.dispatchEvent(new Event(changed));
  };
  return [parsePosition(search, initialStep), go] as const;
}
