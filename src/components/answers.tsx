"use client";

import { useLayoutEffect, useRef } from "react";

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

// What was chosen in a page that is loaded again, put back by the page itself
// before it is drawn: any later, each answer would push down the text that is
// being read. It holds none of the page's words, so none can end the script.
const restore = (page: string) => `try{
const saved=JSON.parse(sessionStorage.getItem("${key}"))["${page}"];
for(const group of document.querySelectorAll("fieldset[data-ask]")){
const last=saved[group.dataset.ask]?.at(-1);
for(const input of group.querySelectorAll("input"))if(input.value===last)input.checked=true;
}}catch{}`;

const arrows: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

// What was chosen in the questions and the groups of options of a page, for as
// long as the tab is open: going to another stage, or loading the page again,
// does not lose it. They work without this.
export function Answers({ page }: { page: string }) {
  const script = useRef<HTMLScriptElement>(null);
  // After hydration, so that the page is the server's, and before it is painted.
  useLayoutEffect(() => {
    // The script ran, unless a link of the site opened the page.
    const restored = !script.current!.type;
    for (const group of document.querySelectorAll<HTMLElement>("fieldset[data-ask]")) {
      const opened = openedIn(page, group);
      const inputs = [...group.querySelectorAll("input")];
      for (const input of inputs)
        if (input.defaultChecked || opened.includes(input.value)) input.dataset.seen = "";
      const last = inputs.find(({ value }) => value === opened.at(-1));
      // Chosen while the page was loading: it is newer than what was saved. So
      // is the case that starts chosen, once the page had put back another.
      const early = inputs.find(
        (input) => input.checked && (!input.defaultChecked || (restored && last)),
      );
      if (early) keep(page, group, early);
      else if (last) {
        // It is not news: nothing is announced until the page has settled.
        const region = group.querySelector("[aria-live]")!;
        region.ariaLive = "off";
        last.checked = true;
        setTimeout(() => (region.ariaLive = "polite"), 1000);
      }
      // These go away with the group, when the page does.
      group.addEventListener("change", ({ target }) => keep(page, group, target as HTMLInputElement));
      inputs.forEach((input, index) => {
        // To choose a case is to look at it, but to choose an option is to
        // answer: there the arrows only move, and Space or Enter choose.
        if (!input.dataset.right) return;
        input.addEventListener("keydown", (event) => {
          // With one of these, an arrow is the browser's: Alt and left go back.
          if (event.ctrlKey || event.altKey || event.metaKey) return;
          if (event.key === "Enter") input.click();
          const by = arrows[event.key];
          if (!by) return;
          event.preventDefault();
          inputs.at((index + by) % inputs.length)!.focus();
        });
      });
    }
  }, [page]);
  return (
    <script
      ref={script}
      // React never runs a script that it makes in the browser, and in
      // development it complains of one, unless it is plain text.
      type={typeof window === "undefined" ? undefined : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: restore(page) }}
    />
  );
}
