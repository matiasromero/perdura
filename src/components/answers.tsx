"use client";

import { useLayoutEffect } from "react";

const key = "perdura.answers";

// By page and by question, the options that were opened, the chosen one last.
// All of it in the words of the page: a question that changed starts again.
// Anything else in its place, or no storage at all, is as if nothing was saved.
const read = () => {
  try {
    return { ...JSON.parse(sessionStorage.getItem(key)!) };
  } catch {
    return {};
  }
};

const openedIn = (page: string, group: HTMLElement): string[] => {
  const opened = read()[page]?.[group.dataset.ask!];
  return Array.isArray(opened) ? opened : [];
};

function keep(page: string, group: HTMLElement, input: HTMLInputElement) {
  input.dataset.seen = "";
  const all = read();
  const before = openedIn(page, group).filter((value) => value !== input.value);
  const answers = { ...all[page], [group.dataset.ask!]: [...before, input.value] };
  try {
    sessionStorage.setItem(key, JSON.stringify({ ...all, [page]: answers }));
  } catch {
    // The answer still shows. It is only lost on the way to another page.
  }
}

// What was chosen in the questions and the groups of options of a page, for as
// long as the tab is open: going to another stage, or loading the page again,
// does not lose it. They work without this.
export function Answers({ page }: { page: string }) {
  // After hydration, so that the page is the server's, and before it is painted.
  useLayoutEffect(() => {
    for (const group of document.querySelectorAll<HTMLElement>("fieldset[data-ask]")) {
      const opened = openedIn(page, group);
      const inputs = [...group.querySelectorAll("input")];
      for (const input of inputs)
        if (input.defaultChecked || opened.includes(input.value)) input.dataset.seen = "";
      // Chosen while the page was loading: it is newer than what was saved.
      const early = inputs.find((input) => input.checked && !input.defaultChecked);
      const last = inputs.find(({ value }) => value === opened.at(-1));
      if (early) keep(page, group, early);
      else if (last) {
        // It is not news: nothing is announced until the page has settled.
        const region = group.querySelector("[aria-live]")!;
        region.ariaLive = "off";
        last.checked = true;
        setTimeout(() => (region.ariaLive = "polite"), 1000);
      }
      // It goes away with the group, when the page does.
      group.addEventListener("change", ({ target }) => keep(page, group, target as HTMLInputElement));
    }
  }, [page]);
  return null;
}
