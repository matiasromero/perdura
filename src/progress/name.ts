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

export function useName() {
  const kept = useSyncExternalStore(subscribe, read, () => undefined);
  // This browser may refuse to keep it, as it does when its storage is full:
  // then it lasts as long as the page.
  const [refused, setRefused] = useState<{ name?: string }>({});

  function write(name: string) {
    try {
      localStorage.setItem(nameKey, JSON.stringify({ name }));
      // A new object each time, so that what was kept is read again.
      setRefused({});
    } catch {
      setRefused({ name });
    }
  }

  return [refused.name ?? kept, write, refused.name !== undefined] as const;
}
