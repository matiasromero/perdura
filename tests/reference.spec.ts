import type { Locator, Page } from "@playwright/test";
import { terms } from "../src/content/glossary";
import { glossaryEs } from "../src/content/glossary.es";
import { referenceEn } from "../src/content/reference.en";
import { referenceEs } from "../src/content/reference.es";
import { rows, sheet } from "../src/content/reference";
import { headings, sections } from "../src/content/versions";
import { expect, fits, hrefs, outOfSearch, test } from "./test";

test("the header leads to each section and marks the one you are in", async ({ page }) => {
  const sections = page
    .getByRole("banner")
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link");
  const attribute = (name: string) =>
    sections.evaluateAll((links, name) => links.map((link) => link.getAttribute(name)), name);
  const current = () => attribute("aria-current");

  await page.goto("/es/");
  await expect(sections).toHaveText(["Camino", "Referencia", "Buscar"]);
  expect(await attribute("href")).toEqual(["/es/path/", "/es/reference/", "/es/search/"]);
  // The home page is in no section.
  expect(await current()).toEqual([null, null, null]);
  await page.goto("/es/path/");
  expect(await current()).toEqual(["page", null, null]);
  // A lesson is part of the path.
  await page.goto("/es/learn/heartbeat/");
  expect(await current()).toEqual(["true", null, null]);
  await page.goto("/es/search/");
  expect(await current()).toEqual([null, null, "page"]);
  await page.goto("/es/reference/");
  expect(await current()).toEqual([null, "page", null]);
  await page.goto("/es/reference/glossary/");
  expect(await current()).toEqual([null, "true", null]);
});

// The middle of a box: a link and the wordmark have different sizes, and the
// header centres them on their row.
const middle = async (locator: Locator) => {
  const { y, height } = (await locator.boundingBox())!;
  return y + height / 2;
};

for (const [lang, main, languages] of [
  ["es", "Principal", "Idioma"],
  ["en", "Main", "Language"],
])
  test(`/${lang}/reference/: on a phone the sections take a row of their own`, async ({ page }) => {
    // The metadata test below checks that this page fits.
    await page.goto(`/${lang}/reference/`);
    const header = page.getByRole("banner");
    const wordmark = header.getByRole("link", { name: "Perdura" });
    const sections = header.getByRole("navigation", { name: main }).getByRole("link");
    const language = header.getByRole("navigation", { name: languages }).getByRole("link");
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 800 });
      const { x, y, height } = (await wordmark.boundingBox())!;
      // The languages stay beside the wordmark; the sections go under both.
      expect(Math.abs((await middle(language.first())) - (y + height / 2))).toBeLessThanOrEqual(2);
      expect((await sections.first().boundingBox())!.y).toBeGreaterThanOrEqual(y + height);
      // The first section's text, not its padding, lines up with the wordmark.
      const text = await sections.first().evaluate((link) => {
        const range = document.createRange();
        range.selectNodeContents(link);
        return range.getBoundingClientRect().left;
      });
      expect(Math.abs(text - x)).toBeLessThanOrEqual(2);
    }
    // From 34rem, the wordmark, the three sections and the two languages share one row.
    await page.setViewportSize({ width: 768, height: 800 });
    const row = await middle(wordmark);
    for (const link of [...(await sections.all()), ...(await language.all())])
      expect(Math.abs((await middle(link)) - row)).toBeLessThanOrEqual(2);
  });

test("with text at 200 % on a phone, no section of the header leaves the screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/es/reference/");
  await page.addStyleTag({ content: "html { font-size: 32px }" });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const search = page.getByRole("banner").getByRole("link", { name: "Buscar" });
  const { x, width } = (await search.boundingBox())!;
  expect(x + width).toBeLessThanOrEqual(320);
});

const sheetPath = (lang: string) => `/${lang}/reference/timeouts-and-retries/`;

test("the reference index leads to the sheet's questions, the glossary and the versions", async ({
  page,
}) => {
  await page.goto("/es/reference/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Referencia");
  const search = main.getByRole("search");
  await expect(search).toHaveAttribute("action", "/es/search/");
  const field = search.getByLabel("Buscar en la referencia y las lecciones");
  await expect(field).toHaveAttribute("name", "q");
  await expect(field).toHaveAttribute("type", "search");
  await expect(field).not.toBeFocused();
  await expect(search.getByRole("button")).toHaveText("Buscar");

  const items = main.getByRole("list").first().locator(":scope > li");
  await expect(items.getByRole("heading", { level: 2 })).toHaveText([
    "Timeouts y reintentos",
    "Glosario",
    "Versiones",
  ]);
  expect(await hrefs(items.getByRole("heading", { level: 2 }))).toEqual([
    "/es/reference/timeouts-and-retries/",
    "/es/reference/glossary/",
    "/es/reference/versions/",
  ]);
  // The twelve questions of the sheet, in its order.
  const questions = items.nth(0).getByRole("list");
  await expect(questions.getByRole("link")).toHaveText(sheet.map(({ id }) => referenceEs.sections[id]));
  expect(await hrefs(questions)).toEqual(sheet.map(({ id }) => `${sheetPath("es")}#${id}`));
  await expect(
    questions.getByRole("link", { name: "La Retry Policy por defecto: ¿qué se reintenta si no configuro nada?" }),
  ).toHaveAttribute("href", `${sheetPath("es")}#retry-policy`);
  await expect(items.nth(1).getByRole("paragraph")).toHaveText(
    `${terms.length} términos de las lecciones, de Action a Workflow Task, con la lección que los enseña y, casi siempre, otras formas de decirlos en español.`,
  );
  await expect(items.nth(2).getByRole("paragraph")).toHaveText(
    "El código de 31 de las 35 lecciones se probó con el CLI de Temporal 1.10.2 (Server 1.32.3) y el SDK de TypeScript 1.28.0. Lo más reciente al 19 de diciembre de 2026: Server 1.33.0 y CLI 1.11.0, todavía sin probar acá.",
  );
  const versions = items.nth(2).getByRole("list");
  await expect(versions.getByRole("link")).toHaveText(sections.map((id) => headings.es[id]));
  expect(await hrefs(versions)).toEqual(sections.map((id) => `/es/reference/versions/#${id}`));
  await expect(main.getByRole("paragraph").last()).toHaveText(
    "Para aprender un tema desde el principio, seguí el camino.",
  );
  expect(await hrefs(main.getByRole("paragraph").last())).toEqual(["/es/path/"]);

  // The CSS takes their bullets away: the role keeps them lists in Safari.
  expect(await main.locator("ul").evaluateAll((lists) => lists.map((list) => list.getAttribute("role")))).toEqual(
    ["list", "list", "list"],
  );

  await page.goto("/en/reference/");
  const english = page.getByRole("main").getByRole("list").first().locator(":scope > li");
  await expect(english.nth(1).getByRole("paragraph")).toHaveText(
    `${terms.length} terms from the lessons, from Action to Workflow Task, each with the lesson that teaches it.`,
  );
  await expect(english.nth(2).getByRole("paragraph")).toHaveText(
    "The code of 31 of the 35 lessons was tested with Temporal CLI 1.10.2 (Server 1.32.3) and the TypeScript SDK 1.28.0. As of December 19, 2026, the latest are Server 1.33.0 and CLI 1.11.0, not tested here yet.",
  );
  await expect(page.getByRole("main").getByLabel("Search the reference and the lessons")).toHaveCount(1);
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  test("without JavaScript the index says where to find things, and the glossary and sheet read whole", async ({
    page,
  }) => {
    await page.goto("/es/reference/");
    const hint = page.locator("main noscript > p");
    await expect(hint).toBeVisible();
    // Below the field, in the secondary colour of a hint.
    expect(await hint.evaluate((p) => getComputedStyle(p).marginTop)).toBe("16px");
    await expect(hint).toHaveText(
      "La búsqueda necesita JavaScript. Sin JavaScript, encontrás todo desde esta página y el camino.",
    );
    expect(await hrefs(hint)).toEqual(["/es/path/"]);
    await page.goto("/es/reference/glossary/");
    await expect(page.getByRole("main").locator("h3[id]")).toHaveCount(terms.length);
    await page.goto(sheetPath("es"));
    await expect(page.getByRole("main").locator("h2[id]")).toHaveCount(sheet.length);
  });
});

// The lines that follow a term's heading, up to the next heading.
const entry = (page: Page, id: string) =>
  page.locator(`[id="${id}"] ~ p`).filter({
    has: page.locator(`xpath=preceding-sibling::h3[1][@id="${id}"]`),
  });

test("the glossary in Spanish: each term, how it is said and where it is taught", async ({ page }) => {
  await page.goto("/es/reference/glossary/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Glosario");
  await expect(main.locator("p").first()).toHaveText(
    `${terms.length} términos de las lecciones, de ${terms[0].name} a ${terms.at(-1)!.name}. El nombre queda en inglés, como en el código y la documentación. Debajo, cuando las hay, otras formas de decirlo en español, para que puedas buscarlo; al final, la lección que lo enseña.`,
  );
  // In English alphabetical order.
  const names = await main.locator("h3[id]").allTextContents();
  expect(names).toEqual(terms.map(({ name }) => name));
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
  expect(await main.locator("h3[id]").evaluateAll((all) => all.map((h) => h.id))).toEqual(
    terms.map(({ id }) => id),
  );
  const letters = main.getByRole("navigation", { name: "Letras" });
  await expect(letters.getByRole("link")).toHaveText([..."ABCDEFHILNOPQRSTUW"]);
  expect(await hrefs(letters)).toEqual([..."abcdefhilnopqrstuw"].map((letter) => `#letter-${letter}`));
  await expect(main.getByRole("link", { name: "Letras", exact: true })).toHaveCount(18);
  // Each letter's section is where its link leads.
  expect(await main.locator(":scope > section").evaluateAll((all) => all.map((section) => section.id))).toEqual(
    [..."abcdefhilnopqrstuw"].map((letter) => `letter-${letter}`),
  );

  await expect(entry(page, "heartbeat")).toHaveText([
    "También se traduce como: señal de vida, latido, aviso. En el código: heartbeat(), activityInfo().heartbeatDetails.",
    /^Una señal de vida que la Activity envía al Temporal Service mientras trabaja\./,
    // A question keeps its mark, with no full stop after it.
    "Se aprende en la lección 2.5. En Timeouts y reintentos: ¿Qué hace un Heartbeat y cada cuánto se envía? Relacionados: Heartbeat Timeout, Start-To-Close Timeout, Cancellation, Idempotency. Documentación oficial",
  ]);
  // Every term's link to the documentation says the same: its name tells them apart.
  await expect(
    entry(page, "heartbeat").last().getByRole("link", { name: "Documentación oficial: Heartbeat", exact: true }),
  ).toHaveAttribute("href", "https://docs.temporal.io/encyclopedia/detecting-activity-failures#activity-heartbeat");
  expect(await hrefs(entry(page, "heartbeat").last())).toEqual([
    "/es/learn/heartbeat/",
    `${sheetPath("es")}#heartbeat`,
    "#heartbeat-timeout",
    "#start-to-close-timeout",
    "#cancel",
    "#idempotency",
    "https://docs.temporal.io/encyclopedia/detecting-activity-failures#activity-heartbeat",
  ]);
  await expect(entry(page, "worker").first()).toHaveText("En el código: Worker.create.");
  await expect(entry(page, "compensation").first()).toHaveText("También se traduce como: compensación, compensar.");
  // With no Spanish name and no code, there is no line for them.
  await expect(entry(page, "temporal").first()).toHaveText(/^Plataforma que anota/);
  await expect(entry(page, "patching").last().getByRole("link").first()).toHaveAttribute(
    "href",
    "/es/learn/patching/",
  );
  // A term the sheet covers in one row links to that row, whose title has a full stop after it.
  await expect(entry(page, "heartbeat-timeout").getByRole("link", { name: "Heartbeat Timeout", exact: true })).toHaveAttribute(
    "href",
    `${sheetPath("es")}#heartbeat-timeout`,
  );
  await expect(entry(page, "heartbeat-timeout").filter({ hasText: /^Se aprende/ })).toHaveText(
    /^Se aprende en la lección\s2\.5\. En Timeouts y reintentos: Heartbeat Timeout\. Relacionados: /,
  );
  await expect(entry(page, "activity").last()).not.toContainText("En Timeouts y reintentos");

  // The index of every term only shows on a wide screen.
  const index = main.getByRole("navigation", { name: "Términos" });
  expect(await hrefs(index)).toEqual(terms.map(({ id }) => `#${id}`));
  await expect(index).toBeVisible();
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(index).toBeHidden();
});

test("the glossary in English has no Spanish names", async ({ page }) => {
  await page.goto("/en/reference/glossary/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Glossary");
  await expect(main.locator("h3[id]")).toHaveText(terms.map(({ name }) => name));
  await expect(main).not.toContainText("En español");
  await expect(entry(page, "heartbeat")).toHaveText([
    "In code: heartbeat(), activityInfo().heartbeatDetails.",
    /^A message an Activity sends to the Temporal Service while it works\./,
    "Taught in lesson 2.5. In Timeouts and retries: What does a Heartbeat do, and how often is it sent? Related: Heartbeat Timeout, Start-To-Close Timeout, Cancellation, Idempotency. Official documentation",
  ]);
  expect(await hrefs(entry(page, "heartbeat").last())).toContain(`${sheetPath("en")}#heartbeat`);
  await expect(main.getByRole("navigation", { name: "Letters" }).getByRole("link")).toHaveCount(18);
  await expect(main.getByRole("navigation", { name: "Terms" }).getByRole("link")).toHaveCount(terms.length);
});

// From 70rem the row of letters takes the margin, as the list of terms does:
// in the text column alone the eighteen wrapped up to about 1300 px. The check
// is soft so that a failure names every width that wraps.
test("the letters keep to one row on a wide screen", async ({ page }) => {
  await page.goto("/es/reference/glossary/");
  const letters = page.getByRole("main").getByRole("navigation", { name: "Letras" }).getByRole("link");
  for (const width of [1120, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const tops = await Promise.all((await letters.all()).map(async (letter) => (await letter.boundingBox())!.y));
    expect.soft(tops, `${width} px`).toEqual(Array(18).fill(tops[0]));
  }
});

// Two of the terms the lessons present as new and the first glossary lacked:
// one said in Spanish and in code, one in code only.
test("Priority and Signal-With-Start read whole, in both languages", async ({ page }) => {
  const main = page.getByRole("main");
  const volume = "https://docs.temporal.io/develop/task-queue-priority-fairness#task-queue-priority";
  const messages = "https://docs.temporal.io/sending-messages#signal-with-start";
  await page.goto("/es/reference/glossary/");
  await expect(main.locator("h3#priority")).toHaveText("Priority");
  // The last term of P: the way back to the letters follows it.
  await expect(entry(page, "priority")).toHaveText([
    "También se traduce como: prioridad. En el código: priorityKey.",
    "Un número de 1 a 5 (priorityKey) que ordena las tareas de una Task Queue: el 1 sale primero, una tarea sin priorityKey tiene 3, y una Activity hereda el de su Workflow. El orden es estricto dentro de cada partición de la cola; entre particiones, solo aproximado.",
    "Se aprende en la lección 6.3. Relacionados: Fairness, Task Queue, Slot. Documentación oficial",
    "Letras",
  ]);
  expect(await hrefs(entry(page, "priority").nth(2))).toEqual([
    "/es/learn/volume/",
    "#fairness",
    "#task-queue",
    "#slot",
    volume,
  ]);
  await expect(main.getByRole("link", { name: "Documentación oficial: Priority", exact: true })).toHaveAttribute(
    "href",
    volume,
  );
  await expect(main.locator("h3#signal-with-start")).toHaveText("Signal-With-Start");
  await expect(entry(page, "signal-with-start")).toHaveText([
    "En el código: signalWithStart.",
    "Una llamada del Client (signalWithStart) que envía una Signal a la ejecución en curso con el Workflow Id que indicás o, si no hay ninguna, inicia una y le envía la Signal. Es atómica, a diferencia de Update-With-Start.",
    "Se aprende en la lección 3.2. Relacionados: Signal, Update-With-Start, Workflow Id, Workflow Execution. Documentación oficial",
  ]);
  expect(await hrefs(entry(page, "signal-with-start").last())).toEqual([
    "/es/learn/signal-query-update/",
    "#signal",
    "#update-with-start",
    "#workflow-id",
    "#workflow-execution",
    messages,
  ]);

  await page.goto("/en/reference/glossary/");
  await expect(main.locator("h3#priority")).toHaveText("Priority");
  await expect(entry(page, "priority")).toHaveText([
    "In code: priorityKey.",
    "A number from 1 to 5 (priorityKey) that orders the tasks of a Task Queue: 1 leaves first, a task without priorityKey gets 3, and an Activity inherits its Workflow's. The order is strict within each partition of the queue; across partitions it is only close.",
    "Taught in lesson 6.3. Related: Fairness, Task Queue, Slot. Official documentation",
    "Letters",
  ]);
  expect(await hrefs(entry(page, "priority").nth(2))).toEqual([
    "/en/learn/volume/",
    "#fairness",
    "#task-queue",
    "#slot",
    volume,
  ]);
  await expect(main.locator("h3#signal-with-start")).toHaveText("Signal-With-Start");
  await expect(entry(page, "signal-with-start")).toHaveText([
    "In code: signalWithStart.",
    "A Client call (signalWithStart) that sends a Signal to the running execution with the Workflow Id you give or, if there is none, starts one and sends it the Signal. It is atomic, unlike Update-With-Start.",
    "Taught in lesson 3.2. Related: Signal, Update-With-Start, Workflow Id, Workflow Execution. Official documentation",
  ]);
  expect(await hrefs(entry(page, "signal-with-start").last())).toEqual([
    "/en/learn/signal-query-update/",
    "#signal",
    "#update-with-start",
    "#workflow-id",
    "#workflow-execution",
    messages,
  ]);
});

// A definition that names another term leads to it, and that one leads back.
test("Auto-Upgrade leads to the Current Version, and the Current Version back", async ({ page }) => {
  await page.goto("/es/reference/glossary/");
  const target = page.getByRole("main").locator("h3:target");
  const about = (id: string) => entry(page, id).filter({ hasText: /^Se aprende/ });
  await about("auto-upgrade").getByRole("link", { name: "Current Version", exact: true }).click();
  await expect(page).toHaveURL(/\/es\/reference\/glossary\/#current-version$/);
  await expect(target).toHaveId("current-version");
  await about("current-version").getByRole("link", { name: "Auto-Upgrade", exact: true }).click();
  await expect(page).toHaveURL(/\/es\/reference\/glossary\/#auto-upgrade$/);
  await expect(target).toHaveId("auto-upgrade");
});

test("every sheet target of the glossary and every row of the sheet exists", async ({ page }) => {
  const sectionIds = sheet.map(({ id }) => id as string);
  const rowIds = rows.map(({ id }) => id as string);
  for (const { sheet: target } of terms as readonly { sheet?: string }[])
    if (target) expect([...sectionIds, ...rowIds]).toContain(target);
  for (const lang of ["es", "en"]) {
    await page.goto(sheetPath(lang));
    const main = page.getByRole("main");
    expect(await main.locator("tr[id]").evaluateAll((all) => all.map((row) => row.id))).toEqual(rowIds);
    expect(await main.locator("h2[id]").evaluateAll((all) => all.map((h) => h.id))).toEqual(sectionIds);
  }
});

test("the sheet: questions, labelled cells, sources and notes", async ({ page }) => {
  await page.goto(sheetPath("es"));
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Timeouts y reintentos");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText(sheet.map(({ id }) => referenceEs.sections[id]));
  const contents = main.getByRole("navigation");
  expect(await hrefs(contents)).toEqual(sheet.map(({ id }) => `#${id}`));
  const tested = main.getByRole("paragraph").filter({ hasText: /^Los ejemplos se probaron con/ });
  await expect(tested).toHaveText(
    "Los ejemplos se probaron con el SDK de TypeScript 1.28.0 y Temporal Server 1.32.3. Los demás datos se comprobaron en la documentación y en los tipos del SDK 1.28.0. Revisado el 19 de diciembre de 2026.",
  );
  expect(await hrefs(tested)).toEqual(["/es/reference/versions/#tested"]);

  // A cell on a phone says which column it is in.
  const row = main.locator("#start-to-close-timeout");
  await expect(row).toHaveAttribute("data-pagefind-title", "Start-To-Close Timeout");
  expect(await row.locator("td").evaluateAll((cells) => cells.map((cell) => cell.dataset.label))).toEqual([
    "Opción",
    "Limita",
    "Si no lo ponés",
    "Al vencer",
  ]);
  // A head cell or a row's name needs no label: it is the label.
  await expect(main.locator("th[data-label]")).toHaveCount(0);
  await expect(main.locator("#activity-pause")).toHaveAttribute("data-pagefind-title", "Pausar");
  // Only the table of the operations takes the margin too.
  await expect(main.locator("#activity-operations ~ table").first()).toHaveAttribute("data-wide", "");
  await expect(main.locator("#activity-timeouts ~ table").first()).not.toHaveAttribute("data-wide");
  // The MDX's lists, bold words and labels are drawn by the reference's own components.
  await expect(main.locator("li > strong").first()).toHaveText("Siempre Start-To-Close");
  await expect(main.locator("#activity-operations + p").getByRole("link", { name: "Public Preview" })).toHaveAttribute(
    "href",
    "/es/reference/versions/#public-preview",
  );

  const source = (id: string) =>
    main.locator(`p[data-pagefind-ignore]`).filter({ hasText: /^(Fuente|Source)/ }).filter({
      has: page.locator(`xpath=preceding-sibling::h2[1][@id="${id}"]`),
    });
  // The exact text: one space between the parts of the line, none around it.
  const line = (id: string) => source(id).evaluate((p) => p.textContent);
  await expect(source("heartbeat")).toHaveText(
    "Fuentes, en docs.temporal.io: encyclopedia/detecting-activity-failures · develop/typescript/activities/timeouts. Lo explica la lección 2.5.",
  );
  expect(await line("still-running")).toBe(
    "Fuente, en docs.temporal.io: encyclopedia/detecting-activity-failures. Lo explica la lección\u00a02.4.",
  );
  expect(await line("workflow-timeouts")).toBe(
    "Fuentes, en docs.temporal.io: encyclopedia/detecting-workflow-failures · develop/typescript/workflows/timeouts. Lo explica la lección\u00a02.2. El recorte, en el código del servidor: validator.go.",
  );
  expect(await hrefs(source("workflow-timeouts"))).toContain(
    "https://github.com/temporalio/temporal/blob/v1.32.3/chasm/lib/activity/validator.go",
  );
  expect(await hrefs(source("heartbeat"))).toEqual([
    "https://docs.temporal.io/encyclopedia/detecting-activity-failures#activity-heartbeat",
    "https://docs.temporal.io/develop/typescript/activities/timeouts#activity-heartbeat-timeout",
    "/es/learn/heartbeat/",
  ]);
  // No lesson explains the limits.
  expect(await line("limits")).toBe(
    "Fuentes, en docs.temporal.io: workflow-execution/limits · encyclopedia/detecting-activity-failures · encyclopedia/detecting-workflow-failures.",
  );
  // The Experimental label of BENIGN comes from the SDK.
  expect(await line("non-retryable")).toBe(
    "Fuentes, en docs.temporal.io: encyclopedia/retry-policies · encyclopedia/application-failures · develop/typescript/activities/benign-exceptions. Lo explica la lección\u00a02.3. La etiqueta Experimental, en el SDK: failure.ts.",
  );
  expect(await hrefs(source("non-retryable"))).toEqual([
    "https://docs.temporal.io/encyclopedia/retry-policies#non-retryable-errors",
    "https://docs.temporal.io/encyclopedia/application-failures#outermost-error-type",
    "https://docs.temporal.io/develop/typescript/activities/benign-exceptions",
    "/es/learn/retries/",
    "https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/common/src/failure.ts",
  ]);
  const intervals = main.getByRole("note").filter({ hasText: /^Versión\. Los intervalos de 30 y 60/ });
  await expect(intervals).toHaveText(
    "Versión. Los intervalos de 30 y 60 s son los valores por defecto de las opciones del Worker en el SDK de TypeScript 1.28.0. ¿Usás otra? Versiones",
  );
  expect(await hrefs(intervals)).toEqual(["/es/reference/versions/#tested"]);
  // Search finds the fact of a version note, not the words around it.
  await expect(intervals).not.toHaveAttribute("data-pagefind-ignore");
  await expect(intervals.locator("strong")).toHaveAttribute("data-pagefind-ignore", "");
  await expect(intervals.locator("span[data-pagefind-ignore]")).toHaveText("¿Usás otra? Versiones");
  // The margin note after the timeouts' table is for a reader only.
  await expect(main.locator("#activity-timeouts ~ table + [role=note]").first()).toHaveAttribute(
    "data-pagefind-ignore",
    "",
  );
  await expect(
    main.getByText(
      "Revisado el 19 de diciembre de 2026. ¿Viste un error? El enlace abre un issue en GitHub; necesitás una cuenta.",
    ),
  ).toHaveCount(1);

  await page.goto(sheetPath("en"));
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(
    sheet.map(({ id }) => referenceEn.sections[id]),
  );
  await expect(page.locator("#start-to-close-timeout td").first()).toHaveAttribute("data-label", "Option");
  expect(await line("non-retryable")).toBe(
    "Sources, on docs.temporal.io: encyclopedia/retry-policies · encyclopedia/application-failures · develop/typescript/activities/benign-exceptions. Lesson\u00a02.3 explains it. The Experimental label, in the SDK: failure.ts.",
  );

  // On a phone a row is one block: its name, then its cells under it. On a
  // wide screen it is one line of five cells.
  const timeout = page.locator("#start-to-close-timeout");
  await page.setViewportSize({ width: 320, height: 800 });
  expect((await timeout.locator("td").first().boundingBox())!.y).toBeGreaterThan(
    (await timeout.locator("th").boundingBox())!.y,
  );
  await page.setViewportSize({ width: 1280, height: 800 });
  const tops = await timeout
    .locator("th, td")
    .evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().top)));
  expect(tops).toHaveLength(5);
  expect(new Set(tops).size).toBe(1);
});

test("the versions page: what was tested, what is out and what is not stable", async ({ page }) => {
  await page.goto("/en/reference/versions/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Versions");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText(sections.map((id) => headings.en[id]));
  expect(await main.locator("h2[id]").evaluateAll((all) => all.map((h) => h.id))).toEqual([...sections]);
  await expect(main.getByText("Reviewed on").first()).toHaveText(
    "Reviewed on December 19, 2026. This page has no fixed review date: for the latest, see the release notes.",
  );
  await expect(main.getByRole("paragraph").filter({ hasText: /^The code of 31/ })).toHaveText(
    "The code of 31 of the 35 lessons was tested with Temporal CLI 1.10.2 and the TypeScript SDK 1.28.0. Lessons 0.1, 0.4, 4.1 and 6.4 have no tested code. Nothing has been tested yet with Server 1.33.0 or CLI 1.11.0, released on December 17, 2026.",
  );
  const table = main.getByRole("table").first();
  await expect(table.getByRole("caption")).toHaveText("The latest releases as of December 19, 2026.");
  await expect(table.locator("tbody tr")).toHaveText([
    /^Temporal CLI\s*1\.10\.2\s*1\.11\.0\s*Dec 17, 2026$/,
    /^Temporal Server\s*1\.32\.3, the one CLI 1\.10\.2 ships with\s*1\.33\.0; patches 1\.32\.4 and 1\.31\.7\s*Dec 17, 2026; the patches, Dec 18$/,
    /^Web UI\s*2\.56\.4, the one CLI 1\.10\.2 ships with\s*2\.61\.0\s*Dec 16, 2026$/,
    /^TypeScript SDK\s*1\.28\.0\s*1\.28\.0\s*Dec 9, 2026$/,
    /^Node\.js\s*24\s*–\s*–$/,
  ]);
  expect(await hrefs(table)).toEqual([
    "https://github.com/temporalio/cli/releases/tag/v1.11.0",
    "https://github.com/temporalio/temporal/releases/tag/v1.33.0",
    "https://github.com/temporalio/temporal/releases/tag/v1.32.4",
    "https://github.com/temporalio/temporal/releases/tag/v1.31.7",
    "https://github.com/temporalio/ui/releases/tag/v2.61.0",
    "https://github.com/temporalio/sdk-typescript/releases/tag/v1.28.0",
  ]);
  expect(await main.locator("tr[id]").evaluateAll((all) => all.map((row) => row.id))).toEqual([
    "pre-release",
    "public-preview",
    "general-availability",
    "experimental",
  ]);
  // A line of sources with no docs and no lesson starts with its own words.
  expect(
    await main
      .locator("p[data-pagefind-ignore]")
      .filter({ hasText: /^Sources: the page of each release/ })
      .evaluate((p) => p.textContent),
  ).toBe("Sources: the page of each release on github.com/temporalio, and npm view @temporalio/client version time.");
  const sourceLine = (start: RegExp) =>
    page
      .locator("main p[data-pagefind-ignore]")
      .filter({ hasText: start })
      .evaluate((p) => p.textContent);
  expect(await sourceLine(/^Sources: CLI/)).toBe("Sources: CLI v1.11.0 · Server v1.33.0 · UI v2.61.0.");
  await expect(main.getByRole("row", { name: /^A Server you connect to/ })).toHaveText(
    /^A Server you connect to\s*temporal operator cluster system\s*The Server version \(ServerVersion\)$/,
  );
  await expect(main.locator("#then-and-now ~ table").first().locator("tbody tr")).toHaveCount(7);
  const unstableRows = main.locator("#unstable ~ table").first().locator("tbody tr");
  await expect(unstableRows).toHaveCount(14);
  await expect(unstableRows.filter({ hasText: /^category:/ }).locator("th")).toHaveText(
    "category: ApplicationFailureCategory.BENIGN on an ApplicationFailure",
  );
  await expect(main.getByRole("row", { name: /^Serverless Workers on Bedrock/ })).toHaveText(
    /Pre-release\s*4\.4$/,
  );
  const unstableSource = main.locator("#unstable ~ p[data-pagefind-ignore]").first();
  const unstableDocs = [
    "activity-operations",
    "encyclopedia/workflow/workflow-pause",
    "serverless-workers",
    "production-deployment/worker-deployments/worker-versioning/upgrade-on-continue-as-new",
    "external-storage",
    "production-deployment/temporal-proxy",
    "cloud/migrate/automated",
    "temporal-service/archival",
    "self-hosted-guide/multi-cluster-replication",
  ];
  expect(await unstableSource.evaluate((p) => p.textContent)).toBe(
    `Sources, on docs.temporal.io: ${unstableDocs.join(" · ")}. On GitHub: interceptors-opentelemetry-v2, ApplicationFailureCategory, nexus-rpc 0.0.3 and the commands of CLI 1.10.2.`,
  );
  expect(await hrefs(unstableSource)).toEqual([
    ...unstableDocs.map((doc) => `https://docs.temporal.io/${doc}`),
    "https://github.com/temporalio/sdk-typescript/tree/v1.28.0/contrib/interceptors-opentelemetry-v2",
    "https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/common/src/failure.ts",
    "https://github.com/nexus-rpc/sdk-typescript/tree/v0.0.3",
    "https://github.com/temporalio/cli/blob/v1.10.2/internal/temporalcli/commands.yaml",
  ]);
  const operations = main.getByRole("row", { name: /^Pause, unpause, reset/ });
  await expect(operations).toHaveText(
    /Public Preview; the CLI marks it Experimental\s*2\.3, 4\.5$/,
  );
  expect(await hrefs(operations)).toEqual([
    "/en/reference/versions/#public-preview",
    "/en/learn/retries/",
    "/en/learn/recover-from-a-bad-deploy/",
  ]);

  await page.goto("/es/reference/versions/");
  await expect(page.getByRole("main").getByRole("paragraph").filter({ hasText: /^El código de 31/ })).toContainText(
    "Las lecciones 0.1, 0.4, 4.1 y 6.4 no tienen código probado. Nada se probó todavía con Server 1.33.0 ni con CLI 1.11.0, publicados el 17 de diciembre de 2026.",
  );
  await expect(page.getByRole("main").getByRole("table").first().locator("tbody tr").first()).toContainText(
    "17 dic 2026",
  );
  expect(await sourceLine(/^Fuentes: la página/)).toBe(
    "Fuentes: la página de cada versión en github.com/temporalio, y npm view @temporalio/client version time.",
  );
  expect(await sourceLine(/^Fuentes: CLI/)).toBe("Fuentes: CLI v1.11.0 · Server v1.33.0 · UI v2.61.0.");
  expect(await page.locator("main #unstable ~ p[data-pagefind-ignore]").first().evaluate((p) => p.textContent)).toBe(
    `Fuentes, en docs.temporal.io: ${unstableDocs.join(" · ")}. En GitHub: interceptors-opentelemetry-v2, ApplicationFailureCategory, nexus-rpc 0.0.3 y los comandos del CLI 1.10.2.`,
  );
});

const routes = [
  {
    path: "reference/",
    es: ["Referencia", "El glosario, los timeouts y reintentos, y las versiones de Temporal: para volver a un dato sin repetir la lección."],
    en: ["Reference", "The glossary, timeouts and retries, and Temporal versions: to come back to a fact without redoing the lesson."],
  },
  {
    path: "reference/glossary/",
    es: ["Glosario", `${terms.length} términos de Temporal, cada uno con la lección que lo enseña y su página oficial.`],
    en: ["Glossary", `${terms.length} Temporal terms, each with the lesson that teaches it and its official page.`],
  },
  {
    path: "reference/timeouts-and-retries/",
    es: ["Timeouts y reintentos", "Qué timeout poner, qué pasa al vencer, la Retry Policy por defecto y los Heartbeats, con el SDK de TypeScript."],
    en: ["Timeouts and retries", "Which timeout to set, what happens when it runs out, the default Retry Policy and Heartbeats, with the TypeScript SDK."],
  },
  {
    path: "reference/versions/",
    es: ["Versiones", "Con qué versiones se probaron las lecciones, cuáles hay hoy y qué todavía no es estable."],
    en: ["Versions", "Which versions the lessons were tested with, which are out today and what is not stable yet."],
  },
  {
    path: "search/",
    es: ["Buscar", "Buscá en la referencia, el glosario y las lecciones."],
    en: ["Search", "Search the reference, the glossary and the lessons."],
  },
] as const;

for (const route of routes)
  for (const lang of ["es", "en"] as const) {
    const path = `/${lang}/${route.path}`;
    const [title, description] = route[lang];
    test(`${path} has its title, description and translation, and fits`, async ({ page, baseURL }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(`${title} · Perdura`);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
      const origin = process.env.BASE_URL ? baseURL : "http://localhost:3000";
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${origin}${path}`);
      for (const other of ["es", "en"])
        await expect(page.locator(`link[rel="alternate"][hreflang="${other}"]`)).toHaveAttribute(
          "href",
          `${origin}/${other}/${route.path}`,
        );
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText(title);
      await fits(page, path);
    });
  }

test("search indexes the glossary, the sheet and the versions, not the index nor what repeats", async ({
  page,
}) => {
  const main = page.getByRole("main");
  for (const path of ["/es/reference/", "/es/search/"]) {
    await page.goto(path);
    await expect(page.locator("[data-pagefind-body]")).toHaveCount(0);
  }
  for (const [path, kind] of [
    ["glossary/", "kind:glossary"],
    ["timeouts-and-retries/", "kind:reference"],
    ["versions/", "kind:reference"],
  ]) {
    await page.goto(`/es/reference/${path}`);
    await expect(main).toHaveAttribute("data-pagefind-body", "");
    await expect(main).toHaveAttribute("data-pagefind-filter", kind);
    await expect(page.locator("[data-pagefind-body]")).toHaveCount(1);
  }
  // On the versions page, the rows of the labels are results of their own.
  await expect(main.locator("#experimental")).toHaveAttribute("data-pagefind-title", "Experimental");
  await page.goto("/es/reference/glossary/");
  // A term's links and the way back to the letters repeat on every entry.
  const ignored = main.locator("[data-pagefind-ignore]");
  await expect(ignored.filter({ hasText: /^Se aprende en la lección/ })).toHaveCount(terms.length);
  await expect(ignored.filter({ hasText: /^Letras$/ })).toHaveCount(18);
  // A letter's heading would end the excerpt of the term before it.
  expect(
    await main.locator("section > h2").evaluateAll((all) => all.map((h) => h.getAttribute("data-pagefind-ignore"))),
  ).toEqual(Array(18).fill(""));
  // The navs are not content either.
  expect(await outOfSearch(page)).toEqual([true, true]);
  await page.goto(sheetPath("es"));
  await expect(main.locator("[data-pagefind-ignore]").filter({ hasText: /^Fuente/ })).toHaveCount(sheet.length);
  await expect(main.locator("[data-pagefind-ignore]").filter({ hasText: /^Los ejemplos se probaron/ })).toHaveCount(1);
});

// A recap in Spanish says each term as a history or the code writes it, and then
// its Spanish word, if the glossary has one.
const spanish = (names: string) =>
  names
    .split(", ")
    .map((name) => {
      const [word] = glossaryEs[terms.find((term) => term.name === name)!.id].spanish as readonly string[];
      return word ? `${name} (${word})` : name;
    })
    .join(", ");

test("a recap leads to the reference: its new terms, the sheet and what is not stable", async ({
  page,
}) => {
  const main = page.getByRole("main");
  const block = main.locator("dl");
  const links = (index: number) =>
    block
      .locator("dd")
      .nth(index)
      .getByRole("link")
      .evaluateAll((links) => links.map((link) => [link.textContent, link.getAttribute("href")]));
  await page.goto("/es/learn/retries/recap/");
  await expect(main.locator("h2#reference")).toHaveText("En la referencia");
  await expect(block.locator("dt")).toHaveText([
    "Términos nuevos en esta lección",
    "Para consultar mientras programás, en Timeouts y reintentos",
    "Lo que usa y todavía no es estable",
  ]);
  // The terms the lesson teaches, in the order of the glossary.
  expect(await links(0)).toEqual(
    [
      ["Attempt", "attempt"],
      ["Backoff", "backoff"],
      ["Default Retry Policy", "default-retry-policy"],
      ["Non-retryable error", "non-retryable-error"],
      ["Retry", "retry"],
      ["Retry Policy", "retry-policy"],
    ].map(([name, id]) => [name, `/es/reference/glossary/#${id}`]),
  );
  const named = "Attempt, Backoff, Default Retry Policy, Non-retryable error, Retry, Retry Policy";
  await expect(block.locator("dd").first()).toHaveText(spanish(named));
  await expect(block.locator("dd").first()).toContainText(", Backoff (espera entre reintentos), ");
  expect(await links(1)).toEqual(
    [
      ["La Retry Policy por defecto: ¿qué se reintenta si no configuro nada?", "retry-policy"],
      ["¿Cómo corto los reintentos?", "non-retryable"],
      ["¿Qué recibe el Workflow cuando una Activity falla?", "workflow-gets"],
      ["¿Dónde veo los reintentos?", "where-retries-show"],
    ].map(([title, id]) => [title, `/es/reference/timeouts-and-retries/#${id}`]),
  );
  // Each feature leads to the table of what is not stable, and its label to what it means.
  await expect(block.locator("dd").nth(2).getByRole("listitem")).toHaveText([
    "Pausar, reanudar, resetear y cambiar opciones de una Activity: Public Preview",
    "category: ApplicationFailureCategory.BENIGN en un ApplicationFailure: Experimental",
  ]);
  expect(await links(2)).toEqual([
    ["Pausar, reanudar, resetear y cambiar opciones de una Activity", "/es/reference/versions/#unstable"],
    ["Public Preview", "/es/reference/versions/#public-preview"],
    ["category: ApplicationFailureCategory.BENIGN en un ApplicationFailure", "/es/reference/versions/#unstable"],
    ["Experimental", "/es/reference/versions/#experimental"],
  ]);
  await expect(block.locator("dd").nth(2).locator("code")).toHaveText([
    "category: ApplicationFailureCategory.BENIGN",
    "ApplicationFailure",
  ]);
  // The block comes after the takeaways and before the sources.
  await expect(main.locator("h2#reference + dl + h2")).toHaveId("sources");
  await expect(
    main.getByRole("link", { name: "Probado con el SDK de TypeScript 1.28.0 y Temporal Server 1.32.3." }),
  ).toHaveAttribute("href", "/es/reference/versions/#tested");

  // Terms only: one list.
  await page.goto("/es/learn/durable-execution/recap/");
  await expect(block.locator("dt")).toHaveText(["Términos nuevos en esta lección"]);
  expect(await links(0)).toEqual([
    ["Durable Execution", "/es/reference/glossary/#durable-execution"],
    ["Temporal", "/es/reference/glossary/#temporal"],
  ]);

  // Lesson 0.3 uses Serverless Workers on AWS Lambda and Cloud Run, not the others.
  await page.goto("/es/learn/who-does-what/recap/");
  await expect(block.locator("dd").last().getByRole("listitem")).toHaveText([
    "Serverless Workers en AWS Lambda y Cloud Run: Public Preview",
  ]);

  // No word, no section and nothing unstable: no block. No tested code: no link to the versions.
  await page.goto("/es/learn/half-finished-process/recap/");
  await expect(main.locator("#reference")).toHaveCount(0);
  await expect(main.locator("dl")).toHaveCount(0);
  await expect(main.locator('a[href="/es/reference/versions/#tested"]')).toHaveCount(0);

  await page.goto("/en/learn/retries/recap/");
  await expect(main.locator("h2#reference")).toHaveText("In the reference");
  await expect(block.locator("dt")).toHaveText([
    "New terms in this lesson",
    "To look up while you code, in Timeouts and retries",
    "What it uses that is not stable yet",
  ]);
  expect((await links(0))[0]).toEqual(["Attempt", "/en/reference/glossary/#attempt"]);
  await expect(block.locator("dd").first()).toHaveText(named);
  await expect(
    main.getByRole("link", { name: "Tested with the TypeScript SDK 1.28.0 and Temporal Server 1.32.3." }),
  ).toHaveAttribute("href", "/en/reference/versions/#tested");
});

// The recaps of the five lessons that gained a term when the glossary took in
// eight: each term is reached from its lesson, by name and by link. Lesson 6.3
// had no block before.
test("the recaps that gained a term name each of their terms and lead to it", async ({ page }) => {
  const main = page.getByRole("main");
  const block = main.locator("dl");
  const recaps = [
    ["volume", "Fairness, Priority", ["fairness", "priority"]],
    [
      "worker-versioning",
      "Auto-Upgrade, Build ID, Current Version, Pinned, Ramping Version, Worker Deployment, Worker Versioning",
      ["auto-upgrade", "build-id", "current-version", "pinned", "ramping-version", "worker-deployment", "worker-versioning"],
    ],
    [
      "data-size-and-privacy",
      "Codec Server, Payload, Payload Codec, Payload size limit",
      ["codec-server", "payload", "payload-codec", "payload-size-limit"],
    ],
    ["nexus", "Nexus, Nexus Endpoint", ["nexus", "nexus-endpoint"]],
    [
      "signal-query-update",
      "Query, Signal, Signal-With-Start, Update, Update-With-Start",
      ["query", "signal", "signal-with-start", "update", "update-with-start"],
    ],
  ] as const;
  for (const [lang, heading, words] of [
    ["es", "En la referencia", "Términos nuevos en esta lección"],
    ["en", "In the reference", "New terms in this lesson"],
  ]) {
    for (const [slug, names, ids] of recaps) {
      await page.goto(`/${lang}/learn/${slug}/recap/`);
      // The terms come first; a block may go on with what is not stable.
      const named = block.locator("dd").first();
      await expect(named).toHaveText(lang === "es" ? spanish(names) : names);
      expect(await hrefs(named)).toEqual(ids.map((id) => `/${lang}/reference/glossary/#${id}`));
      if (slug !== "volume") continue;
      await expect(main.locator("h2#reference")).toHaveText(heading);
      await expect(block.locator("dt")).toHaveText([words]);
      await expect(main.locator("h2#reference + dl + h2")).toHaveId("sources");
    }
  }
});

test("search indexes every stage of a lesson, and leaves out what repeats on each one", async ({
  page,
}) => {
  const main = page.getByRole("main");
  for (const path of ["/es/", "/es/path/"]) {
    await page.goto(path);
    await expect(page.locator("[data-pagefind-body]")).toHaveCount(0);
  }
  // The four stages share a title: the lesson's number and the stage tell them apart.
  await page.goto("/es/learn/heartbeat/explanation/");
  await expect(main).toHaveAttribute("data-pagefind-body", "");
  await expect(main).toHaveAttribute("data-pagefind-filter", "kind:lesson");
  await expect(main).toHaveAttribute("data-pagefind-meta", "lesson:Lección 2.5 · Explicación");
  await page.goto("/en/learn/heartbeat/");
  await expect(main).toHaveAttribute("data-pagefind-meta", "lesson:Lesson 2.5 · Idea");
  await page.goto("/es/learn/retries/recap/");
  for (const ignored of ["h2#reference", "dl", "h2#sources", "h2#sources + ul", "h2#sources + ul + p"])
    await expect(main.locator(ignored)).toHaveAttribute("data-pagefind-ignore", "");
  // Both verdicts of every question.
  const verdicts = main.locator("fieldset strong");
  await expect(verdicts).toHaveText(Array(4).fill(/^(Así es\.|No es así\.)$/));
  expect(
    await verdicts.evaluateAll((verdicts) => verdicts.map((verdict) => verdict.getAttribute("data-pagefind-ignore"))),
  ).toEqual(["", "", "", ""]);
  await page.goto("/es/learn/durable-execution/practice/");
  await expect(main.locator("[data-scenario]")).toHaveAttribute("data-pagefind-ignore", "");
});

// From here on, checks of the style sheet only.

// Below 70rem the table of five columns has only the text column, where its
// cells held a word or two a line: it reads as one block per row until it can
// take the margin. A table of three columns fits there and stays a table.
test("the sheet's table of five columns is one block per row until it can take the margin", async ({ page }) => {
  const main = page.getByRole("main");
  const five = main.locator("table").filter({ has: page.locator("#heartbeat-timeout") });
  const three = main.locator("table").filter({ has: page.locator("#activity-pause") });
  const display = (table: Locator) =>
    table.locator("tbody tr").first().evaluate((row) => getComputedStyle(row).display);
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto(sheetPath("es"));
  await expect(five.locator("thead th")).toHaveCount(5);
  await expect(three.locator("thead th")).toHaveCount(3);
  expect([await display(five), await display(three)]).toEqual(["block", "table-row"]);
  await page.setViewportSize({ width: 1120, height: 900 });
  expect(await display(five)).toBe("table-row");
  // Opened by its link, a row of one block keeps a little fill on both sides,
  // in the table of five columns and, on a phone, in every table.
  const fill = "rgb(251, 201, 82) -4px 0px 0px 0px, rgb(251, 201, 82) 4px 0px 0px 0px";
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto(`${sheetPath("es")}#heartbeat-timeout`);
  await expect(page.locator("#heartbeat-timeout")).toHaveCSS("box-shadow", fill);
  await page.setViewportSize({ width: 320, height: 900 });
  await expect(page.locator("#heartbeat-timeout")).toHaveCSS("box-shadow", fill);
  // Where the row is a table row, its first and last cells draw that fill:
  // the last cell has no padding on its right.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${sheetPath("es")}#activity-update-options`);
  await expect(page.locator("#activity-update-options > :last-child")).toHaveCSS(
    "box-shadow",
    "rgb(251, 201, 82) 4px 0px 0px 0px",
  );
});

// A search result can open a row far down the page: the head of its table
// stays at the top of the window, and the row lands right under it.
test("a row opened by its link lands under the head of its table, in view", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${sheetPath("es")}#heartbeat-timeout`);
  const row = (await page.locator("#heartbeat-timeout").boundingBox())!;
  const head = (await page.locator("table:has(#heartbeat-timeout) thead th").first().boundingBox())!;
  expect(Math.round(head.y)).toBe(0);
  // The two meet at a fraction of a pixel.
  expect(row.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
  expect(row.y).toBeLessThanOrEqual(head.y + head.height + 1);
  expect(row.y + row.height).toBeLessThanOrEqual(900);
});

// The window keeps the top free for the head of a table and the focus ring
// (an outline of 3px, 3px out, in globals.css), so a link that takes the focus
// is brought out from under the head whole. In the text column, below 70rem,
// some heads take two lines. Measured on the page, whatever the heads say:
// the space kept is at least each stuck head and the ring.
test("the window keeps free the height of every stuck head of a table and of the focus ring", async ({
  page,
}) => {
  // Which heads take two lines depends on the language.
  for (const path of ["es", "en"].flatMap((lang) => [sheetPath(lang), `/${lang}/reference/versions/`]))
    for (const width of [1280, 900]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const { pad, heads } = await page.evaluate(() => ({
        pad: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),
        heads: [...document.querySelectorAll("main table thead")]
          .filter((thead) => getComputedStyle(thead).position !== "absolute")
          .flatMap((thead) => [...thead.querySelectorAll("th")])
          .map((th) => th.getBoundingClientRect().height),
      }));
      expect(heads.length, `${path} at ${width}`).toBeGreaterThan(0);
      expect(pad, `${path} at ${width}`).toBeGreaterThanOrEqual(Math.max(...heads) + 6);
    }
});

// With forced colours the amber fill is gone: an outline marks the row. It is
// drawn 4px out of the row, so a row opened then lands lower than right under
// the head of its table, which would cover the outline's top edge.
test("with forced colours, the row opened by its link has an outline", async ({ page }) => {
  const row = page.locator("#heartbeat-timeout");
  await page.goto(`${sheetPath("es")}#heartbeat-timeout`);
  await expect(row).toHaveCSS("outline-style", "none");
  await page.emulateMedia({ forcedColors: "active" });
  await expect(row).toHaveCSS("outline-style", "solid");
  await expect(row).toHaveCSS("outline-width", "2px");
  await page.goto(sheetPath("es"));
  await page.goto(`${sheetPath("es")}#heartbeat-timeout`);
  const head = (await page.locator("table:has(#heartbeat-timeout) thead th").first().boundingBox())!;
  expect((await row.boundingBox())!.y - 4).toBeGreaterThanOrEqual(head.y + head.height);
});

// Going back with the keyboard, the browser does not scroll to a link that is
// already in the window, even one under the stuck head of a table: the window
// keeps the head's height free, so the focus is never hidden behind it.
test("going back with the keyboard, the focus is never behind the stuck head of a table", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/es/reference/versions/");
  const main = page.getByRole("main");
  // From the sources of what is not stable, back over its table, the sources
  // of the stages and the table of what changed, to its first link, however
  // many links the content has on the way.
  await main.locator("#unstable ~ p a").first().focus();
  const first = main.locator("#then-and-now ~ table a").first();
  const behind: string[] = [];
  for (let stop = 0; stop < 80; stop++) {
    await page.keyboard.press("Shift+Tab");
    const focus = await page.evaluate(() => {
      const focused = document.activeElement!;
      const box = focused.getBoundingClientRect();
      const hidden = [...document.querySelectorAll("thead th")].some((th) => {
        const head = th.getBoundingClientRect();
        return (
          Math.round(head.top) === 0 &&
          head.bottom > box.top &&
          head.top < box.bottom &&
          head.right > box.left &&
          head.left < box.right
        );
      });
      const last = focused === document.querySelector("main #then-and-now ~ table a");
      return { text: focused.textContent!, hidden, last };
    });
    if (focus.hidden) behind.push(focus.text);
    if (focus.last) break;
  }
  await expect(first).toBeFocused();
  await expect(first).toHaveText("Server 1.31.0");
  expect(behind).toEqual([]);
});

// Chrome repeats the head of a table on each printed page and pushes the rows
// past the table's end, over the text after it: on paper a lesson's table
// prints its head once, on the page of the first row. The tables of the
// reference print one block per row at any width, which Chrome does not push.
test("on paper the head of a table is printed once, above its rows", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/es/learn/timeouts/explanation/");
  const head = page.getByRole("main").locator("table thead").first();
  await expect(head).toHaveCSS("display", "table-header-group");
  await expect(head).toHaveCSS("break-after", "auto");
  await page.emulateMedia({ media: "print" });
  await expect(head).toHaveCSS("display", "table-row-group");
  await expect(head).toHaveCSS("break-after", "avoid");
  await page.goto(sheetPath("es"));
  await expect(page.locator("#heartbeat-timeout")).toHaveCSS("display", "block");
  await page.goto("/es/reference/versions/");
  await expect(page.locator("main #unstable ~ table tbody tr").first()).toHaveCSS("display", "block");
});
