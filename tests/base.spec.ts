import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { version } from "../package.json";

const repository = "https://github.com/matiasromero/perdura";

const workflow = `export async function repairWorkflow(id: string) {
  const quote = await createQuote(id);
  await sleep('3 days');
  await remindCustomer(id, quote);
}`;

const pages = [
  {
    path: "/es/",
    lang: "es",
    other: "en",
    heading: "El proceso muere. El trabajo sigue.",
    history: [
      ["1", "Empezó la reparación", "WorkflowExecutionStarted", "Iniciado"],
      ["5", "Se pidió el presupuesto", "ActivityTaskScheduled", "Programado"],
      ["7", "El presupuesto quedó listo", "ActivityTaskCompleted", "Completado"],
      ["11", "Empezó la espera de 3 días", "TimerStarted", "Iniciado"],
    ],
  },
  {
    path: "/en/",
    lang: "en",
    other: "es",
    heading: "The process dies. The work goes on.",
    history: [
      ["1", "The repair started", "WorkflowExecutionStarted", "Started"],
      ["5", "A quote was requested", "ActivityTaskScheduled", "Scheduled"],
      ["7", "The quote was ready", "ActivityTaskCompleted", "Completed"],
      ["11", "The 3-day wait started", "TimerStarted", "Started"],
    ],
  },
];

for (const { path, lang, other, heading, history } of pages) {
  test.describe(path, () => {
    test("renders in its language and links its translation", async ({ page, baseURL }) => {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);

      const alternate = (hreflang: string) =>
        page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        process.env.BASE_URL ? `${baseURL}${path}` : `http://localhost:3000${path}`,
      );
      await expect(alternate("es")).toHaveAttribute("href", /\/es\/$/);
      await expect(alternate("en")).toHaveAttribute("href", /\/en\/$/);
      await expect(alternate("x-default")).toHaveCount(1);
      // Until launch, search engines must stay out.
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    });

    test("marks the current language and links to GitHub", async ({ page }) => {
      await page.goto(path);
      const language = (code: string) =>
        page.getByRole("link", { name: new RegExp(`^${code.toUpperCase()}, `) });
      await expect(language(lang)).toHaveText(lang.toUpperCase());
      await expect(language(lang)).toHaveAttribute("aria-current", "true");
      await expect(language(other)).not.toHaveAttribute("aria-current");

      await expect(page.getByRole("main").getByRole("link")).toHaveAttribute("href", repository);
      const release = page.getByRole("contentinfo").getByRole("link");
      await expect(release).toHaveText(new RegExp(` ${version}$`));
      await expect(release).toHaveAttribute("href", `${repository}/releases`);
    });

    test("shows the workflow and its saved history", async ({ page }) => {
      await page.goto(path);
      const code = await page.locator("pre code > span").allTextContents();
      expect(code.join("\n")).toBe(workflow);

      const rows = await page.locator("tbody tr").evaluateAll((elements) =>
        elements.map((row) => {
          const [id, event, state] = row.querySelectorAll("td");
          return [
            id.textContent,
            event.querySelector("span")?.textContent,
            event.querySelector("code")?.textContent,
            state.textContent,
          ];
        }),
      );
      expect(rows).toEqual(history);

      // Long names wrap between words, never inside one.
      await expect(page.locator("tbody code").first()).toHaveJSProperty(
        "innerHTML",
        "Workflow<wbr>Execution<wbr>Started",
      );
    });

    test("gives each state its own icon", async ({ page }) => {
      await page.goto(path);
      const icons = await page.locator("tbody svg").evaluateAll((elements) =>
        elements.map((icon) => [
          icon.querySelector("circle")?.getAttribute("fill"),
          ...[...icon.querySelectorAll("path")].map((shape) => shape.getAttribute("fill")),
        ]),
      );
      const started = ["none", "currentColor"];
      expect(icons).toEqual([started, ["none"], ["currentColor", "none"], started]);
    });

    for (const width of [320, 1440]) {
      test(`is accessible and fits at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);

        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations).toEqual([]);
      });
    }

    test("can be read without JavaScript", async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
      await expect(page.getByRole("row")).toHaveCount(5);
      await context.close();
    });
  });
}

test("switching language updates the page and its lang attribute", async ({ page }) => {
  await page.goto("/es/");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("link", { name: "English" })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

for (const [header, destination] of [
  ["es-AR,es;q=0.9,en;q=0.8", "/es/"],
  ["pt-BR,es;q=0.8,en;q=0.5", "/es/"],
  ["en-US,en;q=0.9,es;q=0.8", "/en/"],
  ["fr-FR,fr;q=0.9", "/en/"],
]) {
  test(`/ redirects to ${destination} for "${header}"`, async ({ request }) => {
    const response = await request.get("/", {
      headers: { "accept-language": header },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(307);
    expect(new URL(response.headers().location, response.url()).pathname).toBe(destination);
  });
}

for (const path of ["/xx/", "/es/no-existe/", "/a/b/c/"]) {
  test(`${path} is a bilingual 404`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Esta página no existe" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}
