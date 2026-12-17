import { useSyncExternalStore } from "react";
import { parsePosition, type Frame, type Position, type Scenario } from "./scenario";

// Stryker disable next-line StringLiteral: any name works.
const changed = "simulator-position";

function subscribe(onChange: () => void) {
  window.addEventListener(changed, onChange);
  // Stryker disable next-line ArrowFunction: a leftover listener changes nothing on screen.
  return () => window.removeEventListener(changed, onChange);
}

export function usePosition<Choice extends string, F extends Frame>(scenario: Scenario<Choice, F>) {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    // Stryker disable next-line all: no position on the server, and any invalid one is the same.
    () => "",
  );
  const go = ({ choice, step }: Position<Choice>) => {
    // Stryker disable next-line StringLiteral: browsers ignore the title.
    window.history.replaceState(null, "", `?${scenario.param}=${choice}&step=${step}`);
    window.dispatchEvent(new Event(changed));
  };
  return [parsePosition(scenario, search), go] as const;
}
