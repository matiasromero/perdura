import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { lessons, path } from "../src/content/path";
import { tested } from "../src/content/versions";
import { expect, hrefs, test } from "./test";

const words = {
  es: {
    question: "Si matas el proceso ahora, ¿se vuelve a crear el presupuesto?",
    kill: "Matar el proceso",
    start: "Levantar otro proceso",
    follow: "Dejar que el código siga",
    more: "Ver el simulador completo",
    right: "Acertaste.",
    wrong: "No fue así.",
    steps: ["Worker A, ejecutando", "Sin Worker", "Worker B, en replay", "Worker B, ejecutando"],
    saved: "Tomará del historial lo que ya está guardado.",
    fresh: "El paso siguiente no está en el historial: es trabajo nuevo.",
    lost: "Memoria: quote = 'quote-17' se perdió",
    runs: "Worker B: en curso",
    resumes: /^El Worker B ejecuta remindCustomer por primera vez/,
    facts: `el código de ${lessons.filter((lesson) => lesson.tested).length} de las ${lessons.length} lecciones se probó con el SDK de TypeScript ${tested.sdk} y Temporal Server ${tested.server}.`,
  },
  en: {
    question: "If you kill the process now, will the quote be created again?",
    kill: "Kill the process",
    start: "Start another process",
    follow: "Let the code continue",
    more: "See the whole simulator",
    right: "You got it.",
    wrong: "Not this time.",
    steps: ["Worker A, running", "No Worker", "Worker B, replaying", "Worker B, running"],
    saved: "It will take from the history whatever is already saved.",
    fresh: "The next step is not in the history: it is new work.",
    lost: "Memory: quote = 'quote-17' lost",
    runs: "Worker B: in progress",
    resumes: /^Worker B runs remindCustomer for the first time/,
    facts: `the code of ${lessons.filter((lesson) => lesson.tested).length} of the ${lessons.length} lessons was tested with the TypeScript SDK ${tested.sdk} and Temporal Server ${tested.server}.`,
  },
};

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const story = (page: Page) => page.locator("[aria-live=polite]");
// The simulator's code, not the one further down that compares it.
const code = (page: Page) => page.getByRole("group", { name: /^Simula/ }).locator("pre");
// The history as plain rows, to see that it does not change.
const history = (page: Page) => page.locator("tbody tr").allInnerTexts();

for (const [lang, w] of Object.entries(words)) {
  test(`${lang}: the home page asks, kills the process and starts another, without moving the address`, async ({
    page,
  }) => {
    await page.goto(`/${lang}/`);
    const simulator = page.getByRole("group", { name: /^Simula/ });
    await expect(simulator.getByText(w.steps[0], { exact: true })).toBeVisible();
    // The file and the two Workers whose marks go beside its lines.
    await expect(code(page)).toHaveAccessibleName("workflows.ts");
    await expect(simulator.getByText("workflows.ts", { exact: true })).toBeVisible();
    await expect(simulator.locator("p[aria-hidden]", { hasText: /^AB$/ })).toHaveCount(1);
    const saved = await history(page);
    expect(saved).toHaveLength(4);
    await expect(simulator.getByRole("group", { name: w.question })).toBeVisible();
    // No moment to choose: the home page shows one.
    await expect(simulator.getByRole("radio")).toHaveCount(0);
    // The page shows the first step until the reader presses something.
    await expect(button(page, w.kill)).toHaveCount(0);

    await button(page, "No").click();
    await button(page, w.kill).click();
    await expect(simulator.getByText(w.steps[1], { exact: true })).toBeVisible();
    await expect(page.getByText(w.lost)).toBeVisible();
    // The process died; what Temporal saved did not move.
    expect(await history(page)).toEqual(saved);

    await button(page, w.start).click();
    await expect(simulator.getByText(w.steps[2], { exact: true })).toBeVisible();
    await expect(story(page)).toContainText(w.right);
    // Worker B reads the quote from the history, and then the wait.
    await expect(page.getByText(w.saved)).toBeVisible();

    await button(page, w.follow).click();
    // The reminder is not in the history yet.
    await expect(page.getByText(w.fresh)).toBeVisible();
    await button(page, w.follow).click();
    await expect(simulator.getByText(w.steps[3], { exact: true })).toBeVisible();
    await expect(story(page)).toHaveText(w.resumes);
    await expect(code(page).locator(`code > span:nth-child(4) [aria-label="${w.runs}"]`)).toBeVisible();
    await expect(page.getByRole("link", { name: w.more })).toHaveAttribute(
      "href",
      `/${lang}/learn/durable-execution/practice/`,
    );
    await expect(page).toHaveURL(new RegExp(`/${lang}/$`));
  });
}

test("the other answer is told it was not so, and the address names no step of the home page", async ({
  page,
}) => {
  await page.goto("/es/?crash=wait&step=3");
  await expect(page.getByText("Paso 0 de 4")).toBeVisible();
  await button(page, "Sí").click();
  await button(page, words.es.kill).click();
  await button(page, words.es.start).click();
  await expect(story(page)).toContainText(words.es.wrong);
});

test("the page stays where it is while the process dies and comes back", async ({ page }) => {
  // A scroll would then be instant, and seen at once.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/es/");
  const top = () => page.locator("table").evaluate((table) => table.getBoundingClientRect().top);
  const start = await top();
  for (const press of ["No", words.es.kill, words.es.start, words.es.follow]) {
    await button(page, press).click();
    expect(await top(), press).toBe(start);
  }
});

test("on a phone, answering brings the story, the code and the buttons together", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/es/");
  await button(page, "No").click();
  await expect(story(page)).toBeInViewport({ ratio: 1 });
  await expect(code(page)).toBeInViewport({ ratio: 1 });
  await expect(button(page, words.es.kill)).toBeInViewport({ ratio: 1 });
});

test("on a wide screen, what the site says sits beside the story, both above the history", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/es/");
  const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
  const [title, told, history] = await Promise.all(
    ["main h1", "[aria-live=polite]", "table"].map(box),
  );
  expect(told.x).toBeGreaterThan(title.x + title.width);
  expect(history.y).toBeGreaterThan(title.y + title.height);
  // The first rows of the history show without scrolling.
  await expect(page.locator("tbody tr").first()).toBeInViewport({ ratio: 1 });
});

test("with reduced motion, nothing moves by itself and each step is simply there", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/");
  await page.waitForTimeout(500);
  await expect(page.getByText("Step 0 of 4")).toBeVisible();
  for (const press of ["No", words.en.kill, words.en.start]) await button(page, press).click();
  const moving = await page.evaluate(() => document.getAnimations().length);
  expect(moving).toBe(0);
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  for (const [lang, w] of Object.entries(words))
    test(`${lang}: without JavaScript the home page shows the wait and leads to the simulator`, async ({
      page,
    }) => {
      await page.goto(`/${lang}/`);
      await expect(page.getByText(w.question, { exact: true })).toBeVisible();
      await expect(button(page, "No")).toHaveCount(0);
      expect(await history(page)).toHaveLength(4);
      await expect(code(page)).toContainText("await sleep('3 days');");
      await expect(page.getByRole("link", { name: w.more })).toHaveAttribute(
        "href",
        `/${lang}/learn/durable-execution/practice/`,
      );
    });
});

for (const lang of ["es", "en"])
  test(`${lang}: the home page fits every width and has no accessibility errors`, async ({
    page,
  }) => {
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `${width}px`).toBeLessThanOrEqual(0);
    }
    // With the process dead and the verdict said: the states the first look does not show.
    for (const press of ["No", words[lang as "es"].kill, words[lang as "es"].start])
      await button(page, press).click();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });

test("the sections of the home page lead where they say", async ({ page }) => {
  await page.goto("/es/");
  const section = (name: RegExp) => page.getByRole("region", { name });
  const levels = path.map(({ id }) => `/es/path/#level-${id}`);
  expect(await hrefs(section(/^Tu cola/))).toEqual(["/es/learn/when-not-to-use-temporal/"]);
  await expect(section(/^Tu cola/).getByRole("link")).toHaveText("Cuándo no usar Temporal");
  await expect(section(/^Tu cola/).locator("figure")).toContainText("repairWorkflow");
  await expect(section(/^Tu cola/).getByRole("listitem")).toHaveText([
    "Trabajo en una cola Crea el presupuesto.status = 'quoted'",
    "Cron, cada hora Busca los presupuestos que ya cumplieron tres días.lee status y quotedAt",
    "Otro trabajo en la cola Avisa al cliente.status = 'reminded'",
  ]);
  await expect(section(/^Un camino/).getByRole("heading", { level: 3 })).toHaveText([
    "7 niveles, en orden",
    "4 etapas en cada lección",
    "Referencia",
  ]);
  const [levelList, stageList] = await section(/^Un camino/).getByRole("list").all();
  await expect(levelList.getByRole("listitem").first()).toHaveText(
    "0Orientarse Decides si un problema necesita Temporal.4 lecciones",
  );
  await expect(levelList.locator("li > span:last-child")).toHaveText(
    path.map(({ lessons: inLevel }) => `${inLevel.length} lecciones`),
  );
  await expect(stageList.getByRole("listitem")).toHaveText([
    "Idea El problema, antes que la herramienta.",
    "Práctica Predices qué pasa y lo compruebas.",
    "Explicación Por qué pasó, y qué cuidar en producción.",
    "Repaso Preguntas para comprobar y lo que te llevas.",
  ]);
  expect(await hrefs(section(/^Un camino/))).toEqual([
    ...levels,
    "/es/path/",
    "/es/reference/",
    "/es/reference/glossary/",
    "/es/reference/timeouts-and-retries/",
    "/es/reference/versions/",
  ]);
  await expect(section(/^Un camino/)).toContainText(words.es.facts);
  await expect(section(/^Un camino/).locator("form")).toHaveAttribute("action", "/es/search/");
  const start = page.getByRole("link", { name: "Empezar: El proceso que se cae a la mitad" });
  await expect(start).toHaveCount(2);
  expect(await hrefs(section(/^Empieza/))).toEqual(["/es/learn/half-finished-process/"]);

  // Each level the home page names is a place on the path.
  await page.goto("/es/path/");
  for (const { id } of path) await expect(page.locator(`#level-${id}`)).toHaveCount(1);
});
