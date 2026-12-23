import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { lessons, path } from "../src/content/path";
import { tested } from "../src/content/versions";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import { events, memory, moved, places, said, shows, story } from "./story";
import { expect, hrefs, test } from "./test";

const words = {
  es: {
    question: "Si matás el proceso ahora, ¿se crea otro presupuesto?",
    yes: "Sí",
    kill: "Matar el proceso",
    start: "Iniciar otro proceso, 3 días después",
    wait: "Dejar que el código llegue a la espera",
    reminder: "Dejar que el código llegue a remindCustomer",
    more: "Ver el simulador completo",
    right:
      "Predijiste que no, y así fue: el resultado ya estaba guardado, fuera del proceso.",
    wrong: "Predijiste que sí. No se crea otro: ya estaba guardado, fuera del proceso.",
    position: "Paso {} de 4",
    steps: ["Worker A, esperando", "Sin Worker", "Worker B, en replay", "Worker B, ejecutando"],
    lost: "Memoria: quote = 'quote-17' se perdió",
    runs: "Worker B: en curso",
    stories: es.home.simulator.stories.home,
    facts: `el código de ${lessons.filter((lesson) => lesson.tested).length} de las ${lessons.length} lecciones se probó con el SDK de TypeScript ${tested.sdk} y Temporal Server ${tested.server}.`,
  },
  en: {
    question: "If you kill the process now, will another quote be created?",
    yes: "Yes",
    kill: "Kill the process",
    start: "Start another process, 3 days later",
    wait: "Let the code reach the wait",
    reminder: "Let the code reach remindCustomer",
    more: "See the whole simulator",
    right: "You said no, and you were right: the result was already saved, outside the process.",
    wrong: "You said yes. No new one is created: it was already saved, outside the process.",
    position: "Step {} of 4",
    steps: ["Worker A, waiting", "No Worker", "Worker B, replaying", "Worker B, running"],
    lost: "Memory: quote = 'quote-17' lost",
    runs: "Worker B: in progress",
    stories: en.home.simulator.stories.home,
    facts: `the code of ${lessons.filter((lesson) => lesson.tested).length} of the ${lessons.length} lessons was tested with the TypeScript SDK ${tested.sdk} and Temporal Server ${tested.server}.`,
  },
};

type Words = (typeof words)["es"] | (typeof words)["en"];

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
// Where the simulator is, and its story, whole, with what the answer is told.
async function reads(page: Page, w: Words, step: number, verdict?: string) {
  await expect(shows(page, step)).toBeVisible();
  const position = w.position.replace("{}", String(step));
  await expect(story(page)).toHaveText(`${position}. ${said(w.stories[step], verdict)}`);
}
// The simulator's code, not the one further down that compares it.
const code = (page: Page) => page.getByRole("group", { name: /^Simula/ }).locator("pre");
// The history as plain rows, to see that it does not change.
const history = (page: Page) => events(page).allInnerTexts();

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
    // No moment to choose: the home page shows one, and its first step.
    await expect(simulator.getByRole("radio")).toHaveCount(1);
    // The page shows the first step until the reader presses something.
    await expect(button(page, w.kill)).toHaveCount(0);
    await reads(page, w, 0);

    await button(page, "No").click();
    await button(page, w.kill).click();
    await expect(simulator.getByText(w.steps[1], { exact: true })).toBeVisible();
    await expect(memory(page)).toHaveText(w.lost);
    // The process died; what Temporal saved did not move.
    expect(await history(page)).toEqual(saved);
    await reads(page, w, 1);

    await button(page, w.start).click();
    await expect(simulator.getByText(w.steps[2], { exact: true })).toBeVisible();
    await reads(page, w, 2, w.right);

    // Worker B goes through what was saved, and only then runs something.
    await button(page, w.wait).click();
    await reads(page, w, 3);
    await button(page, w.reminder).click();
    await expect(simulator.getByText(w.steps[3], { exact: true })).toBeVisible();
    await reads(page, w, 4);
    await expect(code(page).locator(`code > span:nth-child(4) [aria-label="${w.runs}"]`)).toBeVisible();
    await expect(page.getByRole("link", { name: w.more })).toHaveAttribute(
      "href",
      `/${lang}/learn/durable-execution/practice/`,
    );
    await expect(page).toHaveURL(new RegExp(`/${lang}/$`));
  });
}

for (const [lang, w] of Object.entries(words))
  test(`${lang}: the other answer is told why not, and the address names no step of the home page`, async ({
    page,
  }) => {
    await page.goto(`/${lang}/?crash=wait&step=3`);
    await reads(page, w, 0);
    await button(page, w.yes).click();
    await button(page, w.kill).click();
    // It stays in sight until it is known.
    await expect(button(page, w.start)).toHaveAccessibleDescription(new RegExp(`“${w.yes}”`));
    await button(page, w.start).click();
    await reads(page, w, 2, w.wrong);
  });

test("the page stays where it is while the process dies and comes back", async ({ page }) => {
  // A scroll would then be instant, and seen at once.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/es/");
  const top = () =>
    page.locator("[data-all]").evaluate((table) => table.getBoundingClientRect().top);
  const start = await top();
  for (const press of ["No", words.es.kill, words.es.start, words.es.wait]) {
    await button(page, press).click();
    expect(await top(), press).toBe(start);
  }
});

for (const lang of ["es", "en"])
  test(`${lang}: the history keeps its place at every step of the home page, at every width`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [index, width] of [320, 360, 375, 641, 768, 1024, 1280].entries()) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/`);
      // Only the script puts the answers there.
      await expect(button(page, "No")).toBeVisible();
      const seen = await places(page, index);
      // The question, its answer and the four steps.
      expect(seen).toHaveLength(6);
      expect(moved(seen, width), `${width}px`).toEqual([]);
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

test("on a phone, the question waits below its story, and once that is seen it stays at hand", async ({
  page,
}) => {
  const asked = page.getByRole("group", { name: words.es.question });
  for (const [width, height] of [[390, 664], [360, 740], [320, 640]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/es/");
    const told = (await story(page).boundingBox())!;
    const end = told.y + told.height;
    expect((await asked.boundingBox())!.y, `${width}`).toBeGreaterThanOrEqual(end);
    // Both in the window, and a good part of the code after them.
    for (const top of [end - height / 2, end]) {
      await page.evaluate((top) => scrollTo(0, top), top);
      await expect(asked).toBeInViewport({ ratio: 1 });
    }
    expect((await asked.boundingBox())!.y, `${width}`).toBeGreaterThan(height / 2);
  }
});

test("on the home page too, a step already seen can be shown again", async ({ page }) => {
  const w = words.es;
  await page.goto("/es/");
  for (const press of ["No", w.kill, w.start]) await button(page, press).click();
  await expect(page.getByRole("radio")).toHaveCount(3);
  const seen = page.getByRole("group", { name: "Pasos" });
  await expect(seen.getByRole("radio").nth(1)).toHaveAccessibleName("Paso 1, caída");
  await seen.locator("label").nth(1).click();
  await reads(page, w, 1);
  await expect(page).toHaveURL(/\/es\/$/);

  // The page opens at its beginning, and the tab keeps what was seen.
  await page.reload();
  await reads(page, w, 0);
  await expect(page.getByRole("radio")).toHaveCount(3);
});

test("on a wide screen, what the site says sits beside the story, both above the history", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/es/");
  const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
  const [title, told, history] = await Promise.all(
    ["main h1", "[aria-live=polite]", "[data-all]"].map(box),
  );
  expect(told.x).toBeGreaterThan(title.x + title.width);
  expect(history.y).toBeGreaterThan(title.y + title.height);
  // The history shows without scrolling: its first two rows together, as the
  // step says nothing about them.
  await expect(page.getByRole("button", { name: "Ya estaban: 1 y 5" })).toBeInViewport({ ratio: 1 });
  await expect(events(page).last()).toBeInViewport({ ratio: 0.9 });
});

test("with reduced motion, nothing moves by itself and each step is simply there", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/");
  await page.waitForTimeout(500);
  await expect(shows(page, 0)).toBeVisible();
  for (const press of ["No", words.en.kill, words.en.start]) await button(page, press).click();
  const moving = await page.evaluate(() => document.getAnimations().length);
  expect(moving).toBe(0);
  await expect(shows(page, 2)).toBeVisible();
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  for (const [lang, w] of Object.entries(words))
    test(`${lang}: without JavaScript the home page shows the wait and leads to the simulator`, async ({
      page,
    }) => {
      await page.goto(`/${lang}/`);
      await expect(
        page.getByText(w.question, { exact: true }).filter({ visible: true }),
      ).toHaveCount(1);
      const root = page.locator("[data-scenario]");
      for (const role of ["button", "radio"] as const)
        await expect(root.getByRole(role)).toHaveCount(0);
      // It has one run: nothing sends the reader to the other two.
      await expect(root.locator("noscript")).toHaveCount(0);
      // Nothing puts rows together that no button could take apart.
      await expect(events(page).filter({ visible: true })).toHaveCount(4);
      await expect(code(page)).toContainText("await sleep('3 days');");
      await expect(page.getByRole("link", { name: w.more })).toHaveAttribute(
        "href",
        `/${lang}/learn/durable-execution/practice/`,
      );
      // And how it ends, for whoever asks.
      await root.locator("summary").click();
      await expect(root.locator("ol > li")).toHaveText(w.stories.map((told) => said(told)));
    });
});

for (const lang of ["es", "en"])
  test(`${lang}: the home page fits every width and has no accessibility errors`, async ({
    page,
  }) => {
    // A step is looked at when it is over, however slow this machine is.
    await page.emulateMedia({ reducedMotion: "reduce" });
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

test("the home page says that a diploma comes at the end, and does not load it ahead", async ({ page }) => {
  const ahead: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/diploma")) ahead.push(request.url());
  });
  // All of it in sight: a link is loaded ahead when it is seen.
  await page.setViewportSize({ width: 1280, height: 6000 });
  for (const [lang, sentence, link] of [
    ["es", /^Gratis y sin cuenta, en español y en inglés\. Al terminar, un diploma con tu nombre\. Los historiales/, "un diploma con tu nombre"],
    ["en", /^Free, with no account, in English and Spanish\. At the end, a diploma with your name\. The histories/, "a diploma with your name"],
  ] as const) {
    // Once it has loaded what the last of its links leads to, it has loaded all it was going to.
    const last = page.waitForRequest(`**/${lang}/reference/versions/**`);
    await page.goto(`/${lang}/`);
    await last;
    const facts = page.getByRole("paragraph").filter({ hasText: sentence });
    await expect(facts.getByRole("link")).toHaveText(link);
    await expect(facts.getByRole("link")).toHaveAttribute("href", `/${lang}/diploma/`);
  }
  expect(ahead).toEqual([]);
});

test("the sections of the home page lead where they say", async ({ page }) => {
  await page.goto("/es/");
  const section = (name: RegExp) => page.getByRole("region", { name });
  const levels = path.map(({ id }) => `/es/path/#level-${id}`);
  expect(await hrefs(section(/^Tu cola/))).toEqual(["/es/learn/when-not-to-use-temporal/"]);
  await expect(section(/^Tu cola/).getByRole("link")).toHaveText("Cuándo no usar Temporal");
  const listing = section(/^Tu cola/).locator("figure");
  await expect(listing).toContainText("repairWorkflow");
  // Taller than its code, to rest on the line: the room left is under the code.
  const [box, code] = await Promise.all([listing.boundingBox(), listing.locator("pre").boundingBox()]);
  const bar = code!.y - box!.y;
  expect(bar).toBeGreaterThan(20);
  expect(bar).toBeLessThan(60);
  await expect(section(/^Tu cola/).getByRole("listitem")).toHaveText([
    "Job en una cola Crea el presupuesto.status = 'quoted'",
    "Cron, cada hora Busca los presupuestos que ya cumplieron tres días.lee status y quotedAt",
    "Otro job en la cola Avisa al cliente.status = 'reminded'",
  ]);
  await expect(section(/^Un camino/).getByRole("heading", { level: 3 })).toHaveText([
    "7 niveles, en orden",
    "4 etapas en cada lección",
    "Referencia",
  ]);
  const [levelList, stageList] = await section(/^Un camino/).getByRole("list").all();
  await expect(levelList.getByRole("listitem").first()).toHaveText(
    "0Orientarse Decidís si un problema necesita Temporal.4 lecciones",
  );
  await expect(levelList.locator("li > span:last-child")).toHaveText(
    path.map(({ lessons: inLevel }) => `${inLevel.length} lecciones`),
  );
  await expect(stageList.getByRole("listitem")).toHaveText([
    "Idea El problema, antes que la herramienta.",
    "Práctica Predecís qué pasa y lo comprobás.",
    "Explicación Por qué pasó, y qué cuidar en producción.",
    "Repaso Preguntas para comprobar y lo que te llevás.",
  ]);
  expect(await hrefs(section(/^Un camino/))).toEqual([
    "/es/diploma/",
    ...levels,
    "/es/path/",
    "/es/reference/",
    "/es/reference/glossary/",
    "/es/reference/timeouts-and-retries/",
    "/es/reference/versions/",
  ]);
  await expect(section(/^Un camino/)).toContainText(words.es.facts);
  await expect(section(/^Un camino/).locator("form")).toHaveAttribute("action", "/es/search/");
  const start = page.getByRole("link", { name: "Empezar: El flujo que queda a la mitad" });
  await expect(start).toHaveCount(2);
  expect(await hrefs(section(/^Empezá/))).toEqual(["/es/learn/half-finished-process/"]);

  // Each level the home page names is a place on the path.
  await page.goto("/es/path/");
  for (const { id } of path) await expect(page.locator(`#level-${id}`)).toHaveCount(1);
});
