import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./test";

const repository = "https://github.com/matiasromero/perdura";

test("the path lists every lesson and tells what is ready", async ({ page }) => {
  await page.goto("/es/");
  const path = page.getByRole("region", { name: "El camino, de cero a producción" });
  await expect(path.getByText("35 lecciones, 1 lista.")).toBeVisible();

  const levels = path.getByRole("region");
  await expect(levels).toHaveCount(7);
  await expect(levels.locator("h3")).toHaveText([
    "Orientarse",
    "Construir",
    "Resistir",
    "Esperar",
    "Cambiar",
    "Operar",
    "Diseñar",
  ]);
  await expect(path.getByText("Nivel 0. 1 de 4 listas")).toBeVisible();
  await expect(path.getByText("Nivel 6. 0 de 4 listas")).toBeVisible();

  const first = levels.first().getByRole("listitem");
  await expect(first).toContainText(["0.1", "0.2", "0.3", "0.4"]);
  await expect(first).toContainText([
    "Próximamente",
    "Disponible",
    "Próximamente",
    "Próximamente",
  ]);
  await expect(path.getByRole("listitem")).toHaveCount(35);
  await expect(path.getByText("Disponible")).toHaveCount(1);
  await expect(path.locator("li[data-ready=true] a")).toHaveAttribute(
    "href",
    "/es/learn/durable-execution/",
  );
  await expect(levels.last().getByRole("listitem").last()).toContainText("6.4");
});

test("every lesson of the path has a page in both languages", async ({ page, request }) => {
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/`);
    const links = await page
      .locator("#path li a")
      .evaluateAll((elements) => elements.map((link) => (link as HTMLAnchorElement).pathname));
    expect(new Set(links).size).toBe(35);
    for (const link of links) {
      const response = await request.get(link);
      expect(response.status(), link).toBe(200);
    }
  }
});

test("from the home page to the first lesson and back to its level", async ({ page }) => {
  await page.goto("/es/");
  await page.getByRole("link", { name: "Leer la primera lección" }).click();
  await expect(page).toHaveURL(/\/es\/learn\/durable-execution\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Durable Execution en una pantalla",
  );
  await expect(page.getByText("Lección 0.2")).toBeVisible();
  await page.getByRole("link", { name: "Orientarse" }).click();
  await expect(page).toHaveURL(/\/es\/#level-orient$/);
  await expect(page.getByRole("heading", { name: "Orientarse" })).toBeInViewport();
});

for (const [lang, texts] of Object.entries({
  es: {
    title: "Durable Execution en una pantalla",
    sections: [
      "El problema",
      "Las piezas",
      "Practica: mata el Worker",
      "Por qué el trabajo sigue",
      "En producción",
      "Practica: comprueba lo que entendiste",
      "Practica: ejecútalo en tu máquina",
      "Para llevar",
      "Fuentes oficiales",
    ],
    outcome: /^Al terminar podrás explicar/,
    tested: /SDK de TypeScript 1\.28\.0 y Temporal Server 1\.32\.3\. Revisado el 16 de diciembre de 2026\. Reportar un error$/,
    report: "Reportar un error",
    next: /^Sigue la lección 0\.3: Quién hace qué\s*Próximamente$/,
    path: "Camino",
  },
  en: {
    title: "Durable Execution on one screen",
    sections: [
      "The problem",
      "The pieces",
      "Practice: kill the Worker",
      "Why the work goes on",
      "In production",
      "Practice: check what you understood",
      "Practice: run it on your machine",
      "Takeaways",
      "Official sources",
    ],
    outcome: /^After this lesson you can explain/,
    tested: /TypeScript SDK 1\.28\.0 and Temporal Server 1\.32\.3\. Reviewed on December 16, 2026\. Report a mistake$/,
    report: "Report a mistake",
    next: /^Next is lesson 0\.3: Who does what\s*Coming soon$/,
    path: "Path",
  },
})) {
  const path = `/${lang}/learn/durable-execution/`;

  test(`${path} is a complete lesson`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(`${texts.title} · Perdura`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S{3}/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${path}$`));
    for (const [hreflang, target] of [
      ["es", "es"],
      ["en", "en"],
      ["x-default", "en"],
    ])
      await expect(page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`)).toHaveAttribute(
        "href",
        new RegExp(`/${target}/learn/durable-execution/$`),
      );

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts.title);
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(texts.sections);
    await expect(page.getByText(texts.outcome)).toBeVisible();
    await expect(page.getByRole("group").getByText("workflows.ts")).toBeVisible();
    await expect(page.getByRole("note")).toHaveCount(2);

    // The code on the page is the file that runs.
    const source = readFileSync("examples/typescript/src/workflows.ts", "utf8");
    const listing = page.getByRole("figure").locator("pre");
    expect(await listing.textContent()).toBe(source);
    await expect(listing.locator("b").first()).toHaveText("import");
    await expect(listing.locator("i")).toHaveText([
      "'@temporalio/workflow'",
      "'./activities.ts'",
      "'10 seconds'",
      "'3 days'",
    ]);

    // What the reader does has its own colour, and nothing else does.
    const sections = await page.getByRole("heading", { level: 2 }).evaluateAll((headings) =>
      headings.map((heading) => [
        /^Practi/.test(String(heading.textContent)),
        getComputedStyle(heading.parentElement as Element).backgroundColor === "rgb(224, 239, 250)",
      ]),
    );
    for (const [practice, coloured] of sections) expect(coloured).toBe(practice);

    const answers = page.locator("main details", { hasNot: page.locator("ol") });
    await expect(answers).toHaveCount(3);
    await expect(answers.first().locator("p")).toBeHidden();
    await answers.first().locator("summary").click();
    await expect(answers.first().locator("p")).toBeVisible();

    await expect(page.getByText(texts.tested)).toBeVisible();
    await expect(
      page.getByRole("link", { name: "docs.temporal.io/workflow-execution" }),
    ).toHaveAttribute("href", "https://docs.temporal.io/workflow-execution");
    await expect(page.getByRole("link", { name: texts.report })).toHaveAttribute(
      "href",
      `${repository}/issues/new?title=0.2%20(${lang})%3A%20`,
    );
    await expect(page.getByRole("link", { name: "examples/typescript" })).toHaveAttribute(
      "href",
      `${repository}/tree/main/examples/typescript`,
    );

    const following = page.getByRole("main").getByRole("navigation", { name: texts.path });
    await expect(following.getByRole("paragraph").first()).toHaveText(texts.next);
    await expect(following.getByRole("link").first()).toHaveAttribute(
      "href",
      `/${lang}/learn/who-does-what/`,
    );
    await expect(following.getByRole("link").last()).toHaveAttribute("href", `/${lang}/#path`);
  });
}

test("the home page gives the idea first, then the practice, then the lesson", async ({ page }) => {
  await page.goto("/es/");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Primero, la idea",
    "Ahora, la práctica: mata el Worker",
    "El camino, de cero a producción",
  ]);

  await page.getByRole("link", { name: "Ir a la práctica" }).click();
  await expect(page).toHaveURL(/\/es\/#practice$/);
  const practice = page.getByRole("region", { name: "Ahora, la práctica" });
  await expect(practice.getByRole("heading")).toBeInViewport();
  await expect(practice.getByRole("group", { name: "Simulador" })).toBeVisible();

  await expect(practice.getByText(/^Cuando termines/)).toHaveText(
    "Cuando termines, sigue con la lección 0.2: Durable Execution en una pantalla",
  );
  await practice.getByRole("link").click();
  await expect(page).toHaveURL(/\/es\/learn\/durable-execution\/$/);
});

test("the pieces sit on the side of the line where they live", async ({ page }) => {
  for (const path of ["/es/", "/es/learn/durable-execution/"])
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const pieces = await page.locator("dt").evaluateAll((terms) =>
        terms.map((term) => {
          const navy = "rgb(4, 41, 92)";
          let parent = term.parentElement;
          while (parent && getComputedStyle(parent).backgroundColor !== navy)
            parent = parent.parentElement;
          return [term.textContent, parent ? "saved" : "can die"];
        }),
      );
      expect(pieces).toEqual([
        ["Worker", "can die"],
        ["Workflow", "can die"],
        ["Activity", "can die"],
        ["Temporal Service", "saved"],
        ["Event History", "saved"],
      ]);
    }

  const left = async (name: string) =>
    (await page.getByText(name, { exact: true }).first().boundingBox())?.x ?? NaN;
  // In a lesson the map takes the whole width.
  expect(await left("Activity")).toBeGreaterThan((await left("Workflow")) + 400);

  // On the home page, the headline and the pieces share the first view.
  await page.goto("/es/");
  expect(await left("Worker")).toBeGreaterThan((await left("Temporal Service")) + 400);
  await expect(page.getByText("Event History", { exact: true })).toBeInViewport();
});

test("an unwritten lesson says so and offers another way to learn", async ({ page }) => {
  await page.goto("/es/learn/saga/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Saga: deshacer en orden");
  await expect(page.getByText("Lección 2.6")).toBeVisible();
  await expect(page.getByText("Esta lección todavía no está escrita.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Dónde aprenderlo hoy, en la documentación oficial",
  ]);
  await expect(page.getByRole("main").getByRole("listitem").getByRole("link")).toHaveAttribute(
    "href",
    "https://docs.temporal.io/design-patterns/saga-pattern",
  );
  await expect(page.getByRole("link", { name: "Reportar un error" })).toHaveCount(0);
  const following = page.getByRole("main").getByRole("navigation", { name: "Camino" });
  await expect(following.getByRole("paragraph").first()).toHaveText(
    "Lista para leer ahora: Durable Execution en una pantalla",
  );
  await expect(following.getByRole("link").first()).toHaveAttribute(
    "href",
    "/es/learn/durable-execution/",
  );
});

for (const path of [
  "/es/learn/durable-execution/",
  "/en/learn/durable-execution/",
  "/es/learn/saga/",
])
  for (const width of [320, 1440])
    test(`${path} is accessible and fits at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      // On a phone, the text uses the whole width.
      const text = await page.getByRole("main").getByRole("paragraph").nth(1).boundingBox();
      if (width === 320) expect(text?.width).toBe(280);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    });
