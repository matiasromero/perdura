import { readFileSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import { levels } from "../src/content/lessons";
import { sampled } from "./sample";
import { expect, test } from "./test";

const stages = ["", "practice/", "explanation/", "recap/"];
const lessons = levels.flatMap((level, levelNumber) =>
  level.lessons.map((lesson, index) => ({ ...lesson, number: `${levelNumber}.${index + 1}` })),
);

// The line of a block that holds some text.
const line = (page: Page, text: string) =>
  page.locator("pre span[style*='--indent']").filter({ hasText: text }).first();

// The lines a line of code takes on the screen, read from where each of its
// characters is drawn: the text of each, and how far in it starts from where
// the line starts, in characters.
const rowsOf = (element: Locator) =>
  element.evaluate((line) => {
    const probe = document.createElement("span");
    probe.textContent = "0".repeat(10);
    probe.style.whiteSpace = "pre";
    line.append(probe);
    const ch = probe.getBoundingClientRect().width / 10;
    probe.remove();
    const rows: { text: string; left: number }[] = [];
    let top = -Infinity;
    let start = NaN;
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text; text = walker.nextNode())
      for (let index = 0; index < text.textContent!.length; index++) {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        const rect = range.getClientRects()[0];
        if (!rect || text.textContent![index] === "\n") continue;
        if (Number.isNaN(start)) start = rect.left;
        if (rect.top - top > 4) rows.push({ text: "", left: (rect.left - start) / ch });
        top = rect.top;
        rows[rows.length - 1].text += text.textContent![index];
      }
    return rows.map(({ text, left }) => ({ text, left: Math.round(left * 10) / 10 }));
  });
const textsOf = async (element: Locator) => (await rowsOf(element)).map(({ text }) => text);

// Every block in sight keeps its code inside it: none scrolls sideways, and no
// line of it reaches past its right edge.
async function whole(page: Page, where: string) {
  const cut = await page.locator("pre").evaluateAll((blocks) =>
    blocks
      .filter((block) => block.getClientRects().length)
      .flatMap((block) => {
        const { right } = block.getBoundingClientRect();
        const edge = right - parseFloat(getComputedStyle(block).paddingRight) + 0.5;
        const lines = [...block.querySelectorAll("span[style*='--indent']")];
        const past = lines.filter((line) =>
          [...line.getClientRects()].some((rect) => rect.width && rect.right > edge),
        );
        return [
          ...(block.scrollWidth > block.clientWidth ? [`${block.textContent!.slice(0, 40)} scrolls`] : []),
          ...past.map((line) => `${line.textContent!.slice(0, 40)} is cut`),
        ];
      }),
  );
  expect(cut, where).toEqual([]);
}

for (const { slug, number } of lessons.filter(({ slug }) => sampled(slug)))
  test(`${number} shows its code whole at every width, in every stage, language and option`, async ({
    page,
  }) => {
    for (const lang of ["es", "en"])
      for (const stage of stages) {
        const path = `/${lang}/learn/${slug}/${stage}`;
        await page.setViewportSize({ width: 320, height: 800 });
        await page.goto(path);
        const radios = page.getByRole("main").locator("fieldset input[type=radio]");
        for (const width of [320, 390, 1440]) {
          await page.setViewportSize({ width, height: 800 });
          await whole(page, `${path} at ${width}px`);
          for (const radio of await radios.all()) {
            await radio.check();
            await whole(page, `${path} at ${width}px, with ${await radio.getAttribute("value")}`);
          }
        }
      }
  });

test("a line that does not fit goes on further in, and keeps room for its names", async ({
  page,
}) => {
  await page.goto("/en/learn/durable-execution/");
  const declaration = line(page, "remindCustomer } = proxyActivities");
  // On a phone, three characters further in than where it starts.
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await rowsOf(declaration)).toEqual([
    { text: "const { createQuote, ", left: 0 },
    { text: "remindCustomer } = ", left: 3 },
    { text: "proxyActivities<", left: 3 },
    { text: "typeof activities>({", left: 3 },
  ]);
  // On a desktop, four.
  await page.setViewportSize({ width: 1440, height: 800 });
  expect(await rowsOf(declaration)).toEqual([
    { text: "const { createQuote, remindCustomer } = ", left: 0 },
    { text: "proxyActivities<typeof activities>({", left: 4 },
  ]);
  // A line that fits takes one, as it always did.
  expect(await textsOf(line(page, "import { proxyActivities, sleep }"))).toEqual([
    "import { proxyActivities, sleep } from '@temporalio/workflow';",
  ]);

  // Less, when the name that goes down would not fit there whole: never at
  // the line's own start, nor further out.
  await page.goto("/en/learn/nexus/");
  await page.setViewportSize({ width: 320, height: 800 });
  const [first, ...rest] = await rowsOf(line(page, "scheduleToCloseTimeout"));
  expect([first.text, ...rest.map(({ text }) => text)]).toEqual([
    "    { ",
    "scheduleToCloseTimeout: ",
    "'1 day' },",
  ]);
  for (const { left } of rest) {
    expect(left).toBeGreaterThan(4);
    expect(left).toBeLessThan(7);
  }
  // A keyword counts with what goes down with it: from and its address.
  await page.goto("/en/learn/first-workflow/practice/");
  const [, from] = await rowsOf(line(page, "import { Worker } from '@temporalio/worker'"));
  expect(from.text).toBe("from '@temporalio/worker';");
  expect(from.left).toBeGreaterThan(2);
  expect(from.left).toBeLessThan(3);
  // What stays on the line where it starts does not count, however long.
  await page.goto("/en/learn/bottlenecks/practice/");
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await rowsOf(line(page, "maxConcurrentActivityTaskExecutions"))).toEqual([
    { text: "  maxConcurrentActivityTask", left: 0 },
    { text: "Executions: slots,", left: 5 },
  ]);
});

test("a line breaks at a space, but not after a keyword nor inside a short string", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  // No line ends with await: it goes down with what it waits for.
  await page.goto("/en/learn/first-workflow/");
  expect(await textsOf(line(page, "const price = await"))).toEqual([
    "  const price = ",
    "await createQuote(",
    "device);",
  ]);
  // Nor inside a call, where the line breaks after the bracket instead.
  await page.goto("/en/learn/child-workflows/");
  expect(await textsOf(line(page, "reports.push(await"))).toEqual([
    "    reports.push(",
    "await diagnoseDevice(",
    "laptop));",
  ]);

  // A number stays with its unit, and a short string stays whole.
  await page.goto("/en/learn/workflows-and-activities/practice/");
  expect(await textsOf(line(page, "'10 seconds'"))).toEqual([
    "    startToCloseTimeout: ",
    "'10 seconds',",
  ]);
  // A longer one breaks at its spaces, and is still one string.
  await page.goto("/en/learn/saga/");
  const failed = line(page, "'Compensation failed'");
  expect(await textsOf(failed)).toEqual([
    "        log.error(",
    "'Compensation ",
    "failed', { ",
    "failure });",
  ]);
  await expect(failed.locator("i")).toHaveText(["'Compensation failed'"]);
  // A template of 20 characters is short too, though it has spaces.
  await page.goto("/en/learn/replay-in-ci/explanation/");
  expect(await textsOf(line(page, "console.log(`ok"))).toEqual([
    "    console.log(",
    "`ok   ${workflowId}`);",
  ]);
});

test("a run longer than the line breaks before a dot or after a bracket, and inside a name only when it must", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  // Before a dot, as a method call is broken.
  await page.goto("/en/learn/replay-in-ci/explanation/");
  expect(await textsOf(line(page, "Worker.runReplayHistories"))).toEqual([
    "const results = ",
    "Worker",
    ".runReplayHistories(",
  ]);
  // After an opening bracket.
  await page.goto("/en/learn/durable-execution/");
  expect(await textsOf(line(page, "remindCustomer } = proxyActivities"))).toContain(
    "proxyActivities<",
  );

  // Not before a capital: a name that fits on the line below goes there whole.
  await page.goto("/en/learn/continue-as-new/");
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await textsOf(line(page, "continueAsNewSuggested"))).toEqual([
    "  await condition(() => ",
    "workflowInfo()",
    ".continueAsNewSuggested);",
  ]);
  // One longer than the line breaks between its parts.
  await page.goto("/en/learn/bottlenecks/practice/");
  expect(await textsOf(line(page, "maxConcurrentActivityTaskExecutions"))).toEqual([
    "  maxConcurrentActivityTask",
    "Executions: slots,",
  ]);

  // A keyword and its name too long for a line below: the line breaks after
  // the keyword, and the name goes down whole while it fits there.
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/en/learn/continue-as-new/");
  expect(await textsOf(line(page, "continueAsNew<typeof deviceFileWorkflow>"))).toEqual([
    "  await continueAsNew<typeof",
    " deviceFileWorkflow>(",
    "file);",
  ]);
  // When it does not, it breaks between its parts, and new stays with it.
  await page.goto("/en/learn/test-days-in-seconds/explanation/");
  expect(await textsOf(line(page, "new MockActivityEnvironment()"))).toEqual([
    "  const env = ",
    "new MockActivity",
    "Environment();",
  ]);

  // An address in a command breaks before a slash.
  await page.goto("/en/learn/first-workflow/practice/");
  expect(await textsOf(line(page, "npm install @temporalio/workflow"))).toEqual([
    "npm install ",
    "@temporalio",
    "/workflow@1.28.0",
  ]);
});

// What a whole block gives when it is selected and copied.
const copied = (block: Locator) =>
  block.evaluate((block) => {
    const range = document.createRange();
    range.selectNodeContents(block);
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(range);
    return getSelection()!.toString();
  });

test("a block copies and reads as the code it shows", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  // A listing: the file as it is.
  await page.goto("/en/learn/first-workflow/practice/");
  const worker = page.locator('pre[aria-label="worker.ts"]');
  const file = readFileSync("examples/first-workflow/worker.ts", "utf8");
  expect(await worker.textContent()).toBe(file);
  expect(await copied(worker)).toBe(file.slice(0, -1));

  // A block of Markdown, as written in the lesson: with its empty line, and
  // without colours.
  await page.goto("/en/learn/half-finished-process/practice/");
  const block = page.locator("pre").filter({ hasText: /\n\n/ });
  const text = (await block.textContent())!;
  expect(text).toMatch(/\S\n\n\S[^]*\n$/);
  expect(readFileSync("src/content/lessons/half-finished-process.en.mdx", "utf8")).toContain(
    `\n\`\`\`ts\n${text}\`\`\`\n`,
  );
  await expect(block.locator("b, i")).toHaveCount(0);
  expect(await copied(block)).toBe(text.slice(0, -1));
  expect(await block.locator("span[style*='--indent']").allTextContents()).toEqual(
    text.split(/(?<=\n)/),
  );

  // A simulator, as before: each line on its own, and nothing added.
  await page.goto("/es/learn/durable-execution/practice/?crash=quote&step=6");
  const code = page.getByRole("group", { name: /^Simula/ }).locator("pre");
  const lines = [
    "export async function repairWorkflow(id: string) {",
    "  const quote = await createQuote(id);",
    "  await sleep('3 days');",
    "  await remindCustomer(id, quote);",
    "}",
  ];
  expect(await code.textContent()).toBe(lines.join(""));
  expect(await copied(code)).toBe(`\n${lines.join("\n")}`);
});

test("a block is no Tab stop: its lines fit, so there is nothing to scroll", async ({ page }) => {
  await page.goto("/en/learn/first-workflow/practice/");
  await expect(page.locator("pre[tabindex]")).toHaveCount(0);
  await page.getByRole("link", { name: "Temporal CLI" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "the complete project" })).toBeFocused();
});

test("two listings side by side start at the same height, each as tall as its code", async ({
  page,
}) => {
  await page.goto("/en/learn/durable-timers/");
  const figures = page.getByRole("figure").filter({ has: page.locator("pre") });
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    // The caption names the file and the declaration, and the block the file.
    await expect(figures.locator("figcaption")).toHaveText([
      "cron.ts · everyTenMinutes",
      "workflows.ts · quoteWorkflow",
    ]);
    await expect(figures.locator('pre[aria-label="cron.ts"]')).toHaveCount(1);
    await expect(figures.locator('pre[aria-label="workflows.ts"]')).toHaveCount(1);
    // Each name of the caption stays on one line.
    for (const name of await figures.locator("figcaption code").all())
      expect(await name.evaluate((name) => name.getClientRects().length), `at ${width}px`).toBe(1);
    // Each figure ends where its code ends.
    for (const figure of await figures.all()) {
      const box = (await figure.boundingBox())!;
      const pre = (await figure.locator("pre").boundingBox())!;
      expect(Math.abs(box.y + box.height - (pre.y + pre.height)), `at ${width}px`).toBeLessThan(2);
    }
  }
  // Side by side, both start at the same height, and the shorter one is shorter.
  const [left, right] = await figures.locator("pre").evaluateAll((blocks) =>
    blocks.map((block) => block.getBoundingClientRect().toJSON() as DOMRect),
  );
  expect(right.x).toBeGreaterThan(left.x + left.width);
  expect(right.y).toBe(left.y);
  expect(right.height).not.toBe(left.height);
});
