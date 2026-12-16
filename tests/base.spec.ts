import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./test";
import { version } from "../package.json";

const repository = "https://github.com/matiasromero/perdura";

const pages = [
  {
    path: "/es/",
    lang: "es",
    other: "en",
    heading: "El proceso muere. El trabajo sigue.",
  },
  {
    path: "/en/",
    lang: "en",
    other: "es",
    heading: "The process dies. The work goes on.",
  },
];

for (const { path, lang, other, heading } of pages) {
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

      const [source, release] = await page.getByRole("contentinfo").getByRole("link").all();
      await expect(source).toHaveAttribute("href", repository);
      await expect(release).toHaveText(new RegExp(` ${version}$`));
      await expect(release).toHaveAttribute("href", `${repository}/releases`);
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
      await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(2);

      // The stages are pages, so they work too. So do the questions.
      await page.goto(`${path}learn/half-finished-process/practice/`);
      const question = page.getByRole("group").first();
      await expect(question.locator("p")).toBeHidden();
      await question.getByRole("radio").first().check();
      await expect(question.locator("p")).toBeVisible();

      await page.goto(`${path}learn/durable-execution/practice/`);
      await expect(page.getByRole("row")).toHaveCount(1);
      await expect(page.getByRole("group").getByText(/await sleep/)).toBeVisible();
      await context.close();
    });
  });
}

test("switching language keeps the page, the stage and the simulator step", async ({ page }) => {
  await page.goto("/es/learn/durable-execution/practice/?crash=quote&step=4#simulator");
  await page.getByRole("link", { name: "EN, English" }).click();
  await expect(page).toHaveURL(/\/en\/learn\/durable-execution\/practice\/\?crash=quote&step=4#simulator$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText("Step 4 of 9")).toBeVisible();
  await expect(page.getByRole("link", { name: "EN, English" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(page.getByRole("link", { name: "ES, Español" })).toHaveAttribute(
    "href",
    "/es/learn/durable-execution/practice/",
  );
});

test("the header leads to the content, the home page and the path", async ({ page }) => {
  await page.goto("/es/learn/saga/");
  const skip = page.getByRole("link", { name: "Ir al contenido" });
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(skip).toHaveAttribute("href", "#content");
  await expect(page.locator("main#content")).toHaveCount(1);

  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Perdura" })).toHaveAttribute("href", "/es/");
  await expect(header.getByRole("navigation", { name: "Idioma" }).getByRole("link")).toHaveCount(2);
  const path = header.getByRole("navigation", { name: "Principal" }).getByRole("link");
  await expect(path).not.toHaveAttribute("aria-current");
  await path.click();
  await expect(page).toHaveURL(/\/es\/path\/$/);
  await expect(path).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("El camino, de cero a producción");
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

const unknown = [
  "/xx/",
  "/es/learn/no-existe/",
  "/es/learn/durable-execution/no-existe/",
  // Only written lessons have stages.
  "/es/learn/saga/practice/",
];
for (const path of ["/es/no-existe/", "/a/b/c/", ...unknown]) {
  test(`${path} is a bilingual 404`, async ({ page }) => {
    // Mutation tests skip prerendering, where Next.js learns which pages exist.
    test.skip(process.env.MUTATION === "1" && unknown.includes(path));
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Esta página no existe" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}
