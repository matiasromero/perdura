import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { version } from "../package.json";

const pages = [
  { path: "/es/", lang: "es", heading: "El proceso muere. El trabajo sigue." },
  { path: "/en/", lang: "en", heading: "The process dies. The work goes on." },
];

for (const { path, lang, heading } of pages) {
  test.describe(path, () => {
    test("renders in its language and links its translation", async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);

      const alternate = (hreflang: string) =>
        page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`^https?://[^/]+${path}$`),
      );
      await expect(alternate("es")).toHaveAttribute("href", /\/es\/$/);
      await expect(alternate("en")).toHaveAttribute("href", /\/en\/$/);
      await expect(alternate("x-default")).toHaveCount(1);
      await expect(page.getByRole("contentinfo")).toContainText(version);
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
