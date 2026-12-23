import type { Locator, Page } from "@playwright/test";
import { expect, fits, hrefs, test } from "./test";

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
const group = (page: Page, name: string) => page.getByRole("region", { name });
// A result is its link, the line that says where it is, if any, and its excerpt.
const where = (region: Locator) => region.locator("li > p:not(:last-child)");
const excerpts = (region: Locator) => region.locator("li > p:last-child");
// Pagefind fetches its entry file each time it starts, with the time in the
// address. The page reads that file itself when Pagefind starts, and again when
// a search finds nothing, to tell that from an index a release replaced.
const entries = (page: Page) => {
  const reads = { pagefind: 0, page: 0 };
  page.on("request", (request) => {
    const url = request.url();
    if (url.includes("/pagefind/pagefind-entry.json")) reads[url.includes("?ts=") ? "pagefind" : "page"]++;
  });
  return reads;
};
const heartbeat = "Resultados para «heartbeat»: 5 en Referencia, 4 en Glosario, 6 en Lecciones.";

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
    "Buscá en la referencia, el glosario y las lecciones. Probá con heartbeat, reintentos o Schedule-To-Close.",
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
  await expect(main.getByRole("paragraph").filter({ hasText: /^Buscá en/ })).toHaveCount(0);

  // Only spaces is no query.
  await page.goto("/es/search/?q=%20%20");
  await ready(page);
  await expect(hint).toHaveText(/^Buscá en la referencia/);
  await expect(page.getByRole("status")).toHaveText("");
  await expect(field).toHaveValue("");
});

test("results come in three groups, each with its cap", async ({ page }) => {
  const reads = entries(page);
  await page.goto("/es/search/");
  await ready(page);
  const main = page.getByRole("main");
  await page.getByRole("searchbox").fill("heartbeat");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/es/search/?q=heartbeat");
  await expect(page.getByRole("status")).toHaveText(heartbeat);
  await expect(main.getByRole("heading", { level: 2 })).toHaveText([
    "Referencia",
    "Glosario",
    "Lecciones",
  ]);
  // Safari reads a list without bullets as a list only with its role.
  await expect(main.locator("ol[role=list]")).toHaveCount(3);

  // Both questions on Heartbeat hold the word in their heading: the one with
  // more hits comes first.
  const reference = group(page, "Referencia");
  expect(await hrefs(reference)).toEqual([
    "/es/reference/timeouts-and-retries/#heartbeat",
    "/es/reference/timeouts-and-retries/#heartbeat-timeout",
    "/es/reference/timeouts-and-retries/#which-timeout",
    "/es/reference/timeouts-and-retries/#workflow-gets",
    "/es/reference/timeouts-and-retries/#local-activities",
  ]);
  await expect(reference.getByRole("link").first()).toHaveText(
    "¿Qué hace un Heartbeat y cada cuánto se envía?",
  );
  await expect(where(reference)).toHaveText(Array(5).fill("Timeouts y reintentos"));
  // A cut excerpt says so; a whole one does not.
  await expect(excerpts(reference)).toHaveText([
    "… hace un Heartbeat y cada cuánto se envía? Sin heartbeatTimeout, una caída se nota solo al vencer Start-To-Close. Con él, el intento vence un Heartbeat Timeout después del último Heartbeat …",
    "Heartbeat heartbeatTimeout. El silencio entre dos Heartbeats. Desactivado. Si supera a Start-To-Close, vale Start-To-Close. Falla el intento; la Retry Policy decide si hay otro.",
    /./,
    /./,
    /./,
  ]);
  await expect(reference.getByRole("paragraph").last()).toHaveText(
    "Solo los 5 primeros. Agregá una palabra para acotar.",
  );

  // The heading that is the query comes first, before one with more hits.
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
  // section the words are under. Lesson 2.5's title holds the word, and so does
  // the heading of a section: the section goes before the top of the page.
  const lessons = group(page, "Lecciones");
  const links = await hrefs(lessons);
  expect(links).toHaveLength(6);
  expect(new Set(links.map((link) => link!.split("/")[3])).size).toBe(6);
  expect(links.slice(0, 2)).toEqual([
    "/es/learn/heartbeat/explanation/#two-things",
    "/es/learn/cancel-or-terminate/recap/#check",
  ]);
  await expect(lessons.getByRole("link").first()).toHaveText("Heartbeat: trabajo largo con señales de vida");
  await expect(where(lessons).nth(0)).toHaveText(
    "Lección 2.5 · Explicación · Cada mitad del Heartbeat necesita algo distinto",
  );
  await expect(where(lessons).nth(1)).toHaveText("Lección 3.3 · Repaso · Comprobá lo que entendiste");

  // Each excerpt marks what it found.
  for (const excerpt of await excerpts(main).all()) await expect(excerpt.locator("mark").first()).toBeAttached();

  // A second search on the page uses the Pagefind already started.
  await page.getByRole("searchbox").fill("workflow");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «workflow»: 5 en Referencia, 5 en Glosario, 8 en Lecciones.",
  );
  await expect(group(page, "Glosario").getByRole("paragraph").last()).toHaveText(
    "Solo los 5 primeros. Agregá una palabra para acotar.",
  );
  await expect(group(page, "Lecciones").getByRole("paragraph").last()).toHaveText(
    "Solo los 8 primeros. Agregá una palabra para acotar.",
  );
  // Both searches found something: the page read the entry file once.
  expect(reads).toEqual({ pagefind: 1, page: 1 });

  // Spaces around the words do not change the search.
  await search(page, "/es/search/?q=%20heartbeat%20");
  await expect(page.getByRole("status")).toHaveText(heartbeat);
});

test("Enter leaves the cursor in the field, and Back shows the search before", async ({ page }) => {
  await search(page, "/es/search/?q=heartbeat");
  const field = page.getByRole("searchbox");
  await field.fill("saga");
  await field.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Resultados para «saga»: 1 en Glosario, 2 en Lecciones.");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("saga");
  await page.goBack();
  await expect(page).toHaveURL("/es/search/?q=heartbeat");
  await expect(field).toHaveValue("heartbeat");
  await expect(page.getByRole("status")).toHaveText(heartbeat);
  await expect(group(page, "Glosario").getByRole("link").first()).toHaveText("Heartbeat");
  // A phone's keyboard leaves a space after a word it completes: the field
  // keeps it, and Back still shows the search before.
  await field.fill("saga ");
  await field.press("Enter");
  await expect(page).toHaveURL("/es/search/?q=saga+");
  await expect(page.getByRole("status")).toHaveText("Resultados para «saga»: 1 en Glosario, 2 en Lecciones.");
  await expect(field).toHaveValue("saga ");
  await page.goBack();
  await expect(page).toHaveURL("/es/search/?q=heartbeat");
  await expect(page.getByRole("status")).toHaveText(heartbeat);
  await expect(field).toHaveValue("heartbeat");
});

// A search lands a moment after Enter: the router asks the server for the page
// first. What the reader types meanwhile is theirs to send.
test("words typed while a search loads stay in the field, and Enter sends them", async ({ page }) => {
  await search(page, "/es/search/?q=heartbeat");
  // Once the page is open, a request for it with the new words is the router's.
  const asked: string[] = [];
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    (url) => url.pathname === "/es/search/" && url.searchParams.get("q") === "saga",
    async (route) => {
      asked.push(route.request().url());
      await held;
      await route.continue();
    },
  );
  const field = page.getByRole("searchbox");
  await field.fill("saga");
  await field.press("Enter");
  await expect.poll(() => asked.length).toBe(1);
  await field.fill("tctl");
  release();
  await expect(page).toHaveURL("/es/search/?q=saga");
  await expect(page.getByRole("status")).toHaveText("Resultados para «saga»: 1 en Glosario, 2 en Lecciones.");
  await expect(field).toHaveValue("tctl");
  await field.press("Enter");
  await expect(page).toHaveURL("/es/search/?q=tctl");
  await expect(page.getByRole("status")).toHaveText("Resultados para «tctl»: 1 en Referencia.");
  await expect(field).toHaveValue("tctl");
});

test("a section is a row when it marks the most words of the search", async ({ page }) => {
  // "s" is short and everywhere: only the sections that mark both words are rows.
  await search(page, "/es/search/?q=100%20s");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «100 s»: 1 en Referencia, 2 en Glosario, 3 en Lecciones.",
  );
  expect(await hrefs(group(page, "Referencia"))).toEqual(["/es/reference/timeouts-and-retries/#retry-policy"]);
  expect(await hrefs(group(page, "Glosario"))).toEqual([
    "/es/reference/glossary/#backoff",
    "/es/reference/glossary/#default-retry-policy",
  ]);
  // "to" is not searched; the sections that mark only "schedule" are left out.
  await search(page, "/es/search/?q=schedule%20to%20close");
  expect(await hrefs(group(page, "Glosario"))).toEqual([
    "/es/reference/glossary/#schedule-to-close-timeout",
    "/es/reference/glossary/#timeout",
  ]);
  expect(await hrefs(group(page, "Lecciones"))).toEqual([
    "/es/learn/timeouts/practice/#longer",
    "/es/learn/saga/explanation/#durable",
    "/es/learn/retries/explanation/#stop",
    "/es/learn/nexus/recap/#check",
    "/es/learn/idempotency/explanation/#production",
  ]);
  // "heartbeatTimeout" holds both words. In a lesson, the section that marks
  // both is its row, before one that holds a word in its heading.
  await search(page, "/es/search/?q=heartbeat%20timeout");
  expect(await hrefs(group(page, "Referencia"))).toEqual([
    "/es/reference/timeouts-and-retries/#heartbeat-timeout",
    "/es/reference/timeouts-and-retries/#heartbeat",
    "/es/reference/timeouts-and-retries/#which-timeout",
    "/es/reference/timeouts-and-retries/#workflow-gets",
    "/es/reference/timeouts-and-retries/#activity-unpause",
  ]);
  expect(await hrefs(group(page, "Glosario"))).toEqual([
    "/es/reference/glossary/#heartbeat-timeout",
  ]);
  expect(await hrefs(group(page, "Lecciones"))).toEqual([
    "/es/learn/heartbeat/explanation/#two-things",
    "/es/learn/timeouts/recap/#check",
    "/es/learn/cancel-or-terminate/recap/#check",
    "/es/learn/production-workers/recap/#check",
  ]);
  // A word of four letters only has to start a piece: the lessons mark
  // "slots". Lesson 6.3's row is the section with the most hits.
  await search(page, "/es/search/?q=que%20es%20un%20slot");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «que es un slot»: 1 en Referencia, 2 en Glosario, 5 en Lecciones.",
  );
  expect(await hrefs(group(page, "Glosario"))).toEqual(["/es/reference/glossary/#slot", "/es/reference/glossary/#poller"]);
  expect(await hrefs(group(page, "Lecciones"))).toEqual([
    "/es/learn/bottlenecks/explanation/#retries",
    "/es/learn/first-five-alerts/practice/#diagnose",
    "/es/learn/volume/explanation/#rate",
    "/es/learn/retries/#who-decides",
    "/es/learn/heartbeat/explanation/#production",
  ]);
  // "id" is short, and it decides too: the glossary lists the entries that
  // mark both words, not every one about Workflow.
  await search(page, "/es/search/?q=workflow%20id");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «workflow id»: 1 en Referencia, 5 en Glosario, 8 en Lecciones.",
  );
  expect(await hrefs(group(page, "Glosario"))).toEqual([
    "/es/reference/glossary/#workflow-id",
    "/es/reference/glossary/#workflow-id-conflict-policy",
    "/es/reference/glossary/#workflow-id-reuse-policy",
    "/es/reference/glossary/#run-id",
    "/es/reference/glossary/#workflow-execution",
  ]);
  // In English too: no Overlap Policy for "retry policy".
  await search(page, "/en/search/?q=retry%20policy");
  expect(await hrefs(group(page, "Glossary"))).toEqual([
    "/en/reference/glossary/#retry-policy",
    "/en/reference/glossary/#default-retry-policy",
    "/en/reference/glossary/#retry",
    "/en/reference/glossary/#attempt",
    "/en/reference/glossary/#heartbeat-timeout",
  ]);
});

test("a heading that is the query or holds its words comes first", async ({ page }) => {
  const first = (name: string) => group(page, name).getByRole("link").first();
  // The glossary's Spanish names line marks "reintento": Retry and Retry Policy
  // are among the first five. Every question holds the word, "reintenta" too:
  // the ones with more hits come first, then the order of the page.
  await search(page, "/es/search/?q=reintentos");
  expect(await hrefs(group(page, "Glosario"))).toEqual([
    "/es/reference/glossary/#backoff",
    "/es/reference/glossary/#default-retry-policy",
    "/es/reference/glossary/#retry",
    "/es/reference/glossary/#non-retryable-error",
    "/es/reference/glossary/#retry-policy",
  ]);
  expect(await hrefs(group(page, "Referencia"))).toEqual([
    "/es/reference/timeouts-and-retries/#retry-policy",
    "/es/reference/timeouts-and-retries/#non-retryable",
    "/es/reference/timeouts-and-retries/#limits",
    "/es/reference/timeouts-and-retries/#where-retries-show",
    "/es/reference/timeouts-and-retries/#activity-operations",
  ]);
  await expect(where(group(page, "Lecciones")).nth(2)).toHaveText(
    "Lección 2.4 · Explicación · Sin reintentos, el cobro puede no ocurrir",
  );
  await search(page, "/es/search/?q=schedule%20to%20start");
  await expect(first("Referencia")).toHaveAttribute(
    "href",
    "/es/reference/timeouts-and-retries/#schedule-to-start-timeout",
  );
  // Accents, case and hyphens do not matter.
  await search(page, "/es/search/?q=Schedule-To-Close");
  await expect(first("Referencia")).toHaveAttribute(
    "href",
    "/es/reference/timeouts-and-retries/#schedule-to-close-timeout",
  );
  // A row of the reference is a section under a heading, never the top of a
  // page, even one whose title is the search.
  await search(page, "/es/search/?q=versiones");
  await expect(first("Referencia")).toHaveAttribute("href", "/es/reference/versions/#your-versions");
  await search(page, "/es/search/?q=busqueda");
  await expect(first("Glosario")).toHaveAttribute("href", "/es/reference/glossary/#search-attribute");
  await search(page, "/es/search/?q=latido");
  await expect(page.getByRole("status")).toHaveText("Resultados para «latido»: 1 en Glosario.");
  await search(page, "/en/search/?q=retry");
  await expect(first("Glossary")).toHaveAttribute("href", "/en/reference/glossary/#retry");
  // The English hint's example: "retries" holds "Retry" and "retried" by their
  // first four letters.
  await search(page, "/en/search/?q=retries");
  await expect(page.getByRole("status")).toHaveText("Results for “retries”: 5 in Reference, 5 in Glossary, 8 in Lessons.");
  expect(await hrefs(group(page, "Glossary"))).toEqual([
    "/en/reference/glossary/#default-retry-policy",
    "/en/reference/glossary/#retry",
    "/en/reference/glossary/#retry-policy",
    "/en/reference/glossary/#non-retryable-error",
    "/en/reference/glossary/#backoff",
  ]);
  await search(page, "/en/search/?q=workflow%20id");
  await expect(first("Glossary")).toHaveAttribute("href", "/en/reference/glossary/#workflow-id");
  // A heading holds "id" as a word, as a mark does: in "Run Id", not in
  // "Idempotency".
  await search(page, "/en/search/?q=activity%20id");
  expect(await hrefs(group(page, "Glossary"))).toEqual([
    "/en/reference/glossary/#run-id",
    "/en/reference/glossary/#standalone-activity",
    "/en/reference/glossary/#build-id",
    "/en/reference/glossary/#workflow-id",
    "/en/reference/glossary/#workflow-id-conflict-policy",
  ]);
  // A word left out still counts as a piece of a mark: the section that names
  // Update-With-Start goes before one with "Update" and "Started" apart.
  await search(page, "/en/search/?q=update%20with%20start");
  await expect(page.getByRole("status")).toHaveText(
    "Results for “update with start”: 1 in Reference, 3 in Glossary, 6 in Lessons.",
  );
  await expect(first("Lessons")).toHaveAttribute("href", "/en/learn/signal-query-update/explanation/#anytime");
  await expect(where(group(page, "Lessons")).first()).toHaveText(
    "Lesson 3.2 · Explanation · Messages arrive at any moment",
  );
});

// The Spanish glossary gives most terms the names a Spanish speaker uses: the
// search names the entry by them too.
test("a term of the glossary comes first under its Spanish name", async ({ page }) => {
  const first = () => group(page, "Glosario").getByRole("link").first();
  await search(page, "/es/search/?q=reintento");
  await expect(first()).toHaveAttribute("href", "/es/reference/glossary/#retry");
  await search(page, "/es/search/?q=ejecuci%C3%B3n");
  await expect(first()).toHaveAttribute("href", "/es/reference/glossary/#workflow-execution");
  // The name holds a word that says nothing: the search is the words typed.
  await search(page, "/es/search/?q=pol%C3%ADtica%20de%20reintentos");
  await expect(first()).toHaveAttribute("href", "/es/reference/glossary/#retry-policy");
  // The words the site itself uses for it.
  await search(page, "/es/search/?q=falla%20permanente");
  await expect(first()).toHaveAttribute("href", "/es/reference/glossary/#non-retryable-error");
  await search(page, "/es/search/?q=cerrar%20a%20la%20fuerza");
  await expect(first()).toHaveAttribute("href", "/es/reference/glossary/#terminate");
});

// "loop" and "warning" name no term: the definitions that use them are found.
test("an English word people say finds the definition that uses it", async ({ page }) => {
  await search(page, "/es/search/?q=loop");
  expect(await hrefs(group(page, "Glosario"))).toContain("/es/reference/glossary/#continue-as-new");
  await search(page, "/es/search/?q=warning");
  expect(await hrefs(group(page, "Glosario"))).toContain("/es/reference/glossary/#event-history-limit");
});

// One Enter runs one search: nothing searches again after its answer.
test("one Enter searches once", async ({ page }) => {
  await search(page, "/es/search/?q=heartbeat");
  await page.getByRole("status").evaluate((status) => {
    const texts: string[] = [];
    Object.assign(window, { texts });
    new MutationObserver(() => texts.push(status.textContent!)).observe(status, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
  await page.getByRole("searchbox").fill("saga");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Resultados para «saga»: 1 en Glosario, 2 en Lecciones.");
  // A second search would say again that it searches. The status is empty
  // first, for a moment.
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { texts: string[] }).texts.filter(Boolean))).toEqual([
    "Buscando «saga»…",
    "Resultados para «saga»: 1 en Glosario, 2 en Lecciones.",
  ]);
});

// When no heading holds every word, the search names two things.
test("a search that names two things lists both", async ({ page }) => {
  await search(page, "/en/search/?q=signal%20query");
  expect(await hrefs(group(page, "Glossary"))).toEqual([
    "/en/reference/glossary/#query",
    "/en/reference/glossary/#signal",
    "/en/reference/glossary/#action",
    "/en/reference/glossary/#client",
    "/en/reference/glossary/#payload",
  ]);
  await search(page, "/es/search/?q=diferencia%20entre%20signal%20y%20query");
  expect((await hrefs(group(page, "Glosario"))).slice(0, 2)).toEqual([
    "/es/reference/glossary/#query",
    "/es/reference/glossary/#signal",
  ]);
});

// Two of the terms the glossary took in after the lessons named them.
test("a term the glossary took in comes first under its own name", async ({ page }) => {
  await search(page, "/es/search/?q=fairness");
  await expect(page.getByRole("status")).toHaveText("Resultados para «fairness»: 1 en Glosario, 3 en Lecciones.");
  expect(await hrefs(group(page, "Glosario"))).toEqual(["/es/reference/glossary/#fairness"]);
  await expect(group(page, "Glosario").getByRole("link").first()).toHaveText("Fairness");
  await search(page, "/en/search/?q=codec%20server");
  await expect(page.getByRole("status")).toHaveText("Results for “codec server”: 1 in Glossary, 1 in Lessons.");
  expect(await hrefs(group(page, "Glossary"))).toEqual(["/en/reference/glossary/#codec-server"]);
  await expect(group(page, "Glossary").getByRole("link").first()).toHaveText("Codec Server");
});

test("a word counts where a mark holds it whole, in a part, or as its plural", async ({ page }) => {
  // A version is one mark, in parts that are not the word.
  await search(page, "/es/search/?q=1.28.0");
  await expect(page.getByRole("status")).toHaveText("Resultados para «1.28.0»: 5 en Referencia.");
  await expect(group(page, "Referencia").getByRole("link").first()).toHaveAttribute(
    "href",
    "/es/reference/versions/#tested",
  );
  // The section on stopping retries marks "ApplicationFailure.nonRetryable(".
  await search(page, "/en/search/?q=nonretryable");
  expect(await hrefs(group(page, "Reference"))).toEqual([
    "/en/reference/timeouts-and-retries/#non-retryable",
    "/en/reference/timeouts-and-retries/#retry-policy",
    "/en/reference/timeouts-and-retries/#activity-update-options",
  ]);
  // The English index marks "API" for "apis".
  await search(page, "/en/search/?q=apis");
  await expect(page.getByRole("status")).toHaveText(
    "Results for “apis”: 4 in Reference, 1 in Glossary, 8 in Lessons.",
  );
  // A one-letter piece is no plural: "es" is not on the English site because a
  // mark is "E.".
  await search(page, "/en/search/?q=heartbeat");
  const rows = await hrefs(page.getByRole("main").getByRole("region"));
  await search(page, "/en/search/?q=que%20es%20un%20heartbeat");
  await expect(page.getByRole("status")).toHaveText(
    "Results for “que es un heartbeat”: 5 in Reference, 4 in Glossary, 6 in Lessons. Words not on the site, left out of the search: “que”, “es”, “un”.",
  );
  expect(await hrefs(page.getByRole("main").getByRole("region"))).toEqual(rows);
  // A word of the site that starts the word searched still counts.
  await search(page, "/es/search/?q=heartbeating");
  await expect(page.getByRole("status")).toHaveText("Resultados para «heartbeating»: 1 en Lecciones.");
});

test("a lesson is one row, and one found by its title opens at its start", async ({ page }) => {
  const lessons = group(page, "Lecciones");
  await search(page, "/es/search/?q=rendirse");
  await expect(page.getByRole("status")).toHaveText("Resultados para «rendirse»: 1 en Lecciones.");
  expect(await hrefs(lessons)).toEqual(["/es/learn/retries/"]);
  await expect(lessons.getByRole("link")).toHaveText("Reintentar o rendirse");
  await expect(where(lessons)).toHaveText("Lección 2.3");
  // The four pages start with the title: the row's excerpt is that of the
  // first page, where the link opens.
  await expect(excerpts(lessons)).toHaveText([
    "Reintentar o rendirse. Lección 2.3 Resistir. Al terminar vas a poder configurar reintentos sin insistir con errores que no tienen arreglo.",
  ]);
  // The title holds the word and no heading of a section does: the lesson opens
  // at its start, not at a section that only marks the word.
  await search(page, "/es/search/?q=replay");
  expect((await hrefs(lessons)).slice(0, 2)).toEqual([
    "/es/learn/replay-and-determinism/",
    "/es/learn/replay-in-ci/explanation/#limits",
  ]);
  await expect(where(lessons).first()).toHaveText("Lección 2.1");
  await expect(excerpts(lessons).first()).toHaveText(
    "Replay y determinismo. Lección 2.1 Resistir. Al terminar vas a poder detectar un cambio que rompería una ejecución en curso.",
  );
  await search(page, "/es/search/?q=que%20es%20un%20workflow");
  expect((await hrefs(lessons)).slice(0, 4)).toEqual([
    "/es/learn/continue-as-new/#chain",
    "/es/learn/first-workflow/",
    "/es/learn/child-workflows/",
    "/es/learn/workflows-and-activities/explanation/#isolated",
  ]);
  await expect(where(lessons)).toHaveText([
    "Lección 3.6 · Idea · Un Workflow Id, varias ejecuciones",
    "Lección 1.1",
    "Lección 3.5",
    "Lección 1.2 · Explicación · Por qué el Workflow corre aislado",
    /^Lección/,
    /^Lección/,
    /^Lección/,
    /^Lección/,
  ]);
  // The top of a lesson's first page reads its number and its level as words.
  await expect(excerpts(lessons).nth(1)).toHaveText(
    "Tu primer Workflow. Lección 1.1 Construir. Al terminar vas a poder ejecutar un Workflow en tu máquina.",
  );
});

test("the lesson the search names comes first, then the one that marks more of the words typed", async ({
  page,
}) => {
  // "que hace cada pieza del código" is a heading of lesson 1.1; with "hace"
  // out of the search, three other lessons mark as many words.
  await search(page, "/es/search/?q=que%20hace%20cada%20pieza%20del%20c%C3%B3digo");
  expect(await hrefs(group(page, "Lecciones"))).toEqual([
    "/es/learn/first-workflow/explanation/#lines",
    "/es/learn/durable-execution/#pieces",
    "/es/learn/architecture-review/recap/#check",
    "/es/learn/nexus/explanation/#pieces",
  ]);
  // The lessons that write "Start-To-Close" go before the ones that hold
  // "start" and "close" apart.
  await search(page, "/en/search/?q=start%20to%20close");
  const links = await hrefs(group(page, "Lessons"));
  expect([links[0], links[2]]).toEqual([
    "/en/learn/timeouts/practice/#longer",
    "/en/learn/durable-execution/#problem",
  ]);
});

test("words that say nothing are left out of the search, and never named", async ({ page }) => {
  const main = page.getByRole("main");
  await search(page, "/es/search/?q=heartbeat");
  const rows = await hrefs(main.getByRole("region"));
  // A question in plain words finds what its one word that matters finds, and
  // the glossary's entry named by it comes first.
  await search(page, "/es/search/?q=que%20es%20un%20heartbeat");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «que es un heartbeat»: 5 en Referencia, 4 en Glosario, 6 en Lecciones.",
  );
  expect(await hrefs(main.getByRole("region"))).toEqual(rows);
  await expect(group(page, "Glosario").getByRole("link")).toHaveText([
    "Heartbeat",
    "Heartbeat Timeout",
    "Action",
    "Timeout",
  ]);
  await search(page, "/en/search/?q=heartbeat");
  const english = await hrefs(main.getByRole("region"));
  await search(page, "/en/search/?q=what%20is%20a%20heartbeat");
  await expect(page.getByRole("status")).toHaveText(
    "Results for “what is a heartbeat”: 5 in Reference, 4 in Glossary, 6 in Lessons.",
  );
  expect(await hrefs(main.getByRole("region"))).toEqual(english);
  await expect(group(page, "Glossary").getByRole("link").first()).toHaveText("Heartbeat");
  // The words of a heading of lesson 6.4, with "la" and "y" between them.
  await search(page, "/es/search/?q=la%20propuesta%20y%20la%20revisi%C3%B3n");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «la propuesta y la revisión»: 1 en Lecciones.",
  );
  expect(await hrefs(main.getByRole("region"))).toEqual(["/es/learn/architecture-review/#proposal"]);
  // Nothing left to search: no results, and no word named as left out.
  await search(page, "/es/search/?q=que%20es");
  await expect(page.getByRole("status")).toHaveText("No hay resultados para «que es».");
  await expect(main.getByRole("region")).toHaveCount(0);
});

test("words of plain questions say nothing too", async ({ page }) => {
  const main = page.getByRole("main");
  const status = page.getByRole("status");
  // "uso" and "hace" are left out: the question finds what its term finds.
  await search(page, "/es/search/?q=signal");
  const signal = { status: (await status.textContent())!, rows: await hrefs(main.getByRole("region")) };
  await search(page, "/es/search/?q=como%20uso%20un%20signal");
  await expect(status).toHaveText(signal.status.replace("signal", "como uso un signal"));
  expect(await hrefs(main.getByRole("region"))).toEqual(signal.rows);
  expect([signal.rows[2], signal.rows[7]]).toEqual([
    "/es/reference/glossary/#signal",
    "/es/learn/signal-query-update/",
  ]);
  await search(page, "/es/search/?q=worker");
  const worker = await hrefs(main.getByRole("region"));
  await search(page, "/es/search/?q=que%20hace%20un%20worker");
  expect(await hrefs(main.getByRole("region"))).toEqual(worker);
  // "differences" and "between" too, in English.
  await search(page, "/en/search/?q=differences%20between%20versions");
  await expect(group(page, "Reference").getByRole("link").first()).toHaveAttribute(
    "href",
    "/en/reference/versions/#your-versions",
  );
  await search(page, "/en/search/?q=what%20is%20the%20difference%20between%20signal%20and%20query");
  await expect(status).toHaveText(
    "Results for “what is the difference between signal and query”: 1 in Reference, 5 in Glossary, 5 in Lessons.",
  );
  await expect(group(page, "Lessons").getByRole("link").first()).toHaveAttribute(
    "href",
    "/en/learn/signal-query-update/",
  );
  await expect(where(group(page, "Lessons")).first()).toHaveText("Lesson 3.2");
});

// A question as it is asked in Argentina: "cómo usás" says as little as "como usa".
test("a question asked with vos finds what its term finds", async ({ page }) => {
  const main = page.getByRole("main");
  const status = page.getByRole("status");
  await search(page, "/es/search/?q=como%20usa%20heartbeat");
  await expect(status).toHaveText(heartbeat.replace("heartbeat", "como usa heartbeat"));
  const rows = await hrefs(main.getByRole("region"));
  await search(page, "/es/search/?q=c%C3%B3mo%20us%C3%A1s%20heartbeat");
  await expect(status).toHaveText(heartbeat.replace("heartbeat", "cómo usás heartbeat"));
  expect(await hrefs(main.getByRole("region"))).toEqual(rows);
  // The other words of vos, and "vos" itself.
  await search(page, "/es/search/?q=vos%20c%C3%B3mo%20hac%C3%A9s%20si%20quer%C3%A9s%20usar%20heartbeat");
  expect(await hrefs(main.getByRole("region"))).toEqual(rows);
});

// "Who does what" is the title of lesson 0.3, and every word of it says
// nothing: only a heading that is the whole search is a row.
test("a search of words that say nothing finds the heading that is that search", async ({ page }) => {
  for (const [path, status, link, line] of [
    ["/en/search/?q=who%20does%20what", "Results for “who does what”: 1 in Lessons.", "/en/learn/who-does-what/", "Lesson 0.3"],
    ["/es/search/?q=qui%C3%A9n%20hace%20qu%C3%A9", "Resultados para «quién hace qué»: 1 en Lecciones.", "/es/learn/who-does-what/", "Lección 0.3"],
  ]) {
    await search(page, path);
    await expect(page.getByRole("status")).toHaveText(status);
    expect(await hrefs(page.getByRole("main").getByRole("region"))).toEqual([link]);
    await expect(where(page.getByRole("main"))).toHaveText(line);
  }
});

test("a word on most pages loads the fragments of the first 32 pages of each search", async ({ page }) => {
  const fragments = new Set<string>();
  page.on("request", (request) => {
    if (request.url().includes("/pagefind/fragment/")) fragments.add(request.url());
  });
  // "workflow" is on 122 of the 143 pages. Four searches run, the word alone
  // and one for each group, and each loads at most 32 pages.
  await search(page, "/es/search/?q=workflow");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «workflow»: 5 en Referencia, 5 en Glosario, 8 en Lecciones.",
  );
  expect(fragments.size).toBeLessThan(70);
});

test("a search that finds nothing, and words the site does not have", async ({ page }) => {
  const main = page.getByRole("main");
  const reads = entries(page);
  for (const word of ["kafka", "airflow"]) {
    await search(page, `/es/search/?q=${word}`);
    await expect(page.getByRole("status")).toHaveText(`No hay resultados para «${word}».`);
    await expect(main.getByRole("paragraph").nth(-2)).toHaveText(
      "Probá con menos palabras o con el nombre en inglés: el sitio usa los términos de Temporal.",
    );
    await expect(main.getByRole("paragraph").last()).toHaveText(
      "Ver el glosario Buscar en la documentación de Temporal",
    );
    expect(await hrefs(main.getByRole("paragraph").last())).toEqual([
      "/es/reference/glossary/",
      "https://docs.temporal.io/",
    ]);
    await expect(page.getByRole("searchbox")).toHaveValue(word);
    await expect(main.getByRole("region")).toHaveCount(0);
  }
  // Before it says so, the page checks its index is still the one published.
  expect(reads.page).toBe(4);
  // Signs alone are no words.
  await search(page, "/es/search/?q=.");
  await expect(page.getByRole("status")).toHaveText("No hay resultados para «.».");

  // Pagefind would narrow the search to what starts like the unknown word: the
  // word is left out, and the rows are those of the others.
  await search(page, "/es/search/?q=heartbeat");
  const rows = await hrefs(main.getByRole("region"));
  await search(page, "/es/search/?q=rabbitmq%20heartbeat");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «rabbitmq heartbeat»: 5 en Referencia, 4 en Glosario, 6 en Lecciones. Palabras que no están en el sitio y se dejaron afuera: «rabbitmq».",
  );
  expect(await hrefs(main.getByRole("region"))).toEqual(rows);
  await expect(main.getByText("No hay resultados")).toHaveCount(0);
});

test("words the site does not have are left out, each named once", async ({ page }) => {
  await search(page, "/es/search/?q=heartbeat%20kafka%20airflow");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «heartbeat kafka airflow»: 5 en Referencia, 4 en Glosario, 6 en Lecciones. Palabras que no están en el sitio y se dejaron afuera: «kafka», «airflow».",
  );
  // A word said twice, whatever its case, is one word, the first one typed;
  // and a lone sign is none.
  await search(page, "/es/search/?q=heartbeat%20Kafka%20kafka");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «heartbeat Kafka kafka»: 5 en Referencia, 4 en Glosario, 6 en Lecciones. Palabras que no están en el sitio y se dejaron afuera: «Kafka».",
  );
  await search(page, "/es/search/?q=heartbeat%20%E2%80%94%20timeout");
  await expect(page.getByRole("status")).toHaveText(
    "Resultados para «heartbeat — timeout»: 5 en Referencia, 1 en Glosario, 4 en Lecciones.",
  );
  // Where Pagefind would find nothing at all.
  await search(page, "/en/search/?q=airflow%20heartbeat");
  await expect(page.getByRole("status")).toHaveText(
    "Results for “airflow heartbeat”: 5 in Reference, 4 in Glossary, 6 in Lessons. Words not on the site, left out of the search: “airflow”.",
  );
});

// The site writes "at least once" apart.
test("a compound the site writes apart is searched by its words, when it has all of them", async ({ page }) => {
  await search(page, "/en/search/?q=at-least-once");
  await expect(page.getByRole("status")).toHaveText("Results for “at-least-once”: 1 in Lessons.");
  expect(await hrefs(page.getByRole("main").getByRole("region"))).toEqual(["/en/learn/nexus/explanation/#twice"]);
  // "most" is on the site, "kafka" is not: the word is left out as typed.
  await search(page, "/en/search/?q=at-most-kafka");
  await expect(page.getByRole("status")).toHaveText("No results for “at-most-kafka”.");
  await search(page, "/en/search/?q=heartbeat");
  const rows = await hrefs(page.getByRole("main").getByRole("region"));
  await search(page, "/en/search/?q=heartbeat%20at-most-kafka");
  await expect(page.getByRole("status")).toHaveText(
    "Results for “heartbeat at-most-kafka”: 5 in Reference, 4 in Glossary, 6 in Lessons. Words not on the site, left out of the search: “at-most-kafka”.",
  );
  expect(await hrefs(page.getByRole("main").getByRole("region"))).toEqual(rows);
  // A compound of words that say nothing has no words to search instead.
  await search(page, "/en/search/?q=heartbeat%20at-it");
  await expect(page.getByRole("status")).toHaveText(
    "Results for “heartbeat at-it”: 5 in Reference, 4 in Glossary, 6 in Lessons. Words not on the site, left out of the search: “at-it”.",
  );
});

// Pagefind keeps one object for each page, and each search writes its marks on
// it: two words searched at once would read each other's marks.
test("a word the site has is never left out because of another word", async ({ page }) => {
  // "tctl" is on one row of the versions page, and "temporal" on most pages.
  await search(page, "/en/search/?q=tctl%20temporal");
  await expect(page.getByRole("status")).toHaveText("Results for “tctl temporal”: 1 in Reference.");
  await expect(page.getByRole("main").getByRole("region")).toHaveCount(1);
  expect(await hrefs(group(page, "Reference"))).toEqual(["/en/reference/versions/#then-and-now"]);
  // "parent" and "close" are on the same pages: searched at once, "parent" was named as not on the site.
  await search(page, "/es/search/?q=parent%20close%20policy");
  await expect(page.getByRole("status")).toHaveText("Resultados para «parent close policy»: 1 en Glosario, 2 en Lecciones.");
  expect(await hrefs(page.getByRole("main").getByRole("region"))).toEqual([
    "/es/reference/glossary/#parent-close-policy",
    "/es/learn/continue-as-new/explanation/#argument",
    "/es/learn/child-workflows/explanation/#parent-close",
  ]);
  // So was "ramping", next to "version", in both languages.
  for (const [path, status, name, lang] of [
    ["/es/search/?q=ramping%20version", "Resultados para «ramping version»: 4 en Glosario, 1 en Lecciones.", "Glosario", "es"],
    ["/en/search/?q=ramping%20version", "Results for “ramping version”: 4 in Glossary, 1 in Lessons.", "Glossary", "en"],
  ]) {
    await search(page, path);
    await expect(page.getByRole("status")).toHaveText(status);
    await expect(group(page, name).getByRole("link").first()).toHaveAttribute(
      "href",
      `/${lang}/reference/glossary/#ramping-version`,
    );
  }
});

// Pagefind keeps one object for each page: the words of a search are checked
// one after another, each by its own search.
test("the words of a search are checked one after another", async ({ page }) => {
  const fragments: string[] = [];
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/pagefind/fragment/**", async (route) => {
    fragments.push(route.request().url());
    await held;
    await route.continue();
  });
  // "rendirse" is on the four pages of lesson 2.3; "tctl" on the versions page.
  await page.goto("/es/search/?q=rendirse%20tctl");
  await expect.poll(() => fragments.length).toBe(4);
  await page.waitForTimeout(500);
  expect(fragments).toHaveLength(4);
  release();
  // No page has both.
  await expect(page.getByRole("status")).toHaveText("No hay resultados para «rendirse tctl».");
});

// A second search waits for the first: held back, the first one's pages leave
// the second one waiting, and it starts when they come.
test("a search starts when the one before it has ended", async ({ page }) => {
  const fragments: string[] = [];
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/pagefind/fragment/**", async (route) => {
    fragments.push(route.request().url());
    await held;
    await route.continue();
  });
  // "rendirse" is on the four pages of lesson 2.3; "tctl" on the versions page.
  await page.goto("/es/search/?q=rendirse");
  await expect.poll(() => fragments.length).toBe(4);
  await page.getByRole("searchbox").fill("tctl");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Buscando «tctl»…");
  await page.waitForTimeout(500);
  expect(fragments).toHaveLength(4);
  release();
  await expect(page.getByRole("status")).toHaveText("Resultados para «tctl»: 1 en Referencia.");
});

test("when the index does not load, search says so, and tries again later", async ({ page }) => {
  await page.route("**/pagefind/**", (route) => route.abort());
  const main = await search(page, "/es/search/?q=heartbeat");
  await expect(page.getByRole("status")).toHaveText("La búsqueda no está disponible.");
  await expect(main.getByRole("paragraph").nth(-2)).toHaveText("No se pudo cargar el índice de búsqueda.");
  await expect(main.getByRole("paragraph").last()).toHaveText("Reintentar Ir a la referencia");
  expect(await hrefs(main.getByRole("paragraph").last())).toEqual([
    "/es/search/?q=heartbeat",
    "/es/reference/",
  ]);
  await expect(main.getByRole("region")).toHaveCount(0);
  // Once the network is back, the next search works without a reload.
  await page.unroute("**/pagefind/**");
  await page.getByRole("searchbox").fill("saga");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Resultados para «saga»: 1 en Glosario, 2 en Lecciones.");
});

test("a tab open across a release does not say there are no results", async ({ page }) => {
  await search(page, "/es/search/?q=heartbeat");
  // A release replaces the index: the entry file names another one.
  await page.route("**/pagefind/pagefind-entry.json*", async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    json.languages.es.hash = "es_0000000000";
    await route.fulfill({ response, json });
  });
  await page.getByRole("searchbox").fill("kafka");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("La búsqueda no está disponible.");
  // The next search starts again, with the index published then.
  await page.unroute("**/pagefind/pagefind-entry.json*");
  await page.getByRole("searchbox").fill("airflow");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("No hay resultados para «airflow».");
});

// Pagefind joins the text of a term and its definition, of a table's caption
// and its first row, and of the head of a row and what follows; the index puts
// a space between them.
test("an excerpt keeps apart the words of neighbouring elements", async ({ page }) => {
  await search(page, "/es/search/?q=decisiones%20pausa");
  await expect(excerpts(group(page, "Lecciones"))).toHaveText([
    "… espera. Temporal Service Guarda el Schedule e inicia cada ejecución. Schedule Sus tres decisiones, y si está en pausa. Ejecuciones Una por inicio, con la hora en UTC en su …",
  ]);
  await search(page, "/es/search/?q=initial%20interval");
  await expect(excerpts(group(page, "Referencia"))).toHaveText([
    "… La Retry Policy por defecto de una Activity. Initial Interval initialInterval. 1 s. Backoff Coefficient backoffCoefficient. 2. Maximum Interval maximumInterval. 100 × Initial Interval: 100 s. Maximum Attempts maximumAttempts. Sin …",
  ]);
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
      "La búsqueda necesita JavaScript. Sin JavaScript, encontrás todo desde la referencia y el camino.",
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
  const reads = entries(page);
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
  expect(reads.pagefind).toBe(2);
  await expect(where(group(page, "Lessons")).first()).toHaveText(
    "Lesson 2.5 · Explanation · Each half of the Heartbeat needs something different",
  );
});

// The look: the status takes no room until it has something to say, and
// results fit a phone, an excerpt with a long identifier too. The English page
// is the same component and style sheet.
test("an empty status takes no room, and results fit", async ({ page }) => {
  await page.goto("/es/search/");
  await ready(page);
  const status = page.getByRole("status");
  expect(await status.evaluate((p) => getComputedStyle(p).marginTop)).toBe("0px");
  await page.goto("/es/search/?q=heartbeat");
  await answered(page);
  expect(await status.evaluate((p) => getComputedStyle(p).marginTop)).toBe("24px");
  await fits(page, "/es/search/?q=heartbeat", answered);
  await page.setViewportSize({ width: 320, height: 800 });
  await search(page, "/es/search/?q=activityInfo");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
