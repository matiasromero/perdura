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
  return () => window.removeEventListener("storage", listener);
};

export function useName() {
  const kept = useSyncExternalStore(subscribe, read, () => undefined);
  // This browser may refuse to keep it, as it does when its storage is full:
  // then it lasts as long as the page.
  const [refused, setRefused] = useState<string>();

  function write(name: string) {
    try {
      localStorage.setItem(nameKey, JSON.stringify({ name }));
      setRefused(undefined);
    } catch {
      setRefused(name);
    }
    // Other tabs get this event from the browser. This page gets it from here.
    window.dispatchEvent(new StorageEvent("storage", { key: nameKey }));
  }

  return [refused ?? kept, write] as const;
}
