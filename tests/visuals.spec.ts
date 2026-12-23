import { readdirSync, readFileSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import { expect, forget, painted, test } from "./test";

const explanation = (lang: string) => `/${lang}/learn/durable-execution/explanation/`;

// The example in 0.2: the same Activity, with the Worker dying after or before
// it reports its result.
const options = (page: Page) => page.getByRole("group").filter({ has: page.locator("figure") });
const timeline = (page: Page) => options(page).locator("figure:visible");
const row = (figure: Locator, text: string) =>
  figure.getByRole("listitem").filter({ hasText: text });
// The drawn bar of a row, which says nothing to a screen reader.
const bar = async (row: Locator) =>
  (await row.locator("[aria-hidden=true] > span").boundingBox())!;

// Within a pixel: positions come out of percentages.
const near = (actual: number, expected: number) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1);

const navy = "rgb(4, 41, 92)";
const saved = (locator: Locator) =>
  locator.evaluate((element, navy) => {
    let parent = element.parentElement;
    while (parent && getComputedStyle(parent).backgroundColor !== navy)
      parent = parent.parentElement;
    return !!parent;
  }, navy);

test("a timeline draws each span to scale, on its side of the line", async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(explanation("es"));
    await options(page).getByRole("radio", { name: "Antes de informar el resultado" }).check();
    const figure = timeline(page);

    // 15 seconds: the first attempt takes 10 of them, the second starts at 11.
    const [lost, first, pause, second, recorded] = await Promise.all(
      [
        "crea el presupuesto",
        "intento 1",
        "espera antes de reintentar",
        "intento 2",
        "ActivityTaskCompleted",
      ].map((text) => bar(row(figure, text))),
    );
    const scale = first.width / 10;
    near(lost.x, first.x);
    near(lost.width, scale);
    near(pause.x, first.x + 10 * scale);
    near(second.x, first.x + 11 * scale);
    near(second.width, scale);
    // An instant gets a bar wide enough to see, centred on its moment.
    near(recorded.x + recorded.width / 2, first.x + 12 * scale);
    expect(recorded.width).toBe(10);

    // The moment and the axis use the same scale.
    const moment = figure.getByRole("paragraph").filter({ hasText: "muere el Worker A" });
    const diamond = (await moment.locator("[aria-hidden=true] > span").boundingBox())!;
    near(diamond.x + diamond.width / 2, first.x + scale);
    const tick = async (label: string) => {
      const box = (await figure.getByText(label, { exact: true }).boundingBox())!;
      return box.x + box.width / 2;
    };
    near(await tick("5 s"), first.x + 5 * scale);
    near(await tick("10 s"), first.x + 10 * scale);
    // The ends stay inside the drawing.
    near((await figure.getByText("0 s", { exact: true }).boundingBox())!.x, first.x);

    // What runs in a Worker is above the line. What the service keeps, below.
    const tracks = figure.locator("p:has(+ ol)");
    await expect(tracks).toHaveText([
      "Worker A",
      "Worker B",
      "Plazo del intento (Start-To-Close), en el Temporal Service",
      "Event History, en el Temporal Service",
    ]);
    expect(await Promise.all((await tracks.all()).map(saved))).toEqual([false, false, true, true]);
    expect(await saved(moment)).toBe(false);
    expect(second.y).toBeGreaterThan(lost.y);

    // Nothing is cut and no words run into each other.
    const box = (await figure.boundingBox())!;
    for (const item of await figure.getByRole("listitem").all()) {
      const [label, time] = await Promise.all(
        [item.locator(":scope > span").first(), item.locator(":scope > span").nth(1)].map(
          async (part) => (await part.boundingBox())!,
        ),
      );
      expect(label.x).toBeGreaterThanOrEqual(box.x);
      expect(time.x + time.width).toBeLessThanOrEqual(box.x + box.width);
      if (label.y + label.height > time.y) expect(label.x + label.width).toBeLessThan(time.x);
    }
    expect(box.x + box.width).toBeLessThanOrEqual(width);
  }
});

test("a timeline tells a screen reader what happens in each track, and when", async ({
  page,
}) => {
  await page.goto(explanation("es"));
  await options(page).getByRole("radio", { name: "Antes de informar el resultado" }).check();
  await expect(timeline(page)).toMatchAriaSnapshot(`
    - figure "createQuote, con 10 segundos para responder":
      - code: createQuote
      - text: ", con 10 segundos para responder"
      - paragraph: Worker A
      - list:
        - listitem: "Se ejecutó, pero el servicio no recibió su resultado: crea el presupuesto, pero no lo informa 0–1 s"
      - paragraph: muere el Worker A 1 s
      - paragraph: Worker B
      - list:
        - listitem: "Terminó: lo crea otra vez 11–12 s"
      - paragraph: Plazo del intento (Start-To-Close) , en el Temporal Service
      - list:
        - listitem: "Falló o se cortó: intento 1, vence el plazo 0–10 s"
        - listitem: "Espera: no se ejecuta nada: espera antes de reintentar 10–11 s"
        - listitem: "Terminó: intento 2, resultado guardado 11–12 s"
      - paragraph: Event History , en el Temporal Service
      - list:
        - listitem:
          - text: "Terminó:"
          - code: ActivityTaskCompleted
          - text: 12 s
  `);

  await forget(page);
  await page.goto(explanation("en"));
  const figure = timeline(page);
  await expect(figure.locator("figcaption code")).toHaveText("createQuote");
  await expect(row(figure, "creates the quote")).toHaveText(
    "Finished: creates the quote and reports it 0–1",
  );
  await expect(figure.locator("p:has(+ ol)").last()).toHaveText(
    "Event History, in the Temporal Service",
  );
  // A legend with the kinds this drawing uses, and no others.
  await expect(figure.locator("[aria-hidden=true] > li:visible")).toHaveText([
    "Waiting: nothing runs",
    "Finished",
  ]);
  await options(page).getByRole("radio", { name: "Before reporting the result" }).check();
  const legend = timeline(page).locator("[aria-hidden=true] > li:visible");
  await expect(legend).toHaveText([
    "Waiting: nothing runs",
    "Failed or was cut short",
    "Finished",
    "It ran, but the service did not get its result",
  ]);
  // Each kind has its own icon, also next to its words. Waiting is drawn as its bar.
  const shapes = (icons: Locator) =>
    icons.evaluateAll((elements) =>
      elements.map((icon) =>
        [...icon.children].map((shape) =>
          [
            shape.tagName,
            shape.getAttribute("stroke-dasharray"),
            shape.hasAttribute("data-fill") && "filled",
          ]
            .filter(Boolean)
            .join(" "),
        ),
      ),
    );
  const failed = ["circle", "path"];
  const done = ["circle filled", "path"];
  const lost = ["circle 3 2.3", "path"];
  expect(await shapes(legend.locator("svg"))).toEqual([[], failed, done, lost]);
  expect(await shapes(timeline(page).getByRole("listitem").locator("svg"))).toEqual([
    lost,
    done,
    failed,
    [],
    done,
    done,
  ]);
  // Words and time stay apart when read without styles.
  await expect(timeline(page).getByRole("paragraph").filter({ hasText: "dies" })).toHaveText(
    "Worker A dies 1",
  );
});

test("in 3.1 each answer draws what happened, whatever was chosen, and nothing before it", async ({
  page,
}) => {
  await page.goto("/es/learn/durable-timers/practice/");
  const wait = "Espera: no se ejecuta nada";
  for (const [option, title, rows] of [
    [
      "Nunca.",
      "La tarea esperó al Worker B",
      [
        "Terminó: remindCustomer 36",
        `${wait}: 1 day 0–24`,
        `${wait}: la tarea espera un Worker 24–36`,
      ],
    ],
    [
      "A las 84 h.",
      "El segundo Timer cuenta desde las 36 h",
      [
        "Terminó: remindCustomer 36",
        "Terminó: expireQuote 84",
        `${wait}: 1 day 0–24`,
        `${wait}: 2 days 36–84`,
      ],
    ],
    [
      "A las 132 h.",
      "El despliegue de las 40 h no mueve el Timer",
      ["Terminó: expireQuote 84", `${wait}: 2 days 36–84`],
    ],
  ] as const) {
    const drawing = page.getByRole("figure", { name: title });
    // It would give the answer away.
    await expect(drawing).toBeHidden();
    const question = page
      .getByRole("group")
      .filter({ has: page.locator("figure", { hasText: title }) });
    await question.getByRole("radio", { name: option, exact: true }).check();
    await expect(drawing.getByRole("listitem")).toHaveText([...rows]);
  }
});

test("a start that never began is drawn as skipped, not as a failure", async ({ page }) => {
  const paths = (icons: Locator) =>
    icons.evaluateAll((elements) =>
      elements.map((icon) => icon.querySelector("path")?.getAttribute("d")),
    );
  await page.goto("/es/learn/schedules/practice/");
  await options(page).getByRole("radio", { name: "'SKIP'", exact: true }).check();
  const figure = timeline(page);
  // Nothing failed in this drawing, so its legend does not say so.
  const legend = figure.locator("[aria-hidden=true] > li:visible");
  await expect(legend).toHaveText(["Terminó", "No empezó"]);
  await expect(row(figure, "descartado")).toHaveText([
    "No empezó: descartado 10",
    "No empezó: descartado 20",
  ]);
  // A bar across the circle, where a failure has a cross.
  expect(await paths(row(figure, "descartado").locator("svg"))).toEqual(["M5 8h6", "M5 8h6"]);
  expect(await paths(legend.locator("svg"))).toEqual(["m5 8.2 2.1 2.1L11 6.2", "M5 8h6"]);

  await page.goto("/en/learn/schedules/practice/");
  await options(page).getByRole("radio", { name: "'SKIP'", exact: true }).check();
  await expect(timeline(page).locator("[aria-hidden=true] > li:visible")).toHaveText([
    "Finished",
    "Did not start",
  ]);
});

test("a timeline writes its decimals as the page's language does, and draws them to scale", async ({
  page,
}) => {
  // The time of each span or moment: what comes after its words.
  const times = (items: Locator) =>
    items.evaluateAll((elements) => elements.map((element) => element.children[1].textContent));
  for (const [lang, mark] of [
    ["es", ","],
    ["en", "."],
  ]) {
    // Sixty from Norte, then three from Sur that wait behind them.
    await page.goto(`/${lang}/learn/volume/practice/`);
    const figure = timeline(page);
    const spans = figure.getByRole("listitem");
    expect((await times(spans)).slice(0, 3)).toEqual([
      `0–12${mark}3`,
      `1${mark}1–12${mark}3`,
      `12${mark}3–13`,
    ]);
    // The bars still take the numbers with a point.
    const [norte, waits] = await Promise.all([bar(spans.nth(0)), bar(spans.nth(1))]);
    const scale = norte.width / 12.3;
    near(waits.x, norte.x + 1.1 * scale);
    near(waits.width, 11.2 * scale);

    // A server stopped from 5 to 75.5 s: a span, an instant and a moment.
    await page.goto(`/${lang}/learn/cloud-or-self-hosted/explanation/`);
    const stopped = page.locator("figure").filter({ has: page.getByRole("listitem") });
    expect(await times(stopped.getByRole("listitem"))).toEqual([
      `5–75${mark}5`,
      "78",
      `5${mark}5–16`,
      "0–60",
      `60–75${mark}5`,
      `75${mark}5`,
    ]);
    const moments = stopped.locator("p").filter({ has: page.locator("[aria-hidden=true]") });
    expect(await times(moments)).toEqual(["5", `75${mark}5`]);
    const polls = await bar(stopped.getByRole("listitem").first());
    const back = (await moments.nth(1).locator("[aria-hidden=true] > span").boundingBox())!;
    near(back.x + back.width / 2, polls.x + polls.width);
  }
});

test("in 5.2 no drawing gives an answer away, and each case draws the orders and the second it says", async ({
  page,
}) => {
  for (const [lang, ask, alone, answers, verdict, order, finished, cases] of [
    [
      "es",
      "¿Cuánto ponés en shutdownGraceTime?",
      "Sin el Worker B",
      ["A los 65 s: el intento 2 espera al Worker nuevo.", "A los 36 s."],
      "Así es.",
      "pedido",
      "Terminó: intento",
      [
        ["0, por defecto", 2, 26, "Dos pedidos. orderPart termina a los 26 s"],
        ["10 segundos", 2, 36, "Dos pedidos. orderPart termina a los 36 s"],
        ["25 segundos", 1, 20, "Un solo pedido. orderPart termina a los 20 s"],
      ],
    ],
    [
      "en",
      "What do you set shutdownGraceTime to?",
      "Without Worker B",
      ["At 65 s: attempt 2 waits for the new Worker.", "At 36 s."],
      "That's right.",
      "order",
      "Finished: attempt",
      [
        ["0, the default", 2, 26, "Two orders. orderPart finishes at 26 s"],
        ["10 seconds", 2, 36, "Two orders. orderPart finishes at 36 s"],
        ["25 seconds", 1, 20, "Only one order. orderPart finishes at 20 s"],
      ],
    ],
  ] as const) {
    await page.goto(`/${lang}/learn/production-workers/practice/`);
    await expect(page.locator("figure:visible")).toHaveCount(0);
    for (const answer of answers) await page.getByRole("radio", { name: answer }).check();
    await expect(page.locator("fieldset strong:visible")).toHaveText([verdict, verdict]);
    await expect(row(page.getByRole("figure", { name: alone }), finished)).toHaveText(/45–65$/);

    const group = page.getByRole("group", { name: ask });
    const drawing = group.locator("figure:visible");
    for (const [name, orders, end, said] of cases) {
      await group.getByRole("radio", { name, exact: true }).check();
      await expect(group.locator("[aria-live=polite] p:visible").first()).toContainText(said);
      await expect(row(drawing, order)).toHaveCount(orders);
      await expect(row(drawing, finished)).toHaveText(new RegExp(`–${end}$`));
    }
    await forget(page);
  }
  // Nor does the step to try it: what it has to show waits closed.
  await page.goto("/es/learn/production-workers/recap/");
  const result = page.locator("li details");
  await expect(result.locator("p")).toBeHidden();
  await result.locator("summary").click();
  await expect(result.locator("p")).toContainText(/^No\. .* is cut at 13 s\. .* attempt 2\.$/);
});

// How a row's bar is drawn, and the end drawn over it.
const drawn = (row: Locator) =>
  row.locator("[aria-hidden=true] > span").evaluate((bar) => {
    const { borderStyle, backgroundColor } = getComputedStyle(bar);
    return { borderStyle, backgroundColor, end: getComputedStyle(bar, "::after").borderStyle };
  });

test("a span that ran and whose result was lost is drawn as one that ran, not as a wait", async ({
  page,
}) => {
  await page.goto(explanation("es"));
  const [wait, done] = await Promise.all(
    ["no hay nada que repetir", "crea el presupuesto"].map((text) => drawn(row(timeline(page), text))),
  );
  await options(page).getByRole("radio", { name: "Antes de informar el resultado" }).check();
  const lost = await drawn(row(timeline(page), "crea el presupuesto"));
  // Dashes all round are a wait. A lost result is a bar that ran, closed by a
  // dashed end: the top, the end and the bottom of its last part.
  expect(wait.borderStyle).toBe("dashed");
  expect(lost.borderStyle).toBe("solid");
  expect(lost.end).toBe("dashed dashed dashed none");
  expect(done.end).toBe("none");
  // It ran: it has the fill of a bar that ran, not the empty one of a wait.
  expect(lost.backgroundColor).toBe(done.backgroundColor);
  expect(lost.backgroundColor).not.toBe(wait.backgroundColor);
});

// A bar takes the colour and the dashes of its stroke, and its ::before draws
// them, in front of what crosses the bar.
const outline = (row: Locator) =>
  row.locator("[aria-hidden=true] > span").evaluate((bar) => {
    const own = getComputedStyle(bar);
    const { content, borderTopStyle, borderTopColor, borderTopWidth } = getComputedStyle(
      bar,
      "::before",
    );
    return {
      own: own.borderTopWidth,
      color: own.borderTopColor,
      edge: { content, style: borderTopStyle, color: borderTopColor, width: borderTopWidth },
      kind: bar.closest("li")!.dataset.as,
      // The colour of the words of its track, which the track itself carries
      // (on the saved one, --saved-text), and of the line of the axis.
      words: getComputedStyle(bar.closest("ol")!.parentElement!).color,
      axis: getComputedStyle(bar.closest("figure")!.querySelector("div[aria-hidden=true]")!)
        .borderBottomColor,
    };
  });

// Rows of pixels of a bar, from the drawing's top left corner. A box and its
// border are drawn on whole pixels, from the one each edge rounds to: the top
// edge is the row Math.round(top), the bottom edge the one above
// Math.round(top + height), the left edge the column Math.round(left), and the
// dashed end of a lost result starts at the column its left edge rounds to.
// - Its top edge, the row below, a row a quarter down, above the bar across one
//   that never ran, and its bottom edge, over its first half. They start 3 px
//   in, past its rounded corner and its anti-aliased end, stop before the
//   middle, where a lost result breaks into dashes, and skip 4 px on either side
//   of the line of a moment.
// - Its left edge, the column Math.round(left), and its right edge, the one
//   before Math.round(right), from 3 px below its top to 3 px above its bottom:
//   away from its rounded corners.
// - Its top and bottom edges over its last part, as long as the dashed end of a
//   lost result, min(24px, 50%), and 3 px short of its end and its corner.
// - Four rows at its middle, from 3 px in to 3 px before its end: the one the
//   bar across is drawn on, the one above it, and the rows two above and two
//   below those.
const across = (row: Locator) =>
  row.locator("[aria-hidden=true] > span").evaluate((bar) => {
    const figure = bar.closest("figure")!;
    const origin = figure.getBoundingClientRect();
    const lines = [...figure.querySelectorAll("p > span[aria-hidden=true] > span")].map(
      (diamond) => {
        const { left, width } = diamond.getBoundingClientRect();
        return left + width / 2;
      },
    );
    const { left, top, width, height } = bar.getBoundingClientRect();
    const right = left + width;
    const columns = Array.from(
      { length: Math.floor(width / 2) - 3 },
      (_, i) => Math.round(left) + 3.5 + i,
    ).filter((x) => lines.every((line) => Math.abs(line - x) > 4));
    // The middle of each pixel from one column to the one before another.
    const between = (from: number, to: number) =>
      Array.from({ length: to - from }, (_, i) => from + 0.5 + i);
    const end = between(Math.round(right - Math.min(24, width / 2)), Math.round(right) - 3);
    const middle = between(Math.round(left) + 3, Math.round(right) - 3);
    const bottom = Math.round(top + height) - 1 - Math.round(top);
    const half = Math.round(height / 2);
    const rows = Array.from({ length: bottom - 5 }, (_, i) => 3 + i);
    const at = (x: number, down: number) => ({
      x: x - origin.left,
      y: Math.round(top) + down + 0.5 - origin.top,
    });
    return [
      ...[0, 1, Math.round(height / 4), bottom].map((down) => columns.map((x) => at(x, down))),
      ...[Math.round(left) + 0.5, Math.round(right) - 0.5].map((x) =>
        rows.map((down) => at(x, down)),
      ),
      ...[0, bottom].map((down) => end.map((x) => at(x, down))),
      ...[half - 3, half - 1, half, half + 2].map((down) => middle.map((x) => at(x, down))),
    ];
  });

test("the stroke of a bar is drawn in its colour, dashed for a wait and thicker for a failure", async ({
  page,
}) => {
  // Tall enough for any drawing.
  await page.setViewportSize({ width: 1440, height: 1400 });
  const strokes = new Map<string, string>();
  // On a screen of one pixel per px a border is drawn on whole pixels: 1.5px
  // as 1, and 2.5px as 2.
  for (const [path, choice, text, style, width] of [
    ["/es/learn/timeouts/practice/", "", "sin trabajo", "dashed", "1px"],
    ["/es/learn/timeouts/practice/", "", "intento 2", "solid", "1px"],
    ["/es/learn/durable-execution/explanation/", "Antes de informar el resultado", "crea el presupuesto", "solid", "1px"],
    ["/es/learn/timeouts/practice/", "", "vence el plazo", "solid", "2px"],
    ["/es/learn/retries/explanation/", "", "intento 5", "solid", "2px"],
    ["/es/learn/schedules/practice/", "'SKIP'", "descartado", "solid", "1px"],
  ] as const) {
    await page.goto(path);
    if (choice) await options(page).getByRole("radio", { name: choice, exact: true }).check();
    const figure = page.locator("main figure:visible");
    const { own, color, edge, kind, words, axis } = await outline(row(figure, text).first());
    // What the reader sees, first: the stroke all along the top edge, or dashes
    // and gaps for a wait; a second row of it for a failure; and not inside.
    const parts = await across(row(figure, text).first());
    const colors = await painted(
      row(figure, text).first().locator("xpath=ancestor::figure"),
      parts.flat(),
    );
    let read = 0;
    const [first, second, within, last, side, far, endTop, endBottom, over, upper, lower, under] =
      parts.map((part) => colors.slice(read, (read += part.length)));
    const [top] = parts;
    expect(top.length, text).toBeGreaterThan(style === "dashed" ? 5 : 1);
    if (style === "dashed") {
      expect(first, text).toContain(edge.color);
      expect(first.filter((pixel) => pixel !== edge.color), text).not.toEqual([]);
    } else expect(first, text).toEqual(top.map(() => edge.color));
    if (width === "2px") expect(second, text).toEqual(top.map(() => edge.color));
    else expect(second, text).not.toContain(edge.color);
    expect(within, text).not.toContain(edge.color);
    // Its bottom edge and its ends as its top. The end of a wait breaks into
    // dashes, and so does the end of a lost result: at 1 px a dash measured 3 px
    // and a gap 1 to 2 px along an edge, 2 px and 2 to 3 px down one, so the 4
    // columns of the shortest end and the 10 rows of an edge hold both.
    expect(endTop.length, text).toBeGreaterThan(kind === "lost" ? 3 : 0);
    expect(far.length, text).toBeGreaterThan(9);
    for (const [where, pixels, dashed] of [
      ["bottom", last, style === "dashed"],
      ["left", side, style === "dashed"],
      ["right", far, style === "dashed" || kind === "lost"],
      ["end, top", endTop, style === "dashed" || kind === "lost"],
      ["end, bottom", endBottom, style === "dashed" || kind === "lost"],
    ] as const)
      if (dashed) {
        expect(pixels, `${text}, ${where}`).toContain(edge.color);
        expect(pixels.filter((pixel) => pixel !== edge.color), `${text}, ${where}`).not.toEqual([]);
      } else expect(pixels, `${text}, ${where}`).toEqual(pixels.map(() => edge.color));
    // The bar across one that never ran starts at the middle, where the line
    // of its rail does: it is one row, the one below the middle, all the
    // stroke's colour from end to end, and the row above it is the fill. Moved
    // up by half of itself it fell between the two, and both were a blur. Two
    // rows away, and in a bar that ran, there is only the fill.
    const fill = within[0];
    expect(upper.length, text).toBeGreaterThan(3);
    expect([...over, ...upper, ...under], `${text}, middle`).toEqual(
      [...over, ...upper, ...under].map(() => fill),
    );
    expect(lower, `${text}, across`).toEqual(
      lower.map(() => (kind === "skipped" ? edge.color : fill)),
    );
    // Then how: the ::before draws it, and the bar's own border is none.
    expect(own, text).toBe("0px");
    expect(edge, text).toEqual({ content: '""', style, color, width });
    // And whose colour: a bar that ran, or never ran, has that of the words of
    // its track; a wait above the line, that of the line of the axis
    // (--control-border), and not that of the words.
    if (style === "dashed") {
      expect(edge.color, text).toBe(axis);
      expect(edge.color, text).not.toBe(words);
    } else expect(edge.color, text).toBe(words);
    strokes.set(text, edge.color);
  }
  // A lost result is drawn in the colour of a run that worked, above the line
  // as it is, and a wait is not.
  expect(strokes.get("crea el presupuesto")).toBe(strokes.get("intento 2"));
  expect(strokes.get("sin trabajo")).not.toBe(strokes.get("crea el presupuesto"));
});

test("a span whose Worker died halfway says so, and its bar ends in a slanted cut", async ({ page }) => {
  for (const [lang, said, attempt, kinds] of [
    [
      "es",
      "Se cortó a la mitad: el Worker murió antes de terminar",
      "intento 1",
      ["Falló o se cortó", "Terminó"],
    ],
    [
      "en",
      "It was cut off halfway: the Worker died before it finished",
      "attempt 1",
      ["Failed or was cut short", "Finished"],
    ],
  ] as const) {
    await page.goto(`/${lang}/learn/timeouts/`);
    const figure = page.locator("main figure").filter({ has: page.getByRole("list") });
    const legend = figure.locator("[aria-hidden=true] > li:visible");
    await expect(legend).toHaveText([...kinds, said]);
    const cut = row(figure, attempt).first();
    await expect(cut).toHaveText(`${said}: ${attempt} 0–3`);
    // Half a disc and the outline of the rest, in the legend and beside its
    // words: no kind of its own drawing, and not a lost result, has them.
    const paths = (icon: Locator) =>
      icon.locator("path").evaluateAll((all) => all.map((path) => path.getAttribute("d")));
    expect(await paths(cut)).toEqual(["M8 2a6 6 0 0 0 0 12Z", "M8 2a6 6 0 0 1 0 12"]);
    expect(await paths(legend.last())).toEqual(await paths(cut));
    expect(await paths(legend.nth(0))).not.toEqual(await paths(cut));
  }

  // Its top edge reaches the instant it was cut, and its bottom edge stops
  // before it. A bar that finished has both, so its corner is no cut.
  for (const width of [1440, 320, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/es/learn/timeouts/practice/");
    const figure = timeline(page);
    const edges = async (text: string) => {
      const origin = (await figure.boundingBox())!;
      const { x, y, width, height } = await bar(row(figure, text).first());
      const left = Math.round(x) + 3.5 - origin.x;
      const end = Math.round(x + width) - 2.5 - origin.x;
      const top = Math.round(y) + 0.5 - origin.y;
      const bottom = Math.round(y + height) - 0.5 - origin.y;
      return painted(figure, [
        { x: left, y: top },
        { x: end, y: top },
        { x: left, y: bottom },
        { x: end, y: bottom },
      ]);
    };
    const { edge } = await outline(row(figure, "intento 1").first());
    expect(edge.style).toBe("solid");
    const surface = "rgb(224, 239, 250)";
    expect(await edges("intento 1"), `at ${width} px`).toEqual([edge.color, edge.color, edge.color, surface]);
    expect(await edges("intento 2"), `at ${width} px`).toEqual(Array(4).fill(edge.color));
  }
  // Its long text takes two lines on a phone, of about the same length.
  const lengths = await extents(timeline(page).locator("[aria-hidden=true] > li:visible").last());
  expect(lengths).toHaveLength(2);
  expect(Math.min(...lengths) / Math.max(...lengths)).toBeGreaterThan(0.6);
});

// The colour of a bar's stroke, and of the surface behind it.
const stroke = (row: Locator) =>
  row.locator("[aria-hidden=true] > span").evaluate((bar) => {
    let parent = bar.parentElement!;
    while (getComputedStyle(parent).backgroundColor === "rgba(0, 0, 0, 0)")
      parent = parent.parentElement!;
    return [getComputedStyle(bar).borderTopColor, getComputedStyle(parent).backgroundColor];
  });

test("the span that worked is drawn as strongly as the ones that failed, on both sides of the line", async ({
  page,
}) => {
  // Above the line, five attempts fail and the sixth orders the part. Below it,
  // the service counts a failure and a success.
  for (const [path, title, failed, done, below] of [
    ["/es/learn/retries/explanation/", "proveedor caído", "intento 5", "intento 6", false],
    ["/es/learn/timeouts/practice/", "Worker muere", "vence el plazo", "intento 2", true],
  ] as const) {
    await page.goto(path);
    const figure = page.locator("figure:visible").filter({ hasText: title });
    const [failure, success] = await Promise.all(
      [failed, done].map((text) => stroke(row(figure, text).last())),
    );
    expect(await saved(row(figure, done).last())).toBe(below);
    expect(contrast(...success)).toBeGreaterThanOrEqual(contrast(...failure));
  }
});

test("with forced colours the check of a span that worked still shows on its disc", async ({
  page,
}) => {
  // Forced colours paint the disc in the colour of the text: the check must not
  // be painted alike, or only a disc is left. In the legend, and in a label on
  // each side of the line, with light text on dark and dark text on light.
  for (const colorScheme of ["dark", "light"] as const) {
    await page.emulateMedia({ forcedColors: "active", colorScheme });
    await page.goto("/es/learn/timeouts/practice/");
    const marks = timeline(page).locator("svg:has([data-cut]):visible");
    expect(await marks.count()).toBeGreaterThan(2);
    for (const mark of await marks.all()) {
      const [disc, check] = await mark.evaluate((element) => [
        getComputedStyle(element.querySelector("[data-fill]")!).fill,
        getComputedStyle(element.querySelector("[data-cut]")!).stroke,
      ]);
      expect(contrast(disc, check), `${colorScheme}: ${check} on ${disc}`).toBeGreaterThanOrEqual(3);
    }
  }
});

// Every page with a timeline, or with a moment in one, read from the Spanish
// text of the lessons. Bars sit by their times, which both languages share.
const pages = (tag: string) =>
  readdirSync("src/content/lessons")
    .filter((file) => file.endsWith(".es.mdx"))
    .flatMap((file) =>
      readFileSync(`src/content/lessons/${file}`, "utf8")
        .split('<Stage name="')
        .filter((stage) => stage.includes(tag))
        .map((stage) => {
          const name = stage.slice(0, stage.indexOf('"'));
          return `/es/learn/${file.replace(".es.mdx", "")}/${name === "idea" ? "" : `${name}/`}`;
        }),
    );
const drawings = pages("<Timeline");

// The bars that start before their rail or end after it, of the timelines shown.
const outside = (page: Page) =>
  page.locator("main").evaluate((main) =>
    [...main.querySelectorAll(":is(li, p) > span[aria-hidden=true]")]
      .filter((plot) => plot.getClientRects().length)
      .filter((plot) => {
        const rail = plot.getBoundingClientRect();
        const start = rail.left + parseFloat(getComputedStyle(plot).paddingLeft);
        const bar = plot.firstElementChild!.getBoundingClientRect();
        return bar.left < start - 0.5 || bar.right > rail.right + 0.5;
      })
      .map((plot) => `${location.pathname} ${plot.parentElement!.textContent}`),
  );

// The axis whose ends are not those of every rail, the drawings that scroll
// sideways, and the rails beside their words shorter than 17rem, of the
// timelines shown.
const offAxis = (page: Page) =>
  page.locator("main").evaluate((main) =>
    [...main.querySelectorAll("figure:has(li > span[aria-hidden=true])")]
      .filter((figure) => figure.getClientRects().length)
      .flatMap((figure) => {
        const found: string[] = [];
        const ticks = [...figure.querySelectorAll("div[aria-hidden=true] > span")];
        const first = ticks[0].getBoundingClientRect().left;
        const last = ticks[ticks.length - 1].getBoundingClientRect().right;
        for (const plot of figure.querySelectorAll(":is(li, p) > span[aria-hidden=true]")) {
          const rail = plot.getBoundingClientRect();
          const start = rail.left + parseFloat(getComputedStyle(plot).paddingLeft);
          if (Math.abs(start - first) > 0.5 || Math.abs(rail.right - last) > 0.5)
            found.push(`axis ${first}–${last}, rail ${start}–${rail.right}`);
          const words = plot.parentElement!.firstElementChild!.getBoundingClientRect();
          if (words.bottom > rail.top && rail.right - start < 17 * 16 - 0.5)
            found.push(`a rail of ${rail.right - start} px beside its words`);
        }
        const chart = ticks[0].parentElement!.parentElement!;
        for (const box of [figure, chart])
          if (box.scrollWidth > box.clientWidth) found.push("it scrolls sideways");
        return found.map(
          (problem) => `${location.pathname} ${figure.textContent!.slice(0, 40)}: ${problem}`,
        );
      }),
  );

// At 768 px a drawing has room for its words beside the bars, but not much: the
// rail is often as short as it may be.
for (const width of [320, 768, 1440]) {
  test(`no bar of any timeline leaves its rail, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    expect(drawings.length).toBeGreaterThan(15);
    const found: string[] = [];
    for (const path of drawings) {
      await page.goto(path);
      found.push(...(await outside(page)), ...(await offAxis(page)));
      // The timelines of the options that are not chosen yet.
      for (const radio of await options(page).getByRole("radio").all()) {
        await radio.check();
        found.push(...(await outside(page)), ...(await offAxis(page)));
      }
    }
    expect(found).toEqual([]);

    // An instant at 0 starts at the axis, and one at the end stops at it.
    for (const [path, text, at] of [
      ["/es/learn/production-workers/", "pedido 1", "left"],
      ["/es/learn/idempotency/explanation/", "charge-2", "right"],
    ] as const) {
      await page.goto(path);
      const plot = page
        .getByRole("listitem")
        .filter({ hasText: text })
        .locator(":scope > span[aria-hidden=true]");
      const rail = await plot.evaluate((element) => {
        const { left, right } = element.getBoundingClientRect();
        return { left: left + parseFloat(getComputedStyle(element).paddingLeft), right };
      });
      const instant = (await plot.locator("span").boundingBox())!;
      expect(instant.width).toBe(10);
      if (at === "left") near(instant.x, rail.left);
      else near(instant.x + instant.width, rail.right);
    }
  });
}

// The colour of the line of a moment.
const line = "rgb(95, 125, 157)";

// Every page with a moment, and the drawings shown with one.
const moments = pages("<Moment");
const withMoments = (page: Page) =>
  page.locator("main figure:visible").filter({ has: page.locator("p > span[aria-hidden=true]") });
// Runs a check on a page, and again behind each of its choices. The first one is
// the first that shows a drawing: the cases of a page may start closed.
const everyChoice = async (
  page: Page,
  path: string,
  check: (first: boolean) => Promise<void>,
) => {
  let first = true;
  const look = async () => {
    await check(first);
    if (await withMoments(page).count()) first = false;
  };
  await page.goto(path);
  await look();
  for (const radio of await options(page).getByRole("radio").all()) {
    await radio.check();
    await look();
  }
};

// Where the line of each moment shown is, drawn by its rail, and where its time
// is on the axis.
const crossings = (page: Page) =>
  page.locator("main").evaluate((main) =>
    [...main.querySelectorAll<HTMLElement>("figure p:has(> span[aria-hidden=true])")]
      .filter((moment) => moment.getClientRects().length)
      .map((moment) => {
        const figure = moment.closest("figure")!;
        const axis = figure.querySelector("div[aria-hidden=true]")!.getBoundingClientRect();
        const at = Number(moment.style.getPropertyValue("--from"));
        const time = axis.left + (axis.width * at) / Number(figure.style.getPropertyValue("--end"));
        const plot = moment.querySelector("span[aria-hidden=true]")!;
        const { left, width } = getComputedStyle(plot, "::after");
        const line = plot.getBoundingClientRect().left + parseFloat(left) + parseFloat(width) / 2;
        return { at, time, line };
      }),
  );
// The middle of every rail that no bar or other moment comes near at the time of
// a moment, from the drawing's top left corner: there only its line is drawn.
const bare = (figure: Locator) =>
  figure.evaluate((figure: HTMLElement) => {
    const origin = figure.getBoundingClientRect();
    const axis = figure.querySelector("div[aria-hidden=true]")!.getBoundingClientRect();
    const end = Number(figure.style.getPropertyValue("--end"));
    const times = [...figure.querySelectorAll<HTMLElement>("p:has(> span[aria-hidden=true])")].map(
      (moment) => axis.left + (axis.width * Number(moment.style.getPropertyValue("--from"))) / end,
    );
    return times.flatMap((x) =>
      [...figure.querySelectorAll("li > span[aria-hidden=true]")]
        .filter((plot) => {
          const bar = plot.firstElementChild!.getBoundingClientRect();
          const far = (left: number, right: number) => right < x - 6 || left > x + 6;
          return (
            far(bar.left, bar.right) && times.every((other) => other === x || far(other, other))
          );
        })
        .map((plot) => {
          const { top, height } = plot.getBoundingClientRect();
          return {
            at: `${location.pathname} ${plot.closest("li")!.textContent} at ${x}`,
            x: x - origin.left,
            y: top + height / 2 - origin.top,
          };
        }),
    );
  });
// Every pixel at the time of each moment, from the top of its drawing to its
// tracks: its title, its legend and its axis.
const column = (figure: Locator) =>
  figure.evaluate((figure: HTMLElement) => {
    const origin = figure.getBoundingClientRect();
    const axis = figure.querySelector("div[aria-hidden=true]")!.getBoundingClientRect();
    const tracks = figure.querySelector("div:has(> p > span[aria-hidden=true])")!;
    const height = Math.floor(tracks.getBoundingClientRect().top - origin.top);
    const end = Number(figure.style.getPropertyValue("--end"));
    return [...figure.querySelectorAll<HTMLElement>("p:has(> span[aria-hidden=true])")].flatMap(
      (moment) => {
        const at = Number(moment.style.getPropertyValue("--from"));
        const x = axis.left + (axis.width * at) / end - origin.left;
        return Array.from({ length: height }, (_, y) => ({ x, y }));
      },
    );
  });
// How many of those pixels the line of a moment paints: the colour of the line
// with it, and another without it. The axis is that colour already.
const above = async (figure: Locator) => {
  const points = await column(figure);
  const shown = await painted(figure, points);
  const style = await figure.page().addStyleTag({
    content: "figure p > span[aria-hidden=true]::after { visibility: hidden }",
  });
  const hidden = await painted(figure, points);
  await style.evaluate((style) => (style as HTMLStyleElement).remove());
  return points.filter((point, i) => shown[i] === line && hidden[i] !== line).length;
};

// Half of the pages with a moment each, so that each test stays short.
const half = (part: number) =>
  moments.filter((path, index) => index < moments.length / 2 === (part === 0));

for (const width of [1440, 390])
  for (const part of [0, 1])
    test(`the line of every moment crosses the rails at its time on the axis, and nothing of it shows above them, at ${width} px, in half ${part + 1} of the lessons`, async ({
      page,
    }) => {
      expect(moments.length).toBeGreaterThan(8);
      // Tall enough for any drawing.
      await page.setViewportSize({ width, height: 1400 });
      const found: { at: number; time: number; line: number }[] = [];
      const drawn: { at: string; colors: string[] }[] = [];
      const heads: { at: string; count: number }[] = [];
      for (const path of half(part))
        await everyChoice(page, path, async (first) => {
          found.push(...(await crossings(page)));
          for (const figure of await withMoments(page).all()) {
            // On a rail, the line is painted at the time, and not 3 px to either side.
            const points = await bare(figure);
            const colors = await painted(
              figure,
              points.flatMap(({ x, y }) => [-3, 0, 3].map((aside) => ({ x: x + aside, y }))),
            );
            drawn.push(
              ...points.map(({ at }, i) => ({ at, colors: colors.slice(3 * i, 3 * i + 3) })),
            );
            // Above the tracks, nothing of it. Looked at once for each page, on the
            // drawings it shows first: one rule cuts the line of every drawing.
            if (first)
              heads.push({
                at: `${path} ${await figure.locator("figcaption").textContent()}`,
                count: await above(figure),
              });
          }
        });
      expect(found.length).toBeGreaterThan(half(part).length);
      for (const { at, time, line } of found)
        expect(Math.abs(line - time), `${at} at ${width} px`).toBeLessThanOrEqual(0.5);
      expect(drawn.length).toBeGreaterThan(half(part).length);
      for (const {
        at,
        colors: [before, on, after],
      } of drawn) {
        expect(on, at).toBe(line);
        expect([before, after], at).not.toContain(line);
      }
      expect(heads.length).toBeGreaterThanOrEqual(half(part).length);
      for (const { at, count } of heads) expect(count, at).toBe(0);
    });

test("with forced colours the line of a moment and its diamond still show", async ({ page }) => {
  // Forced colours paint every background in the colour of the page, and the
  // line is one: it would vanish, and cut every rail it crosses.
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const colorScheme of ["dark", "light"] as const) {
    await page.emulateMedia({ forcedColors: "active", colorScheme });
    await page.goto("/es/learn/timeouts/practice/");
    const figure = timeline(page);
    // Below the middle of each bare rail, away from its hairline: the line, and
    // 3 px aside, the page. Then the middle of the diamond, and the page beside it.
    const pairs = (await bare(figure)).map(({ at, x, y }) => ({
      at,
      on: { x, y: y + 5 },
      off: { x: x + 3, y: y + 5 },
    }));
    expect(pairs.length).toBeGreaterThan(1);
    const origin = (await figure.boundingBox())!;
    const diamond = (await figure.locator("p > [aria-hidden=true] > span").boundingBox())!;
    const [x, y] = [diamond.x + diamond.width / 2 - origin.x, middle(diamond) - origin.y];
    pairs.push({ at: "diamond", on: { x, y }, off: { x: x + 12, y: y + 5 } });
    const colors = await painted(figure, pairs.flatMap(({ on, off }) => [on, off]));
    for (const [i, { at }] of pairs.entries())
      expect(
        contrast(colors[2 * i], colors[2 * i + 1]),
        `${colorScheme}: ${at}`,
      ).toBeGreaterThanOrEqual(3);
  }
});

// What is drawn on top at a point of a timeline, after bringing it into view.
type Box = { x: number; y: number; width: number; height: number };
const onTop = async (target: Locator, x: number, y: (box: Box) => number) => {
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  return target.evaluate(
    (element, [x, y]) => element === document.elementFromPoint(x, y),
    [x, y(box)],
  );
};
// Where the line of a moment crosses the rails.
const instant = async (moment: Locator) => {
  const diamond = (await moment.locator("[aria-hidden=true] > span").boundingBox())!;
  return diamond.x + diamond.width / 2;
};
const middle = (box: Box) => box.y + box.height / 2;

test("the line of a moment passes behind the bars it crosses, on a phone behind their stroke alone, and behind the name of a track", async ({
  page,
}) => {
  // What is in front of the line where it crosses a bar: on a desktop the whole
  // bar, and on a phone the layer that draws its stroke, with its fill behind
  // the line (the tests below look at what is painted there).
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(explanation("es"));
    await options(page).getByRole("radio", { name: "Antes de informar el resultado" }).check();
    const figure = timeline(page);
    const x = await instant(
      figure.getByRole("paragraph").filter({ hasText: "muere el Worker A" }),
    );
    // A long bar it crosses in the middle, and a short one that ends where it passes.
    const bar = (text: string) => row(figure, text).locator("[aria-hidden=true] > span");
    expect(await onTop(bar("vence el plazo"), x, middle)).toBe(true);
    expect(await onTop(bar("crea el presupuesto"), x - 0.75, middle)).toBe(true);
  }

  // Beside a short label, the line of words hides it from one side to the other.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/es/learn/heartbeat/");
  const figure = page.locator("figure").filter({ hasText: "Con Heartbeat" });
  const x = await instant(figure.getByRole("paragraph").filter({ hasText: "muere el Worker A" }));
  const label = (await row(figure, "sin trabajo").locator(":scope > span").first().boundingBox())!;
  expect(label.x + label.width).toBeLessThan(x - 10);
  expect(await onTop(row(figure, "sin trabajo"), x, (box) => box.y + 12)).toBe(true);
});

// Where the instant of each moment, at the middle of its diamond, is in a bar
// that covers it, from the drawing's top left corner. A third down the bar is
// below its stroke, and above the stroke across a bar that never ran.
const covered = (figure: Locator) =>
  figure.evaluate((figure) => {
    const origin = figure.getBoundingClientRect();
    return [...figure.querySelectorAll("p > span[aria-hidden=true] > span")].flatMap((diamond) => {
      const { left, width } = diamond.getBoundingClientRect();
      const x = left + width / 2;
      return [...figure.querySelectorAll("li > span[aria-hidden=true] > span")]
        .filter((bar) => {
          const { left, right } = bar.getBoundingClientRect();
          return left < x - 3 && right > x + 3;
        })
        .map((bar) => {
          const { top, height } = bar.getBoundingClientRect();
          return {
            at: `${location.pathname} ${bar.closest("li")!.textContent}`,
            x: x - origin.left,
            y: top + height / 3 - origin.top,
          };
        });
    });
  });

// A long bar a moment crosses, in each of its colours, and the page it is on.
const crossed = [
  ["/es/learn/durable-execution/explanation/", "intento 1, vence el plazo"],
  ["/es/learn/timeouts/practice/", "vence el plazo"],
  ["/es/learn/worker-versioning/", "ejecuta workflows-1.0.ts"],
  ["/es/learn/worker-versioning/", "espera la aprobación"],
] as const;

// A page renamed, or a moment taken out of it, would leave its bar unchecked.
test("every page with a long bar a moment crosses has a moment", () => {
  for (const [path] of crossed) expect(moments, path).toContain(path);
});

for (const [width, part] of [
  [390, 0],
  [390, 1],
  [320, 0],
  [320, 1],
] as const)
  test(`on a phone the line of a moment shows on every bar it crosses, at ${width} px, in half ${part + 1} of the lessons`, async ({
    page,
  }) => {
    // Tall enough for any drawing.
    await page.setViewportSize({ width, height: 1400 });
    const found: { at: string; color: string }[] = [];
    for (const path of half(part))
      await everyChoice(page, path, async () => {
        for (const figure of await withMoments(page).all()) {
          const points = await covered(figure);
          const colors = await painted(figure, points);
          found.push(...points.map(({ at }, i) => ({ at, color: colors[i] })));
        }
      });
    for (const [path, text] of crossed.filter(([lesson]) => half(part).includes(lesson)))
      expect(
        found.some(({ at }) => at.startsWith(`${path} `) && at.includes(text)),
        `${text} on ${path}`,
      ).toBe(true);
    for (const { at, color } of found) expect(color, `${at} at ${width} px`).toBe(line);
  });

test("on a phone a short bar that ends where the line of a moment passes stays a box", async ({
  page,
}) => {
  // It looks the same with the line and without it: the line runs beside its
  // stroke, not over it. Its rounded corners let what is behind them show, as
  // they always did.
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(explanation("es"));
    await options(page).getByRole("radio", { name: "Antes de informar el resultado" }).check();
    const bar = row(timeline(page), "crea el presupuesto").locator("[aria-hidden=true] > span");
    await bar.scrollIntoViewIfNeeded();
    const box = (await bar.boundingBox())!;
    const [x, y] = [Math.ceil(box.x), Math.ceil(box.y) + 2];
    const clip = {
      x,
      y,
      width: Math.floor(box.x + box.width) - x,
      height: Math.floor(box.y + box.height) - 2 - y,
    };
    const drawn = await page.screenshot({ clip });
    await page.addStyleTag({
      content: "figure p > span[aria-hidden=true]::after { visibility: hidden }",
    });
    expect((await page.screenshot({ clip })).equals(drawn), `at ${width} px`).toBe(true);
  }
});

test("a start that never began is crossed, as its icon is, and not drawn as one that worked", async ({
  page,
}) => {
  await page.goto("/es/learn/schedules/practice/");
  await options(page).getByRole("radio", { name: "'SKIP'", exact: true }).check();
  const figure = timeline(page);
  // The stroke across a bar, if it has one.
  const across = (row: Locator) =>
    row
      .locator("[aria-hidden=true] > span")
      .evaluate((bar) => getComputedStyle(bar, "::after").borderTopStyle);
  expect(await across(row(figure, "descartado").first())).toBe("solid");
  expect(await across(figure.getByRole("listitem").first())).toBe("none");
  await expect(figure.getByRole("listitem").first()).toHaveText("Terminó: 0–25");
});

// The words of a span, without its time.
const words = (figure: Locator, text: string) =>
  row(figure, text).locator(":scope > span").first();
const lines = (label: Locator) =>
  label.evaluate((element) => {
    const { lineHeight } = getComputedStyle(element);
    return Math.round(element.getBoundingClientRect().height / parseFloat(lineHeight));
  });
// The words of every span and moment of a drawing.
const allWords = (figure: Locator) =>
  figure.locator("li > span:first-child, p:has(> [aria-hidden=true]) > span:first-child");
// Where a label could end: it starts at the left, so its words do not say it.
const rooms = (labels: Locator) =>
  labels.evaluateAll((elements: HTMLElement[]) =>
    elements.map((label) => {
      label.style.width = "100%";
      const { left, right } = label.getBoundingClientRect();
      label.style.width = "";
      return { left, right };
    }),
  );
// Where each line of a label's words starts, after its icon.
const starts = (label: Locator) =>
  label.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    range.setStartAfter(element.querySelector("svg")!);
    const height = parseFloat(getComputedStyle(element).lineHeight);
    const found: { top: number; left: number }[] = [];
    for (const { top, left, width } of range.getClientRects()) {
      if (!width) continue;
      const line = found.find((other) => Math.abs(other.top - top) < height / 2);
      if (line) line.left = Math.min(line.left, left);
      else found.push({ top, left });
    }
    return found.map(({ left }) => left);
  });

test("on a desktop the words of a timeline fit beside it, and all of them get the same room", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // What two designers saw take two lines.
  for (const [path, choice, labels] of [
    ["/es/learn/durable-execution/explanation/", "", ["crea el presupuesto y lo informa"]],
    [
      "/es/learn/durable-execution/explanation/",
      "Antes de informar el resultado",
      ["intento 1, vence el plazo", "intento 2, resultado guardado"],
    ],
    [
      "/es/learn/idempotency/explanation/",
      "",
      [
        "cobra, y nadie usa su respuesta",
        "cobra, y su resultado se guarda",
        "intento 1, vence el plazo",
      ],
    ],
    [
      "/en/learn/idempotency/explanation/",
      "",
      ["charges, and nobody uses its answer", "attempt 1, runs out of time"],
    ],
    [
      "/es/learn/child-workflows/",
      "",
      ["las otras 10, una por una", "12 ActivityTaskScheduled", "12 ActivityTaskCompleted"],
    ],
    ["/en/learn/child-workflows/", "", ["one at a time"]],
    ["/es/learn/find-and-follow/explanation/", "", ["POST /repairs inicia el Workflow"]],
    ["/es/learn/worker-versioning/", "", ["ejecuta workflows-1.0.ts", "ejecuta workflows-2.0.ts"]],
  ] as const) {
    await page.goto(path);
    if (choice) await options(page).getByRole("radio", { name: choice }).check();
    const figure = page.locator("main figure:visible").filter({ has: page.getByRole("list") });
    for (const label of labels) expect(await lines(words(figure, label)), label).toBe(1);
  }

  // Every row has the same room for its words, whatever the time beside them.
  const drawing = page.locator("main figure:visible").filter({ has: page.getByRole("list") });
  const room = await rooms(allWords(drawing));
  expect(room.length).toBeGreaterThan(5);
  expect(new Set(room.map(({ right }) => right)).size).toBe(1);
});

// Where the rail of a drawing starts, and how long it is.
const rail = (figure: Locator) =>
  figure
    .locator("li > span[aria-hidden=true]")
    .first()
    .evaluate((plot) => {
      const { left, width } = plot.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(plot).paddingLeft);
      return { x: left + gap, length: width - gap };
    });
// The rail beside the words: a drawing keeps its padding on both sides and a gap
// before the rail, and the rest is the side of the words, their times and the
// gaps between them.
const beside = (drawing: number, side: number) => drawing - side - 2 * 20 - 8;
// The rail before the words took only what they need: their side grew with the
// drawing, from 40% to 57% of it, whatever the words.
const before = (drawing: number) =>
  beside(drawing, Math.min(Math.max(0.4 * drawing, drawing - 320), 0.57 * drawing));

test("short words leave every timeline the same rail, as long as 40% of the drawing for them allows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const found: { x: number; length: number; width: number; time: number }[] = [];
  for (const [path, count] of [
    ["/es/learn/retries/explanation/", 2],
    ["/es/learn/heartbeat/", 1],
  ] as const) {
    await page.goto(path);
    const figures = page.locator("main figure:visible").filter({ has: page.getByRole("list") });
    for (let index = 0; index < count; index++) {
      const figure = figures.nth(index);
      const times = await figure
        .locator("li > span:nth-child(2)")
        .evaluateAll((spans) => spans.map((span) => span.getBoundingClientRect().width));
      found.push({
        ...(await rail(figure)),
        width: (await figure.boundingBox())!.width,
        time: Math.max(...times),
      });
    }
  }
  // Times of different widths, and still one rail.
  expect(new Set(found.map(({ time }) => time)).size).toBeGreaterThan(1);
  for (const { x, length, width } of found) {
    expect(x).toBeCloseTo(found[0].x, 1);
    expect(length).toBeCloseTo(beside(width, 0.4 * width), 1);
  }
});

test("words that need more room than 40% of the drawing get just what they need, and the rail the rest", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/learn/worker-versioning/");
  const figure = page.locator("main figure:visible").filter({ has: page.getByRole("list") });
  const width = (await figure.boundingBox())!.width;
  const { length } = await rail(figure);
  expect(length).toBeLessThan(beside(width, 0.4 * width) - 1);
  expect(length).toBeGreaterThan(before(width) - 0.05);
  // The widest label, on one line, ends where its column does.
  const labels = allWords(figure);
  const ends = await labels.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().right),
  );
  const widest = ends.indexOf(Math.max(...ends));
  expect(await lines(labels.nth(widest))).toBe(1);
  near(ends[widest], (await rooms(labels))[widest].right);
});

test("on a phone the line of a moment hides behind the name of a track, and under the axis", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/es/learn/heartbeat/");
  const figure = page.locator("figure").filter({ hasText: "Con Heartbeat" });
  const moment = figure.getByRole("paragraph").filter({ hasText: "muere el Worker A" });
  const x = await instant(moment);
  // Beside a short name, the name hides it from one side of the drawing to the other.
  const name = figure.getByRole("paragraph").filter({ hasText: /^Worker B$/ });
  const end = await name.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect().right;
  });
  expect(end).toBeLessThan(x - 10);
  expect(await onTop(name, x, middle)).toBe(true);
  // The tracks start a little below the axis, and the line with them: a piece of
  // it under the axis would pass for a tick.
  expect(await onTop(moment.locator("xpath=.."), x, (box) => box.y + 2)).toBe(true);
});

// Where each line of a label's words starts and ends, after its icon.
const extents = (label: Locator) =>
  label.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    range.setStartAfter(element.querySelector("svg")!);
    const height = parseFloat(getComputedStyle(element).lineHeight);
    const found: { top: number; left: number; right: number }[] = [];
    for (const { top, left, right, width } of range.getClientRects()) {
      if (!width) continue;
      const line = found.find((other) => Math.abs(other.top - top) < height / 2);
      if (line) [line.left, line.right] = [Math.min(line.left, left), Math.max(line.right, right)];
      else found.push({ top, left, right });
    }
    return found.map(({ left, right }) => right - left);
  });

test("a label that takes two lines takes two of about the same length, beside its bar and above it", async ({
  page,
}) => {
  // Filled one line at a time, the second would hold a word or two.
  for (const [width, path, text] of [
    [768, "/es/learn/worker-versioning/", "repairDevice en 1.0, sin inspección"],
    [768, "/en/learn/worker-versioning/", "repairDevice on 1.0, no inspection"],
    [320, "/es/learn/child-workflows/", "las otras 10, una por una"],
    [320, "/en/learn/child-workflows/", "the other 10, one at a time"],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    const lengths = await extents(words(page.locator("main"), text));
    expect(lengths, text).toHaveLength(2);
    expect(Math.min(...lengths) / Math.max(...lengths), text).toBeGreaterThan(0.6);
  }
});

test("a label that takes two lines starts both under its first word, not under its icon", async ({
  page,
}) => {
  // On a phone, and beside the bars of a drawing that is not wide enough for them.
  for (const [width, path, text] of [
    [320, "/es/learn/heartbeat/", "bloques 1 a 44, informados"],
    [320, "/es/learn/timeouts/", "intento 1, sin respuesta"],
    [768, "/es/learn/worker-versioning/", "sin inspección"],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    const label = words(page.locator("main"), text);
    const [first, second, ...rest] = await starts(label);
    expect(second).toBeDefined();
    expect(rest).toEqual([]);
    near(second, first);
    const icon = (await label.locator("svg").boundingBox())!;
    expect(first).toBeGreaterThan(icon.x + icon.width);
  }
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  test("options are as tall as the chosen panel, which starts in one place, without JavaScript", async ({
    page,
  }) => {
    // Where an element starts and ends on the page.
    const box = (locator: Locator) =>
      locator.evaluate((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        return { top: top + scrollY, bottom: bottom + scrollY };
      });
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(explanation("es"));
      const group = options(page);
      await expect(group.getByRole("radio")).toHaveCount(2);
      await expect(group.locator("legend")).toHaveText("¿Cuándo muere el Worker A?");
      await expect(group.locator("[aria-live=polite]")).toHaveCount(1);

      const [after, other] = await group.getByRole("radio").all();
      const said = (text: string) => group.getByText(text);
      await expect(after).toBeChecked();
      await expect(said("Ningún Worker la vuelve a ejecutar.")).toBeVisible();
      await expect(said("El presupuesto se crea dos veces.")).toBeHidden();
      await expect(group.locator("figure:visible")).toHaveCount(1);

      // The lesson goes on right under what the chosen panel shows: the first
      // option is the shorter one, and no blank is left for the other.
      const panel = group.locator("[aria-live=polite] > :visible");
      const next = page.locator("#production");
      const space = await next.evaluate((element) => parseFloat(getComputedStyle(element).marginTop));
      const layout = async () => ({
        top: (await box(panel)).top,
        gap: (await box(next)).top - (await box(panel.locator(":scope > :last-child"))).bottom,
      });
      const first = await layout();
      expect(first.gap).toBeGreaterThanOrEqual(0);
      expect(first.gap).toBeLessThanOrEqual(space);

      await other.check();
      await expect(said("El presupuesto se crea dos veces.")).toBeVisible();
      await expect(said("Ningún Worker la vuelve a ejecutar.")).toBeHidden();
      await expect(group.locator("figure:visible")).toHaveCount(1);
      const second = await layout();
      expect(second.top).toBe(first.top);
      expect(second.gap).toBeGreaterThanOrEqual(0);
      expect(second.gap).toBeLessThanOrEqual(space);

      // As wide as the code, beside the notes, on a desktop.
      const fits = (await group.boundingBox())!;
      if (width === 1440) expect(fits.width).toBe(760);
      else expect(fits.x + fits.width).toBeLessThanOrEqual(300);
    }

    // Each of the five options shows its own code, and from the radios Tab goes
    // past it: its lines fit, so it is no Tab stop. The next one is the link to
    // report a mistake, at the end of the stage. None starts open: they answer
    // the questions above them.
    await page.goto("/es/learn/signal-query-update/practice/");
    const messages = page.getByRole("group", { name: "¿Qué le enviás a la reparación 17?" });
    await expect(messages.getByRole("radio", { checked: true })).toHaveCount(0);
    for (const [name, code] of [
      ["Una Query", /^waiting for an answer\s*$/],
      ["Un Update", /^approved\s*$/],
      ["El mismo Update, otra vez", /^WorkflowUpdateFailedError/],
      ["Una Signal", /^signal sent\s*$/],
      ["Los tres, con el Worker detenido", /^ServiceError/],
    ] as const) {
      await messages.getByRole("radio", { name, exact: true }).check();
      await expect(messages.locator("pre:visible")).toHaveText(code);
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "¿Viste un error?" })).toBeFocused();
    }

    // Choosing moves nothing. A name is wider in bold, and in the first lesson
    // it holds code: each keeps that room chosen or not, so the names stay on one
    // line, and every radio and the panel stay where they were.
    for (const [path, ask] of [
      ["/es/learn/schedules/practice/", "¿Qué Overlap Policy tiene el Schedule?"],
      ["/es/learn/child-workflows/practice/", "¿Cómo diagnosticás las doce?"],
    ] as const) {
      await page.goto(path);
      const group = page.getByRole("group", { name: ask });
      const places = [];
      for (const radio of await group.getByRole("radio").all()) {
        await radio.check();
        const names = await group.locator("label").evaluateAll((labels) =>
          labels.map((label) => {
            const { x, y, width, height } = label.getBoundingClientRect();
            const name = label.querySelector("span")!;
            const lines = name.getBoundingClientRect().height / parseFloat(getComputedStyle(name).lineHeight);
            return [x, y + scrollY, width, height, Math.round(lines)];
          }),
        );
        expect(names.map(([, , , , lines]) => lines), path).toEqual([1, 1, 1]);
        const { top } = await box(group.locator("[aria-live=polite] > :visible"));
        places.push(JSON.stringify([names, top]));
      }
      expect(new Set(places).size, path).toBe(1);
    }

    // Under the last one, a table puts the three cases side by side: the time
    // and the Events of each row are those that the output of its case shows.
    const outputs = await page.locator("[class*='_panel'] > pre").allTextContents();
    const rows = page.getByRole("main").getByRole("table").locator("tbody tr");
    await expect(rows).toHaveCount(outputs.length);
    const numbers = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((found) => found[1]);
    for (const [index, output] of outputs.entries()) {
      const [time, events] = await rows.nth(index).locator("td").allTextContents();
      expect(numbers(time.replace(",", "."), /([\d.]+)/g)).toEqual(numbers(output, /in ([\d.]+) s/g));
      expect(numbers(events, /(\d+)/g)).toEqual(numbers(output, /COMPLETED, (\d+) Events/g));
    }
  });
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  test("a group says how many cases it has, and a closed one shows none until one is chosen, without JavaScript", async ({
    page,
  }) => {
    for (const [lang, ask, count, hint] of [
      [
        "es",
        "¿Cómo detenés la reparación 17?",
        "Hay 3 casos. Abrilos todos y compará.",
        "Elegí un caso para ver qué pasó.",
      ],
      [
        "en",
        "How do you stop repair 17?",
        "There are 3 cases. Open them all and compare.",
        "Choose a case to see what happened.",
      ],
    ]) {
      await page.goto(`/${lang}/learn/cancel-or-terminate/practice/`);
      const group = page.getByRole("group", { name: ask });
      await expect(group.getByText(count)).toBeVisible();
      // Not what the lesson says: search leaves it out.
      await expect(group.getByText(count)).toHaveAttribute("data-pagefind-ignore", "");
      await expect(group).toHaveAccessibleDescription(count);
      await expect(group.getByRole("radio", { checked: true })).toHaveCount(0);
      const panels = group.locator("[aria-live=polite]");
      await expect(panels).toHaveText(hint, { useInnerText: true });
      await group.getByRole("radio").first().check();
      await expect(group.getByText(hint)).toBeHidden();
      await expect(panels.locator("figure:visible")).toHaveCount(1);
    }
    // Of two, nobody says "all".
    await page.goto("/es/learn/recover-from-a-bad-deploy/practice/");
    await expect(
      page.getByRole("group", { name: "¿Qué hacés con la 18?" }),
    ).toHaveAccessibleDescription("Hay 2 casos. Abrí los dos y compará.");
    // One that is not closed has no hint to show.
    await page.goto(explanation("es"));
    await expect(options(page).locator("[aria-live=polite] > p")).toHaveCount(0);
  });
});

test("a case that was opened shows an eye while another is open, which moves nothing", async ({
  page,
}) => {
  for (const [lang, ask, name, seen] of [
    ["es", "¿Qué Overlap Policy tiene el Schedule?", "'ALLOW_ALL', como cron", "visto"],
    ["en", "Which Overlap Policy does the Schedule have?", "'ALLOW_ALL', like cron", "seen"],
  ]) {
    await page.goto(`/${lang}/learn/schedules/practice/`);
    const group = page.getByRole("group", { name: ask });
    const [first, second, third] = await group.getByRole("radio").all();
    const labels = () =>
      group.locator("label").evaluateAll((labels) =>
        labels.map((label) => {
          const { x, y, width, height } = label.getBoundingClientRect();
          const eye = getComputedStyle(label.querySelector("svg")!).visibility;
          return { eye, x, y: y + scrollY, width, height };
        }),
      );
    const start = await labels();
    const eyes = async () => {
      const now = await labels();
      expect(now.map((label) => ({ ...label, eye: "hidden" }))).toEqual(start);
      return now.map(({ eye }) => eye);
    };
    // The one that starts open counts, once another one is open.
    expect(await eyes()).toEqual(["hidden", "hidden", "hidden"]);
    await expect(first).toHaveAccessibleName(name);
    await third.check();
    expect(await eyes()).toEqual(["visible", "hidden", "hidden"]);
    await expect(first).toHaveAccessibleName(`${name} (${seen})`);
    await second.check();
    expect(await eyes()).toEqual(["visible", "hidden", "visible"]);
    await first.check();
    expect(await eyes()).toEqual(["hidden", "visible", "visible"]);
    await expect(first).toHaveAccessibleName(name);
    await forget(page);
  }
});

test("the cases of 4.4 start closed, and each one proves an answer to the questions above", async ({
  page,
}) => {
  for (const [lang, ask, ...names] of [
    ["es", "¿Cómo desplegás la 2.0?", "Con Pinned", "Con Auto-Upgrade", "Con Pinned, sin Worker 1.0"],
    ["en", "How do you deploy 2.0?", "With Pinned", "With Auto-Upgrade", "With Pinned, without Worker 1.0"],
  ]) {
    await page.goto(`/${lang}/learn/worker-versioning/practice/`);
    const group = page.getByRole("group", { name: ask });
    const output = group.locator("pre:visible");
    await expect(group.getByRole("radio")).toHaveCount(names.length);
    await expect(output).toHaveCount(0);
    // Who repaired 17, where 18 got stuck, and what charged it in the end.
    for (const [index, proof] of [
      /^Worker 1\.0:\nrepairDevice 18\nrepairDevice 17\n/,
      /^inspectSafety 17\n[^]*'repairDevice' does not match\n/m,
      /^ {2}24 {2}WorkflowTaskScheduled\n\n.* node worker\.ts 1\.0\nchargeCard 18 /m,
    ].entries()) {
      await group.getByRole("radio", { name: names[index], exact: true }).check();
      await expect(output).toHaveText(proof);
    }
    await forget(page);
  }
});

test("in 4.5 each history comes before the question it answers, and shows when 2.0 was deployed", async ({
  page,
}) => {
  for (const [lang, moved, deployed, stuck, waiting] of [
    [
      "es",
      "movida",
      "Acá se desplegó el código nuevo",
      "La reparación 17, después de llegar el repuesto",
      "La reparación 18, a la espera de la aprobación",
    ],
    [
      "en",
      "moved",
      "The new code was deployed here",
      "Repair 17, after the part arrived",
      "Repair 18, waiting for approval",
    ],
  ]) {
    await page.goto(`/${lang}/learn/recover-from-a-bad-deploy/practice/`);
    const main = page.getByRole("main");
    // What 2.0 changed: one line, which charges before it orders the part.
    const line = main.locator("pre code > span", { has: page.getByRole("img", { name: moved }) });
    await expect(line).toHaveText(/^ {2}await chargeCard\(id, price\);/);

    const pieces = main.locator("figure > table, fieldset");
    const order = await pieces.evaluateAll((all) =>
      all.map((each) => each.getAttribute("aria-label") ?? parseInt(each.getAttribute("data-ask")!)),
    );
    expect(order.slice(0, 5)).toEqual([stuck, 1, waiting, 2, 3]);

    // Between the last step of 1.0 and the Signal that 2.0 could not take.
    const rows = pieces.first().locator("tbody tr");
    expect((await rows.allTextContents()).slice(-3)).toEqual([
      expect.stringMatching(/^23/),
      deployed,
      expect.stringMatching(/^27/),
    ]);

    // Then the cases. The repair started with 2.0, and the run that the Reset
    // made, with 1.0 again. Event 4 is where it went, and what tells them apart.
    const cases = pieces.nth(5);
    for (const [index, start] of [
      [deployed, /^1/, /^2/, /^3/, /^4WorkflowTaskCompleted/],
      [/^1/, /^2/, /^3/, /^4WorkflowTaskFailed/],
    ].entries()) {
      await cases.getByRole("radio").nth(index).check();
      const events = cases.locator("tbody tr:visible");
      for (const [row, text] of start.entries()) await expect(events.nth(row)).toHaveText(text);
    }
  }
});

test("on paper every case of a group is there, under its name", async ({ page }) => {
  // As wide as a sheet of A4.
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.goto("/es/learn/schedules/practice/");
  const group = page.getByRole("group", { name: "¿Qué Overlap Policy tiene el Schedule?" });
  const cases = group.locator("[aria-live=polite] > div");
  await expect(cases.locator("visible=true")).toHaveCount(1);
  await page.emulateMedia({ media: "print" });
  await expect(cases.locator("visible=true")).toHaveCount(3);
  await expect(group.getByRole("radio").locator("visible=true")).toHaveCount(0);
  expect(
    await cases.evaluateAll((all) => all.map((each) => getComputedStyle(each, "::before").content)),
  ).toEqual([`"'ALLOW_ALL', como cron"`, `"'SKIP'"`, `"'BUFFER_ONE'"`]);
  // On a grid, Chrome prints the text after a case over the rows it moves to
  // the next page. And a drawing that fits on a page is not cut.
  await expect(page.getByRole("main")).toHaveCSS("display", "block");
  await expect(cases.first().locator("figure")).toHaveCSS("break-inside", "avoid");
  // A reader can print the backgrounds too: the sheet is still white, like
  // what hides a line behind the words of a drawing.
  await expect(page.getByRole("main")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  // Where none starts open, nothing asks to choose one.
  await page.goto("/es/learn/cancel-or-terminate/practice/");
  await expect(page.getByText("Elegí un caso para ver qué pasó.")).toBeHidden();
  await expect(page.locator("fieldset figure:visible")).toHaveCount(3);
});

test("choices on a row are as far apart as any two, and on a phone they are a list", async ({
  page,
}) => {
  await page.goto("/es/learn/schedules/practice/");
  const group = page.getByRole("group", { name: "¿Qué Overlap Policy tiene el Schedule?" });
  for (const width of [1440, 768]) {
    await page.setViewportSize({ width, height: 900 });
    // Where each choice starts and where its name ends, which a column wider
    // than a short name would leave far apart.
    const places = await group.locator("label").evaluateAll((labels) =>
      labels.map((label) => {
        const { left, top } = label.getBoundingClientRect();
        const { right } = label.querySelector(":scope > span")!.getBoundingClientRect();
        return { left, top, end: right };
      }),
    );
    expect(places.map(({ top }) => top)).toEqual(Array(3).fill(places[0].top));
    const gaps = places.slice(1).map(({ left }, index) => left - places[index].end);
    expect(Math.min(...gaps)).toBeGreaterThan(0);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1);
  }
  // On a phone they are a list: each starts where the first does, under it.
  for (const width of [320, 390, 640]) {
    await page.setViewportSize({ width, height: 900 });
    const places = await group
      .locator("label")
      .evaluateAll((labels) => labels.map((label) => label.getBoundingClientRect()));
    expect(places.map(({ left }) => left)).toEqual(Array(3).fill(places[0].left));
    expect(places[1].top).toBeGreaterThanOrEqual(places[0].bottom);
    expect(places[2].top).toBeGreaterThanOrEqual(places[1].bottom);
  }
});

// What each part of the diagram of 0.3 says, what its programs tell the
// service, and the pieces the service holds. The service's pieces come after
// a blank line, so MDX hands them over outside the paragraph.
const diagram = {
  es: {
    said: [
      "Vive dentro de tu aplicación. Acá, en la API del taller.",
      "Otro programa tuyo, que queda corriendo. Tiene tu código y lo ejecuta.",
      "Anota lo que pasa y reparte lo que falta. No tiene tu código.",
      "Lo que ya pasó en cada reparación.",
      "Las tareas que esperan un Worker. Esta se llama repairs.",
    ],
    calls: ["“Empezá la reparación 17.”", "“¿Hay trabajo en la cola repairs?”"],
  },
  en: {
    said: [
      "Lives inside your application. Here, in the workshop's API.",
      "Another program of yours, which keeps running. It has your code and runs it.",
      "Records what happens and hands out what is left. It does not have your code.",
      "What already happened in each repair.",
      "The tasks waiting for a Worker. This one is called repairs.",
    ],
    calls: ["“Start repair 17.”", "“Is there any work in the repairs queue?”"],
  },
};

test("a program says what it does, and its call rests on the line", async ({ page }) => {
  // Two columns, with descriptions that take a different number of lines.
  await page.setViewportSize({ width: 700, height: 900 });
  for (const lang of ["es", "en"] as const) {
    await page.goto(`/${lang}/learn/who-does-what/`);
    // Each text in its own place, once, with the code it names.
    await expect(page.locator("dd > span")).toHaveText(diagram[lang].said);
    await expect(page.locator("dd > p")).toHaveText(diagram[lang].calls);
    await expect(page.locator("dd > dl > div > dt")).toHaveText(["Event History", "Task Queue"]);
    await expect(page.locator("dd > span code")).toHaveText("repairs");
    const calls = page.locator("dd > p");
    const [client, worker] = await Promise.all(
      (await calls.all()).map(async (call) => (await call.boundingBox())!),
    );
    expect(client.y + client.height).toBe(worker.y + worker.height);
    // What each one does, as text, before its call.
    const said = page.locator("dd > span");
    await expect(said).toHaveCount(5);
    const description = (await said.first().boundingBox())!;
    expect(description.y + description.height).toBeLessThan(client.y);
    await expect(page.locator("dd > span p")).toHaveCount(0);
  }
});

test("a piece of a drawing keeps a number with its unit, on one line on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  for (const [lang, words] of [
    ["es", "esperar 3\u00a0días"],
    ["en", "wait 3\u00a0days"],
  ]) {
    await page.goto(`/${lang}/learn/durable-execution/`);
    const said = page.locator("dd > span", { hasText: words });
    expect(await said.textContent()).toContain(words);
    // The top of each character of the number and its unit.
    const tops = await said.evaluate((element, text) => {
      const node = [...element.childNodes].find((child) => child.textContent!.includes(text))!;
      const start = node.textContent!.indexOf(text) + text.indexOf("3");
      return [...text.slice(text.indexOf("3"))].map((_, index) => {
        const range = document.createRange();
        range.setStart(node, start + index);
        range.setEnd(node, start + index + 1);
        return Math.round(range.getClientRects()[0].top);
      });
    }, words);
    expect(new Set(tops).size, lang).toBe(1);
  }
});

// The contrast of two computed colours, as WCAG defines it.
const contrast = (...colors: string[]) => {
  const [light, dark] = colors
    .map((color) => {
      const [r, g, b] = color
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map((value) => {
          const channel = Number(value) / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    })
    .sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

test("a link inside the service of a drawing reads on the dark blue and shows its focus", async ({
  page,
}) => {
  for (const lang of ["es", "en"])
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/learn/architecture-review/recap/`);
      const drawing = page.locator("[data-wide]");
      const service = drawing.locator(":scope > div").last();
      const background = await service.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      );
      expect(background).toBe(navy);

      // The colour of the words around it, underlined, and readable.
      const links = await service.locator("a").evaluateAll((elements) =>
        elements.map((link) => ({
          color: getComputedStyle(link).color,
          around: getComputedStyle(link.closest("dd")!).color,
          line: getComputedStyle(link).textDecorationLine,
        })),
      );
      expect(links.length).toBeGreaterThan(0);
      for (const { color, around, line } of links) {
        expect(color).toBe(around);
        expect(line).toBe("underline");
        expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
      }

      // Reached with the keyboard, its ring stands out from the dark blue.
      const first = service.locator("a").first();
      await first.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      const ring = await first.evaluate((link) => ({
        visible: link === document.activeElement && link.matches(":focus-visible"),
        style: getComputedStyle(link).outlineStyle,
        width: parseFloat(getComputedStyle(link).outlineWidth),
        color: getComputedStyle(link).outlineColor,
      }));
      expect(ring.visible).toBe(true);
      expect(ring.style).toBe("solid");
      expect(ring.width).toBeGreaterThanOrEqual(2);
      expect(ring.color).not.toBe(background);
      expect(contrast(ring.color, background)).toBeGreaterThanOrEqual(3);

      // Above the line, a link keeps the site's colour.
      const above = drawing.locator(":scope > div").first().locator("a").first();
      const [color, around] = await above.evaluate((link) => [
        getComputedStyle(link).color,
        getComputedStyle(link.closest("dd")!).color,
      ]);
      expect(color).toBe("rgb(9, 77, 157)");
      expect(color).not.toBe(around);
    }
});

test("the programs of a drawing line up, row by row", async ({ page }) => {
  // Two Workers with the same three pieces, to compare, and a supplier with one
  // piece and no call. Their texts take a different number of lines.
  const box = async (locator: Locator) => (await locator.boundingBox())!;
  const bottom = async (locator: Locator) => {
    const { y, height } = await box(locator);
    return y + height;
  };
  for (const lang of ["es", "en"])
    for (const width of [640, 641, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/learn/bottlenecks/`);
      const drawing = page.locator("[data-wide]").filter({ has: page.locator("dd > p") });
      const programs = await drawing.locator(":scope > div").first().locator(":scope > dl").all();
      expect(programs).toHaveLength(3);
      const part = (program: Locator, path: string) => program.locator(`:scope > div > dd > ${path}`);
      const [first, second] = programs;
      // Stacked, as before: one under the other, with room between them. 640 px
      // is the widest stacked width, so a breakpoint moved down is caught too; 641
      // is the narrowest side by side, so one moved up is caught as well.
      if (width === 640) {
        expect((await box(second)).y).toBeGreaterThan((await bottom(first)) + 1);
        continue;
      }

      // The calls side by side, right under the longest sentence.
      const calls = await Promise.all([first, second].map((program) => box(part(program, "p"))));
      near(calls[1].y, calls[0].y);
      const said = Math.max(
        ...(await Promise.all(programs.map((program) => bottom(part(program, "span"))))),
      );
      const margin = await part(first, "p").evaluate((call) =>
        parseFloat(getComputedStyle(call).marginTop),
      );
      near(calls[0].y - said, margin);

      // The pieces start together, hairline and first piece.
      const groups = await Promise.all(programs.map((program) => box(part(program, "dl"))));
      const pieces = await Promise.all(
        programs.map((program) => box(part(program, "dl > div").first())),
      );
      for (const program of [1, 2]) {
        near(groups[program].y, groups[0].y);
        near(pieces[program].y, pieces[0].y);
      }
      // In each Worker the pieces start under its call, not over it.
      const gap = await part(first, "dl").evaluate((group) =>
        parseFloat(getComputedStyle(group).marginTop),
      );
      for (const program of [0, 1])
        near(groups[program].y, calls[program].y + calls[program].height + gap);
      // The second pieces start together too, so the Worker whose first piece
      // is shorter has more room between them. What is left over goes under the
      // last piece, not between them: in the other Worker the second piece
      // follows the first as it always did, 1.25rem under its words.
      const between = (program: Locator) =>
        Promise.all([
          bottom(part(program, "dl > div").first().locator("dd")),
          box(part(program, "dl > div").nth(1).locator("dt")),
        ]).then(([above, below]) => ({ y: below.y, gap: below.y - above }));
      const [one, two] = [await between(first), await between(second)];
      near(two.y, one.y);
      near(Math.min(one.gap, two.gap), 20);

      // Every box still rests on the line.
      const line = (await box(drawing.locator(":scope > div").last())).y;
      for (const program of programs) near(await bottom(program), line);
    }
});

test("a rule in the service separates its name from its pieces, and nothing else", async ({
  page,
}) => {
  // How far the first piece starts under the band's top edge, and the rule over the pieces.
  const band = async (path: string) => {
    await page.goto(path);
    const drawing = page.locator("[data-wide]").filter({ has: page.locator("dl") });
    const group = drawing.locator(":scope > div").last().locator("dl:has(> div > dt)").last();
    return group.evaluate((group) => {
      const service = group.closest("[data-wide] > div")!;
      const edge = service.getBoundingClientRect().top + service.clientTop;
      const piece = group.firstElementChild!.getBoundingClientRect().top;
      return {
        gap: piece - edge - parseFloat(getComputedStyle(service).paddingTop),
        rule: getComputedStyle(group).borderTopWidth,
      };
    });
  };
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    // Without a name, the pieces are the first thing in the band.
    const bare = await band("/es/learn/durable-execution/");
    expect(bare.rule).toBe("0px");
    near(bare.gap, 0);
    // Under a name, the rule is there, with room on both sides.
    const named = await band("/es/learn/who-does-what/");
    expect(named.rule).toBe("1px");
    expect(named.gap).toBeGreaterThan(80);
  }
});

// The boxes above the line and the pieces of the service below it, left to right.
const columns = async (page: Page) => {
  const drawing = page.locator("[data-wide]").filter({ has: page.locator("dl") });
  const [programs, service] = [
    drawing.locator(":scope > div").first(),
    drawing.locator(":scope > div").last(),
  ];
  const boxes = await programs.locator(":scope > dl").evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().left),
  );
  const group = service.locator("dl:has(> div > dt)").last();
  const pieces = await group.locator(":scope > div").evaluateAll((elements) =>
    elements.map((element) => {
      const { left, top, width } = element.getBoundingClientRect();
      return { left, top, width };
    }),
  );
  return { boxes, pieces, width: (await group.boundingBox())!.width };
};

test("the columns of the service start where the programs above them do", async ({ page }) => {
  for (const lang of ["es", "en"])
    for (const width of [768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/learn/who-does-what/`);
      const { boxes, pieces } = await columns(page);
      expect(boxes).toHaveLength(2);
      expect(pieces).toHaveLength(2);
      near(pieces[0].left, boxes[0]);
      near(pieces[1].left, boxes[1]);
    }
  // Stacked, below 40rem, nothing above lines up with the band: it keeps the
  // wider gap of before, so at 624 px its two pieces still take a row each.
  await page.setViewportSize({ width: 624, height: 900 });
  await page.goto("/es/learn/durable-execution/");
  const stacked = (await columns(page)).pieces;
  expect(stacked).toHaveLength(2);
  near(stacked[1].left, stacked[0].left);
});

test("the arrow of a call sits beside its first line", async ({ page }) => {
  // The centre of the arrow and of the first line of the words, and how many lines.
  const calls = (path: string) =>
    page.goto(path).then(() =>
      page.locator("dd > p").evaluateAll((elements) =>
        elements.map((call) => {
          const arrow = call.querySelector("svg")!.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(call.querySelector("span")!);
          const rects = [...range.getClientRects()];
          return {
            arrow: arrow.top + arrow.height / 2,
            line: rects[0].top + rects[0].height / 2,
            lines: new Set(rects.map((rect) => Math.round(rect.bottom))).size,
          };
        }),
      ),
    );
  const lines = new Set<number>();
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ["who-does-what", "nexus"])
      for (const call of await calls(`/es/learn/${slug}/`)) {
        near(call.arrow, call.line);
        lines.add(call.lines);
      }
  }
  // Calls of one, two and three lines.
  expect([...lines].sort()).toEqual([1, 2, 3]);
});

test("the pieces of programs side by side line up, row by row", async ({ page }) => {
  const box = async (locator: Locator) => (await locator.boundingBox())!;
  for (const lang of ["es", "en"])
    for (const width of [768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/learn/bottlenecks/`);
      const drawing = page.locator("[data-wide]").filter({ has: page.locator("dd > p") });
      const programs = drawing.locator(":scope > div").first().locator(":scope > dl");
      const pieces = (index: number) =>
        programs.nth(index).locator(":scope > div > dd > dl > div");
      const [first, second, supplier] = await Promise.all(
        [0, 1, 2].map(async (index) => Promise.all((await pieces(index).all()).map(box))),
      );
      // Pollers, Slots and the machine of each Worker start at the same heights.
      expect(first).toHaveLength(3);
      expect(second).toHaveLength(3);
      for (const row of [0, 1, 2]) near(second[row].y, first[row].y);
      // Where the words of a piece end: their lines, not the box that holds them.
      const words = (index: number, row = 0) =>
        pieces(index)
          .nth(row)
          .locator("dd > span")
          .evaluate((said) => {
            const range = document.createRange();
            range.selectNodeContents(said);
            return Math.max(...[...range.getClientRects()].map((rect) => rect.bottom));
          });
      // The supplier's one piece is at the top, and ends with its words.
      expect(supplier).toHaveLength(1);
      near(supplier[0].y, first[0].y);
      expect(supplier[0].y + supplier[0].height - (await words(2))).toBeLessThan(10);
      // Nor does it push the Workers' rows down: each starts right under the
      // longer of the two pieces above it, as far as pieces always were apart.
      for (const row of [0, 1]) {
        const longer = Math.max(await words(0, row), await words(1, row));
        const under = second[row + 1].y - 20 - longer;
        expect(under).toBeGreaterThanOrEqual(0);
        expect(under).toBeLessThan(10);
      }
    }
});

test("the pieces of the service fill their rows, with none alone", async ({ page }) => {
  for (const lang of ["es", "en"]) {
    // Four pieces: two rows of two.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/${lang}/learn/architecture-review/recap/`);
    const four = (await columns(page)).pieces;
    expect(four).toHaveLength(4);
    near(four[1].top, four[0].top);
    near(four[3].top, four[2].top);
    expect(four[2].top).toBeGreaterThan(four[0].top);
    near(four[2].left, four[0].left);
    near(four[3].left, four[1].left);

    // Three: one row where a third of the band holds the names of the pieces
    // whole, and the comma after one on its line; narrower, two and one, as
    // before, rather than a name in two or a line that starts with a comma.
    for (const width of [641, 736, 737, 768]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/learn/nexus/`);
      const three = (await columns(page)).pieces;
      expect(three).toHaveLength(3);
      near(three[1].top, three[0].top);
      if (width > 736) near(three[2].top, three[0].top);
      else expect(three[2].top).toBeGreaterThan(three[0].top);
      const broken = await page
        .locator("[data-wide]")
        .filter({ has: page.locator("dl") })
        .locator(":scope > div")
        .last()
        .locator("code")
        .evaluateAll((names) =>
          names
            .filter((name) => {
              const lines = [...name.getClientRects()].map((rect) => rect.top);
              const after = name.nextSibling;
              if (after && /^[,.;:]/.test(after.textContent ?? "")) {
                const range = document.createRange();
                range.setStart(after, 0);
                range.setEnd(after, 1);
                lines.push(range.getClientRects()[0].top);
              }
              return new Set(lines).size > 1;
            })
            .map((name) => name.textContent),
        );
      expect(broken).toEqual([]);
    }

    // One: as wide as the band.
    await page.goto(`/${lang}/learn/bottlenecks/`);
    const one = await columns(page);
    expect(one.pieces).toHaveLength(1);
    near(one.pieces[0].width, one.width);
  }
});

test("a flag moves to the next line in one piece", async ({ page }) => {
  await page.goto("/es/learn/who-does-what/recap/");
  const steps = page.locator("main ol code");
  // Each name with a hyphen in it, and all of it. The rest wraps at its spaces.
  const flags = steps.locator(":scope > span", { hasText: "-" });
  await expect(flags).toHaveText([
    "start-dev",
    "--workflow-id",
    "repair-18",
    "task-queue",
    "--task-queue",
  ]);
  await expect(steps.filter({ hasText: "describe" })).toHaveText(
    "temporal task-queue describe --task-queue repairs",
  );
  for (const width of [320, 390, 560, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    // The lines each one takes: its boxes, and those of its parts, by their tops.
    const lines = await flags.evaluateAll((flags) =>
      flags.map((flag) => new Set([...flag.getClientRects()].map(({ top }) => Math.round(top))).size),
    );
    expect(lines, `at ${width}px`).toEqual([1, 1, 1, 1, 1]);
  }

  // A block keeps its lines as they are: each one its own, and no name of it
  // broken as inline code breaks one.
  await page.goto("/es/learn/workflow-id/");
  const block = page.locator("pre > code[class]").first();
  await expect(block).toHaveText(/\S-\S/);
  await expect(block.locator("[class*='_name']")).toHaveCount(0);
  expect(await block.locator(":scope > span[style*='--indent']").allTextContents()).toEqual(
    (await block.textContent())!.split(/(?<=\n)/),
  );
});
