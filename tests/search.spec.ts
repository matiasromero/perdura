import type { Locator, Page } from "@playwright/test";
import { expect, fits, test } from "./test";

// The search runs in the browser: the status line comes with it, so a test
// waits for it before it types or reads the results.
const ready = (page: Page) => expect(page.getByRole("status")).toBeAttached();
// The answer is in when the status says something other than that it searches.
const answered = (page: Page) =>
  expect(page.getByRole("status")).toHaveText(/^(?!Buscando|Searching)./);
const search = async (page: Page, path: string) => {
  await page.goto(path);
  await answered(page);
  return page.getByRole("main");
};
const hrefs = (locator: Locator) =>
  locator.getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
const group = (page: Page, name: string) => page.getByRole("region", { name });
// A result is its link, the line that says where it is, if any, and its excerpt.
const where = (region: Locator) => region.locator("li > p:not(:last-child)");
const excerpts = (region: Locator) => region.locator("li > p:last-child");

test("an empty search shows examples and puts the cursor in the field", async ({ page }) => {
  // Nothing to search: the index does not load.
  const loads: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/pagefind/")) loads.push(request.url());
  });
  await page.goto("/es/search/");
  await ready(page);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Buscar");
  const form = main.getByRole("search");
  await expect(form).toHaveAttribute("action", "/es/search/");
  const field = form.getByLabel("Buscar en la referencia y las lecciones");
  await expect(field).toBeFocused();
  for (const [name, value] of [
    ["type", "search"],
    ["name", "q"],
    ["autocomplete", "off"],
    ["spellcheck", "false"],
    ["enterkeyhint", "search"],
  ])
    await expect(field).toHaveAttribute(name, value);
  await expect(field).toHaveValue("");
  await expect(form.getByRole("button")).toHaveText("Buscar");
  await expect(page.getByRole("status")).toHaveText("");
  const hint = main.getByRole("paragraph").last();
  await expect(hint).toHaveText(
    "Busca en la referencia, el glosario y las lecciones. Prueba con heartbeat, reintentos o Schedule-To-Close.",
  );
  expect(await hrefs(hint)).toEqual([
    "/es/search/?q=heartbeat",
    "/es/search/?q=reintentos",
    "/es/search/?q=Schedule-To-Close",
  ]);
  expect(loads).toEqual([]);

  // Back on a list of results, the cursor stays out of the field.
  await search(page, "/es/search/?q=heartbeat");
  await expect(field).not.toBeFocused();
  await expect(main.getByRole("paragraph").filter({ hasText: /^Busca en/ })).toHaveCount(0);

  // Only spaces is no query.
  await page.goto("/es/search/?q=%20%20");
  await ready(page);
  await expect(hint).toHaveText(/^Busca en la referencia/);
  await expect(page.getByRole("status")).toHaveText("");
  await expect(field).toHaveValue("");
});

test("results come in three groups, each with its cap", async ({ page }) => {
  // Pagefind starts once a page: it fetches its entry file each time it does.
  let starts = 0;
  page.on("request", (request) => {
    if (request.url().includes("/pagefind/pagefind-entry.json")) starts++;
  });
  await page.goto("/es/search/");
  await ready(page);
  const main = page.getByRole("main");
  await page.getByRole("searchbox").fill("heartbeat");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/es/search/?q=heartbeat");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «heartbeat»: 5 en Referencia, 4 en Glosario, 6 en Lecciones.",
  );
  await expect(main.getByRole("heading", { level: 2 })).toHaveText([
    "Referencia",
    "Glosario",
    "Lecciones",
  ]);

  const reference = group(page, "Referencia");
  expect(await hrefs(reference)).toEqual([
    "/es/reference/timeouts-and-retries/#heartbeat-timeout",
    "/es/reference/timeouts-and-retries/#heartbeat",
    "/es/reference/timeouts-and-retries/#which-timeout",
    "/es/reference/timeouts-and-retries/#workflow-gets",
    "/es/reference/timeouts-and-retries/#still-running",
  ]);
  await expect(reference.getByRole("link").first()).toHaveText("Heartbeat Timeout");
  await expect(where(reference)).toHaveText(Array(5).fill("Timeouts y reintentos"));
  await expect(reference.getByRole("paragraph").last()).toHaveText(
    "Solo los 5 primeros. Agrega una palabra para acotar.",
  );

  // All four entries fit: no line about the first ones, and no line of where.
  const glossary = group(page, "Glosario");
  expect(await hrefs(glossary)).toEqual([
    "/es/reference/glossary/#heartbeat",
    "/es/reference/glossary/#heartbeat-timeout",
    "/es/reference/glossary/#action",
    "/es/reference/glossary/#timeout",
  ]);
  await expect(glossary.getByText(/^Solo los/)).toHaveCount(0);
  await expect(where(glossary)).toHaveCount(0);

  // One row a lesson, named by its title, its number and its stage, and the
  // section when the words are under one.
  const lessons = group(page, "Lecciones");
  const links = await hrefs(lessons);
  expect(links).toHaveLength(6);
  expect(new Set(links.map((link) => link!.split("/")[3])).size).toBe(6);
  expect(links.slice(0, 2)).toEqual([
    "/es/learn/heartbeat/explanation/",
    "/es/learn/cancel-or-terminate/recap/#check",
  ]);
  await expect(lessons.getByRole("link").first()).toHaveText("Heartbeat: trabajo largo con señales de vida");
  await expect(where(lessons).nth(0)).toHaveText("Lección 2.5 · Explicación");
  await expect(where(lessons).nth(1)).toHaveText("Lección 3.3 · Repaso · Comprueba lo que entendiste");

  // Each excerpt marks what it found, in Pagefind's 30 words at most.
  for (const excerpt of await excerpts(main).all()) {
    await expect(excerpt.locator("mark").first()).toBeAttached();
    const words = (await excerpt.textContent())!.split(/\s+/).filter((word) => /\w/.test(word));
    expect(words.length).toBeLessThanOrEqual(30);
  }

  // A second search on the page uses the Pagefind already started.
  await page.getByRole("searchbox").fill("workflow");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «workflow»: 5 en Referencia, 5 en Glosario, 8 en Lecciones.",
  );
  await expect(group(page, "Glosario").getByRole("paragraph").last()).toHaveText(
    "Solo los 5 primeros. Agrega una palabra para acotar.",
  );
  await expect(group(page, "Lecciones").getByRole("paragraph").last()).toHaveText(
    "Solo los 8 primeros. Agrega una palabra para acotar.",
  );
  expect(starts).toBe(1);

  // Spaces around the words do not change the search.
  await search(page, "/es/search/?q=%20heartbeat%20");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «heartbeat»: 5 en Referencia, 4 en Glosario, 6 en Lecciones.",
  );
});

test("a heading that holds the words comes first, and accents, case and hyphens do not matter", async ({
  page,
}) => {
  const first = (name: string) => group(page, name).getByRole("link").first();
  // Pagefind ranks the question on which timeout to set above the row of the timeout.
  for (const query of ["schedule to start", "schedule%20%20to%20start"]) {
    await search(page, `/es/search/?q=${query}`);
    await expect(first("Referencia")).toHaveAttribute(
      "href",
      "/es/reference/timeouts-and-retries/#schedule-to-start-timeout",
    );
  }
  await search(page, "/es/search/?q=Schedule-To-Close");
  await expect(first("Referencia")).toHaveAttribute(
    "href",
    "/es/reference/timeouts-and-retries/#schedule-to-close-timeout",
  );
  await search(page, "/es/search/?q=busqueda");
  await expect(first("Glosario")).toHaveAttribute("href", "/es/reference/glossary/#search-attribute");
  await search(page, "/es/search/?q=latido");
  await expect(page.getByRole("status")).toHaveText("Resultados para «latido»: 1 en Glosario.");
  // A word of the site that starts the word searched still counts.
  await search(page, "/es/search/?q=heartbeating");
  await expect(page.getByRole("status")).toHaveText("Resultados para «heartbeating»: 1 en Lecciones.");
});

test("a search that finds nothing, and words the site does not have", async ({ page }) => {
  const main = page.getByRole("main");
  for (const word of ["kafka", "airflow"]) {
    await search(page, `/es/search/?q=${word}`);
    await expect(page.getByRole("status")).toHaveText(`No hay resultados para «${word}».`);
    await expect(main.getByRole("paragraph").nth(-2)).toHaveText(
      "Prueba con menos palabras o con el nombre en inglés: el sitio usa los términos de Temporal.",
    );
    await expect(main.getByRole("paragraph").last().getByRole("link")).toHaveText([
      "Ver el glosario",
      "Buscar en la documentación de Temporal",
    ]);
    expect(await hrefs(main.getByRole("paragraph").last())).toEqual([
      "/es/reference/glossary/",
      "https://docs.temporal.io/",
    ]);
    await expect(page.getByRole("searchbox")).toHaveValue(word);
    await expect(main.getByRole("region")).toHaveCount(0);
  }
  await search(page, "/es/search/?q=heartbeat%20kafka");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «heartbeat kafka»: 5 en Referencia, 4 en Glosario, 6 en Lecciones. Palabras que no están en el sitio y se dejaron fuera: «kafka».",
  );
  // The word left out does not keep a heading from coming first.
  await expect(group(page, "Glosario").getByRole("link").first()).toHaveAttribute(
    "href",
    "/es/reference/glossary/#heartbeat",
  );
  await expect(main.getByText("No hay resultados")).toHaveCount(0);
  await search(page, "/es/search/?q=heartbeat");
  await expect(page.getByRole("status")).not.toContainText("Palabras");
});

test("when the index does not load, search says so and offers a way on", async ({ page }) => {
  await page.route("**/pagefind/**", (route) => route.abort());
  const main = await search(page, "/es/search/?q=heartbeat");
  await expect(page.getByRole("status")).toHaveText("La búsqueda no está disponible.");
  await expect(main.getByRole("paragraph").nth(-2)).toHaveText("No se pudo cargar el índice de búsqueda.");
  await expect(main.getByRole("paragraph").last().getByRole("link")).toHaveText([
    "Reintentar",
    "Ir a la referencia",
  ]);
  expect(await hrefs(main.getByRole("paragraph").last())).toEqual([
    "/es/search/?q=heartbeat",
    "/es/reference/",
  ]);
  await expect(main.getByRole("region")).toHaveCount(0);
});

test("while the index loads, the status says what it searches", async ({ page }) => {
  await page.route("**/pagefind/pagefind.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.goto("/es/search/?q=heartbeat");
  await expect(page.getByRole("status")).toHaveText("Buscando «heartbeat»…");
  await expect(page.getByRole("status")).toHaveText(/^Resultados para «heartbeat»/);
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  test("without JavaScript the search page says where to find things", async ({ page }) => {
    await page.goto("/es/search/");
    const hint = page.locator("main noscript > p");
    await expect(hint).toHaveText(
      "La búsqueda necesita JavaScript. Sin él, encuentras todo desde la referencia y el camino.",
    );
    expect(await hrefs(hint)).toEqual(["/es/reference/", "/es/path/"]);
    // Below the field, as on the reference index.
    expect(await hint.evaluate((p) => getComputedStyle(p).marginTop)).toBe("16px");
    await page.getByRole("searchbox").fill("heartbeat");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/es/search/?q=heartbeat");
  });
});

test("the language switch keeps the search and searches the other language", async ({ page }) => {
  let starts = 0;
  page.on("request", (request) => {
    if (request.url().includes("/pagefind/pagefind-entry.json")) starts++;
  });
  await search(page, "/es/search/?q=heartbeat");
  await page.getByRole("link", { name: "EN, English" }).click();
  await expect(page).toHaveURL("/en/search/?q=heartbeat");
  await expect(page.getByRole("status")).toHaveText(
    "Results for “heartbeat”: 5 in Reference, 4 in Glossary, 6 in Lessons.",
  );
  const links = await hrefs(page.getByRole("main").getByRole("region"));
  expect(links).toHaveLength(15);
  expect(links.filter((link) => link!.startsWith("/en/"))).toEqual(links);
  // In English, Pagefind starts again with the English index.
  expect(starts).toBe(2);
  await expect(where(group(page, "Lessons")).first()).toHaveText("Lesson 2.5 · Explanation");
});

// The look: the status takes no room until it has something to say, and
// results fit a phone, an excerpt with a long identifier too.
test("an empty status takes no room, and results fit", async ({ page }) => {
  await page.goto("/es/search/");
  await ready(page);
  const status = page.getByRole("status");
  expect(await status.evaluate((p) => getComputedStyle(p).marginTop)).toBe("0px");
  await page.goto("/es/search/?q=heartbeat");
  await answered(page);
  expect(await status.evaluate((p) => getComputedStyle(p).marginTop)).toBe("24px");
  for (const path of ["/es/search/?q=heartbeat", "/en/search/?q=heartbeat"])
    await fits(page, path, answered);
  await page.setViewportSize({ width: 320, height: 800 });
  await search(page, "/es/search/?q=activityInfo");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
