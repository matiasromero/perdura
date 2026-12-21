import { useEffect, useSyncExternalStore } from "react";
import { getServerSnapshot, getSnapshot, subscribe, sync } from "./store";

// The progress of this browser, or null while the page is drawn from the
// server's HTML: it is known only in the browser. Asks the server for the
// account's when there is one; `always`, even when this browser never signed in.
export function useProgress(always?: boolean) {
  useEffect(
    () => void sync(always),
    // Stryker disable next-line ArrayDeclaration: each caller passes the same value every time, so the effect runs once either way.
    [always],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
