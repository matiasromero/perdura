import { test as base, type Locator, type Page } from "@playwright/test";

export { expect } from "@playwright/test";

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
    await provide(context);
    if (dropped.length && testInfo.status !== "passed" && testInfo.status !== testInfo.expectedStatus)
      throw new Error(
        `net::ERR_NETWORK_CHANGED: the network of the machine changed while the test ran, and the browser gave up ${
          dropped.length > 1 ? `${dropped.length} requests, the first ` : ""
        }${dropped[0]}`,
      );
  },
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
// in than its first letter, beside its marks and inside the panel: the rows of
// each line, the marks left of its code, its text drawn between where its code
// starts and the padding of the block, and the coloured line behind all its rows.
export const phoneCode = (page: Page) =>
  page.locator("pre code > span").evaluateAll((lines) =>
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
        further: rows.slice(1).every(({ left }) => left > letter + 8),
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
