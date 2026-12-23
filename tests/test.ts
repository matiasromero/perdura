import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page } from "@playwright/test";

export { expect };

// Stryker chooses the mutant with an environment variable, which only the
// server can read. Without this, mutants in browser code would never run.
const mutant = process.env.__STRYKER_ACTIVE_MUTANT__;

export const test = base.extend({
  // A change of the network drops a script or a style sheet too, and the test
  // then fails further on without naming it. Naming it in an error of the test
  // gets it the second try of playwright.config.ts. A test that passed stays so,
  // also one that was expected to fail.
  context: async ({ context }, provide, testInfo) => {
    const dropped: string[] = [];
    context.on("requestfailed", (request) => {
      if (request.failure()?.errorText === "net::ERR_NETWORK_CHANGED") dropped.push(request.url());
    });
    // In every tab, also those that a test opens.
    if (mutant) {
      await context.addInitScript((activeMutant) => {
        Object.assign(globalThis, { __stryker__: { activeMutant } });
      }, mutant);
    }
    await provide(context);
    if (dropped.length && testInfo.status !== "passed" && testInfo.status !== testInfo.expectedStatus)
      throw new Error(
        `net::ERR_NETWORK_CHANGED: the network of the machine changed while the test ran, and the browser gave up ${
          dropped.length > 1 ? `${dropped.length} requests, the first ` : ""
        }${dropped[0]}`,
      );
  },
  // Until its script runs, a simulator shows the first step of its first run, as
  // the server sends it, and a press is lost or falls there. On a busy machine it
  // still does for a while after the page has loaded. Once it listens for changes
  // of its position, it shows the one of the address, and it answers.
  page: async ({ page, javaScriptEnabled }, provide) => {
    if (javaScriptEnabled !== false) {
      await page.addInitScript(() => {
        const settle = () => Object.assign(window, { settled: true });
        const listen = window.addEventListener;
        window.addEventListener = (...all: Parameters<typeof listen>) => {
          if (all[0] === "simulator-position") settle();
          listen.apply(window, all);
        };
        // A test can keep a page without its scripts: what the server sent is all there is.
        listen("error", ({ target }) => target instanceof HTMLScriptElement && settle(), true);
      });
      const settled = () =>
        page.waitForFunction(
          () => "settled" in window || !document.querySelector("[data-scenario]"),
          undefined,
          { timeout: 5_000 },
        );
      const { goto, reload } = page;
      page.goto = async (...all) => {
        const response = await goto.apply(page, all);
        await settled();
        return response;
      };
      page.reload = async (...all) => {
        const response = await reload.apply(page, all);
        await settled();
        return response;
      };
    }
    await provide(page);
  },
});

// What was chosen in a page is chosen in the other language too, for as long as
// the tab is open: a test that goes through both starts each one with nothing.
export const forget = (page: Page) => page.evaluate(() => sessionStorage.clear());

// On a phone, each line of the code that does not fit goes on below, further
// in than its first letter, beside its marks and inside the panel: the rows of
// each line, the marks left of its code, its text drawn between where its code
// starts and the padding of the block, and the coloured line behind all its rows.
// A small phone has no room for the lines of a simulator that do nothing.
export const phoneCode = (page: Page | Locator) =>
  page.locator("pre code > span:not([data-quiet])").evaluateAll((lines) =>
    lines.map((line) => {
      const code = line.querySelector("span[style*='--indent']")!;
      const pre = line.closest("pre")!;
      const rows: { text: string; left: number }[] = [];
      let top = -Infinity;
      let letter = NaN;
      const drawn: DOMRect[] = [];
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
          // A space draws nothing, and one at the end of a row hangs past it.
          if (/\s/.test(text.textContent![index])) continue;
          if (Number.isNaN(letter)) letter = Math.round(rect.left);
          drawn.push(rect);
        }
      const box = line.getBoundingClientRect();
      const codeBox = code.getBoundingClientRect();
      const block = pre.getBoundingClientRect();
      const style = getComputedStyle(pre);
      const edge = block.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
      return {
        rows: rows.map(({ text }) => text),
        // At least one character, of 8.9 pixels, between two places rounded.
        further: rows.slice(1).every(({ left }) => left >= letter + 8),
        marks: [...line.querySelectorAll("svg")].every(
          (mark) => mark.getBoundingClientRect().right <= rows[0].left,
        ),
        inside:
          codeBox.right <= block.right &&
          pre.scrollWidth <= pre.clientWidth &&
          drawn.every(({ left, right }) => left >= codeBox.left - 0.5 && right <= edge + 0.5),
        behind: box.top <= codeBox.top && box.bottom >= codeBox.bottom,
      };
    }),
  );

// The colour of the pixels at some points of a drawing, read from a picture of
// it alone. The points are measured from its top left corner.
export const painted = async (figure: Locator, points: { x: number; y: number }[]) => {
  await figure.evaluate((figure) => figure.scrollIntoView());
  const { x, y, width, height } = (await figure.boundingBox())!;
  // Scrolled to the top, a drawing can start a fraction of a pixel above the
  // screen, and the picture starts at the screen's edge.
  const clip = { x: Math.max(0, Math.floor(x)), y: Math.max(0, Math.floor(y)) };
  const picture = await figure.page().screenshot({
    clip: { ...clip, width: Math.ceil(x + width) - clip.x, height: Math.ceil(y + height) - clip.y },
  });
  return figure.page().evaluate(
    async ([picture, points]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      return points.map(({ x, y }) => {
        const [r, g, b] = context.getImageData(x, y, 1, 1).data;
        return `rgb(${r}, ${g}, ${b})`;
      });
    },
    [
      picture.toString("base64"),
      points.map((point) => ({
        x: Math.floor(x + point.x) - clip.x,
        y: Math.floor(y + point.y) - clip.y,
      })),
    ] as const,
  );
};

// The href of every link a locator holds, in order.
export const hrefs = (locator: Locator) =>
  locator.getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("href")));

// Whether each nav, and each element hidden from a screen reader that holds
// words or numbers, inside what search reads is left out of it.
export const outOfSearch = (page: Page) =>
  page
    .locator("[data-pagefind-body] :is(nav, [aria-hidden=true])")
    .evaluateAll((all) =>
      all
        .filter((element) => /[\p{L}\p{N}]/u.test(element.textContent!))
        .map((element) => element.closest("[data-pagefind-ignore]") !== null),
    );

// The parts of a page laid out on a grid that are wider than their columns. A
// table that cannot shrink any more spills past the text without widening the
// page, so the page's own width does not show it.
const outsideColumns = (page: Page) =>
  page.getByRole("main").evaluate((main) => {
    const style = getComputedStyle(main);
    if (style.display !== "grid") return [];
    const tracks = style.gridTemplateColumns.split(" ").map(parseFloat);
    const gap = parseFloat(style.columnGap) || 0;
    const origin = main.getBoundingClientRect().left + parseFloat(style.paddingLeft);
    const edge = (line: number) =>
      origin + tracks.slice(0, line - 1).reduce((sum, track) => sum + track + gap, 0);
    // A box that is not there leaves what it holds in the columns.
    const parts = (parent: Element): Element[] =>
      [...parent.children].flatMap((part) =>
        getComputedStyle(part).display === "contents" ? parts(part) : [part],
      );
    return parts(main).flatMap((part) => {
      const box = part.getBoundingClientRect();
      if (!box.width) return [];
      const { gridColumnStart, gridColumnEnd } = getComputedStyle(part);
      const start = Number(gridColumnStart);
      // A part that spans to the last line, or only one column.
      const end = gridColumnEnd === "-1" ? tracks.length + 1 : Number(gridColumnEnd) || start + 1;
      const outside = box.left < edge(start) - 1 || box.right > edge(end) - gap + 1;
      return outside ? [`${part.tagName} ${Math.round(box.right - edge(end) + gap)}px`] : [];
    });
  });

// Each page loads once at the width of a phone, and is measured again after a
// resize to a desktop. Axe takes most of the time, and half of it goes to the
// blank page it opens to merge the results of cross-origin frames. The site has
// none, so legacy mode runs the same rules without that page. It goes away in
// @axe-core/playwright 5: then, drop it. A page that fills itself in after it
// loads, as search does, is measured once `ready` says it is done.
export async function fits(page: Page, path: string, ready?: (page: Page) => Promise<unknown>) {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(path);
  await ready?.(page);
  // With what waits closed in sight: a solution has code, words and buttons.
  await page.locator("main details").evaluateAll((all: HTMLDetailsElement[]) => {
    for (const reveal of all) reveal.open = true;
  });
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    // On a phone, the text uses the whole width.
    const title = await page.getByRole("heading", { level: 1 }).boundingBox();
    if (width === 320) expect(title?.width, path).toBe(280);
    // And nothing of a lesson, a table neither, is wider than its column.
    if (width === 320) expect(await outsideColumns(page), path).toEqual([]);
    const { violations } = await new AxeBuilder({ page }).setLegacyMode().analyze();
    expect(violations, `${path} at ${width}px`).toEqual([]);
  }
}
