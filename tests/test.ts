import { test as base, type Page } from "@playwright/test";

export { expect } from "@playwright/test";

// Stryker chooses the mutant with an environment variable, which only the
// server can read. Without this, mutants in browser code would never run.
const mutant = process.env.__STRYKER_ACTIVE_MUTANT__;

export const test = base.extend({
  page: async ({ page }, provide) => {
    if (mutant) {
      await page.addInitScript((activeMutant) => {
        Object.assign(globalThis, { __stryker__: { activeMutant } });
      }, mutant);
    }
    await provide(page);
  },
});

// On a phone, each line of the code that does not fit goes on below, further
// in than it starts, beside its marks and inside the panel: the rows of each
// line, the marks left of its code, and the coloured line behind all its rows.
export const phoneCode = (page: Page) =>
  page.locator("pre code > span").evaluateAll((lines) =>
    lines.map((line) => {
      const code = line.querySelector("span[style*='--indent']")!;
      const pre = line.closest("pre")!;
      const rows: { text: string; left: number }[] = [];
      let top = -Infinity;
      const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      for (let text = walker.nextNode(); text; text = walker.nextNode())
        for (let index = 0; index < text.textContent!.length; index++) {
          const range = document.createRange();
          range.setStart(text, index);
          range.setEnd(text, index + 1);
          const rect = range.getClientRects()[0];
          // A space that collapses where a row ends has no box: it is still
          // text of that row. Any other character must be drawn.
          if (!rect && text.textContent![index] !== " ") continue;
          if (rect && rect.top - top > 4) rows.push({ text: "", left: Math.round(rect.left) });
          top = rect?.top ?? top;
          rows[rows.length - 1].text += text.textContent![index];
        }
      const box = line.getBoundingClientRect();
      const codeBox = code.getBoundingClientRect();
      return {
        rows: rows.map(({ text }) => text),
        further: rows.slice(1).every(({ left }) => left > rows[0].left + 8),
        marks: [...line.querySelectorAll("svg")].every(
          (mark) => mark.getBoundingClientRect().right <= rows[0].left,
        ),
        inside: codeBox.right <= pre.getBoundingClientRect().right && pre.scrollWidth <= pre.clientWidth,
        behind: box.top <= codeBox.top && box.bottom >= codeBox.bottom,
      };
    }),
  );
