import { useState, useSyncExternalStore } from "react";
import { parsePosition, type Frame, type Position, type Scenario } from "./scenario";

// Stryker disable next-line StringLiteral: any name works.
const changed = "simulator-position";

function subscribe(onChange: () => void) {
  const { navigation } = window as { navigation?: EventTarget };
  const until = new AbortController();
  window.addEventListener(changed, onChange, until);
  // A link to this same page takes the step out of the address.
  // Stryker disable next-line OptionalChaining: every browser that runs the tests has it.
  navigation?.addEventListener("currententrychange", onChange, until);
  // Stryker disable next-line ArrowFunction: a leftover listener changes nothing on screen.
  return () => until.abort();
}

export function usePosition<Choice extends string, F extends Frame>(scenario: Scenario<Choice, F>) {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    // Stryker disable next-line all: no position on the server, and any invalid one is the same.
    () => "",
  );
  // Without a name in the URL, the step stays here and the address never changes.
  const [kept, keep] = useState<Position<Choice>>();
  const go = (position: Position<Choice>) => {
    if (!scenario.param) return keep(position);
    // Stryker disable next-line StringLiteral: browsers ignore the title.
    window.history.replaceState(null, "", `?${scenario.param}=${position.choice}&step=${position.step}`);
    window.dispatchEvent(new Event(changed));
  };
  return [kept ?? parsePosition(scenario, search), go] as const;
}
