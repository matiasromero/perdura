import { useState, useSyncExternalStore } from "react";
import { nameKey } from "./store";

// The name the reader wrote for the diploma. It stays in this browser: it is
// never sent, nor put in an address or in the title of a page.

// How long it can be: the sheet has room for two lines of it.
export const longest = 60;

// None yet, or something else in its place, is undefined. An empty one is a
// name the reader took out.
function read(): string | undefined {
  try {
    const { name } = JSON.parse(localStorage.getItem(nameKey)!);
    if (typeof name === "string") return name;
  } catch {}
}

const subscribe = (listener: () => void) => {
  window.addEventListener("storage", listener);
  // Stryker disable next-line ArrowFunction,StringLiteral: a leftover listener changes nothing on screen.
  return () => window.removeEventListener("storage", listener);
};

// `owner` is whose progress is beside it, as in store.ts.
export function useName(owner?: string | null) {
  const kept = useSyncExternalStore(subscribe, read, () => undefined);
  // This browser may refuse to keep it, as it does when its storage is full:
  // then it lasts as long as the page, or until someone signs in or out.
  const [refused, setRefused] = useState<{ name?: string; owner?: string | null }>({});
  const lost = refused.owner === owner ? refused.name : undefined;

  function write(name: string) {
    try {
      localStorage.setItem(nameKey, JSON.stringify({ name }));
      // A new object each time, so that what was kept is read again.
      setRefused({});
    } catch {
      setRefused({ name, owner });
    }
  }

  return [lost ?? kept, write, lost !== undefined] as const;
}
