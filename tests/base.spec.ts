import AxeBuilder from "@axe-core/playwright";
import type { Locator } from "@playwright/test";
import { expect, hrefs, test } from "./test";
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

    test.describe(() => {
      test.use({ javaScriptEnabled: false });
      test("can be read without JavaScript", async ({ page }) => {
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
      });
    });
  });
}

const homeWidths = [320, 390, 640, 700, 768, 1024, 1440];

test("the step the home page names keeps its number, on one line", async ({ page }) => {
  for (const [lang, step] of [
    ["es", "paso\u00a03"],
    ["en", "step\u00a03"],
  ])
    for (const width of homeWidths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/`);
      const resumes = page.getByRole("main").getByRole("paragraph").filter({ hasText: /^Proce(so|ss) B/ });
      expect(await resumes.textContent()).toContain(step);
      // The top of its first character and of its number.
      const tops = await resumes.evaluate((element, text) => {
        const node = element.lastChild!;
        const start = node.textContent!.indexOf(text);
        return [start, start + text.length - 1].map((index) => {
          const range = document.createRange();
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          return Math.round(range.getClientRects()[0].top);
        });
      }, step);
      expect(tops[0], `${lang} at ${width}px`).toBe(tops[1]);
    }
});

test("the two processes of the home page start at the same height and rest on the line", async ({
  page,
}) => {
  const edges = (locator: Locator) =>
    locator.evaluateAll((elements) =>
      elements.map((element) => {
        const { top, bottom, left, right } = element.getBoundingClientRect();
        return [top, bottom, left, right].map(Math.round);
      }),
    );
  for (const lang of ["es", "en"])
    for (const width of homeWidths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/`);
      const where = `${lang} at ${width}px`;
      const main = page.getByRole("main");
      const [[topA, bottomA, leftA, rightA], [topB, bottomB, leftB]] = await edges(
        main.getByRole("paragraph").filter({ hasText: /^Proce(so|ss) [AB]/ }),
      );
      const [[line]] = await edges(main.getByRole("list").locator(".."));
      expect([topA, bottomA], where).toEqual([topB, line]);
      expect(bottomB, where).toBe(line);
      // Side by side: beside the headline where there is room, else below it.
      expect(leftB, where).toBeGreaterThan(rightA);
      const [[, bottomIntro, , rightIntro]] = await edges(main.locator("h1").locator(".."));
      if (width > 832) expect(leftA, where).toBeGreaterThan(rightIntro);
      else expect(topA, where).toBeGreaterThanOrEqual(bottomIntro);

      // The saved steps: in one row with one gap where there is room, else one
      // below the other. No empty column is left for a third.
      const [first, second] = await edges(main.getByRole("listitem"));
      if (width > 832) {
        expect(second[0], where).toBe(first[0]);
        expect(second[2] - first[3], where).toBe(48);
      } else {
        expect(second[2], where).toBe(first[2]);
        expect(second[0], where).toBeGreaterThan(first[1]);
      }
    }
});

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

// Only a page loaded in full marks the section its address points at: with a
// section, the switch loads the page; without one, it stays a navigation in
// the page, as the value left on window shows.
test("switching language keeps the section of the address, marked", async ({ page }) => {
  await page.goto("/es/reference/glossary/#heartbeat");
  await page.getByRole("link", { name: "EN, English" }).click();
  await expect(page).toHaveURL(/\/en\/reference\/glossary\/#heartbeat$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("#heartbeat:target")).toBeVisible();
});

test("switching language without a section does not load the page again", async ({ page }) => {
  await page.goto("/es/reference/glossary/");
  await page.evaluate(() => Object.assign(window, { stayed: true }));
  await page.getByRole("link", { name: "EN, English" }).click();
  await expect(page).toHaveURL(/\/en\/reference\/glossary\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect(await page.evaluate(() => "stayed" in window)).toBe(true);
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
  const path = header
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link", { name: "Camino" });
  await expect(path).toHaveAttribute("aria-current", "true");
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
];
for (const path of ["/es/no-existe/", "/a/b/c/", ...unknown]) {
  test(`${path} is a bilingual 404`, async ({ page }) => {
    // Mutation tests skip prerendering, where Next.js learns which pages exist.
    test.skip(process.env.MUTATION === "1" && unknown.includes(path));
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Esta página no existe" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
    // Besides the home page, the ways on: the reference and the search.
    const [es, en] = await page.getByRole("main").getByRole("list").all();
    await expect(es.getByRole("link")).toHaveText([
      "Ir al inicio en español",
      "Ver la referencia",
      "Buscar en el sitio",
    ]);
    expect(await hrefs(es)).toEqual(["/es/", "/es/reference/", "/es/search/"]);
    await expect(en.getByRole("link")).toHaveText([
      "Go to the English home page",
      "See the reference",
      "Search the site",
    ]);
    expect(await hrefs(en)).toEqual(["/en/", "/en/reference/", "/en/search/"]);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}

// Pagefind names the chunks of its index, its fragments, its filters and the
// index's own file by a hash of their content, so a new index has new names
// and a browser may keep each file for a year (next.config.ts). The entry
// file says which index is current, and it, Pagefind's code and its wasm keep
// their names from one release to the next: the browser asks for them again.
test("search lets the browser keep the files named by their content, and not the entry file", async ({
  page,
}) => {
  const caching: [string, string][] = [];
  page.on("response", (response) => {
    const { pathname } = new URL(response.url());
    if (pathname.startsWith("/pagefind/")) caching.push([pathname, response.headers()["cache-control"] ?? ""]);
  });
  await page.goto("/es/search/?q=heartbeat");
  await expect(page.getByRole("status")).toContainText("Resultados");
  const of = (named: RegExp) => caching.filter(([path]) => named.test(path)).map(([, value]) => value);
  for (const named of [/^\/pagefind\/fragment\//, /^\/pagefind\/index\//, /^\/pagefind\/filter\//, /\.pf_meta$/]) {
    expect(of(named).length, `${named}`).toBeGreaterThan(0);
    expect(new Set(of(named)), `${named}`).toEqual(new Set(["public, max-age=31536000, immutable"]));
  }
  for (const named of [/\/pagefind-entry\.json$/, /\/pagefind\.js$/, /\/pagefind-worker\.js$/, /\.pagefind$/]) {
    expect(of(named).length, `${named}`).toBeGreaterThan(0);
    for (const value of of(named)) expect(value, `${named}`).not.toContain("immutable");
  }
});
