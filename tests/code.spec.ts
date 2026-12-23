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

// Every block keeps its code inside it: none scrolls sideways, and the text of
// no line is drawn past either side of it, over its padding. The button that
// copies it is beside code that needs no more room, or on a row above it, where
// the code takes the whole width: it is never over the code, nor makes a line
// break. What a <Reveal> holds is opened, and each option of every <Options> is
// chosen in turn, in the page, so that the code of each is in sight once; a
// question's answer holds no code.
const cutIn = (page: Page) =>
  page.getByRole("main").evaluate((main) => {
    const cut = new Set<string>();
    // The sides of its block that a line is drawn past, over its padding. The
    // box of a line fills its block, and its text may still be drawn outside
    // that box: both are measured. A space at the end of a row hangs past it
    // and draws nothing, so only the text from one glyph to another counts.
    const sides = (line: Element, block: Element) => {
      const style = getComputedStyle(block);
      const box = block.getBoundingClientRect();
      const left = box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const right = box.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
      const drawn = [...line.getClientRects()];
      const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        const glyphs = /\S([^]*\S)?/.exec(text.textContent!);
        if (!glyphs) continue;
        const range = document.createRange();
        range.setStart(text, glyphs.index);
        range.setEnd(text, glyphs.index + glyphs[0].length);
        drawn.push(...range.getClientRects());
      }
      return [
        ...(drawn.some((rect) => rect.width && rect.left < left - 0.5) ? ["left"] : []),
        ...(drawn.some((rect) => rect.width && rect.right > right + 0.5) ? ["right"] : []),
      ];
    };
    const look = (chosen: string) => {
      for (const block of main.querySelectorAll("pre")) {
        if (!block.getClientRects().length) continue;
        const start = `${chosen}${block.textContent!.slice(0, 40)}`;
        if (block.scrollWidth > block.clientWidth) cut.add(`${start} scrolls`);
        // What a console prints lines up by its spaces: with room, no row is cut.
        const rows = [...block.querySelectorAll("span[style*='--indent']")].map(
          (line) => line.getBoundingClientRect().height,
        );
        const uneven = Math.max(...rows) > 1.5 * Math.min(...rows);
        if (uneven && innerWidth >= 1120 && block.querySelector(".language-text"))
          cut.add(`${start} has a row cut in two`);
        for (const line of block.querySelectorAll("span[style*='--indent']"))
          for (const side of sides(line, block))
            cut.add(`${start}: ${line.textContent!.slice(0, 40)} is cut on the ${side}`);
        const button = block.parentElement!.querySelector(":scope > [data-copy]");
        if (!button) continue;
        const [copy, code] = [button, block].map((element) => element.getBoundingClientRect());
        if (copy.bottom > code.top && copy.left < code.right) cut.add(`${start} is under its button`);
        if (copy.bottom > code.top && uneven) cut.add(`${start} has less room beside its button`);
      }
    };
    for (const reveal of main.querySelectorAll("details")) reveal.open = true;
    look("");
    main.querySelectorAll("fieldset[class*='_options'] input").forEach((radio, index) => {
      (radio as HTMLInputElement).checked = true;
      look(`option ${index + 1}: `);
    });
    return [...cut];
  });

// No row of a line below its first starts with a space, drawn before the code
// of that row: the lines of every option, as above. Only a piece can start a
// row, and each piece starts a text.
const spaced = (page: Page) =>
  page.getByRole("main").evaluate((main) => {
    const found = new Set<string>();
    const box = (text: Node, index: number) => {
      const range = document.createRange();
      range.setStart(text, index);
      range.setEnd(text, index + 1);
      return range.getClientRects()[0];
    };
    const look = () => {
      for (const line of main.querySelectorAll("pre span[style*='--indent']")) {
        let above: DOMRect | undefined;
        const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
        for (let text = walker.nextNode(); text; text = walker.nextNode()) {
          const first = box(text, 0);
          if (text.textContent![0] === " " && first && above && first.top - above.top > 4)
            found.add(line.textContent!.slice(0, 40));
          above = box(text, text.textContent!.length - 1) ?? above;
        }
      }
    };
    look();
    main.querySelectorAll("fieldset[class*='_options'] input").forEach((radio) => {
      (radio as HTMLInputElement).checked = true;
      look();
    });
    return [...found];
  });

for (const { slug, number } of lessons.filter(({ slug }) => sampled(slug)))
  test(`${number} shows its code whole at every width, in every stage, language and option`, async ({
    page,
  }) => {
    for (const lang of ["es", "en"])
      for (const stage of stages) {
        const path = `/${lang}/learn/${slug}/${stage}`;
        await page.setViewportSize({ width: 320, height: 800 });
        await page.goto(path);
        // 1120 is the narrowest window with the margin column.
        for (const width of [320, 390, 1120, 1440]) {
          await page.setViewportSize({ width, height: 800 });
          expect(await cutIn(page), `${path} at ${width}px`).toEqual([]);
          expect(await spaced(page), `${path} at ${width}px`).toEqual([]);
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
  // One in double quotes too.
  await page.goto("/en/learn/recover-from-a-bad-deploy/explanation/");
  expect(await textsOf(line(page, '--reason "price in cents" \\'))).toEqual([
    "  --reason ",
    '"price in cents" \\',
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
  // A number never leaves its unit, in what a command prints too.
  await page.goto("/en/learn/retries/explanation/");
  expect(await textsOf(line(page, "ScheduledTime"))).toEqual([
    "ScheduledTime       ",
    "11 seconds from now",
  ]);
  await page.goto("/en/learn/find-and-follow/");
  expect(await textsOf(line(page, "Running    repair-22"))).toEqual([
    "  Running    repair-22   ",
    "repairWorkflow  ",
    "3 seconds ago",
  ]);

  // A keyword and what follows it that would not fit on a line below either:
  // the line breaks after the keyword, and the next starts where the others do.
  await page.goto("/en/learn/test-days-in-seconds/");
  expect(await rowsOf(line(page, "env = await TestWorkflowEnvironment"))).toEqual([
    { text: "  env = await ", left: 0 },
    { text: "TestWorkflowEnvironment", left: 5 },
  ]);
  await page.goto("/en/learn/retries/");
  expect(await rowsOf(line(page, "    if (status === 200) return"))).toEqual([
    { text: "    if (status === 200) ", left: 0 },
    { text: "return ", left: 7 },
    { text: "`${model} ordered`;", left: 7 },
  ]);
  // A name that ends like a keyword is no keyword.
  await page.goto("/en/learn/volume/recap/");
  expect(await textsOf(line(page, "--task-queue-type activity"))).toEqual([
    "  --task-queue-type ",
    "activity \\",
  ]);

  // A closing bracket, or the last few characters of a line, never stand
  // alone, and spaces in a row stay together.
  await page.goto("/en/learn/first-workflow/practice/");
  expect(await textsOf(line(page, "import { Client, Connection }"))).toEqual([
    "import { Client, ",
    "Connection } ",
    "from '@temporalio/client';",
  ]);
  await page.goto("/en/learn/recover-from-a-bad-deploy/practice/");
  expect(await textsOf(line(page, "setHandler(partArrived, () => {"))).toEqual([
    "  setHandler(partArrived, ",
    "() => {",
  ]);
  await page.goto("/en/learn/child-workflows/");
  expect(await textsOf(line(page, "const reports: string[]"))).toEqual([
    "  const reports: string[] ",
    "= [];",
  ]);
  await page.goto("/en/learn/continue-as-new/explanation/");
  expect(await textsOf(line(page, "Status          WorkflowId"))).toEqual([
    "  Status          ",
    "WorkflowId  Type",
  ]);

  // A template of 20 characters is short too, though it has spaces.
  await page.goto("/en/learn/replay-in-ci/explanation/");
  expect(await textsOf(line(page, "console.log(`ok"))).toEqual([
    "    console.log(",
    "`ok   ${workflowId}`);",
  ]);
});

test("a row that starts with what follows a keyword starts where the others do", async ({
  page,
}) => {
  // The space after the keyword is not drawn at the start of the row below:
  // the name starts that row, as far in as the next.
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/en/learn/durable-execution/");
  const declaration = line(page, "export async function repairWorkflow");
  expect(await rowsOf(declaration)).toEqual([
    { text: "export async function", left: 0 },
    { text: "repairWorkflow(id: ", left: 3 },
    { text: "string) {", left: 3 },
  ]);
  // A keyword after another stays on the first line, and leaves the name the
  // room of a line below, three characters in.
  await page.goto("/en/learn/schedules/explanation/");
  expect(await rowsOf(line(page, "export async function reportWorkflow"))).toEqual([
    { text: "export async function", left: 0 },
    { text: "reportWorkflow(): ", left: 3 },
    { text: "Promise<string> {", left: 3 },
  ]);
  await page.goto("/en/learn/cancel-or-terminate/");
  const scope = line(page, "await CancellationScope");
  expect(await rowsOf(scope)).toEqual([
    { text: "      await", left: 0 },
    { text: "CancellationScope", left: 9 },
    { text: ".nonCancellable(", left: 9 },
  ]);
  // Where the keyword and its name fit on a row, they are a space apart.
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await rowsOf(scope)).toEqual([
    { text: "      await CancellationScope", left: 0 },
    { text: ".nonCancellable(", left: 9 },
  ]);
  await page.setViewportSize({ width: 430, height: 800 });
  await page.goto("/en/learn/durable-execution/");
  expect(await rowsOf(declaration)).toEqual([
    { text: "export async function repairWorkflow(id: ", left: 0 },
    { text: "string) {", left: 3 },
  ]);
  // Even where the two would not fit on a line below in the narrowest box: a
  // keyword that follows no space where the line may break stays on its row,
  // and so does its name, while it fits there. At 430 px this row fits by one
  // pixel, too little to hold on another system: at 436 it has seven.
  await page.setViewportSize({ width: 436, height: 800 });
  await page.goto("/en/learn/continue-as-new/");
  expect(await textsOf(line(page, "export async function deviceFileWorkflow"))).toEqual([
    "export async function deviceFileWorkflow(",
    "file: DeviceFile): Promise<void> {",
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
  // Nor where the row above, which ends with a keyword, has room for the first
  // part of the name.
  expect(await textsOf(line(page, "continueAsNew<typeof deviceFileWorkflow>"))).toEqual([
    "  await continueAsNew<typeof",
    "deviceFileWorkflow>(file);",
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
  expect(await rowsOf(line(page, "continueAsNew<typeof deviceFileWorkflow>"))).toEqual([
    { text: "  await continueAsNew<typeof", left: 0 },
    { text: "deviceFileWorkflow>(", left: 5 },
    { text: "file);", left: 5 },
  ]);
  // When it does not, it breaks between its parts, and new stays with it. The
  // pieces that go down are short: the line goes on as far in as any.
  await page.goto("/en/learn/test-days-in-seconds/explanation/");
  expect(await rowsOf(line(page, "new MockActivityEnvironment()"))).toEqual([
    { text: "  const env = ", left: 0 },
    { text: "new MockActivity", left: 5 },
    { text: "Environment();", left: 5 },
  ]);

  // An address in a command breaks before a slash.
  await page.goto("/en/learn/first-workflow/practice/");
  expect(await textsOf(line(page, "npm install @temporalio/workflow"))).toEqual([
    "npm install ",
    "@temporalio",
    "/workflow@1.28.0",
  ]);
});

test("a run that would not fit on the line below starts on the line above, and breaks after its bracket", async ({
  page,
}) => {
  // The space before it is no place to break: the line breaks after the
  // bracket, as a call is broken by hand, not before the run and again in it.
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/en/learn/cancel-or-terminate/");
  expect(await textsOf(line(page, "if (isCancellation(err))"))).toEqual([
    "    if (isCancellation(",
    "err)) {",
  ]);
  // While the run up to its bracket fits on the first line, to its last
  // character.
  await page.goto("/en/learn/data-size-and-privacy/explanation/");
  expect(await textsOf(line(page, "encoding: Buffer.from("))).toEqual([
    "      encoding: Buffer.from(",
    "'binary/encrypted'),",
  ]);
  // The run is the rest of the line, spaces and all.
  await page.goto("/en/learn/test-days-in-seconds/");
  expect(await textsOf(line(page, "expireQuote: async (quote: Quote)"))).toEqual([
    "      expireQuote: async (",
    "quote: Quote) => {",
  ]);
  // One that fits on the line below goes down whole.
  await page.goto("/en/learn/signal-query-update/");
  expect(await textsOf(line(page, "setHandler(partShipped, (shipment)"))).toEqual([
    "  setHandler(partShipped, ",
    "(shipment) => {",
  ]);
  // A run with no bracket, or none that fits there, still goes down whole
  // where it fits, and a keyword with what follows it.
  await page.goto("/en/learn/test-days-in-seconds/");
  expect(await textsOf(line(page, "import assert from"))).toEqual([
    "import assert ",
    "from 'node:assert/strict';",
  ]);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/en/learn/patching/practice/");
  expect(await rowsOf(line(page, "if (patched('safety-inspection'))"))).toEqual([
    { text: "  if (patched(", left: 0 },
    { text: "'safety-inspection')) {", left: 5 },
  ]);
  // Where the first line cannot hold the run up to its bracket, the run goes
  // down as it did: the call stays whole, and a name is not broken on the
  // first line.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/en/learn/data-size-and-privacy/explanation/");
  expect(await textsOf(line(page, "'encryption-key-id': Buffer.from("))).toEqual([
    "      'encryption-key-id': ",
    "Buffer.from(currentKey),",
  ]);
  await page.setViewportSize({ width: 412, height: 800 });
  await page.goto("/en/learn/nexus/explanation/");
  expect(await textsOf(line(page, "reservePart: new WorkflowRunOperationHandler"))).toEqual([
    "  reservePart: ",
    "new WorkflowRunOperationHandler((",
    "ctx, request) =>",
  ]);
});

test("a listing colours its code, and no word of its comments", async ({ page }) => {
  // The comment of this file says "from" twice, and it has no string in single quotes.
  await page.goto("/en/learn/cloud-or-self-hosted/explanation/");
  const file = page.getByRole("figure", { name: "temporal.toml" }).locator("pre");
  await expect(file).toContainText("# The API key comes from TEMPORAL_API_KEY, never from this file.");
  await expect(file.locator("b, i")).toHaveCount(0);
  // Code before a comment on the same line keeps its colours.
  await page.goto("/en/learn/heartbeat/");
  const line = page.locator("pre code > span").filter({ hasText: "// Copies one block of the disk." });
  await expect(line.locator("b, i")).toHaveText(["await"]);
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
  const worker = page.getByRole("figure", { name: "worker.ts" }).locator("pre");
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
  // An empty line has nothing that goes down: the longest of it is 0.
  const empty = await block
    .locator("span[style*='--indent']")
    .evaluateAll((lines) =>
      lines
        .filter((line) => line.textContent === "\n")
        .map((line) => (line as HTMLElement).style.getPropertyValue("--longest")),
    );
  expect(empty).toEqual(["0", "0"]);

  // A simulator, as before: each line on its own, and nothing added. A phone has
  // no room for the lines that do nothing.
  await page.setViewportSize({ width: 840, height: 800 });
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
  // Its first line breaks at the space after function, which is not drawn
  // there, and is still copied and read aloud.
  expect(await textsOf(code.locator("span[style*='--indent']").first())).toEqual([
    "export async function",
    "repairWorkflow(id: ",
    "string) {",
  ]);
  expect(await code.innerText()).toContain(lines[0]);
});

// A rule to copy. Without vector(0), the alert never goes off when the Worker
// dies, which is what the lesson teaches. With absent() it would, and its 5
// minutes would start again: Prometheus tells alerts apart by their labels.
test("the alert rule of 5.3 watches a series both at 0 and missing, in both languages", async ({
  page,
}) => {
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/learn/first-five-alerts/explanation/`);
    expect(await page.locator("pre", { hasText: "- alert:" }).textContent(), lang).toMatch(
      /^- alert: \w+\n {2}expr: \|\n {4}\(sum\(temporal_num_pollers\{\n {6}task_queue="repairs",\n {6}poller_type="activity_task"\n {4}\}\) or vector\(0\)\) == 0\n {2}for: 5m\n {2}labels:\n {4}severity: critical\n$/,
    );
  }
});

test("a block is no Tab stop, only its button: its lines fit, so there is nothing to scroll", async ({
  page,
}) => {
  await page.goto("/en/learn/first-workflow/practice/");
  await expect(page.locator("pre[tabindex]")).toHaveCount(0);
  await page.getByRole("link", { name: "Temporal CLI" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Copy" }).first()).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "the complete project" })).toBeFocused();
});

const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test("a button copies the exact code of its block, and says so for two seconds", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.clock.install({ time: 0 });
  await page.goto("/es/learn/first-workflow/practice/");
  await page.clock.pauseAt(60_000);
  const status = page.getByRole("main").getByRole("status");
  const [commands, worker] = [
    page.getByRole("main").locator("div", { hasText: "npm init -y" }),
    // A whole file goes by its name, and nothing else.
    page.getByRole("figure", { name: "worker.ts", exact: true }),
  ];
  // At the end of the row of the first command, which leaves it room.
  const [copy, code] = [
    (await commands.getByRole("button").boundingBox())!,
    (await commands.locator("pre").boundingBox())!,
  ];
  expect(copy.x).toBeGreaterThanOrEqual(code.x + code.width);
  expect(copy.y).toBeLessThan(code.y + 4);
  // The rest of the page copies nothing.
  await page.getByRole("heading", { level: 1 }).click();
  await expect(status).toHaveText("");
  const said = await status.evaluateHandle((status) => {
    const texts: string[] = [];
    new MutationObserver(() => texts.push(status.textContent)).observe(status, { childList: true });
    return texts;
  });
  // Commands written in the lesson: each on its line, and none run on pasting.
  await commands.getByRole("button", { name: "Copiar", exact: true }).click();
  await expect(commands.getByRole("button", { name: "Copiado", exact: true })).toBeVisible();
  await page.clock.runFor(1_500);
  await expect(status).toHaveText("Copiado");
  const text = (await clipboard(page)).split("\n");
  expect(text.slice(0, 2)).toEqual(["npm init -y", "npm pkg set type=module"]);
  expect(text.at(-1)).toMatch(/^npm install @temporalio\/workflow@[\d.]+$/);

  // A listing: its file. Only the last button pressed says so, with the keyboard too.
  const width = async () => (await worker.getByRole("button").boundingBox())!.width;
  const before = await width();
  await worker.getByRole("button", { name: "Copiar", exact: true }).press("Enter");
  await expect(worker.getByRole("button", { name: "Copiado", exact: true })).toBeFocused();
  await expect(commands.getByRole("button", { name: "Copiar", exact: true })).toBeVisible();
  expect(await width()).toBe(before);
  expect(`${await clipboard(page)}\n`).toBe(readFileSync("examples/first-workflow/worker.ts", "utf8"));
  // Two seconds of its own, not what the other button had left.
  await page.clock.runFor(1_900);
  await expect(status).toHaveText("Copiado");
  await expect(worker.getByRole("button", { name: "Copiado", exact: true })).toBeFocused();
  await page.clock.runFor(100);
  await expect(worker.getByRole("button", { name: "Copiar", exact: true })).toBeFocused();
  await expect(status).toHaveText("");
  // A screen reader says only what changes: the second copy is said too.
  expect(await said.jsonValue()).toEqual(["Copiado", "", "Copiado", ""]);

  // At least 24 px each way. Search does not read its words, and a panel of
  // options that says what changes in it does not say them again.
  for (const button of await page.locator("[data-copy]").all()) {
    const box = (await button.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    await expect(button).toHaveAttribute("data-pagefind-ignore");
    await expect(button).toHaveAttribute("aria-live", "off");
  }
  expect(errors).toEqual([]);
});

test("the reference has the button too, and what a program printed has none", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en/reference/timeouts-and-retries/");
  await page.getByRole("button", { name: "Copy" }).first().click();
  await expect(page.getByRole("button", { name: "Copied" })).toHaveCount(1);
  expect(await clipboard(page)).toMatch(/^const \{ orderPart \} = [^]*\n\}\);$/);

  // What two commands printed, and the code of a simulator.
  await page.goto("/en/learn/find-and-follow/explanation/");
  await expect(page.locator("pre:visible")).toHaveCount(2);
  await expect(page.locator("[data-copy]")).toHaveCount(0);
  await page.goto("/en/learn/durable-execution/practice/");
  await expect(page.locator("pre:visible")).not.toHaveCount(0);
  await expect(page.locator("[data-copy]")).toHaveCount(0);
});

test("a browser that does not let a page copy gets the code selected", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("denied"));
  });
  await page.goto("/es/learn/first-workflow/practice/");
  const worker = page.getByRole("figure", { name: "worker.ts" });
  await worker.getByRole("button", { name: "Copiar" }).click();
  await expect
    .poll(() => page.evaluate(() => getSelection()!.toString()))
    .toBe(readFileSync("examples/first-workflow/worker.ts", "utf8").slice(0, -1));
  await expect(worker.getByRole("button", { name: "Copiar", exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByRole("status")).toHaveText("");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("a block has no button", async ({ page }) => {
    await page.goto("/es/learn/first-workflow/practice/");
    await expect(page.locator("pre").first()).toBeVisible();
    await expect(page.locator("[data-copy]")).not.toHaveCount(0);
    await expect(page.locator("[data-copy]:visible")).toHaveCount(0);
  });
});

test("a block has no button on paper", async ({ page }) => {
  await page.goto("/es/learn/first-workflow/practice/");
  await expect(page.locator("[data-copy]:visible")).not.toHaveCount(0);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-copy]:visible")).toHaveCount(0);
});

test("a listing points out what is new in a file, with a stroke and a word that are no part of its code", async ({
  page,
}) => {
  const words = {
    es: { added: "agregada", changed: "cambiada", from: "desde la línea" },
    en: { added: "added", changed: "changed", from: "from line" },
  };
  const linesOf = (file: string) => readFileSync(`examples/${file}`, "utf8").split(/(?<=\n)/);
  for (const [lang, t] of Object.entries(words))
    for (const { path, file, other, first, marks } of [
      {
        path: "test-days-in-seconds/explanation/",
        file: "test-days-in-seconds/approved.test.ts",
        other: "test-days-in-seconds/expired.test.ts",
        first: "  const result =",
        marks: [t.changed, t.changed, t.changed, t.added, t.added, t.added, t.changed, t.changed],
      },
      {
        path: "worker-versioning/practice/",
        file: "worker-versioning/workflows-2.0.ts",
        other: "worker-versioning/workflows-1.0.ts",
        first: "export async function repairWorkflow",
        marks: [t.added],
      },
    ]) {
      await page.goto(`/${lang}/learn/${path}`);
      const [all, before] = [linesOf(file), linesOf(other)];
      const start = all.findIndex((line) => line.startsWith(first));
      const shown = all.slice(start);
      const caption = first.includes("repairWorkflow") ? "repairWorkflow" : `${t.from} ${start + 1}`;
      const listing = page.getByRole("figure", { name: `${file.split("/")[1]} ${caption}`, exact: true });
      await expect(listing).toBeVisible();
      // The code is that of the file, from where the caption says, and each line
      // the other file does not have is marked, but for one of brackets alone.
      expect(await listing.locator("pre").textContent()).toBe(shown.join(""));
      const marked = listing.locator("pre code > span:has([role=img])");
      expect(await marked.allTextContents()).toEqual(
        shown.filter((line) => /\w/.test(line) && !before.includes(line)),
      );
      const named = marked.getByRole("img");
      await expect(named).toHaveCount(marks.length);
      for (const [index, name] of marks.entries())
        await expect(named.nth(index)).toHaveAccessibleName(name);

      // How it is drawn, with the longer words.
      for (const width of lang === "es" ? [320, 1280] : []) {
        await page.setViewportSize({ width, height: 900 });
        for (const line of await marked.all()) {
          const where = `${await line.textContent()} at ${width}px`;
          expect(
            await line.evaluate((line) => {
              const [mark, block] = [line.lastElementChild!, line.closest("pre")!];
              const text = document.createRange();
              text.selectNodeContents(line);
              text.setEndBefore(mark);
              const code = [...text.getClientRects()].at(-1)!;
              const word = mark.getBoundingClientRect();
              const box = getComputedStyle(block);
              const stroke = getComputedStyle(line, "::before");
              const end = parseFloat(stroke.left) + parseFloat(stroke.borderLeftWidth);
              return {
                // After the code or, with no room there, on a row below it.
                after: word.left > code.right || word.top >= code.bottom - 4,
                inside: word.right <= block.getBoundingClientRect().right - parseFloat(box.paddingRight),
                drawn: word.width > 40,
                // In the padding of the block, on its left.
                stroke: stroke.borderLeftStyle === "solid" && end < 0 && end > -parseFloat(box.paddingLeft),
              };
            }),
            where,
          ).toEqual({ after: true, inside: true, drawn: true, stroke: true });
          // The word makes no line of code break where it did not.
          const rows = await textsOf(line);
          await line.locator("[role=img]").evaluate((mark) => (mark.style.display = "none"));
          expect(rows, where).toEqual(await textsOf(line));
          await line.locator("[role=img]").evaluate((mark) => (mark.style.display = ""));
        }
      }
    }
});

test("two listings side by side start at the same height, each as tall as its code", async ({
  page,
}) => {
  await page.goto("/en/learn/durable-timers/");
  const figures = page.getByRole("figure").filter({ has: page.locator("pre") });
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    // The caption names the file and the declaration.
    await expect(figures.locator("figcaption")).toHaveText([
      "cron.ts · everyTenMinutes",
      "workflows.ts · quoteWorkflow",
    ]);
    // Read aloud, it says both, without the dot, and the block does not repeat it.
    await expect(page.getByRole("figure", { name: "cron.ts everyTenMinutes" })).toBeVisible();
    await expect(figures.locator("pre[aria-label]")).toHaveCount(0);
    // Each name of the caption stays on one line.
    for (const name of await figures.locator("figcaption code").all())
      expect(
        await name.evaluate((name) => new Set([...name.getClientRects()].map(({ top }) => top)).size),
        `at ${width}px`,
      ).toBe(1);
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

// The practices that keep their code in sight, and how many questions share it.
const beside = {
  "half-finished-process": 3,
  "who-does-what": 3,
  "workflows-and-activities": 3,
  retries: 2,
  patching: 3,
  "worker-versioning": 3,
  "find-and-follow": 3,
  "data-size-and-privacy": 3,
  volume: 3,
};

test("with room, the code of a practice is beside each of its questions, and leaves with the last one", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const [index, [slug, count]] of Object.entries(beside).entries()) {
    await page.goto(`/${["es", "en"][index % 2]}/learn/${slug}/practice/`);
    const code = page.locator("main pre").first();
    const place = async (part: Locator) => (await part.boundingBox())!;
    for (let asked = 0; asked < count; asked++) {
      const question = page.locator("main fieldset").nth(asked);
      const where = `${slug}, question ${asked + 1}`;
      await question.evaluate((question) => question.scrollIntoView());
      const before = [await place(question), await place(code)];
      await question.locator("label").first().click();
      const [answered, shown] = [await place(question), await place(code)];
      // Its answer opens under it, and neither of them moves.
      expect(Math.abs(answered.y - before[0].y), where).toBeLessThan(1);
      expect(Math.abs(shown.y - before[1].y), where).toBeLessThan(1);
      expect(answered.height, where).toBeGreaterThan(200);
      // From its first line, at the top of the window, and never over the question.
      expect(shown.y, where).toBeGreaterThan(0);
      expect(shown.y, where).toBeLessThan(300);
      expect(shown.x, where).toBeGreaterThan(answered.x + answered.width);
    }
    // At the end of the page it is beside the last one still, and not under it.
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const last = await place(page.locator("main fieldset").nth(count - 1));
    expect((await place(code)).y, slug).toBeLessThan(last.y + last.height);
  }
});

test("code taller than the window scrolls in its place, also from the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/en/learn/workflows-and-activities/practice/");
  const question = page.locator("main fieldset").nth(2);
  await question.evaluate((question) => question.scrollIntoView());
  const place = await question.boundingBox();
  const last = page.locator("main pre").nth(1).locator("[style*='--indent']").last();
  await expect(last).not.toBeInViewport();
  await page.getByRole("button", { name: "Copy" }).nth(1).focus();
  await page.keyboard.press("End");
  await expect(last).toBeInViewport({ ratio: 1 });
  expect(await question.boundingBox()).toEqual(place);
});

test("from the code, the keyboard comes to a question that is whole in sight", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/es/learn/who-does-what/practice/");
  await page.getByRole("button", { name: "Copiar" }).nth(1).focus();
  await page.keyboard.press("Tab");
  const question = page.locator("main fieldset").first();
  await expect(question.getByRole("radio").first()).toBeFocused();
  expect((await question.boundingBox())!.y).toBeGreaterThan(0);
});

test("in a narrow window and on paper, the code of a practice and its questions are where they would be with nothing around them", async ({
  page,
}) => {
  const media = [
    { width: 375, media: "screen" },
    { width: 1119, media: "screen" },
    { width: 741, media: "print" },
  ] as const;
  for (const [index, slug] of Object.keys(beside).entries()) {
    await page.goto(`/${["en", "es"][index % 2]}/learn/${slug}/practice/`);
    const places = async () => {
      const all: string[][] = [];
      for (const { width, media: medium } of media) {
        await page.setViewportSize({ width, height: 812 });
        await page.emulateMedia({ media: medium });
        all.push(
          await page.locator("main *").evaluateAll((parts) =>
            parts.flatMap((part) => {
              const { x, y, width, height } = part.getBoundingClientRect();
              return part.getClientRects().length ? [`${part.tagName} ${[x, y, width, height]}`] : [];
            }),
          ),
        );
      }
      return all;
    };
    const held = await places();
    // The two boxes go away, and what they hold stays in the page.
    await page.locator("main pre").first().evaluate((pre) => {
      const view = pre.closest("main > *")!;
      view.firstElementChild!.replaceWith(...view.firstElementChild!.childNodes);
      view.replaceWith(...view.childNodes);
    });
    expect(held, slug).toEqual(await places());
  }
});

test("a caption that does not fit takes the dot down with the declaration", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/en/learn/worker-versioning/practice/");
  const captions = page.locator("figcaption:has(span)");
  await expect(captions).toHaveCount(2);
  for (const caption of await captions.all()) {
    const [file, dot, declaration] = await caption
      .locator("code, [aria-hidden]")
      .evaluateAll((parts) =>
        parts.map((part) => part.getBoundingClientRect().toJSON() as DOMRect),
      );
    expect(dot.y).toBeGreaterThan(file.y);
    expect(dot.y).toBe(declaration.y);
    // The dot keeps a quarter of a letter of room on each side.
    const room = await caption.locator("[aria-hidden]").evaluate((dot) => {
      const glyph = document.createRange();
      glyph.selectNodeContents(dot);
      const size = parseFloat(getComputedStyle(dot).fontSize);
      return (dot.getBoundingClientRect().width - glyph.getBoundingClientRect().width) / size;
    });
    expect(room).toBeCloseTo(0.5, 2);
  }
});

// The width of a character of a block, and how far in from the edge of its box
// its lines start.
const setting = (block: Locator) =>
  block.evaluate((pre) => {
    const probe = document.createElement("span");
    probe.textContent = "0".repeat(10);
    probe.style.whiteSpace = "pre";
    pre.querySelector("span[style*='--indent']")!.prepend(probe);
    const { width, left } = probe.getBoundingClientRect();
    probe.remove();
    const box = pre.closest("[class*='_block']")!;
    return { ch: width / 10, inset: left - box.getBoundingClientRect().left };
  });

test("on a phone a block is set smaller and nearer its edges, in a page and in an option", async ({
  page,
}) => {
  for (const [path, block] of [
    ["/en/learn/half-finished-process/practice/", "main pre"],
    ["/es/learn/child-workflows/practice/", "[class*='_panel'] > pre"],
  ]) {
    await page.goto(path);
    await page.setViewportSize({ width: 1440, height: 800 });
    const desktop = await setting(page.locator(block).first());
    await page.setViewportSize({ width: 390, height: 800 });
    const phone = await setting(page.locator(block).first());
    // 14px instead of 15, and 12px of padding instead of 20, inside a border.
    expect(phone.ch / desktop.ch, path).toBeCloseTo(14 / 15, 2);
    expect([desktop.inset, phone.inset], path).toEqual([21, 13]);
  }
});

// A line of a block of Markdown is as far from the next as the size of its
// block asks, in the page and in an option, whose code is smaller: an empty
// piece at that size, in the font of the code, holds it open. In a font of the
// system the line would be as tall as that font makes it, which differs from
// one system to another.
test("a line of a block of Markdown is as tall as its block asks, on any system", async ({
  page,
}) => {
  for (const [path, selector, scale] of [
    ["/en/learn/half-finished-process/practice/", "main pre", 1],
    ["/es/learn/child-workflows/practice/", "[class*='_panel'] > pre", 0.9375],
  ] as const)
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const where = `${path} ${width}`;
      const block = await page
        .locator(selector)
        .first()
        .evaluate((pre) => {
          const style = getComputedStyle(pre);
          const lines = [...pre.querySelectorAll("code > span")];
          // The rows the text of a line is drawn on.
          const rows = (line: Element) => {
            const range = document.createRange();
            range.selectNodeContents(line);
            return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
          };
          const height = (element: Element) => element.getBoundingClientRect().height;
          return {
            size: parseFloat(style.fontSize),
            lineHeight: parseFloat(style.lineHeight),
            code: parseFloat(getComputedStyle(lines[0]).fontSize),
            pieces: lines.map((line) => {
              const piece = getComputedStyle(line, "::before");
              return {
                content: piece.content,
                font: piece.fontFamily === getComputedStyle(line).fontFamily,
                size: parseFloat(piece.fontSize),
              };
            }),
            oneRow: lines.filter((line) => rows(line) === 1).map(height),
            // The block less its lines, its padding and its border.
            rest: ["top", "bottom"].reduce(
              (rest, side) =>
                rest -
                parseFloat(style.getPropertyValue(`padding-${side}`)) -
                parseFloat(style.getPropertyValue(`border-${side}-width`)),
              lines.reduce((rest, line) => rest - height(line), height(pre)),
            ),
          };
        });
      expect(block.code / block.size, where).toBe(scale);
      // A layout unit of the browser is 1/64 px. Smaller code sits on the
      // baseline of the piece. The browser rounds the ascent and the descent
      // of each to whole pixels, and the leading above the baseline down to
      // one: its line may reach less than half a pixel further.
      expect(block.oneRow.length, where).toBeGreaterThan(1);
      for (const height of block.oneRow) {
        expect(height, where).toBeGreaterThanOrEqual(block.lineHeight - 1 / 64);
        if (scale === 1) expect(height, where).toBeLessThanOrEqual(block.lineHeight + 1 / 64);
        else expect(height, where).toBeLessThan(block.lineHeight + 0.5);
      }
      expect(Math.abs(block.rest), where).toBeLessThanOrEqual(1 / 64);
      // The piece is there, in the font of its line, at the size of the block.
      expect(block.pieces, where).toEqual(
        block.pieces.map(() => ({ content: '""', font: true, size: block.size })),
      );
    }
});
