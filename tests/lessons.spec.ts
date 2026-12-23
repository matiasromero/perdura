import { readdirSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { glossaryEn } from "../src/content/glossary.en";
import { glossaryEs } from "../src/content/glossary.es";
import { levels } from "../src/content/lessons";
import { pathEn } from "../src/content/path.en";
import { pathEs } from "../src/content/path.es";
import { sampled } from "./sample";
import { expect, fits, hrefs, outOfSearch, painted, test } from "./test";

const repository = "https://github.com/matiasromero/perdura";
// The address the pages give themselves: the deployment's, or the one of a build on this machine.
const site = (baseURL?: string) => (process.env.BASE_URL ? baseURL : "http://localhost:3000");
const stages = ["", "practice/", "explanation/", "recap/"];
// Every lesson of the path, in order, with its number.
const lessons = levels.flatMap((level, levelNumber) =>
  level.lessons.map((lesson, index) => ({ ...lesson, number: `${levelNumber}.${index + 1}` })),
);

test("the home page says what this is and leads to the first lesson", async ({ page }) => {
  await page.goto("/es/");
  await expect(page.getByText(/^Temporal \(temporal\.io\) es una plataforma open source/)).toBeVisible();
  await expect(page.getByText(/^Acá lo aprendés practicando, de cero a producción: elegís qué romper/)).toBeVisible();
  await page.getByRole("link", { name: "Empezar: El flujo que queda a la mitad" }).first().click();
  await expect(page).toHaveURL(/\/es\/learn\/half-finished-process\/$/);
});

test("the path lists every lesson with its summary", async ({ page }) => {
  await page.goto("/es/path/");
  await expect(page).toHaveTitle("El camino, de cero a producción · Perdura");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/es\/path\/$/);
  const path = page.getByRole("main");
  await expect(path.getByText("35 lecciones en 7 niveles.", { exact: true })).toBeVisible();

  // The levels, and what they lead to.
  const levels = path.getByRole("region");
  await expect(levels).toHaveCount(8);
  await expect(levels.first()).toHaveAccessibleName("Orientarse");
  await expect(levels.getByRole("heading", { level: 2 })).toHaveText([
    "Orientarse",
    "Construir",
    "Resistir",
    "Esperar",
    "Cambiar",
    "Operar",
    "Diseñar",
    "Al final, tu diploma",
  ]);
  // Not "Nivel 1. 4", which reads as lesson 1.4.
  await expect(levels.getByRole("paragraph").filter({ hasText: /^Nivel/ })).toHaveText([
    "Nivel 0 · 0 de 4 lecciones completadas",
    "Nivel 1 · 0 de 4 lecciones completadas",
    "Nivel 2 · 0 de 6 lecciones completadas",
    "Nivel 3 · 0 de 6 lecciones completadas",
    "Nivel 4 · 0 de 5 lecciones completadas",
    "Nivel 5 · 0 de 6 lecciones completadas",
    "Nivel 6 · 0 de 4 lecciones completadas",
  ]);

  // Every lesson can be read, none is locked: its number, its title, its idea
  // and whether it is completed.
  await expect(path.getByRole("listitem")).toHaveText(
    lessons.map(
      ({ slug, number }, index) =>
        `${number}${pathEs.lessons[slug].title}${pathEs.lessons[slug].summary}Sin completar${index ? "" : " · es la que sigue"}`,
    ),
  );
  await expect(levels.nth(6).getByRole("listitem").last()).toContainText("6.4");
  // Without a column of states, the summary reaches the end of the list.
  const item = path.getByRole("listitem").first();
  const summary = (await item.getByRole("paragraph").first().boundingBox())!;
  const list = (await item.locator("..").boundingBox())!;
  expect(Math.round(summary.x + summary.width)).toBe(Math.round(list.x + list.width));

  // The same line in English.
  await page.goto("/en/path/");
  await expect(levels.getByRole("paragraph").filter({ hasText: /^Level/ })).toHaveText([
    "Level 0 · 0 of 4 lessons completed",
    "Level 1 · 0 of 4 lessons completed",
    "Level 2 · 0 of 6 lessons completed",
    "Level 3 · 0 of 6 lessons completed",
    "Level 4 · 0 of 5 lessons completed",
    "Level 5 · 0 of 6 lessons completed",
    "Level 6 · 0 of 4 lessons completed",
  ]);
});

test("every lesson of the path has a page in both languages", async ({ page, request }) => {
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/path/`);
    const links = await page
      .locator("main li a")
      .evaluateAll((elements) => elements.map((link) => (link as HTMLAnchorElement).pathname));
    expect(links).toEqual(lessons.map(({ slug }) => `/${lang}/learn/${slug}/`));
    for (const link of links) {
      const response = await request.get(link);
      expect(response.status(), link).toBe(200);
    }
  }
});

test("the stages lead through a lesson, to the next one and back", async ({ page }) => {
  const main = page.getByRole("main");
  const index = main.getByRole("navigation", { name: "Etapas de la lección" });
  const following = main.getByRole("navigation", { name: "Continuar" });
  const lesson = "/es/learn/half-finished-process/";
  const at = async (url: string, stage: string) => {
    await expect(page).toHaveURL(new RegExp(`${url}$`));
    await expect(index.locator("[aria-current=page]")).toHaveText(stage);
  };

  await page.goto(lesson);
  await at(lesson, "Idea");
  await expect(index.getByRole("link")).toHaveText(["Idea", "Práctica", "Explicación", "Repaso"]);
  await expect(page.getByText("Lección 0.1")).toBeVisible();
  await expect(following.getByRole("link")).toHaveText(["Pasar a la práctica"]);

  await following.getByRole("link", { name: "Pasar a la práctica" }).click();
  await at(`${lesson}practice/`, "Práctica");
  await expect(page.getByText("Lección 0.1")).toHaveCount(0);
  await expect(following.getByRole("link")).toHaveText(["Leer la explicación", "Volver a la idea"]);

  await following.getByRole("link", { name: "Leer la explicación" }).click();
  await at(`${lesson}explanation/`, "Explicación");
  await expect(following.getByRole("link")).toHaveText(["Ir al repaso", "Volver a la práctica"]);

  await following.getByRole("link", { name: "Ir al repaso" }).click();
  await at(`${lesson}recap/`, "Repaso");
  await expect(following.getByRole("link")).toHaveText([
    "Siguiente lección: 0.2, Durable Execution en una pantalla",
    "Volver a la explicación",
    "Ver el camino completo",
  ]);
  await expect(following.getByRole("link", { name: "Ver el camino completo" })).toHaveAttribute("href", "/es/path/");
  await following.getByRole("link", { name: "Volver a la explicación" }).click();
  await at(`${lesson}explanation/`, "Explicación");
  await index.getByRole("link", { name: "Repaso" }).click();

  await following.getByRole("link", { name: "Siguiente lección" }).click();
  await at("/es/learn/durable-execution/", "Idea");

  // A lesson leads to its level in the path. Its number and its level are two
  // words, for search and for a copy too.
  await page.goto("/es/learn/saga/");
  await expect(main.locator("h1 + p")).toHaveText("Lección 2.6 Resistir");
  await page.getByRole("link", { name: "Resistir" }).click();
  await expect(page).toHaveURL(/\/es\/path\/#level-endure$/);
  await expect(page.getByRole("heading", { name: "Resistir" })).toBeInViewport();
});

test("with forced colours only the stage that is open has a line of its own", async ({ page }) => {
  for (const colorScheme of ["dark", "light"] as const) {
    await page.emulateMedia({ forcedColors: "active", colorScheme });
    await page.goto("/es/learn/heartbeat/practice/");
    const list = page.getByRole("navigation", { name: "Etapas de la lección" }).getByRole("list");
    // In the middle of each stage: above the line of the list, and on it.
    const { y, height } = (await list.boundingBox())!;
    const bottom = Math.round(y + height) - Math.floor(y);
    const middles = await list.evaluate((list) =>
      [...list.querySelectorAll("a")].map((stage) => {
        const { left, width } = stage.getBoundingClientRect();
        return left + width / 2 - list.getBoundingClientRect().left;
      }),
    );
    const colors = await painted(
      list,
      [bottom - 2, bottom - 1].flatMap((y) => middles.map((x) => ({ x, y }))),
    );
    const blank = colors[0];
    expect(colors.map((color) => color !== blank), colorScheme).toEqual([
      ...[false, true, false, false],
      ...[true, true, true, true],
    ]);
  }
});

test("a lesson page names its stage for search, and leads to the versions and the labels", async ({ page }) => {
  const main = page.getByRole("main");
  await page.goto("/es/learn/heartbeat/practice/");
  await expect(main).toHaveAttribute("data-pagefind-meta", "lesson:Lección 2.5 · Práctica");
  // Search leaves out the stages, the ways on, and the legend and the axis of
  // each of the three timelines, which repeat on every page.
  const flags = await outOfSearch(page);
  expect(flags.length).toBeGreaterThan(2);
  expect(flags).not.toContain(false);

  await page.goto("/es/learn/retries/recap/");
  await expect(
    main.getByRole("link", { name: "Probado con el SDK de TypeScript 1.28.0 y Temporal Server 1.32.3." }),
  ).toHaveAttribute("href", "/es/reference/versions/#tested");

  await page.goto("/es/learn/retries/explanation/");
  const benign = main.getByRole("listitem").filter({ hasText: /^Marcá como BENIGN/ });
  await expect(benign).toHaveText(
    "Marcá como BENIGN las fallas esperadas (Experimental), con category en ApplicationFailure.create. Se siguen reintentando, pero el Worker las escribe en el log en DEBUG, no las suma a las métricas de fallas y no marca el estado de OpenTelemetry como ERROR.",
  );
  await expect(benign.getByRole("link", { name: "Experimental" })).toHaveAttribute(
    "href",
    "/es/reference/versions/#experimental",
  );

  // A deprecated command, after the table of what it shows.
  for (const [lang, text] of [
    ["es", "Con el CLI 1.11.0, describe-version sigue funcionando, pero ya no se recomienda e imprime un warning. Su reemplazo está en Versiones."],
    ["en", "With CLI 1.11.0, describe-version still works, but it is deprecated and prints a warning. Its replacement is on Versions."],
  ]) {
    await page.goto(`/${lang}/learn/worker-versioning/explanation/`);
    const note = main.getByRole("note").filter({ hasText: /^(Con el|With) CLI/ });
    await expect(note).toHaveText(text);
    await expect(note.locator("code")).toHaveText("describe-version");
    await expect(note.getByRole("link")).toHaveAttribute("href", `/${lang}/reference/versions/#what-changed`);
    expect(await note.evaluate((note) => note.previousElementSibling!.tagName)).toBe("TABLE");
  }
});

test("a lesson downloads a simulator only if it shows one, and weighs no more than planned", async ({
  page,
  request,
}) => {
  // The scripts a page asks for itself, and not those its links bring along.
  const scripts = async (path: string) =>
    new Set((await (await request.get(path)).text()).match(/(?<= (?:src|href)=")[^"]+\.js(?=")/g));
  const plain = "/es/learn/patching/practice/";
  const simulators = [
    "/es/learn/durable-execution/practice/",
    "/es/learn/replay-and-determinism/practice/",
    "/es/learn/idempotency/practice/",
    "/es/learn/saga/practice/",
    "/es/learn/replay-in-ci/practice/",
  ];
  // Each has a script that neither a lesson without one nor the others have.
  const [shared, ...own] = await Promise.all([plain, ...simulators].map(scripts));
  for (const [index, path] of simulators.entries()) {
    const others = own.toSpliced(index, 1).reduce((all, one) => all.union(one), shared);
    expect(own[index].difference(others).size, path).toBeGreaterThan(0);
  }

  // Compressed, with what the links bring: 170 kB, or 210 with a simulator. The
  // code of a mutation run is heavier.
  if (process.env.MUTATION === "1") return;
  for (const [path, most] of [
    [plain, 170_000],
    ...simulators.map((path) => [path, 210_000] as const),
  ] as const) {
    await page.goto(path, { waitUntil: "networkidle" });
    const weight = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter(({ name }) => name.endsWith(".js"))
        .reduce((sum, file) => sum + (file as PerformanceResourceTiming).encodedBodySize, 0),
    );
    expect(weight, path).toBeGreaterThan(50_000);
    expect(weight, path).toBeLessThan(most);
  }
});

test("the way on is a button in even lines, solid unless a simulator leads, and the ways back stay together", async ({
  page,
}) => {
  const following = page.getByRole("main").getByRole("navigation", { name: /^(Continuar|Continue)$/ });
  const forward = following.getByRole("link").first();
  // Each left one word alone on its second line.
  await page.setViewportSize({ width: 390, height: 900 });
  for (const slug of ["durable-execution", "saga", "patching", "recover-from-a-bad-deploy"]) {
    await page.goto(`/es/learn/${slug}/recap/`);
    const [first, second, ...rest] = (await linesOf(forward)).map((line) => line.trim().length);
    expect(rest, slug).toEqual([]);
    expect(Math.min(first, second) / Math.max(first, second), slug).toBeGreaterThan(0.6);
  }

  // In the practice the main button is the simulator's, where there is one.
  const background = async (path: string) => {
    await page.goto(path);
    return forward.evaluate((link) => getComputedStyle(link).backgroundColor);
  };
  const solid = await background("/es/learn/first-workflow/");
  expect(solid).not.toBe("rgba(0, 0, 0, 0)");
  expect(await background("/es/learn/first-workflow/practice/")).toBe(solid);
  expect(await background("/en/learn/nexus/practice/")).toBe(solid);
  expect(await background("/es/learn/durable-execution/practice/")).toBe("rgba(0, 0, 0, 0)");
  expect(await background("/en/learn/idempotency/practice/")).toBe("rgba(0, 0, 0, 0)");

  // Both beside the button or both under it, side by side where they fit.
  for (const lang of ["es", "en"])
    for (const slug of ["saga", "find-and-follow", "nexus"]) {
      await page.goto(`/${lang}/learn/${slug}/recap/`);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const [button, back, path] = await Promise.all(
          (await following.getByRole("link").all()).map(async (link) => (await link.boundingBox())!),
        );
        const where = `${slug} in ${lang} at ${width}px`;
        const below = (box: typeof back) => box.y >= button.y + button.height;
        expect(below(path), where).toBe(below(back));
        // The smallest phone has no room beside the button. There the second
        // link may go under the first, lined up with it.
        if (width === 320) {
          expect(below(back), where).toBe(true);
          if (path.y !== back.y) expect(path.x, where).toBe(back.x);
        } else expect(path.y, where).toBe(back.y);
        // And apart: at least a rem between them across, and most of one down.
        if (path.y === back.y)
          expect(path.x - (back.x + back.width), where).toBeGreaterThanOrEqual(16);
        else expect(path.y - (back.y + back.height), where).toBeGreaterThanOrEqual(12);
      }
    }
});

// What each recap says around the lesson, in both languages.
const recap = {
  es: {
    texts: pathEs,
    tested: "Probado con el SDK de TypeScript 1.28.0 y Temporal Server 1.32.3. ",
    reviewed: "Revisado el",
    report: "¿Viste un error?",
    account: "El enlace abre un issue en GitHub; necesitás una cuenta.",
    following: "Continuar",
    next: "Siguiente lección",
    last: "Esta es la última lección del camino.",
    back: ["Volver a la explicación", "Ver el camino completo"],
  },
  en: {
    texts: pathEn,
    tested: "Tested with the TypeScript SDK 1.28.0 and Temporal Server 1.32.3. ",
    reviewed: "Reviewed on",
    report: "Found a mistake?",
    account: "The link opens an issue on GitHub; you need an account.",
    following: "Continue",
    next: "Next lesson",
    last: "This is the last lesson of the path.",
    back: ["Back to the explanation", "See the full path"],
  },
};

for (const [index, { slug, number, reviewed, tested }] of lessons.entries()) {
  if (!sampled(slug)) continue;
  const next = lessons[index + 1];
  test(`the recap of ${number} says when it was checked and leads to ${next ? next.number : "the end"}`, async ({
    page,
  }) => {
    for (const [lang, t] of Object.entries(recap)) {
      await page.goto(`/${lang}/learn/${slug}/recap/`);
      const date = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" });
      await expect(
        page.getByRole("paragraph").filter({ has: page.getByRole("link", { name: t.report }) }),
      ).toHaveText(
        `${tested ? t.tested : ""}${t.reviewed} ${date.format(new Date(reviewed))}. ${t.report} ${t.account}`,
      );

      const following = page.getByRole("main").getByRole("navigation", { name: t.following });
      if (next) {
        const label = `${t.next}: ${next.number}, ${t.texts.lessons[next.slug].title}`;
        await expect(following.getByRole("link")).toHaveText([label, ...t.back]);
        await expect(following.getByRole("link", { name: label })).toHaveAttribute(
          "href",
          `/${lang}/learn/${next.slug}/`,
        );
        await expect(following.getByRole("paragraph")).toHaveCount(0);
      } else {
        // The end of the path: nothing comes next, and the way back stays.
        await expect(following.getByRole("paragraph")).toHaveText(t.last);
        await expect(following.getByRole("link")).toHaveText(t.back);
      }
      await expect(following.getByRole("link", { name: t.back[1] })).toHaveAttribute(
        "href",
        `/${lang}/path/`,
      );
    }
  });
}

test("the line on a recap's review moves its date and its link to the next line whole", async ({
  page,
}) => {
  // The lines a piece of a paragraph's text takes, by the tops of its boxes.
  const lines = (line: Locator, text: string) =>
    line.evaluate((element, text) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const start = node.textContent!.indexOf(text);
        if (start < 0) continue;
        const range = document.createRange();
        range.setStart(node, start);
        range.setEnd(node, start + text.length);
        return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
      }
      return 0;
    }, text);
  for (const { slug, reviewed, tested } of [lessons[0], lessons[1]])
    for (const [lang, t] of Object.entries(recap))
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${lang}/learn/${slug}/recap/`);
        const line = page.getByRole("paragraph").filter({ has: page.getByRole("link", { name: t.report }) });
        const date = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(
          new Date(reviewed),
        );
        // What a reader and a screen reader get, character for character.
        expect(await line.evaluate((element) => element.textContent)).toBe(
          `${tested ? t.tested : ""}${t.reviewed} ${date}. ${t.report} ${t.account}`,
        );
        const where = `${slug} in ${lang} at ${width}px`;
        expect(await lines(line, date), where).toBe(1);
        expect(await lines(line, t.report), where).toBe(1);
      }
});

test("the link to report a mistake is at least 24 px high", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const [path, name] of [
    ["/es/learn/timeouts/", recap.es.report],
    ["/en/learn/timeouts/recap/", recap.en.report],
    ["/es/reference/glossary/", recap.es.report],
  ]) {
    await page.goto(path);
    const link = page.getByRole("link", { name });
    expect((await link.boundingBox())!.height, path).toBeGreaterThanOrEqual(24);
  }
});

test("a history and a timeline keep the dark blue of what is saved on paper", async ({ page }) => {
  // A browser prints no backgrounds unless a page asks for them: without them
  // the light text is left on white, and the bars of a timeline are gone.
  for (const path of ["/es/learn/read-an-event-history/", "/es/learn/timeouts/"]) {
    await page.goto(path);
    const drawing = page.locator("main figure:visible:not(:has(pre))").first();
    await expect(drawing).toHaveCSS("print-color-adjust", "exact");
  }
  // The line of a moment goes on far above and below its timeline, which cuts
  // it on a screen. Paper has none: it would cross the text of the next page.
  const moment = page
    .getByRole("figure")
    .locator("p", { hasText: "muere el Worker A" })
    .locator("[aria-hidden]")
    .first();
  await expect(moment).not.toHaveCSS("display", "none", { pseudo: "after" });
  await page.emulateMedia({ media: "print" });
  await expect(moment).toHaveCSS("display", "none", { pseudo: "after" });
});

// Chrome cuts columns as it cuts the pages it prints, and what falls in a
// column can be measured. A window as wide as Letter between its margins.
const sheets = (height: number) =>
  `height: ${height}px; columns: 100vw; column-gap: 0; column-fill: auto`;
const onPaper = async (page: Page, path: string, width = 741) => {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ media: "print" });
  await page.goto(path);
};

// The words drawn over others, on sheets of any height from short to tall.
const overprinted = (page: Page) =>
  page.evaluate(
    (styles) => {
      const clipped = (element: Element | null): boolean =>
        !!element &&
        (getComputedStyle(element).clipPath !== "none" || clipped(element.parentElement));
      const texts: Node[] = [];
      const walker = document.createTreeWalker(
        document.querySelector("main")!,
        NodeFilter.SHOW_TEXT,
      );
      while (walker.nextNode()) {
        const parent = walker.currentNode.parentElement!;
        if (parent.checkVisibility({ visibilityProperty: true }) && !clipped(parent))
          texts.push(walker.currentNode);
      }
      const over = (a: DOMRect, b: DOMRect) =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > a.height / 3;
      const range = document.createRange();
      return styles.flatMap((style) => {
        document.body.style.cssText = style;
        const lines = texts.flatMap((text) => {
          range.selectNodeContents(text);
          return [...range.getClientRects()].map((box) => ({ text, box }));
        });
        return lines.flatMap((a, index) =>
          lines
            .slice(index + 1)
            .filter((b) => a.text !== b.text && over(a.box, b.box))
            .map((b) => `${style}: ${a.text.textContent} / ${b.text.textContent}`),
        );
      });
    },
    Array.from({ length: 21 }, (_, step) => sheets(700 + 20 * step)),
  );

test("on paper nothing is printed over what follows it, wherever a page ends", async ({ page }) => {
  // A long history, a timeline and the steps of a process, on Letter and on A3 on its side.
  for (const path of ["patching/practice/", "production-workers/", "half-finished-process/"])
    for (const width of [741, 1513]) {
      await onPaper(page, `/es/learn/${path}`, width);
      expect(await overprinted(page), `${path} at ${width}px`).toEqual([]);
    }
});

test("on paper the text takes the sheet, and what goes with it is as wide, whatever the window is", async ({
  page,
}) => {
  // For Safari, vw and the width of a media query are those of the window.
  for (const width of [1000, 1440])
    for (const path of [
      "learn/workflow-id/",
      "learn/patching/practice/",
      "learn/first-workflow/recap/",
      "reference/glossary/",
    ]) {
      await onPaper(page, `/es/${path}`, width);
      const places = await page.evaluate(() => {
        document.documentElement.style.width = "741px";
        return [
          ...document.querySelectorAll("main > :is(p, nav), main :is(figure, details, div:has(> pre))"),
        ]
          .filter((part) => part.checkVisibility())
          .map((part) => part.getBoundingClientRect())
          .map(({ left, right }) => `${Math.round(left)} to ${Math.round(right)}`);
      });
      const gutter = Math.round(Math.min(0.04 * width, 48));
      expect([...new Set(places)], `${path} from ${width}px`).toEqual([
        `${gutter} to ${741 - gutter}`,
      ]);
    }
});

test("on paper the drawing of the pieces is dark blue, and whole or cut at its line if it is taller than a page", async ({
  page,
}) => {
  await onPaper(page, "/es/learn/architecture-review/recap/");
  const drawing = page.locator("main > div[data-wide]");
  await expect(drawing).toHaveCSS("print-color-adjust", "exact");
  const { y, height } = (await drawing.boundingBox())!;
  for (const [sheet, parts] of [
    // It would end on the next one: all of it goes there.
    [y + height - 1, 1],
    [height - 1, 2],
  ]) {
    // What is cut is drawn in as many boxes as sheets it is on.
    const boxes = await drawing.evaluate((drawing, style) => {
      document.body.style.cssText = style;
      return [drawing, ...drawing.children].map((part) => part.getClientRects().length);
    }, sheets(sheet));
    expect(boxes).toEqual([parts, 1, 1]);
  }
});

const durable = {
  es: {
    title: "Durable Execution en una pantalla",
    stages: ["", " · Práctica", " · Explicación", " · Repaso"],
    sections: [
      ["El mismo taller, en una función", "Las piezas"],
      ["Matá el Worker"],
      ["Por qué el trabajo sigue", "En producción"],
      [
        "Comprobá lo que entendiste",
        "Detené el Worker en tu máquina",
        "Lo que te llevás",
        "En la referencia",
        "Fuentes oficiales",
      ],
    ],
    outcome: /^Al terminar vas a poder explicar/,
    tested:
      /^Probado con el SDK de TypeScript 1\.28\.0 y Temporal Server 1\.32\.3\. Revisado el 23 de diciembre de 2026\. ¿Viste un error\? El enlace abre un issue en GitHub; necesitás una cuenta\.$/,
    report: "¿Viste un error?",
    stage: "Repaso",
  },
  en: {
    title: "Durable Execution on one screen",
    stages: ["", " · Practice", " · Explanation", " · Recap"],
    sections: [
      ["The same workshop, in one function", "The pieces"],
      ["Kill the Worker"],
      ["Why the work goes on", "In production"],
      [
        "Check what you understood",
        "Stop the Worker on your machine",
        "Takeaways",
        "In the reference",
        "Official sources",
      ],
    ],
    outcome: /^After this lesson you can explain/,
    tested:
      /^Tested with the TypeScript SDK 1\.28\.0 and Temporal Server 1\.32\.3\. Reviewed on December 23, 2026\. Found a mistake\? The link opens an issue on GitHub; you need an account\.$/,
    report: "Found a mistake?",
    stage: "Recap",
  },
};

// The crashes that its explanation compares, in the order of its table.
const crashes = ["wait", "quote", "reminder"].map(
  (name): { id: number; type: string; activity?: string; attempt?: number }[] =>
    JSON.parse(readFileSync(`src/simulator/histories/${name}.json`, "utf8")),
);

for (const [lang, texts] of Object.entries(durable)) {
  const path = `/${lang}/learn/durable-execution/`;

  test(`${path} gives each stage its own page`, async ({ page }) => {
    for (const [index, stage] of stages.entries()) {
      await page.goto(path + stage);
      await expect(page).toHaveTitle(`${texts.title}${texts.stages[index]} · Perdura`);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S{3}/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`${path}${stage}$`),
      );
      for (const [hreflang, target] of [
        ["es", "es"],
        ["en", "en"],
        ["x-default", "en"],
      ])
        await expect(page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`)).toHaveAttribute(
          "href",
          new RegExp(`/${target}/learn/durable-execution/${stage}$`),
        );

      await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts.title);
      await expect(page.getByRole("heading", { level: 2 })).toHaveText(texts.sections[index]);
      await expect(page.getByText(texts.outcome)).toHaveCount(index === 0 ? 1 : 0);
      // Only the practice has the colour that means "your turn".
      await expect(page.getByRole("main")).toHaveCSS(
        "background-color",
        stage === "practice/" ? "rgb(224, 239, 250)" : "rgba(0, 0, 0, 0)",
      );

      if (stage !== "explanation/") continue;
      // The numbers it gives of the three crashes are those of the recordings:
      // the same Events in each, and in two of them a second attempt.
      const [events, ...others] = crashes.map((history) =>
        history.map(({ id, type, activity }) => ({ id, type, activity })),
      );
      for (const other of others) expect(other).toEqual(events);
      const idOf = (type: string, activity?: string) =>
        events.find((event) => event.type === type && event.activity === activity)!.id;
      const cited = async (part: Locator) =>
        (await part.innerText()).match(/(?<=Event\s)\d+|\d+(?=\sEvents)/g)!.map(Number);
      const table = page.getByRole("table");
      expect(await cited(table)).toEqual([
        idOf("ActivityTaskCompleted", "createQuote"),
        idOf("TimerFired"),
        idOf("ActivityTaskScheduled", "createQuote"),
      ]);
      const again = crashes.map((history) => history.filter(({ attempt = 1 }) => attempt > 1));
      // Nothing else was tried twice: only the Activity that was cut off.
      expect(again.map((retried) => retried.length)).toEqual([0, 1, 1]);
      await expect(table.locator("strong")).toHaveText(
        again.map(([event]) =>
          event ? new RegExp(`^${event.activity}: ${event.attempt} `) : /^\w+\.$/,
        ),
      );
      expect(await cited(page.getByText(/\d+ Events/))).toEqual([events.length]);
    }
  });

  test(`${path} shows the code that runs and cites its sources`, async ({ page, baseURL }) => {
    await page.goto(path);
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
    await expect(page.getByRole("note")).toHaveCount(1);

    await page.goto(`${path}recap/`);
    await expect(page.getByText(texts.tested)).toBeVisible();
    await expect(
      page.getByRole("link", { name: "docs.temporal.io/workflow-execution" }),
    ).toHaveAttribute("href", "https://docs.temporal.io/workflow-execution");
    await expect(page.getByRole("link", { name: texts.report })).toHaveAttribute(
      "href",
      `${repository}/issues/new?title=${encodeURIComponent(`0.2 ${texts.title}, ${texts.stage}: `)}&body=${encodeURIComponent(`${site(baseURL)}${path}recap/\n\n`)}`,
    );
    await expect(page.getByRole("link", { name: "examples/typescript" })).toHaveAttribute(
      "href",
      `${repository}/tree/main/examples/typescript`,
    );
  });
}

test("the first lesson draws the split flow and does not claim tested code", async ({ page }) => {
  await page.goto("/es/learn/half-finished-process/");
  const steps = page.getByRole("main").getByRole("listitem").filter({ has: page.locator("code") });
  await expect(steps).toHaveText([
    "Job en una colaCrea el presupuesto.status = 'quoted'",
    "Cron, cada horaBusca los presupuestos que ya cumplieron tres días.lee status y quotedAt",
    "Otro job en la colaAvisa al cliente.status = 'reminded'",
  ]);
  await page.goto("/es/learn/half-finished-process/practice/");
  // Long lines go on below instead of scrolling, so the block is no Tab stop.
  await expect(page.locator("pre")).not.toHaveAttribute("tabindex");
  await page.goto("/es/learn/half-finished-process/recap/");
  await expect(page.getByText(/^Revisado el 23 de diciembre de 2026\./)).toBeVisible();
});

test("the programs sit above the line, and both call the service", async ({ page }) => {
  for (const [lang, calls] of [
    ["es", ["“Empezá la reparación 17.”", "“¿Hay trabajo en la cola repairs?”"]],
    ["en", ["“Start repair 17.”", "“Is there any work in the repairs queue?”"]],
  ] as const)
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/learn/who-does-what/`);
      await expect(page.locator("dt")).toHaveText([
        "Client",
        "Worker",
        "Temporal Service",
        "Event History",
        "Task Queue",
      ]);
      await expect(page.locator("dd p")).toHaveText([...calls]);
      // Drawn arrows, pointing at the line. They say nothing to a screen reader.
      await expect(page.locator("dd p svg[aria-hidden=true]")).toHaveCount(2);
      // A call is one sentence: nothing separates its code from the mark after it.
      const gap = await page.locator("dd p code").evaluate((code) => {
        const rest = document.createRange();
        rest.selectNodeContents(code.nextSibling!);
        return rest.getClientRects()[0].left - code.getBoundingClientRect().right;
      });
      expect(Math.abs(gap)).toBeLessThan(2);

      const line = (await page.getByText("Temporal Service", { exact: true }).boundingBox())!;
      const [client, worker] = await Promise.all(
        calls.map(async (call) => (await page.getByText(call).boundingBox())!),
      );
      expect(worker.y).toBeLessThan(line.y);
      // Side by side with room for it, and one above the other without it.
      if (width === 1440) expect(client.y).toBe(worker.y);
      else expect(client.y).toBeLessThan(worker.y - 100);
    }
});

test("the practice of 0.3 shows the two programs that run", async ({ page }) => {
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/learn/who-does-what/practice/`);
    await expect(page.locator("figcaption")).toHaveText(["client.ts", "worker.ts"]);
    for (const file of ["client.ts", "worker.ts"]) {
      const listing = page.getByRole("figure", { name: file }).locator("pre");
      expect(await listing.textContent()).toBe(
        readFileSync(`examples/typescript/src/${file}`, "utf8"),
      );
      // The name they share, which the questions are about.
      await expect(listing.locator("i").filter({ hasText: /^'repairs'$/ })).toHaveCount(1);
    }
  }
});

test("lesson 1.1 shows the four files of its project", async ({ page }) => {
  for (const lang of ["es", "en"])
    for (const [stage, files] of [
      ["", ["activities.ts", "workflows.ts"]],
      ["practice/", ["worker.ts", "client.ts"]],
    ] as const) {
      await page.goto(`/${lang}/learn/first-workflow/${stage}`);
      await expect(page.locator("figcaption")).toHaveText([...files]);
      for (const file of files)
        expect(await page.getByRole("figure", { name: file }).locator("pre").textContent()).toBe(
          readFileSync(`examples/first-workflow/${file}`, "utf8"),
        );
    }
  // What the lesson installs is what the project declares.
  const { dependencies } = JSON.parse(readFileSync("examples/first-workflow/package.json", "utf8"));
  await expect(page.locator("pre").first()).toContainText(
    Object.entries(dependencies)
      .map((dependency) => `npm install ${dependency.join("@")}\n`)
      .join(""),
  );
  await expect(page.getByRole("link", { name: "the complete project" })).toHaveAttribute(
    "href",
    `${repository}/tree/main/examples/first-workflow`,
  );
});

for (const javaScriptEnabled of [true, false])
  test.describe(`${javaScriptEnabled ? "with" : "without"} JavaScript`, () => {
    test.use({ javaScriptEnabled });

    test("a solution waits closed until the reader asks for it, and is open on paper", async ({
      page,
    }) => {
      for (const [lang, title] of [
        ["es", "Ver una solución"],
        ["en", "See a solution"],
      ]) {
        await page.goto(`/${lang}/learn/first-workflow/recap/`);
        const solution = page.locator("main details");
        const summary = solution.locator("summary");
        const code = solution.locator("pre").last();
        await expect(summary).toHaveText(title);
        expect((await summary.boundingBox())!.height).toBeGreaterThanOrEqual(24);
        await expect(code).toBeHidden();
        await summary.click();
        await expect(code).toBeVisible();
        await expect(solution.locator("p code").first()).toHaveText("activities.ts");
        // It is the file of the example with one more step.
        const solved = (await code.textContent())!;
        const without = solved
          .replace("diagnoseDevice, ", "")
          .replace(/ {2}const diagnosis = .*\n/, "")
          .replace("${diagnosis}, ", "");
        expect(solved).toContain("${diagnosis}, ");
        const file = readFileSync("examples/first-workflow/workflows.ts", "utf8");
        expect(file.endsWith(`\n\n${without}`)).toBe(true);
        // Closed again, with the keyboard.
        await summary.press("Enter");
        await expect(code).toBeHidden();
        await page.emulateMedia({ media: "print" });
        await expect(code).toBeVisible();
        await page.emulateMedia({ media: null });
      }
    });
  });

test("a step of 5.5 asks how long it took and keeps the answer closed, and the steps after it go on counting", async ({
  page,
}) => {
  for (const [lang, title, result, question] of [
    ["es", "Ver el resultado", "Unos 6 s.", "¿Cuánto tardó?"],
    ["en", "See the result", "About 6 s.", "How long did it take?"],
  ]) {
    await page.goto(`/${lang}/learn/bottlenecks/recap/`);
    const steps = page.locator("main ol", { hasText: "supplier.ts" }).locator(":scope > li");
    await expect(steps).toHaveCount(6);
    await expect(steps.nth(3)).toContainText(question);
    const answer = steps.nth(3).getByText(result, { exact: true });
    await expect(answer).toBeHidden();
    await steps.nth(3).getByText(title, { exact: true }).click();
    await expect(answer).toBeVisible();
  }
});

test("lesson 1.2 compares two functions that only differ in their name", async ({ page }) => {
  const folder = "examples/workflows-and-activities";
  const body = (listing: string) => listing.slice(listing.indexOf("\n"));
  for (const lang of ["es", "en"])
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/learn/workflows-and-activities/`);
      // Each names its file and the function it shows.
      await expect(page.locator("figcaption")).toHaveText([
        "workflows.ts · repairWorkflow",
        "activities.ts · handleRepair",
      ]);
      const listings = page.getByRole("figure").locator("pre");
      const [workflow, activity] = await listings.allTextContents();
      expect(workflow).toMatch(/^export async function repairWorkflow\([^]*\n}\n$/);
      expect(activity).toMatch(/^export async function handleRepair\([^]*\n}\n$/);
      expect(body(workflow)).toBe(body(activity));
      // Taken from the files that run, and nothing else from them.
      expect(readFileSync(`${folder}/workflows.ts`, "utf8")).toContain(workflow);
      expect(readFileSync(`${folder}/activities.ts`, "utf8")).toContain(activity);
      expect(workflow.match(/function/g)).toHaveLength(1);

      const first = (await listings.first().boundingBox())!;
      const second = (await listings.last().boundingBox())!;
      if (width === 1440) {
        expect(second.y).toBe(first.y);
        expect(second.x).toBeGreaterThan(first.x + first.width);
      } else expect(second.y).toBeGreaterThan(first.y + first.height);
    }

  await page.goto("/es/learn/workflows-and-activities/practice/");
  for (const file of ["activities.ts", "workflows.ts"])
    expect(await page.getByRole("figure", { name: file }).locator("pre").textContent()).toBe(
      readFileSync(`${folder}/${file}`, "utf8"),
    );
});

test("lesson 1.2 counts what ran in each version", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  for (const [lang, columns] of [
    ["es", ["Función", "Una Activity", "Tres Activities"]],
    ["en", ["Function", "One Activity", "Three Activities"]],
  ] as const) {
    await page.goto(`/${lang}/learn/workflows-and-activities/explanation/`);
    await expect(page.getByRole("columnheader")).toHaveText([...columns]);
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveText(["findPrice31", "orderPart31", "textCustomer33"]);
    await expect(page.getByRole("rowheader")).toHaveText(["findPrice", "orderPart", "textCustomer"]);
    // On a small phone it stays within the column of text.
    const table = (await page.getByRole("table").boundingBox())!;
    const heading = (await page.getByRole("heading", { level: 2 }).first().boundingBox())!;
    expect(table.width).toBeLessThanOrEqual(heading.width);
  }
});

test("the solution of lesson 1.2 is its Workflow with one more message", async ({ page }) => {
  const file = readFileSync("examples/workflows-and-activities/workflows.ts", "utf8");
  const block =
    /if \(price > 200\) \{\n {4}await textCustomer\(device\);\n {4}return 'not worth it';\n {2}\}/;
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/learn/workflows-and-activities/recap/`);
    const solved = (await page.locator("main details pre").textContent())!;
    expect(solved).toMatch(block);
    expect(file).toContain(solved.replace(block, "if (price > 200) return 'not worth it';"));
  }
});

const historyOf = (name: string): { id: number; type: string }[] =>
  JSON.parse(readFileSync(`src/content/histories/read-an-event-history/${name}.json`, "utf8"));

test("lesson 1.3 explains a history and joins what opens with what closes", async ({ page }) => {
  for (const [path, name, header, texts] of [
    [
      "/es/learn/read-an-event-history/",
      "repair-laptop",
      "Qué dice",
      [
        "Empezó la ejecución: laptop",
        "findPrice terminó y devolvió 240",
        "La ejecución terminó y devolvió not worth it",
      ],
    ],
    [
      "/en/learn/read-an-event-history/",
      "repair-laptop",
      "What it says",
      [
        "The execution started: laptop",
        "findPrice finished and returned 240",
        "The execution finished and returned not worth it",
      ],
    ],
  ] as const) {
    await page.goto(path);
    await expect(page.locator("figure figcaption").last()).toHaveText(name);
    const table = page.getByRole("table", { name });
    await expect(table.getByRole("columnheader")).toHaveText(["ID", "Event", header]);
    const rows = table.locator("tbody tr");
    const events = historyOf(name);
    await expect(rows.locator("td:nth-child(2)")).toHaveText(events.map(({ type }) => type));
    await expect(rows.locator("td:first-child")).toHaveText(events.map(({ id }) => String(id)));
    for (const text of texts) await expect(table.getByText(text, { exact: true })).toBeVisible();
    await expect(table.locator("xpath=following-sibling::p")).toHaveCount(0);

    // The first line is the execution's. The second, the step's.
    const parts = await rows.evaluateAll((all) =>
      all.map((row) => [...row.querySelectorAll("i")].map((line) => line.dataset.line ?? "").join(" ")),
    );
    const middle = Array(3).fill("middle ");
    expect(parts).toEqual([
      "start ",
      ...middle,
      "middle start",
      "middle middle",
      "middle end",
      ...middle,
      "end ",
    ]);
  }
});

test("lesson 1.3 leaves out the Worker's turns and says what is still open", async ({ page }) => {
  const events = historyOf("repair-tablet");
  const steps = events.filter(({ type }) => !type.startsWith("WorkflowTask"));
  for (const [lang, header, texts, open, left] of [
    [
      "es",
      "Qué dice",
      ["Empezó la ejecución: tablet", "Un Worker la tomó, intento 1", "Se pidió orderPart"],
      "Sin cerrar: la ejecución, orderPart",
      "Events WorkflowTask omitidos: 6",
    ],
    [
      "en",
      "What it says",
      ["The execution started: tablet", "A Worker took it, attempt 1", "orderPart was requested"],
      "Still open: the execution, orderPart",
      "WorkflowTask Events left out: 6",
    ],
  ] as const) {
    await page.goto(`/${lang}/learn/read-an-event-history/explanation/`);
    const table = page.getByRole("table", { name: "repair-tablet" });
    await expect(table.getByRole("columnheader")).toHaveText(["ID", "Event", header]);
    const rows = table.locator("tbody tr");
    // The ids keep their numbers, and the last row is what nobody closed.
    await expect(rows).toHaveCount(steps.length + 1);
    await expect(rows.locator("td:first-child")).toHaveText([
      ...steps.map(({ id }) => String(id)),
      "",
    ]);
    await expect(rows.locator("td:nth-child(2):not([colspan])")).toHaveText(
      steps.map(({ type }) => type),
    );
    for (const text of texts) await expect(table.getByText(text, { exact: true })).toBeVisible();
    await expect(rows.last().locator("td").last()).toHaveText(open);
    await expect(rows.last().locator("code")).toHaveText(["orderPart"]);
    await expect(table.locator("xpath=following-sibling::p")).toHaveText(left);
    await expect(table.locator("xpath=following-sibling::p//code")).toHaveText("6");

    // findPrice frees its line, and orderPart takes it.
    const parts = await rows.evaluateAll((all) =>
      all.map((row) => [...row.querySelectorAll("i")].map((line) => line.dataset.line ?? "").join(" ")),
    );
    expect(parts).toEqual([
      "start ",
      "middle start",
      "middle middle",
      "middle end",
      "middle start",
      "open open",
    ]);
  }
});

// The pixels of a history that its lines and its rules paint, from its top
// left corner, in parts, each with the colour it has: the stroke's, the
// background's, the rule's, or both the stroke's and the background's down a
// dashed line. A box and its border are drawn on whole pixels, from the one
// each edge rounds to: the stroke of a line is the columns Math.round(left) and
// the one after, and the tick of a start the two rows from Math.round(top), of
// an end the two above Math.round(bottom). The rule above a row starts at its
// top, and in a table, where two rows share it, half a pixel above. The middle
// of each pixel is read, never where a glyph falls.
const drawing = (history: Locator, table: boolean) =>
  history.evaluate((figure, table) => {
    const origin = figure.getBoundingClientRect();
    const rows = [...figure.querySelectorAll("tbody tr")] as HTMLTableRowElement[];
    const edges = rows.map((row) => row.getBoundingClientRect().top - (table ? 0.5 : 0));
    const rules = edges.map(Math.round);
    const end = Math.round(rows[rows.length - 1].getBoundingClientRect().bottom);
    const parts: { what: string; is: string; points: { x: number; y: number }[] }[] = [];
    // The middle of each pixel of some columns, from one row to the one before
    // another.
    const pixels = (columns: number[], from: number, to: number) =>
      columns.flatMap((x) =>
        Array.from({ length: to - from }, (_, i) => ({
          x: x + 0.5 - origin.left,
          y: from + i + 0.5 - origin.top,
        })),
      );
    const from = (first: number, last: number) =>
      Array.from({ length: last - first }, (_, i) => first + i);
    // How far the tick of a start or an end is from the middle of the first line
    // of the row's words, below its rule and its padding, and how long it is.
    const level: { what: string; off: number; long: number }[] = [];
    // Across the history, 1 px in from its edges.
    const across = from(Math.round(origin.left) + 1, Math.round(origin.right) - 1);
    rows.forEach((row, index) => {
      const top = rules[index];
      const bottom = rules[index + 1] ?? end;
      const { paddingTop, lineHeight } = getComputedStyle(row.cells[0]);
      const words = edges[index] + 1 + parseFloat(paddingTop) + parseFloat(lineHeight) / 2;
      // The columns of the lines that cross the rule above the row.
      const crossing: number[] = [];
      row.querySelectorAll("i").forEach((line, number) => {
        const box = line.getBoundingClientRect();
        const left = Math.round(box.left);
        const right = Math.round(box.right);
        const stroke = [left, left + 1];
        const kind = line.dataset.line;
        const what = `row ${index + 1}, line ${number + 1}, ${kind ?? "free"}`;
        const add = (where: string, is: string, points: { x: number; y: number }[]) =>
          parts.push({ what: `${what}: ${where}`, is, points });
        if (kind === "middle") {
          crossing.push(...stroke);
          add("the stroke, over the rule too", "stroke", pixels(stroke, top, bottom));
          add("beside it", "background", pixels([left - 1, left + 2], top + 1, bottom));
        } else if (kind === "start" || kind === "end") {
          const tick = kind === "start" ? Math.round(box.top) : Math.round(box.bottom) - 2;
          level.push({
            what,
            off: (kind === "start" ? box.top + 1 : box.bottom - 1) - words,
            long: right - left,
          });
          // A start leaves the rule above it, and an end crosses it.
          if (kind === "start") {
            add("above the tick", "background", pixels(stroke, top + 1, tick));
            add("below the tick", "stroke", pixels(stroke, tick + 2, bottom));
          } else {
            crossing.push(...stroke);
            add("above the tick, over the rule too", "stroke", pixels(stroke, top, tick));
            add("below the tick", "background", pixels(stroke, tick + 2, bottom));
          }
          add("the tick", "stroke", pixels(from(left, right), tick, tick + 2));
          add("past the tick", "background", pixels([right], tick, tick + 2));
          add("beside it", "background", [
            ...pixels([left - 1], top + 1, bottom),
            ...pixels([left + 2], top + 1, tick),
            ...pixels([left + 2], tick + 2, bottom),
          ]);
        } else if (kind === "open") {
          crossing.push(...stroke);
          add("dashes", "dashed", pixels([left], top, bottom));
          add("beside it", "background", pixels([left - 1, left + 2], top + 1, bottom));
        } else add("its place", "background", pixels(from(left, right), top + 1, bottom));
      });
      parts.push({
        what: `row ${index + 1}: the rule above it`,
        is: "rule",
        points: pixels(
          across.filter((x) => !crossing.includes(x)),
          top,
          top + 1,
        ),
      });
    });
    const note = figure.querySelector(":scope > p");
    if (note) {
      const top = Math.round(note.getBoundingClientRect().top);
      parts.push({
        what: "the rule above the note",
        is: "rule",
        points: pixels(across, top, top + 1),
      });
    }
    // The colours of the design, not of what draws with them: a line or a rule
    // drawn in the background's colour, or in any other, must fail. They are
    // read outside the history, which could give a name another colour.
    const token = (name: string) => {
      const probe = document.createElement("span");
      probe.style.cssText = `display: none; color: var(${name})`;
      document.body.append(probe);
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    };
    return {
      parts,
      level,
      // How long the design makes a tick: half a rem, whatever its box says.
      tick: parseFloat(getComputedStyle(document.documentElement).fontSize) / 2,
      colors: {
        stroke: token("--saved-completed"),
        background: token("--saved"),
        rule: token("--saved-divider"),
      },
    };
  }, table);

// Every pixel of the first row of a history, from its top left corner.
const firstRow = (history: Locator) =>
  history.evaluate((figure) => {
    const origin = figure.getBoundingClientRect();
    const { left, top, width, height } = figure.querySelector("tbody tr")!.getBoundingClientRect();
    return Array.from({ length: Math.floor(height) }, (_, y) =>
      Array.from({ length: Math.floor(width) }, (_, x) => ({
        x: left - origin.left + 0.5 + x,
        y: top - origin.top + 0.5 + y,
      })),
    ).flat();
  });

// The longest run of one colour down a column of pixels.
const longest = (pixels: string[], color: string) =>
  pixels.reduce(
    ([run, most], pixel) => (pixel === color ? [run + 1, Math.max(most, run + 1)] : [0, most]),
    [0, 0],
  )[1];

test("lesson 1.3 draws each line of a history, the rules between its rows, and no head on a phone", async ({
  page,
}) => {
  for (const [path, name] of [
    ["/es/learn/read-an-event-history/", "repair-laptop"],
    ["/es/learn/read-an-event-history/explanation/", "repair-tablet"],
  ]) {
    await page.goto(path);
    const table = page.getByRole("table", { name });
    const history = table.locator("xpath=ancestor::figure");
    // A table, and a list on a phone, where the cells, the rows and the lines
    // are laid out otherwise. Tall enough for either. A picture here is one
    // pixel per px.
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 1400 });
      const where = `${name} at ${width}px`;
      // The picture is cut to the screen: what is below it would read as black.
      const { height } = (await history.boundingBox())!;
      expect(height, `${where}, fits on the screen`).toBeLessThanOrEqual(page.viewportSize()!.height);
      const { parts, level, tick, colors } = await drawing(history, width > 640);
      expect(new Set(Object.values(colors)).size, `${where}, the colours`).toBe(3);
      // Narrower than 40rem, the head is where the first row is.
      const head = width > 640 ? [] : await firstRow(history);
      const seen = await painted(history, [...parts.flatMap(({ points }) => points), ...head]);
      let read = 0;
      for (const { what, is, points } of parts) {
        const pixels = seen.slice(read, (read += points.length));
        const at = `${where}, ${what}`;
        expect(points.length, at).toBeGreaterThan(0);
        if (is === "dashed") {
          // Dashes of 5 to 6 px and gaps of 5 px down a stroke of 2 px, measured:
          // a row holds both. A dot would be 2 px.
          expect(pixels, at).toContain(colors.background);
          expect(longest(pixels, colors.stroke), at).toBeGreaterThan(3);
        } else expect(pixels, at).toEqual(pixels.map(() => colors[is as keyof typeof colors]));
      }
      // The ticks of a start and an end are level with the row's first words,
      // and as long as the design makes them.
      for (const { what, off, long } of level) {
        expect(Math.abs(off), `${where}, ${what}`).toBeLessThanOrEqual(1);
        expect(long, `${where}, ${what}: how long the tick is`).toBe(tick);
      }
      // There the head draws nothing: the picture is the same with it hidden.
      // A screen reader still has it.
      if (head.length) {
        const shown = seen.slice(read);
        const style = await page.addStyleTag({ content: "thead { visibility: hidden }" });
        const hidden = await painted(history, head);
        await style.evaluate((style) => (style as HTMLStyleElement).remove());
        const drawn = shown.filter((pixel, i) => pixel !== hidden[i]);
        expect(drawn.length, `${where}, the head`).toBe(0);
        await expect(table.getByRole("columnheader")).toHaveText(["ID", "Event", "Qué dice"]);
      }
    }
  }
});

test("lesson 1.3 lines fit beside the ids on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/es/learn/read-an-event-history/");
  const row = page.getByRole("table", { name: "repair-laptop" }).locator("tbody tr").nth(5);
  const lines = await row.locator("i").evaluateAll((all) =>
    all.map((line) => {
      const { left, right } = line.getBoundingClientRect();
      return [left, right];
    }),
  );
  const id = await row
    .locator("td")
    .first()
    .evaluate((cell) => {
      const range = document.createRange();
      range.selectNodeContents(cell.lastChild!);
      return range.getBoundingClientRect().left;
    });
  // One beside the other, and both before the id.
  expect(lines[0][1]).toBeLessThan(lines[1][0]);
  expect(lines[1][1]).toBeLessThan(id);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the practice of 1.3 shows three histories and does not give the answer away", async ({
  page,
}) => {
  await page.goto("/es/learn/read-an-event-history/practice/");
  await expect(page.locator("figcaption")).toHaveText([
    "workflows.ts · repairWorkflow",
    "repair-phone",
    "repair-tablet",
    "repair-console",
  ]);
  const workflow = await page.locator("pre").textContent();
  expect(readFileSync("examples/read-an-event-history/workflows.ts", "utf8")).toContain(workflow);

  for (const name of ["repair-phone", "repair-tablet", "repair-console"]) {
    const table = page.getByRole("table", { name });
    await expect(table.getByRole("columnheader")).toHaveText(["ID", "Event", "Datos"]);
    const events = historyOf(name);
    await expect(table.locator("tbody td:nth-child(2)")).toHaveText(events.map(({ type }) => type));
    // A long name may break before each word.
    await expect(table.locator("tbody td:nth-child(2)").first().locator("wbr")).toHaveCount(3);
    await expect(table.locator("i")).toHaveCount(0);
    // The turns of the Worker step back, and only them.
    await expect(table.locator("tbody tr").first()).toHaveCSS("color", "rgb(241, 248, 253)");
    const dimmed = table.locator("tr[data-turn=true]");
    await expect(dimmed).toHaveCount(events.filter(({ type }) => /^WorkflowTask/.test(type)).length);
    await expect(dimmed.first()).toHaveCSS("color", "rgb(179, 206, 231)");
  }
  // Only the data each Event has, each piece apart.
  const data = (name: string) =>
    page.getByRole("table", { name }).locator("tbody td:nth-child(3)");
  await expect(data("repair-phone").first()).toHaveText("phone");
  await expect(data("repair-phone").nth(1)).toHaveText("");
  await expect(data("repair-phone").nth(4)).toHaveText("findPrice phone");
  await expect(data("repair-phone").nth(5)).toHaveText("findPrice intento 1");
  await expect(data("repair-phone").nth(5).locator("code")).toHaveText(["findPrice", "1"]);
  await expect(data("repair-phone").nth(6)).toHaveText("findPrice 85");
  await expect(data("repair-phone").last()).toHaveText("2 days");
  await expect(data("repair-console").nth(12)).toHaveText("orderPart Part discontinued");
  await expect(data("repair-console").nth(12).locator("code")).toHaveText([
    "orderPart",
    "Part discontinued",
  ]);
  await expect(data("repair-console").last()).toHaveText("Part discontinued");
  // Apart: the space between them is wider than a word's.
  const [name, value] = await data("repair-phone")
    .nth(4)
    .locator("code")
    .evaluateAll((all) => all.map((code) => code.getBoundingClientRect()));
  expect(value.left - name.right).toBeGreaterThan(12);
});

test("lesson 2.1 shows the open repair's code and the error that names its Event", async ({ page }) => {
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/learn/replay-and-determinism/`);
    await expect(page.locator("figure pre")).toContainText(
      "const quote = await createQuote(id);\n  await sleep('3 days');\n  await remindCustomer(id, quote);\n}",
    );
    // Each line of the code, next to the Event it leaves.
    await expect(page.locator("tbody th")).toHaveText([
      "await createQuote(id)",
      "await sleep('3 days')",
      "await remindCustomer(id, quote)",
    ]);
    await page.goto(`/${lang}/learn/replay-and-determinism/explanation/`);
    const breaks = lang === "es" ? "Sí" : "Yes";
    await expect(page.locator("tbody td:nth-child(2)")).toHaveText([
      ...Array(4).fill(breaks),
      ...Array(4).fill("No"),
    ]);
    const failed = JSON.parse(readFileSync("src/simulator/histories/reorder.json", "utf8"));
    // Each change with its reason, which names the Event of the step it puts another in place of.
    const names = (type: string) =>
      new RegExp(`Event ${failed.find((event: { type: string }) => event.type === type).id}$`);
    await expect(page.locator("tbody td:nth-child(3)")).toHaveText([
      names("TimerStarted"),
      /\S/,
      /\S/,
      names("ActivityTaskScheduled"),
      ...Array(4).fill(/\S/),
    ]);
    const message = await page.locator("main pre").textContent();
    expect(failed[14].failure).toBe(message!.trim().replaceAll("\n", " "));
  }
});

test("the practices of 2.2 and 2.3 show what a question is answered with before they ask it", async ({
  page,
}) => {
  for (const [lesson, ...pieces] of [
    [
      "timeouts",
      "startToCloseTimeout: '10 seconds'",
      "scheduleToCloseTimeout: '2 minutes'",
      "1. Con 1 minuto",
      // The cases answer the first question, so they come after it.
      "Ahora probá: cambiá el plazo",
      "¿Cuánto le ponés a startToCloseTimeout?",
      "2. Con el código de arriba",
    ],
    [
      "retries",
      "cada espera dura el doble que la anterior",
      "No tiene límite de intentos",
      "1. Ejecutás repairWorkflow",
      "2. Lo repetís",
      "async function orderPartByHand",
      "async function orderPart(",
      "3. Con x2000",
    ],
  ]) {
    await page.goto(`/es/learn/${lesson}/practice/`);
    const text = (await page.getByRole("main").innerText()).replaceAll("\u00a0", " ");
    const places = pieces.map((piece) => text.indexOf(piece));
    expect(places, lesson).not.toContain(-1);
    expect(places, lesson).toEqual(places.toSorted((one, other) => one - other));
  }
});

test("lesson 2.4 says what was repeated in each case, as the runs recorded it", async ({ page }) => {
  const recorded = (name: string) =>
    JSON.parse(readFileSync(`src/simulator/histories/${name}.json`, "utf8"));
  // In the order of the table: the answer lost, the request, and the answer with a key.
  const names = ["lost-answer", "lost-request", "with-key"];
  const charges: { id: string; amount: number }[][] = names.map((name) => recorded("charges")[name]);
  const [events, ...others] = names.map((name) => recorded(name).length);
  expect(others).toEqual([events, events]);
  for (const [lang, twice, once, and] of [
    ["es", "La Activity y el cobro. Hay dos cobros, # USD en total: ", "Solo la Activity. Hay un cobro de # USD: ", " y "],
    ["en", "The Activity and the charge. There are two charges, # USD in total: ", "Only the Activity. There is one charge of # USD: ", " and "],
  ]) {
    await page.goto(`/${lang}/learn/idempotency/explanation/`);
    await expect(page.locator("#same-history + p")).toContainText(`${events} Events`);
    await expect(page.getByRole("table").locator("tbody td:nth-child(2)")).toHaveText(
      charges.map((made) => {
        const total = made.reduce((sum, { amount }) => sum + amount, 0);
        const said = made.length > 1 ? twice : once;
        return said.replace("#", String(total)) + made.map(({ id }) => id).join(and);
      }),
    );
  }
});

test("lesson 2.5 asks first, and shows what happened on request", async ({ page }) => {
  // Each question comes right after the data it asks with. The cases answer
  // question 2: they come after it.
  await page.goto("/es/learn/heartbeat/practice/");
  await expect(page.locator("main :is(p:has(+ fieldset), legend, fieldset + p)")).toHaveText([
    /60\sbloques de un segundo .* de 90\ss a 30\ss/,
    /^1\. /,
    /es de 6\ss, .* en el segundo\s44\. Antes del intento\s2, .* espera 1\ss\.$/,
    /^2\. /,
    "Ahora probá: cambiá lo que envía la copia y mirá desde dónde sigue.",
    "¿Qué envía la copia?",
  ]);
  // In each one, Worker A dies in the middle of a block: that is no result lost.
  const cases = page.getByRole("group", { name: "¿Qué envía la copia?" });
  for (const [name, blocks] of [
    ["Nada, sin Heartbeat", "bloques 1 a 48 0–48"],
    ["Que sigue viva, con heartbeat()", "bloques 1 a 48 0–48"],
    ["Vida y progreso, con heartbeat(block)", "bloques 45 a 48 44–48"],
  ]) {
    await cases.getByRole("radio", { name }).check();
    await expect(cases.getByRole("listitem").filter({ hasText: "Worker", visible: true })).toHaveText(
      `Se cortó a la mitad: el Worker murió antes de terminar: ${blocks}`,
    );
  }

  // What step 4 shows on your machine waits for your guess.
  await page.goto("/es/learn/heartbeat/recap/");
  const result = page.locator("main details");
  const shown = page.locator("main code", { hasText: /^after block 0$/ });
  await expect(result.locator("summary")).toHaveText("Ver el resultado");
  await expect(shown).toBeHidden();
  await result.locator("summary").click();
  await expect(shown).toBeVisible();
});

test("a lesson names another one by its number, as a link to it", async ({ page }) => {
  // In the middle of a sentence it has the dictionary's words. At its start, the lesson's own.
  for (const [path, name, target] of [
    ["/es/learn/replay-and-determinism/", "lección 0.2", "/es/learn/durable-execution/"],
    ["/en/learn/replay-and-determinism/", "lesson 0.2", "/en/learn/durable-execution/"],
    ["/es/learn/workflows-and-activities/explanation/", "lección 2.4", "/es/learn/idempotency/"],
    ["/en/learn/workflows-and-activities/explanation/", "Lesson 2.4", "/en/learn/idempotency/"],
  ]) {
    await page.goto(path);
    const link = page.getByRole("main").getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", target);
    await expect(link.locator("..")).toContainText(name);
  }
  await page.getByRole("link", { name: "Lesson 2.4", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/learn\/idempotency\/$/);
  await expect(page.getByText("Lesson 2.4", { exact: true })).toBeVisible();
});

// Every page of a lesson, read from the lessons themselves: its questions, with the
// options of each one, their reasons and which is right, and the terms it opens.
const written = readdirSync("src/content/lessons").flatMap((file) => {
  const [slug, lang] = file.split(".");
  return readFileSync(`src/content/lessons/${file}`, "utf8")
    .split('<Stage name="')
    .slice(1)
    .map((part) => {
      const stage = part.slice(0, part.indexOf('"'));
      return {
        slug,
        path: `/${lang}/learn/${slug}/${stage === "idea" ? "" : `${stage}/`}`,
        questions: [...part.matchAll(/<Question\s([\s\S]*?)\n\/?>/g)].map(([, props]) => {
          // As the page shows them: without the marks of code.
          const texts = (name: string) =>
            (props.match(new RegExp(`${name}=\\{\\[([\\s\\S]*?)\\]\\}(?=\\n|$)`))?.[1] ?? "")
              .match(/"(?:[^"\\]|\\.)*"/g)
              ?.map((text) => (JSON.parse(text) as string).replaceAll("`", "")) ?? [];
          return {
            options: texts("options"),
            why: texts("why"),
            right: Number(props.match(/right=\{(\d)\}/)![1]),
          };
        }),
        right: lang === "es" ? "Así es." : "That's right.",
        terms: [...part.matchAll(/<Term id="([^"]+)">/g)].map(([, id]) => id),
      };
    });
});
const questionPages = written.filter(({ questions }) => questions.length > 0);
const termPages = written.filter(({ terms }) => terms.length > 0);

test("a flag in a sentence is not cut at its hyphens, and a block of code is left as it is", async ({
  page,
}) => {
  await page.goto("/es/learn/read-an-event-history/explanation/");
  const command = page.getByRole("main").locator("li code", { hasText: /--workflow-id repair-phone$/ });
  await expect(command).toHaveText("temporal workflow stack --workflow-id repair-phone");
  // Each name is held together, and the spaces between them are left free.
  await expect(command.locator(":scope > span")).toHaveText([
    "temporal",
    "workflow",
    "stack",
    "--workflow-id",
    "repair-phone",
  ]);

  await page.goto("/es/learn/continue-as-new/recap/");
  const block = page.locator("pre", { hasText: "--dynamic-config-value" });
  await expect(block).toHaveCount(1);
  // Each line is its own, and no name of it is broken as inline code breaks one.
  await expect(block.locator("[class*='_name']")).toHaveCount(0);
  expect(await block.locator("code > span[style*='--indent']").allTextContents()).toEqual(
    (await block.textContent())!.split(/(?<=\n)/),
  );
});

// A no-break space: as wide as a space, but the line cannot end there. Only
// textContent tells them apart; toHaveText takes both for a space.
const nbsp = "\u00a0";

test("a number and its unit move to the next line in one piece, wherever a lesson writes them", async ({
  page,
}) => {
  const main = page.getByRole("main");
  await page.goto("/es/learn/timeouts/");
  // In a paragraph, and in the words of a span of a timeline.
  expect(await main.locator("p", { hasText: "murió a los 3" }).textContent()).toBe(
    `En esta ejecución, el Worker A murió a los 3${nbsp}s. El Worker B estaba corriendo desde el segundo 4.`,
  );
  expect(await main.locator("li", { hasText: "de 2 min" }).textContent()).toContain(
    `16${nbsp}s de 2${nbsp}min`,
  );

  await page.goto("/es/learn/timeouts/practice/");
  // A unit of time written as a word is a unit too. Code keeps its spaces.
  expect(await main.locator("p", { hasText: "vuelve a morir" }).textContent()).toBe(
    `Alguien sube startToCloseTimeout a 1${nbsp}minuto, para no cortar a un proveedor lento. El Worker A vuelve a morir a los 3${nbsp}s, y el Worker B está corriendo desde el segundo 4.`,
  );
  // In what a question asks and in its options.
  const first = page.getByRole("group").filter({ hasText: "¿cuándo empieza el intento 2?" });
  expect(await first.locator("label").allTextContents()).toEqual([
    `A los 4${nbsp}s, cuando hay otro Worker.`,
    `A los 11${nbsp}s, igual que con 10${nbsp}segundos.`,
    `A los 61${nbsp}s, cuando vence el minuto.`,
  ]);
  const second = page.getByRole("group").filter({ hasText: "¿Qué timeout hace que la Activity termine" });
  expect(await second.locator("legend").textContent()).toBe(
    `2. Con el código de arriba (10${nbsp}segundos por intento, 2${nbsp}minutos en total), el Worker muere a los 3${nbsp}s y nadie inicia otro en una hora. ¿Qué timeout hace que la Activity termine, y cuándo?`,
  );
  expect(await second.locator("label").allTextContents()).toEqual([
    `Start-To-Close, a los 10${nbsp}s.`,
    `Schedule-To-Close, a los 2${nbsp}minutos.`,
    "Ninguno: sin Workers, nadie cuenta el tiempo.",
  ]);

  await page.goto("/es/learn/timeouts/explanation/");
  // In a note. A block of code keeps its spaces.
  expect(await page.getByRole("note").filter({ hasText: "cancellationSignal" }).textContent()).toBe(
    `En TypeScript, el Worker también le avisa al intento vencido con una cancelación (lección${nbsp}3.3), unos 5${nbsp}s después del plazo. Solo se detiene el código que la escucha, como un fetch que recibe cancellationSignal.`,
  );
  expect(await main.locator("pre", { hasText: "attempt 1 starts" }).textContent()).toContain(
    "laptop: attempt 1 starts at 0 s\nlaptop: attempt 2 starts at 11 s\n",
  );

  await page.goto("/es/learn/timeouts/recap/");
  // In a list. Inline code keeps its spaces.
  expect(await main.locator("li p", { hasText: "Reinicialo" }).textContent()).toBe(
    `En una tercera, ejecutá node client.ts phone. El Worker muere a los 3${nbsp}s. Reinicialo antes del segundo 11: el intento 2 empieza a los 11${nbsp}s, no antes.`,
  );
  // And in the result of a step, which waits for the reader's own guess.
  const change = main.locator("li", { hasText: "Cambiá" });
  expect(await change.locator("p").allTextContents()).toEqual([
    "Cambiá '10 seconds' por '1 minute' en workflows.ts y reiniciá el Worker. Antes de repetir el paso 3, anotá tu predicción: ¿cuándo va a empezar el intento 2?",
    `A los 61${nbsp}s, aunque el Worker haya vuelto enseguida. El servicio espera a que venza Start-To-Close, y 1${nbsp}s más.`,
  ]);
  await expect(change.locator("p").last()).toBeHidden();

  // In the title of a timeline.
  await page.goto("/es/learn/retries/explanation/");
  expect(await main.locator("figcaption", { hasText: "El Worker muere" }).allTextContents()).toEqual([
    `El Worker muere a los 5${nbsp}s`,
    `El Worker muere a los 5${nbsp}s`,
  ]);
  // The loop dies with that Worker.
  await expect(main.locator("li", { hasText: "el bucle, intentos 1 a 3" })).toContainText(
    "Se cortó a la mitad",
  );

  // In bold, next to a number in bold that has no unit.
  await page.goto("/es/learn/continue-as-new/explanation/");
  const threshold = main.locator("p", { hasText: "enviadas una a una" });
  expect(await threshold.locator("strong").allTextContents()).toEqual([
    "4.096 Events",
    `4${nbsp}MB`,
  ]);
  expect(await threshold.textContent()).toContain(`con Signals de 100${nbsp}KB enviadas`);

  await page.goto("/es/learn/continue-as-new/practice/");
  expect(await main.locator("p", { hasText: "las visitas llegan" }).textContent()).toContain(
    `tarda 2${nbsp}segundos en salir, y las visitas llegan cada 200${nbsp}ms. Esta`,
  );

  await page.goto("/es/learn/durable-timers/explanation/");
  expect(await main.locator("li", { hasText: "Para que venza" }).textContent()).toContain(
    `Para que venza a las 72${nbsp}h del presupuesto`,
  );

  await page.goto("/es/learn/workflows-and-activities/");
  expect(await main.locator("p", { hasText: "cuesta más de" }).textContent()).toContain(
    `cuesta más de 200${nbsp}USD, no conviene hacerlo.`,
  );

  await page.goto("/es/learn/cloud-or-self-hosted/practice/");
  expect(await main.locator("legend", { hasText: "El disco" }).textContent()).toBe(
    `3. El disco de la base del servicio llega al 95${nbsp}%. ¿A quién despierta?`,
  );

  await page.goto("/es/learn/production-workers/explanation/");
  expect(await main.locator("li", { hasText: "Fijá la memoria" }).textContent()).toContain(
    `alrededor del 80${nbsp}% de la memoria del contenedor en MB. Sin eso, Node da a su heap una cuarta parte de la memoria que detecta, hasta 4${nbsp}GB: desaprovecha`,
  );

  // Code that holds a number and its unit keeps it as it is.
  await page.goto("/es/learn/first-workflow/");
  expect(await main.locator("p", { hasText: "Recibe" }).locator("code").allTextContents()).toEqual([
    "phone",
    "phone: 85 USD",
  ]);

  // Emphasis keeps its words.
  await page.goto("/es/learn/child-workflows/");
  await expect(main.locator("p em")).toHaveText(["hijo"]);

  await page.goto("/en/learn/timeouts/");
  expect(await main.locator("li", { hasText: "of 2 min" }).textContent()).toContain(
    `16${nbsp}s of 2${nbsp}min`,
  );
  expect(await main.locator("p", { hasText: "died at" }).textContent()).toContain(`3${nbsp}s`);

  // In a table, in a row's name and in a cell, beside code too. Other words
  // keep their spaces.
  await page.goto("/es/learn/recover-from-a-bad-deploy/");
  expect(await main.locator("table th", { hasText: "USD" }).textContent()).toBe(`8.500${nbsp}USD`);
  await page.goto("/en/learn/first-five-alerts/");
  expect(await main.locator("table td", { hasText: "p99" }).textContent()).toBe(
    `temporal_workflow_task_schedule_to_start_latency, p99 above 5${nbsp}s`,
  );
});

test("a unit of time written as a word stays with its number, and what a number counts does not", async ({
  page,
}) => {
  const main = page.getByRole("main");
  // In a paragraph, the plural and the singular.
  await page.goto("/es/learn/timeouts/");
  expect(await main.locator("p", { hasText: "vio pasar" }).textContent()).toContain(
    `vio pasar 10${nbsp}segundos sin respuesta. Esperó 1${nbsp}segundo más,`,
  );
  await page.goto("/en/learn/timeouts/");
  expect(await main.locator("p", { hasText: "it saw" }).textContent()).toContain(
    `it saw 10${nbsp}seconds go by with no answer. It waited 1 more second,`,
  );
  await page.goto("/en/learn/timeouts/practice/");
  expect(await main.locator("p", { hasText: "dies again" }).textContent()).toContain(
    `to 1${nbsp}minute, to avoid`,
  );

  // In a list.
  await page.goto("/es/learn/durable-execution/recap/");
  expect(await main.locator("li", { hasText: "Detené el Worker" }).textContent()).toContain(
    `esperá 30${nbsp}segundos y volvé`,
  );
  await page.goto("/en/learn/durable-execution/recap/");
  expect(await main.locator("li", { hasText: "Stop the Worker" }).textContent()).toContain(
    `wait 30${nbsp}seconds and start`,
  );

  // In a note, and in what a step had to show, which waits closed.
  const result = main.locator("details p");
  await page.goto("/es/learn/durable-timers/recap/");
  expect(await page.getByRole("note").filter({ hasText: "WorkflowTaskTimedOut" }).textContent()).toContain(
    `reservó la tarea 10${nbsp}segundos, el plazo`,
  );
  await expect(result).toBeHidden();
  expect(await result.textContent()).toContain(`expireQuote 60${nbsp}segundos después.`);
  await page.goto("/en/learn/durable-timers/recap/");
  expect(await page.getByRole("note").filter({ hasText: "WorkflowTaskTimedOut" }).textContent()).toContain(
    `for 10${nbsp}seconds, the SDK's default`,
  );
  await expect(result).toBeHidden();
  expect(await result.textContent()).toContain(`expireQuote 60${nbsp}seconds later.`);

  // In what a question asks, its options and its answer.
  const question = {
    es: {
      ask: `En expired.test.ts, el presupuesto vence a las 72${nbsp}horas. Ahora la createQuote falsa tarda 4${nbsp}segundos en responder. ¿Cuánto dura el test?`,
      options: [
        `Unos 4${nbsp}segundos más: durante la Activity, el tiempo es real.`,
        `Lo mismo: el reloj salta también esos 4${nbsp}segundos.`,
        `72${nbsp}horas: con una Activity lenta, el reloj ya no salta.`,
      ],
      answer: `Esos 4${nbsp}segundos no se saltan`,
    },
    en: {
      ask: `In expired.test.ts, the quote expires after 72${nbsp}hours. Now the fake createQuote takes 4${nbsp}seconds to answer. How long does the test take?`,
      options: [
        `About 4${nbsp}seconds longer: while the Activity runs, time is real.`,
        `The same: the clock skips those 4${nbsp}seconds too.`,
        `72${nbsp}hours: with a slow Activity, the clock stops jumping.`,
      ],
      answer: `Those 4${nbsp}seconds are not skipped`,
    },
  };
  for (const lang of ["es", "en"] as const) {
    await page.goto(`/${lang}/learn/test-days-in-seconds/recap/`);
    const { ask, options, answer } = question[lang];
    const group = page.getByRole("group").filter({ hasText: ask.slice(-20) });
    expect(await group.locator("legend").textContent()).toBe(ask);
    expect(await group.locator("label").allTextContents()).toEqual(options);
    expect(await group.locator("[aria-live]").textContent()).toContain(answer);
  }

  // A counted noun is not a unit: the line can still break before it.
  await page.goto("/es/learn/architecture-review/explanation/");
  expect(await main.locator("p", { hasText: "En una prueba" }).textContent()).toContain(
    "dejó 22 Events y 3.132 bytes",
  );
  expect(await main.locator("li", { hasText: "Cada ejecución de un Schedule" }).textContent()).toBe(
    "Cada ejecución de un Schedule: 3 Actions.",
  );
  await page.goto("/en/learn/architecture-review/explanation/");
  expect(await main.locator("p", { hasText: "In one run" }).textContent()).toContain(
    "left 22 Events and 3,132 bytes",
  );
});

test("a calculation breaks only before a ×: no line starts with = or ends in a sign", async ({
  page,
}) => {
  const main = page.getByRole("main");
  // Each calculation, and the lines its paragraph takes at three widths. At one
  // width a break can hang on a fraction of a pixel, which another system draws
  // otherwise: each paragraph breaks before a × at one of these widths at least
  // with ten pixels to spare either way.
  const pages = [
    {
      path: "/es/learn/cloud-or-self-hosted/explanation/",
      text: "Mil reparaciones",
      calculations: [`4 ×${nbsp}1.000 ×${nbsp}30${nbsp}=${nbsp}120.000 Actions`],
    },
    {
      path: "/en/learn/cloud-or-self-hosted/explanation/",
      text: "A thousand repairs",
      calculations: [`4 ×${nbsp}1,000 ×${nbsp}30${nbsp}=${nbsp}120,000 Actions`],
    },
    {
      path: "/es/learn/architecture-review/explanation/",
      text: "200 sucursales",
      // A word that starts like a unit is not one.
      calculations: [`200 sucursales`, `4 ×${nbsp}1.000 ×${nbsp}30${nbsp}=${nbsp}120.000 por mes`],
    },
    {
      path: "/es/learn/architecture-review/explanation/",
      text: "Un dashboard",
      calculations: [
        `1.000 ×${nbsp}10${nbsp}=${nbsp}10.000 abiertas`,
        `10.000 ×${nbsp}24 ×${nbsp}30${nbsp}=${nbsp}7.200.000 Actions`,
      ],
    },
    {
      path: "/es/learn/architecture-review/explanation/",
      text: "En una prueba",
      calculations: [`0,0313 ×${nbsp}744${nbsp}horas ×${nbsp}0,042${nbsp}≈${nbsp}0,98${nbsp}USD`],
    },
    {
      path: "/en/learn/architecture-review/explanation/",
      text: "A dashboard",
      calculations: [
        `1,000 ×${nbsp}10${nbsp}=${nbsp}10,000 are open`,
        `10,000 ×${nbsp}24 ×${nbsp}30${nbsp}=${nbsp}7,200,000 Actions`,
      ],
    },
    {
      path: "/en/learn/architecture-review/explanation/",
      text: "In one run",
      calculations: [`0.0313 ×${nbsp}744${nbsp}hours ×${nbsp}0.042${nbsp}≈${nbsp}0.98${nbsp}USD`],
    },
  ];
  for (const { path, text, calculations } of pages) {
    await page.goto(path);
    const paragraph = main.locator(":is(p, li)", { hasText: text }).last();
    const content = (await paragraph.textContent())!;
    for (const calculation of calculations) expect(content, path).toContain(calculation);
    let breaks = 0;
    for (const width of [320, 350, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const where = `${path} ${width}`;
      // Where each line ends, measured on the screen.
      const lines = await linesOf(paragraph);
      expect(lines.join(""), where).toBe(content);
      expect(lines.filter((line) => /^[=≈]|[×=≈]\s*$/.test(line)), where).toEqual([]);
      breaks += lines.filter((line) => line.startsWith(`×${nbsp}`)).length;
    }
    // At these widths each of them does break, and before a sign.
    expect(breaks, path).toBeGreaterThan(0);
  }

  // The answer of a question.
  for (const [lang, calculation] of [
    ["es", `10.000 ×${nbsp}30 ×${nbsp}3${nbsp}=${nbsp}900.000.`],
    ["en", `10,000 ×${nbsp}30 ×${nbsp}3${nbsp}=${nbsp}900,000.`],
  ]) {
    await page.goto(`/${lang}/learn/architecture-review/recap/`);
    expect(await main.locator("fieldset p", { hasText: "×" }).textContent()).toContain(calculation);
  }
});

test("a reference to a lesson keeps its word and its number on the same line", async ({
  page,
}) => {
  // Widths where "(lección" or "lesson" ended a line in the closing drawing.
  for (const lang of ["es", "en"])
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${lang}/learn/architecture-review/recap/`);
      const lines = await page
        .getByRole("main")
        .locator("a:visible")
        .evaluateAll((links) =>
          links
            .filter((link) => /^(lección|lesson)\s\d\.\d$/.test(link.textContent!))
            .map((link) => link.getClientRects().length),
        );
      expect(lines.length).toBeGreaterThan(0);
      expect(lines, `${lang} at ${width}px`).toEqual(lines.map(() => 1));
    }
});

// The lines an element's text takes on the screen, one character at a time.
const linesOf = (element: Locator) =>
  element.evaluate((code) => {
    const lines: string[] = [];
    let top = -Infinity;
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text; text = walker.nextNode())
      for (let index = 0; index < text.textContent!.length; index++) {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        const rect = range.getClientRects()[0];
        if (!rect) continue;
        if (rect.top - top > 4) lines.push("");
        top = rect.top;
        lines[lines.length - 1] += text.textContent![index];
      }
    return lines;
  });

// The parts a name breaks between, read from the page. The last one is in a
// span of its own.
const partsOf = (element: Locator) =>
  element.locator("span > span:not(:has(span))").allTextContents();

test("a name in code moves to the next line in one piece, and one longer than the line breaks between its parts", async ({
  page,
}) => {
  const main = page.getByRole("main");
  const code = (text: string) => main.locator("code").filter({ hasText: new RegExp(`^${text}$`) });
  await page.setViewportSize({ width: 320, height: 900 });

  // In a paragraph: before a capital, and not at the last letter that fits.
  await page.goto("/es/learn/timeouts/explanation/");
  expect(await linesOf(code("workflowExecutionTimeout"))).toEqual(["workflowExecution", "Timeout"]);
  // Nothing is added to what is copied.
  expect(await code("workflowExecutionTimeout").textContent()).toBe("workflowExecutionTimeout");

  // Before a dot, as a method call is broken; after an underscore and an
  // equals sign; and before a hyphen.
  await page.goto("/es/learn/retries/explanation/");
  expect(await linesOf(code("ApplicationFailure.create"))).toEqual(["ApplicationFailure", ".create"]);
  await page.goto("/es/learn/replay-and-determinism/explanation/");
  expect(await linesOf(code("temporal_workflow_task_execution_failed"))).toEqual([
    "temporal_workflow_task_",
    "execution_failed",
  ]);
  await page.goto("/es/learn/cloud-or-self-hosted/explanation/");
  expect(await linesOf(code("TEMPORAL_CONFIG_FILE=temporal.toml"))).toEqual([
    "TEMPORAL_CONFIG_FILE=",
    "temporal.toml",
  ]);
  await page.goto("/es/learn/find-and-follow/explanation/");
  expect(await linesOf(code("@temporalio/interceptors-opentelemetry"))).toEqual([
    "@temporalio/interceptors",
    "-opentelemetry",
  ]);

  // In an option of a question, which used to push the page wider than the screen.
  await page.goto("/es/learn/read-an-event-history/practice/");
  expect(await linesOf(main.locator("label code", { hasText: "WorkflowExecutionCompleted" }))).toEqual(
    ["WorkflowExecution", "Completed"],
  );

  // In a table, where the lesson used to place the break by hand.
  await page.goto("/es/learn/test-days-in-seconds/practice/");
  expect(await linesOf(main.locator("table code", { hasText: "expired.test.ts" }))).toEqual([
    "expired",
    ".test.ts",
  ]);
  // A dot starts a part after a closing bracket too, and only before a letter:
  // a version is never cut.
  await page.goto("/es/learn/retries/explanation/");
  expect(await partsOf(main.locator("code", { hasText: "activityInfo().attempt" }))).toEqual([
    "activity",
    "Info()",
    ".attempt",
  ]);
  await page.goto("/es/learn/data-size-and-privacy/recap/");
  expect(await partsOf(main.locator("code", { hasText: "input[0].unlockCode: 4321" }))).toEqual([
    "input[0]",
    ".unlock",
    "Code:",
    "4321",
  ]);
  await page.setViewportSize({ width: 641, height: 900 });
  await page.goto("/es/learn/worker-versioning/");
  const version = code("workflows-1.0.ts");
  expect(await partsOf(version)).toEqual(["workflows", "-1.0", ".ts"]);
  // Its label has room for the whole name: in a line a little shorter than the
  // name, it breaks before its last part.
  await version.evaluate((name) => {
    name.parentElement!.style.width = `${name.getBoundingClientRect().width - 8}px`;
  });
  expect(await linesOf(version)).toEqual(["workflows-1.0", ".ts"]);
  await page.setViewportSize({ width: 320, height: 900 });

  // A command breaks at its spaces, and a flag stays whole, its two hyphens too.
  await page.goto("/es/learn/read-an-event-history/explanation/");
  expect(
    await linesOf(code("temporal workflow stack --workflow-id repair-phone")),
  ).toEqual(["temporal workflow stack", "--workflow-id", "repair-phone"]);

  // A name that fits in a line is not cut at its hyphen, in what a question asks.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/es/learn/idempotency/recap/");
  const second = page.getByRole("group").filter({ hasText: "¿Cuántos cobros hay?" });
  expect(await linesOf(second.locator("legend code", { hasText: "charge-17" }))).toEqual([
    "charge-17",
  ]);
  // Nor in a paragraph, where a hyphen after letters is an ordinary break.
  await page.goto("/en/learn/retries/explanation/");
  expect(await linesOf(code("Retry-After"))).toEqual(["Retry-After"]);
  // Nor in what a simulator says.
  await page.goto("/es/learn/idempotency/practice/");
  await main.locator("details summary").first().click();
  expect(await linesOf(main.locator("details code", { hasText: /^charge-2$/ }).first())).toEqual([
    "charge-2",
  ]);

  // On a wide screen, a name is one piece on its line.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/learn/timeouts/explanation/");
  expect(await linesOf(code("workflowExecutionTimeout"))).toEqual(["workflowExecutionTimeout"]);

  // In a row narrower than itself, a name in capitals breaks after its
  // underscore, not between two capitals. An option writes its name twice, the
  // second time bold and hidden: the one a reader sees, and the other, break
  // alike. An option has a row of its own when it needs one, and this name
  // fits in that row at 320 px: it takes a screen narrower than that.
  await page.setViewportSize({ width: 280, height: 900 });
  await page.goto("/es/learn/workflow-id/practice/");
  const [shown, bold] = await main.locator("label code", { hasText: "'TERMINATE_EXISTING'" }).all();
  await expect(shown).toBeVisible();
  await expect(bold).toBeHidden();
  expect(await linesOf(shown)).toEqual(["'TERMINATE_", "EXISTING'"]);
  expect(await linesOf(bold)).toEqual(await linesOf(shown));
});

test("a name in code longer than its line breaks before a slash or a hyphen after a bracket, and after a comma, in a history too", async ({
  page,
}) => {
  const main = page.getByRole("main");
  const code = (text: string) => main.locator("code").filter({ hasText: text });
  await page.setViewportSize({ width: 320, height: 900 });

  // A placeholder made of placeholders, before each hyphen that joins two.
  await page.goto("/es/learn/namespaces-and-task-queues/explanation/");
  expect(await linesOf(code("<caso>-<dominio>-<ambiente>"))).toEqual([
    "<caso>-<dominio>",
    "-<ambiente>",
  ]);
  await page.goto("/en/learn/namespaces-and-task-queues/explanation/");
  expect(await linesOf(code("<use-case>-<domain>-<environment>"))).toEqual([
    "<use-case>-<domain>",
    "-<environment>",
  ]);

  // An address, before its slash: the command moves to the next line at its
  // space, and what is left is longer than the line.
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/learn/saga/recap/`);
    expect(await linesOf(code("curl localhost:4343/reservations"))).toEqual([
      "curl",
      "localhost:4343",
      "/reservations",
    ]);
  }
  // After a letter a colon ends a part; after a digit it does not, so that a
  // time is one piece.
  expect(await partsOf(code("curl localhost:4343/reservations"))).toEqual([
    "curl",
    "localhost:",
    "4343",
    "/reservations",
  ]);
  await page.goto("/es/learn/schedules/");
  expect(await partsOf(code("nightly-report-2026-12-18T09:00:00Z"))).toEqual([
    "nightly",
    "-report",
    "-2026",
    "-12",
    "-18T09:00:00Z",
  ]);
  // That time, in UTC, is 6:00 in the time zone of the code above it.
  const zone = (await main.locator("pre").textContent())!.match(/timezone: '(.+)'/)![1];
  expect(new Date("2026-12-18T09:00:00Z").toLocaleTimeString("en-GB", { timeZone: zone })).toBe("06:00:00");
  // A slash starts a part before a capital too.
  await page.goto("/es/learn/schedules/explanation/");
  expect(await partsOf(code("Europe/Madrid"))).toEqual(["Europe", "/Madrid"]);

  // What a history shows: JSON breaks after a comma, in the first run, and in
  // the second, which the first answer to the question shows.
  await page.goto("/es/learn/continue-as-new/practice/");
  const json = (run: string, text: string) =>
    main.locator("figure", { hasText: `${run} ejecución` }).locator("code", { hasText: text });
  const ana = '{"owner":"Ana","visits":0}';
  const bruno = '{"owner":"Bruno","visits":10}';
  expect(await linesOf(json("primera", ana))).toEqual(['{"owner":"Ana",', '"visits":0}']);
  await main.getByRole("radio").first().check();
  expect(await linesOf(json("segunda", bruno))).toEqual(['{"owner":"Bruno",', '"visits":10}']);
  // Where the column is wider too, and the line used to end between a key and its value.
  await page.setViewportSize({ width: 390, height: 900 });
  expect(await linesOf(json("primera", bruno))).toEqual(['{"owner":"Bruno",', '"visits":10}']);

  // A value that fits moves to the next line whole, where a hyphen used to cut it.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/learn/patching/practice/");
  await main.getByRole("radio", { name: "repair-19" }).check();
  const value = code('["safety-inspection"]').filter({ visible: true });
  expect(await linesOf(value)).toEqual(['["safety-inspection"]']);
  // A number reads as it did.
  await page.goto("/es/learn/read-an-event-history/");
  const price = main.locator("figure code", { hasText: /^240$/ });
  expect(await price.textContent()).toBe("240");
  expect(await linesOf(price)).toEqual(["240"]);
});

test("the comma or the full stop after a name in code goes with it to the next line", async ({
  page,
}) => {
  const main = page.getByRole("main");
  // The lines of a box, and those of them that begin with punctuation.
  const lines = async (box: Locator) => (await linesOf(box)).map((line) => line.trim());
  const punctuation = async (box: Locator) => (await lines(box)).filter((line) => /^[,.;:]/.test(line));
  // Makes a box as wide as the name it begins with: the name fills its line.
  // The name is measured on one line, since where it lies it may take two.
  const asWideAs = (box: Locator, name: string) =>
    box.evaluate((box, name) => {
      const code = [...box.querySelectorAll("code")].find((code) => code.textContent === name)!;
      const all = [code, ...code.querySelectorAll("span")];
      for (const element of all) element.style.whiteSpace = "nowrap";
      const width = code.getBoundingClientRect().width;
      for (const element of all) element.style.whiteSpace = "";
      Object.assign(box.style, { display: "block", boxSizing: "content-box", width: `${width}px` });
    }, name);

  // In a paragraph, where the name ended its line and the comma began the next.
  await page.setViewportSize({ width: 390, height: 900 });
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/learn/cancel-or-terminate/explanation/`);
    const paragraph = main.locator(":scope > p", { hasText: "CancellationScope.nonCancellable," });
    expect(await punctuation(paragraph), lang).toEqual([]);
  }
  // In a cell, where a comma stood alone on its line.
  await page.setViewportSize({ width: 480, height: 900 });
  await page.goto("/es/learn/first-five-alerts/");
  const alert = main.locator("table td", { hasText: "NonDeterminismError" });
  expect(await punctuation(alert)).toEqual([]);

  // A name as wide as its cell: its last part goes to the next line with the
  // comma, where the comma used to start that line alone.
  await page.goto("/en/learn/test-days-in-seconds/explanation/");
  const cell = main.locator("table td", { hasText: "MockActivityEnvironment, no server" });
  await asWideAs(cell, "MockActivityEnvironment");
  expect(await lines(cell)).toEqual(["MockActivity", "Environment, no server"]);
  // In a list, a name of one part keeps its comma, though it has no room for it.
  await page.goto("/en/learn/child-workflows/explanation/");
  const item = main.locator("li", { hasText: "TERMINATE, the default:" });
  await asWideAs(item, "TERMINATE");
  expect((await lines(item))[0]).toBe("TERMINATE,");
});

// The narrowest screen, from 641 to 768 px, on which a history is 40rem wide or
// more: a table. Below it, the history is laid out as on a phone.
async function firstTable(page: Page, history: Locator) {
  let [narrow, wide] = [641, 768];
  while (narrow < wide) {
    const width = Math.floor((narrow + wide) / 2);
    await page.setViewportSize({ width, height: 900 });
    if ((await history.evaluate((figure) => figure.getBoundingClientRect().width)) >= 640) wide = width;
    else narrow = width + 1;
  }
  return wide;
}

// Where the name of the first Event and what it says start, from the left of
// the history.
const columns = (history: Locator) =>
  history.evaluate((figure) => {
    const { left } = figure.getBoundingClientRect();
    const { cells } = figure.querySelector("tbody tr") as HTMLTableRowElement;
    return [cells[1].getBoundingClientRect().left - left, cells[2].getBoundingClientRect().left - left];
  });

test("the histories of a group of options keep their columns where the others have them", async ({
  page,
}) => {
  const main = page.getByRole("main");
  // Where the names and what they say start in each option of a group. Its
  // options are radio buttons and CSS: checking one shows its history. One that
  // holds none, but what a program printed, is left out.
  const options = (group: Locator) =>
    group.evaluate((fieldset) =>
      [...fieldset.querySelectorAll("input")].flatMap((radio, index) => {
        radio.checked = true;
        if (!fieldset.querySelectorAll("[data-name]")[index].querySelector("figure")) return [];
        const figure = [...fieldset.querySelectorAll("figure")].find((each) => each.getClientRects().length)!;
        const { left } = figure.getBoundingClientRect();
        const { cells } = figure.querySelector("tbody tr[data-turn]") as HTMLTableRowElement;
        return [[cells[1].getBoundingClientRect().left - left, cells[2].getBoundingClientRect().left - left]];
      }),
    );
  // Every group of options with a history, on a phone and from the first screen
  // on which its histories are tables.
  const starts: Record<string, number[]> = {};
  let first = 0;
  for (const [path, ask] of [
    ["/es/learn/signal-query-update/practice/", "¿Qué le enviás a la reparación 17?"],
    ["/es/learn/cancel-or-terminate/practice/", "¿Cómo detenés la reparación 17?"],
    ["/es/learn/patching/practice/", "¿Qué reparación atiende el Worker nuevo?"],
    ["/es/learn/recover-from-a-bad-deploy/practice/", "¿Qué hacés con la 18?"],
    ["/es/learn/saga/explanation/", "¿Cuándo se anota releasePart?"],
  ]) {
    await page.goto(path);
    const group = page.getByRole("group", { name: ask });
    // A group can start with none open.
    await group.getByRole("radio").first().check();
    first ||= await firstTable(page, group.locator("figure:visible"));
    for (const width of [390, first, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const all = await options(group);
      expect(all.length).toBeGreaterThan(1);
      for (const [name, says] of all) {
        expect(Math.abs(name - all[0][0]), `${path} at ${width}px`).toBeLessThanOrEqual(0.5);
        expect(Math.abs(says - all[0][1]), `${path} at ${width}px`).toBeLessThanOrEqual(0.5);
      }
      starts[`${path} ${width === first ? "first" : width}`] = all.map(([name]) => name);
    }
  }
  // Each lesson leaves the room its own histories need, and no more: two of the
  // five of signal-query-update need three lines, those of cancel-or-terminate
  // two. A line is 0.75rem on a phone and in a table narrower than 45rem.
  for (const [width, line] of [
    ["390", 12],
    ["first", 12],
    ["768", 12],
    ["1440", 14],
  ] as const) {
    const [messages, stop] = [
      starts[`/es/learn/signal-query-update/practice/ ${width}`],
      starts[`/es/learn/cancel-or-terminate/practice/ ${width}`],
    ];
    expect(Math.abs(messages[0] - stop[0] - line), `at ${width}`).toBeLessThanOrEqual(1);
  }

  // Out of a group, a history takes the room it needs: the second run needs one
  // line and the first two. In an answer, the second is narrower than 40rem on
  // any screen, and laid out as on a phone: 2.75rem and 0.75rem a line, where
  // the first has 3.75rem and 0.875rem a line.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/learn/continue-as-new/practice/");
  await main.getByRole("radio").first().check();
  const run = (name: RegExp) =>
    columns(main.locator("figure", { has: page.getByRole("table", { name }) }));
  expect(Math.abs((await run(/primera/))[0] - 88)).toBeLessThanOrEqual(1);
  const [name, says] = await run(/segunda/);
  expect(Math.abs(name - 56)).toBeLessThanOrEqual(1);
  expect(Math.abs(says - name)).toBeLessThanOrEqual(0.5);

  // The ids end where the column does, the units of 10 under those of 9.
  await page.goto("/es/learn/read-an-event-history/");
  const ends = await main
    .locator("figure tbody tr")
    .filter({ has: page.getByRole("cell", { name: /^(9|10)$/, exact: true }) })
    .evaluateAll((rows) =>
      rows.map((row) => {
        const range = document.createRange();
        range.selectNodeContents((row as HTMLTableRowElement).cells[0].lastChild!);
        return range.getBoundingClientRect().right;
      }),
    );
  expect(ends.length).toBeGreaterThanOrEqual(2);
  for (const end of ends) expect(Math.abs(end - ends[0])).toBeLessThanOrEqual(0.5);
});

test("a table narrower than 45rem keeps its cells as close as on a phone, and its lines too", async ({
  page,
}) => {
  const main = page.getByRole("main");
  // Where the names start, where the first id ends, how far apart the ends of
  // the ids are, and where each line of the second row starts, from the left of
  // the history.
  const cells = (history: Locator) =>
    history.evaluate((figure) => {
      const { left } = figure.getBoundingClientRect();
      const { cells } = figure.querySelector("tbody tr") as HTMLTableRowElement;
      // Where each id ends: the units of 10 under those of 9.
      const ends = [...figure.querySelectorAll("tbody tr")]
        .map((row) => (row as HTMLTableRowElement).cells[0].lastChild!)
        .filter((id) => id.nodeType === Node.TEXT_NODE)
        .map((id) => {
          const range = document.createRange();
          range.selectNodeContents(id);
          return range.getBoundingClientRect().right - left;
        });
      return {
        name: cells[1].getBoundingClientRect().left - left,
        id: ends[0],
        ids: ends.length > 8 ? Math.max(...ends) - Math.min(...ends) : NaN,
        lines: [...figure.querySelectorAll("tbody tr:nth-child(2) i")].map(
          (line) => line.getBoundingClientRect().left - left,
        ),
      };
    });
  const near = (actual: number[], expected: number[], where: string) => {
    expect(actual.length, where).toBe(expected.length);
    actual.forEach((x, index) => expect(Math.abs(x - expected[index]), where).toBeLessThanOrEqual(1));
  };
  // At 768px a history of the page column is 42rem wide. The ids take 2.75rem
  // and keep 0.75rem from the names, as on a phone, where a wider one has
  // 3.75rem and 1.25rem. The units of 10 end under those of 9.
  for (const [width, name, gap] of [
    [390, 44, 12],
    [768, 44, 12],
    [1440, 60, 20],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/es/learn/read-an-event-history/practice/");
    const history = await cells(main.locator("figure:has(table)").first());
    near([history.name, history.name - history.id, history.ids], [name, gap, 0], `at ${width}px`);
  }
  // An explained one: 3rem and 0.75rem for each of its two lines, which start
  // 0.625rem in and 0.25rem apart, as on a phone. A wider one leaves 0.875rem
  // a line, and its lines start 1rem in, 0.375rem apart.
  await page.goto("/es/learn/continue-as-new/practice/");
  await main.getByRole("radio").first().check();
  const run = (name: RegExp) => cells(main.locator("figure", { has: page.getByRole("table", { name }) }));
  // On a phone, 2.75rem and 0.75rem a line. The first id keeps the same room
  // from the names as above.
  for (const [width, name, gap, lines] of [
    [390, 68, 12, [10, 22]],
    [768, 72, 12, [10, 22]],
    [1440, 88, 20, [16, 30]],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    const first = await run(/primera/);
    near([first.name, first.name - first.id, ...first.lines], [name, gap, ...lines], `at ${width}px`);
    // The second run, in an answer, is narrower than 40rem: laid out as on a phone.
    const second = await run(/segunda/);
    near([second.name, second.name - second.id, ...second.lines], [56, 12, 10], `at ${width}px`);
  }
});

test("the ids of a history end under each other on a phone too, clear of its lines", async ({
  page,
}) => {
  const main = page.getByRole("main");
  // Where the text of each id starts and ends, where the caption's starts, and
  // the right of the last line drawn beside the id, from the left of the history.
  const ids = (history: Locator) =>
    history.evaluate((figure) => {
      const { left } = figure.getBoundingClientRect();
      const text = (node: Node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return range.getBoundingClientRect();
      };
      return {
        caption: text(figure.querySelector("figcaption")!).left - left,
        ids: [...figure.querySelectorAll("tbody td:first-child")]
          .filter((cell) => cell.lastChild?.nodeType === Node.TEXT_NODE)
          .map((cell) => {
            const id = text(cell.lastChild!);
            const lines = [...cell.querySelectorAll("i[data-line]")].map(
              (line) => line.getBoundingClientRect().left + line.clientLeft - left,
            );
            return {
              digits: cell.textContent!.length,
              start: id.left - left,
              end: id.right - left,
              line: Math.max(...lines),
            };
          }),
      };
    });
  for (const path of ["/es/learn/continue-as-new/practice/", "/es/learn/read-an-event-history/practice/"]) {
    await page.goto(path);
    // The first run of continue-as-new is explained, the other is not.
    const history = main.locator("figure:has(table)").first();
    const explained = (await history.getAttribute("data-explained")) !== null;
    expect(explained, path).toBe(path.includes("continue-as-new"));
    // On a phone, on a wider screen where the history is narrower than 40rem,
    // and in a table: the units of 10 end under those of 9.
    for (const width of [390, 641, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const { caption, ids: all } = await ids(history);
      const where = `${path} at ${width}px`;
      expect([...new Set(all.map(({ digits }) => digits))].sort(), where).toEqual([1, 2]);
      const ends = all.map(({ end }) => end);
      expect(Math.max(...ends) - Math.min(...ends), where).toBeLessThanOrEqual(0.1);
      // An id starts 0.5rem or more after the last line beside it on a phone,
      // and 1rem in a table, whose padding keeps two digits clear of the lines
      // where the room alone is a little short of them. Out of a table's lines,
      // no id starts left of the caption.
      if (width === 390 && explained)
        for (const { start, line } of all) expect(start - line, where).toBeGreaterThanOrEqual(8);
      if (width === 1440)
        for (const { start, line } of all)
          if (explained) expect(start - line, where).toBeGreaterThanOrEqual(15.95);
          else expect(start - caption, where).toBeGreaterThanOrEqual(-0.05);
    }
  }
});

test("a history narrower than 40rem is laid out as on a phone, on a wider screen too", async ({
  page,
}) => {
  await page.goto("/es/learn/signal-query-update/practice/");
  const group = page.getByRole("group", { name: "¿Qué le enviás a la reparación 17?" });
  const radios = await group.getByRole("radio").all();
  const history = group.locator("figure:visible");
  // How each row is laid out, and the lines of what each Event says.
  const rows = () =>
    history.evaluate((figure) => {
      const table = figure.querySelector("table")!;
      return {
        head: table.tBodies[0].getBoundingClientRect().top - table.getBoundingClientRect().top,
        rows: [...table.tBodies[0].rows].map((row) => {
          const { cells } = row;
          const [name, says] = [cells[1].getBoundingClientRect(), cells[2]?.getBoundingClientRect()];
          const text = (cell: Element) => {
            const range = document.createRange();
            range.selectNodeContents(cell);
            return range;
          };
          const code = cells[1].querySelector("code");
          const tops = [...text(cells[cells.length - 1]).getClientRects()]
            .filter(({ width }) => width)
            .map(({ top }) => top);
          return {
            under: says ? [says.left - name.left, says.top - name.bottom] : null,
            // The rule above the row, and from the name to the first line of
            // what it says: no rule and no padding between them.
            rule: name.top - row.getBoundingClientRect().top,
            between: says
              ? text(cells[2]).getBoundingClientRect().top - text(cells[1]).getBoundingClientRect().bottom
              : 0,
            lines: tops.sort((a, b) => a - b).filter((top, index) => !index || top - tops[index - 1] > 4).length,
            // How much wider the name's box is than its text, in a row with a name.
            spare: code ? code.getBoundingClientRect().width - text(code).getBoundingClientRect().width : 0,
          };
        }),
      };
    });
  // None starts open.
  await radios[0].check();
  const first = await firstTable(page, history);
  const phone = [];
  await page.setViewportSize({ width: 640, height: 900 });
  for (const radio of radios) {
    await radio.check();
    phone.push(await rows());
  }
  // From the first screen wider than a phone to the last on which the history
  // is narrower than 40rem: each sentence starts under its name, the head
  // takes no room, and no sentence takes more lines than on a phone. No name
  // keeps the room of the longest, as in a table: a short one pushes nothing,
  // and a long one can break.
  for (const width of [641, first - 1]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [index, radio] of radios.entries()) {
      await radio.check();
      const { head, rows: all } = await rows();
      const option = `${await radio.getAttribute("value")} at ${width}px`;
      expect(head, option).toBeLessThanOrEqual(1);
      for (const [row, { under, rule, between, lines, spare }] of all.entries()) {
        expect(spare, option).toBeLessThanOrEqual(0.5);
        if (under) {
          expect(Math.abs(under[0]), option).toBeLessThanOrEqual(0.5);
          expect(under[1], option).toBeGreaterThanOrEqual(-0.5);
        }
        expect(Math.abs(rule - 1), option).toBeLessThanOrEqual(0.5);
        expect(between, option).toBeLessThanOrEqual(3.25);
        expect(lines, option).toBeLessThanOrEqual(phone[index].rows[row].lines);
      }
    }
  }
  // Then a table: the head shows, and each sentence starts beside its name.
  await page.setViewportSize({ width: first, height: 900 });
  for (const radio of radios) {
    await radio.check();
    const { head, rows: all } = await rows();
    expect(head).toBeGreaterThan(20);
    for (const { under } of all) if (under) expect(under[0]).toBeGreaterThan(200);
  }
});

// The names of the Events of a history, and those of them that take more than
// one line.
const names = (history: Locator) =>
  history.locator("tbody td:nth-child(2):not([colspan]) code").evaluateAll((all) => ({
    count: all.length,
    broken: all
      .filter((name) => {
        const range = document.createRange();
        range.selectNodeContents(name);
        const tops = [...range.getClientRects()].map(({ top }) => top);
        return Math.max(...tops) - Math.min(...tops) > 4;
      })
      .map((name) => name.textContent),
  }));

// From the right of the first name of a history to where what it says starts.
const gapAfterName = (history: Locator) =>
  history
    .locator("tbody tr[data-turn]")
    .first()
    .evaluate((row: HTMLTableRowElement) => [
      row.cells[1].querySelector("code")!.getBoundingClientRect().right,
      row.cells[2].getBoundingClientRect().left,
    ]);

// The padding of the cell of a name: 1.25rem, or 0.75rem in a history narrower
// than 45rem, less the 0.25rem the name keeps to spare. From the first screen
// on which a history is a table.
const paddings = (first: number) => [
  [first, 8],
  [768, 8],
  [1024, 8],
  [1440, 16],
];

test("a history says where the new code was deployed, in a row that is no Event", async ({ page }) => {
  for (const [lang, ask, said, hint, deleted] of [
    [
      "es",
      "¿Qué reparación atiende el Worker nuevo?",
      "Acá se desplegó el código nuevo",
      "Elegí un caso para ver qué pasó.",
      "Las tres, con el if borrado",
    ],
    [
      "en",
      "Which repair does the new Worker take?",
      "The new code was deployed here",
      "Choose a case to see what happened.",
      "All three, with the if deleted",
    ],
  ] as const) {
    await page.goto(`/${lang}/learn/patching/practice/`);
    const group = page.getByRole("group", { name: ask });
    const history = group.locator("figure:visible");
    // Any case would answer a question above it: none is open until one is chosen.
    await expect(group.getByText(hint)).toBeVisible();
    await expect(group.getByRole("radio", { checked: true })).toHaveCount(0);
    await expect(group.locator("[data-name]:visible")).toHaveCount(0);
    // With the old path deleted, there is no history to see: replay fails for the three.
    await group.getByRole("radio", { name: deleted }).check();
    await expect(group.getByText(hint)).toBeHidden();
    await expect(history).toHaveCount(0);
    expect((await group.locator("pre:visible").innerText()).match(/^FAIL .+$/gm)).toEqual([
      "FAIL repair-18",
      "FAIL repair-19",
      "FAIL repair-17",
    ]);
    // The Events before and after it. Repair 19 started after the deployment.
    for (const [repair, before, after] of [
      ["repair-19", undefined, "1"],
      ["repair-17", "7", "11"],
      ["repair-18", "17", "21"],
    ] as const) {
      await group.getByRole("radio", { name: repair }).check();
      const rows = await history
        .locator("tbody tr")
        .evaluateAll((all) => all.map((row) => [...row.children].map((cell) => cell.textContent)));
      const at = rows.findIndex((cells) => cells.includes(said));
      expect(rows[at], repair).toEqual(["", said]);
      expect([rows[at - 1]?.[0], rows[at + 1][0]], repair).toEqual([before, after]);
      expect(rows.filter((cells) => cells.includes(said)), repair).toHaveLength(1);
    }
    // The tab remembers the case, in the other language too.
    if (lang === "es") await page.evaluate(() => sessionStorage.clear());
  }

  // The page shows through, from one side to the other, between two rows on the
  // dark blue of what the service saved. Its words start where the names do.
  for (const width of [1440, 375, 320]) {
    await page.setViewportSize({ width, height: 1200 });
    const history = page.locator("main figure:visible:has(table)");
    const row = history.locator("tr", { hasText: "The new code was deployed here" });
    const places = await row.evaluate((row) => {
      const origin = row.closest("figure")!.getBoundingClientRect();
      return [row.previousElementSibling!, row, row.nextElementSibling!].map((each) => {
        const { left, right, top, height } = each.getBoundingClientRect();
        const start = document.createRange();
        start.selectNodeContents((each as HTMLTableRowElement).cells[1]);
        const y = top + height / 2 - origin.top;
        return {
          ends: [left + 3, right - 3].map((x) => ({ x: x - origin.left, y })),
          words: start.getBoundingClientRect().left,
        };
      });
    });
    const colors = await painted(history, places.flatMap(({ ends }) => ends));
    const [saved, tint] = ["rgb(4, 41, 92)", "rgb(224, 239, 250)"];
    expect(colors, `at ${width}px`).toEqual([saved, saved, tint, tint, saved, saved]);
    for (const { words } of places)
      expect(Math.abs(words - places[1].words), `at ${width}px`).toBeLessThanOrEqual(0.5);
  }
});

test("in a table, the name of each Event of a group of options is on one line, and what it says starts after the room of the longest", async ({
  page,
}) => {
  // The first has the longest name of the site, WorkflowExecutionCancelRequested.
  for (const [path, ask] of [
    ["/es/learn/cancel-or-terminate/practice/", "¿Cómo detenés la reparación 17?"],
    ["/es/learn/patching/practice/", "¿Qué reparación atiende el Worker nuevo?"],
  ]) {
    await page.goto(path);
    const group = page.getByRole("group", { name: ask });
    // Those that open a history: one can show what a program printed instead.
    const opens = await group
      .locator("[data-name]")
      .evaluateAll((all) => all.map((each) => each.querySelector("figure") !== null));
    const radios = (await group.getByRole("radio").all()).filter((_, index) => opens[index]);
    expect(radios.length, path).toBeGreaterThan(2);
    const history = group.locator("figure:visible");
    // A group can start with none open.
    await radios[0].check();
    for (const [width, padding] of paddings(await firstTable(page, history))) {
      await page.setViewportSize({ width, height: 900 });
      const says = [];
      for (const radio of radios) {
        await radio.check();
        expect((await names(history)).broken, `${path} at ${width}px`).toEqual([]);
        // What it says starts where it does in the other options, right after
        // the room of the longest name of the lesson and the padding.
        const [name, sentence] = await gapAfterName(history);
        expect(Math.abs(sentence - name - padding), `${path} at ${width}px`).toBeLessThanOrEqual(1);
        says.push(sentence);
      }
      for (const x of says) expect(Math.abs(x - says[0]), `${path} at ${width}px`).toBeLessThanOrEqual(1);
    }
  }
});

test("in a table out of a group, the name of each Event is on one line, and its column is no wider than the names need", async ({
  page,
}) => {
  const histories = page.getByRole("main").locator("figure:visible:has(table)");
  // Where a name broke in two. Where the data is short, its column takes the
  // room the names leave, not a share of it.
  for (const path of [
    "/es/learn/find-and-follow/explanation/",
    "/es/learn/continue-as-new/practice/",
    "/es/learn/heartbeat/explanation/",
  ]) {
    await page.goto(path);
    for (const [width, padding] of paddings(await firstTable(page, histories.first()))) {
      await page.setViewportSize({ width, height: 900 });
      const { count, broken } = await names(histories);
      expect(count).toBeGreaterThan(4);
      expect(broken, `${path} at ${width}px`).toEqual([]);
      const [name, says] = await gapAfterName(histories);
      expect(Math.abs(says - name - padding), `${path} at ${width}px`).toBeLessThanOrEqual(1);
    }
  }
});

test("the longest name keeps room to spare in a table, and breaks between its words on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/learn/cancel-or-terminate/practice/");
  await page.getByRole("radio", { name: "Cancelar", exact: true }).check();
  const longest = page
    .getByRole("main")
    .locator("figure:visible code", { hasText: /^WorkflowExecutionCancelRequested$/ });
  expect(await linesOf(longest)).toEqual(["WorkflowExecutionCancelRequested"]);
  // Its box keeps 0.25rem to spare, for a font that lays it out a little wider.
  const spare = await longest.evaluate((code) => {
    const range = document.createRange();
    range.selectNodeContents(code);
    return code.getBoundingClientRect().width - range.getBoundingClientRect().width;
  });
  expect(spare).toBeGreaterThan(3.5);
  // On a phone it still breaks between its words.
  await page.setViewportSize({ width: 390, height: 900 });
  expect(await linesOf(longest)).toEqual(["WorkflowExecution", "CancelRequested"]);
});

test("in a history a short value is never cut, and a number stays with the word it counts", async ({
  page,
}) => {
  const main = page.getByRole("main");
  const value = (text: string) => main.locator("figure:visible code", { hasText: new RegExp(`^${text}$`) });
  // Each was cut at its space at these widths.
  for (const [width, path, text] of [
    [1440, "/en/learn/read-an-event-history/", "not worth it"],
    [1440, "/es/learn/child-workflows/explanation/", "laptop-7: ok"],
    [641, "/es/learn/saga/explanation/", "Card declined"],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    for (const each of await value(text).all())
      expect(await linesOf(each), `${path} at ${width}px`).toEqual([text]);
  }

  // JSON broke between a key and its value in the second run, which has the
  // room for it now. Where it breaks, it breaks after a comma: see above.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/learn/continue-as-new/practice/");
  await main.getByRole("radio").first().check();
  const bruno = (run: string) =>
    main.locator("figure", { hasText: `${run} ejecución` }).locator("code", { hasText: '{"owner":"Bruno"' });
  for (const run of ["primera", "segunda"])
    expect(await linesOf(bruno(run))).toEqual(['{"owner":"Bruno","visits":10}']);
  // After a comma it breaks by itself, not only because code may break
  // anywhere: between a comma and a quote no line ends of its own.
  await page.setViewportSize({ width: 320, height: 900 });
  await page.addStyleTag({ content: "main figure code { overflow-wrap: normal !important }" });
  const ana = main.locator("figure", { hasText: "primera ejecución" }).locator("code", { hasText: '{"owner":"Ana"' });
  expect(await linesOf(ana)).toEqual(['{"owner":"Ana",', '"visits":0}']);
  expect(await linesOf(bruno("segunda"))).toEqual(['{"owner":"Bruno",', '"visits":10}']);
  for (const run of ["primera", "segunda"]) {
    const history = main.locator("figure", { hasText: `${run} ejecución` });
    expect(await history.evaluate((figure) => figure.scrollWidth - figure.clientWidth), run).toBe(0);
  }

  // The <wbr> after a comma is where the line breaks: the piece after it, of 16
  // characters, moves to the next line whole.
  await page.setViewportSize({ width: 414, height: 900 });
  await page.goto("/es/learn/nexus/practice/");
  expect(await linesOf(main.locator("figure code", { hasText: '"part":"screen"}' }))).toEqual([
    '{"repairId":"repair-17",',
    '"part":"screen"}',
  ]);
  // A longer one with no comma still breaks where it must, inside the history.
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/es/learn/signal-query-update/practice/");
  await page.getByRole("group", { name: "¿Qué le enviás a la reparación 17?" }).getByRole("radio").last().check();
  const tracking = main.locator("figure:visible code", { hasText: '{"tracking":"TRK-17"}' }).first();
  expect((await linesOf(tracking)).length).toBeGreaterThan(1);
  const overflow = (code: Element) => {
    const history = code.closest("figure")!;
    return history.scrollWidth - history.clientWidth;
  };
  expect(await tracking.evaluate(overflow)).toBe(0);

  // A short value keeps the word before it: the space after its colon does not
  // break. 17 was alone after it at 641 px, when this history was a table there.
  // Now it is laid out as on a phone, and the sentence has a line to itself: its
  // cell is narrowed until "ejecución:" ends a line.
  await page.setViewportSize({ width: 641, height: 900 });
  await page.goto("/es/learn/signal-query-update/practice/");
  const messages = page.getByRole("group", { name: "¿Qué le enviás a la reparación 17?" });
  const narrow = (cell: HTMLElement) => {
    const range = document.createRange();
    range.setStart(cell.firstChild!, 0);
    range.setEnd(cell.firstChild!, cell.firstChild!.textContent!.indexOf(":") + 1);
    const { paddingLeft, paddingRight } = getComputedStyle(cell);
    const width = range.getBoundingClientRect().width + parseFloat(paddingLeft) + parseFloat(paddingRight);
    cell.style.width = `${width + 1}px`;
  };
  for (const radio of await messages.getByRole("radio").all()) {
    await radio.check();
    const says = messages.locator("figure:visible tbody tr").first().locator("td").last();
    expect(await says.textContent()).toBe(`Empezó la ejecución:${nbsp}17`);
    await says.evaluate(narrow);
    const lines = await linesOf(says);
    const option = `${await radio.getAttribute("value")}`;
    expect(lines.length, option).toBeGreaterThan(1);
    expect(lines[lines.length - 1], option).toContain(`ejecución:${nbsp}17`);
    // Only after a colon: a name keeps its space, or "Update answerQuote" would
    // leave "El" alone. The other no-break spaces are the templates'.
    for (const text of await messages.locator("figure:visible tbody td:last-child").allTextContents())
      expect(text.replace(/(:|intento|de|devolvió)\u00a0/g, ""), text).not.toContain(nbsp);
  }
  // That narrow, a plain space would leave 17 alone on its line.
  const last = messages.locator("figure:visible tbody tr").first().locator("td").last();
  await last.evaluate((cell, space) => {
    cell.firstChild!.textContent = cell.firstChild!.textContent!.replace(space, " ");
  }, nbsp);
  expect((await linesOf(last)).map((line) => line.trim())).toEqual(["Empezó la ejecución:", "17"]);

  // The attempt and its number, on the narrowest phone, where the number was alone.
  await page.setViewportSize({ width: 320, height: 900 });
  for (const [path, id, says] of [
    ["/es/learn/workflow-id/explanation/", 6, `Un Worker la tomó, intento${nbsp}1`],
    ["/en/learn/workflow-id/explanation/", 6, `A Worker took it, attempt${nbsp}1`],
  ] as const) {
    await page.goto(path);
    const row = main.locator("figure:visible tbody tr", { hasText: /\s1$/ }).first();
    // Only the space before the number has changed.
    expect(await row.textContent()).toBe(`${id}ActivityTaskStarted${says}`);
    const lines = await linesOf(row.locator("td").last());
    expect(lines[lines.length - 1], path).toContain(says.slice(-9));
  }
});

test("the caption of a history, or a sentence with no value, does not end in a line of one word", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/learn/heartbeat/explanation/`);
    // "…solo figura el intento" and "2" alone, or "there" alone in English.
    const lines = await linesOf(page.getByRole("main").locator("figure figcaption").first());
    expect(lines.length, lang).toBe(2);
    expect(lines[1].trim(), lang).toContain(" ");
  }

  // "…a la fuerza, desde" and "afuera" alone, where the names of the lesson
  // leave the sentence less room.
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [lang, ask, option, last] of [
    ["es", "¿Cómo detenés la reparación 17?", "Cerrar a la fuerza", "afuera"],
    ["en", "How do you stop repair 17?", "Terminate", "outside"],
  ]) {
    await page.goto(`/${lang}/learn/cancel-or-terminate/practice/`);
    const group = page.getByRole("group", { name: ask });
    await group.getByRole("radio", { name: option, exact: true }).check();
    const lines = await linesOf(group.locator("figure:visible td:last-child", { hasText: new RegExp(`${last}$`) }));
    expect(lines.length, lang).toBe(2);
    expect(lines[1].trim(), lang).toContain(" ");
  }
});

test("a short name in code stays whole in a table on a wide screen, and a long one breaks between its parts", async ({
  page,
}) => {
  const main = page.getByRole("main");
  const cell = (text: string) => main.locator("table code", { hasText: text });
  // Each broke between its parts at these widths, with room in its row.
  for (const width of [768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/es/learn/schedules/explanation/");
    expect(await linesOf(cell("TERMINATE_OTHER")), `at ${width}px`).toEqual(["TERMINATE_OTHER"]);
    await page.goto("/es/learn/test-days-in-seconds/practice/");
    expect(await linesOf(cell("expired.test.ts")), `at ${width}px`).toEqual(["expired.test.ts"]);
    // Whole, it would leave the other columns one word wide.
    await page.goto("/es/learn/first-five-alerts/");
    expect(await linesOf(cell("temporal_workflow_task_schedule_to_start_latency"))).toEqual([
      "temporal_workflow_task_",
      "schedule_to_start_latency",
    ]);
  }
  // A phone needs the room: there it breaks between its parts.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/es/learn/schedules/explanation/");
  expect(await linesOf(cell("TERMINATE_OTHER"))).toEqual(["TERMINATE_", "OTHER"]);
  await page.goto("/es/learn/test-days-in-seconds/practice/");
  expect(await linesOf(cell("expired.test.ts"))).toEqual(["expired", ".test.ts"]);
});

test("a row's short name stays on one line on a wide screen, and the short phrases beside a long one keep their words", async ({
  page,
}) => {
  const main = page.getByRole("main");
  const lines = async (text: string) =>
    (await linesOf(main.locator("table :is(th, td)").filter({ hasText: new RegExp(`^${text}$`) }))).length;
  for (const width of [768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    // Each broke in two, with room in its row.
    for (const [path, names] of [
      ["/en/learn/cancel-or-terminate/explanation/", ["Execution timeout"]],
      ["/es/learn/continue-as-new/explanation/", ["Un Child Workflow"]],
      ["/es/learn/patching/", ["UpsertWorkflowSearchAttributes", "ActivityTaskScheduled"]],
      ["/en/learn/workflow-id/explanation/", ["'ALLOW_DUPLICATE_FAILED_ONLY'"]],
    ] as const) {
      await page.goto(path);
      for (const name of names) expect(await lines(name), `${name} at ${width}px`).toBe(1);
    }
    // Beside sentences that wrap anyway, these went one or two words a line.
    await page.goto("/es/learn/bottlenecks/explanation/");
    expect(await lines("Workers en otras máquinas"), `at ${width}px`).toBe(2);
    expect(await lines("Menos Workers"), `at ${width}px`).toBe(1);
    // And no table is wider than the text.
    const text = (await main.locator(":scope > p").first().boundingBox())!;
    for (const table of await main.locator(":scope > table").all())
      expect((await table.boundingBox())!.width, `at ${width}px`).toBeLessThanOrEqual(text.width);
    // Beside names as short as Stuck, a floor for longer ones left a widow.
    await page.goto("/en/learn/recover-from-a-bad-deploy/");
    expect(await lines("Fine; the 2.0 code does not match it"), `at ${width}px`).toBe(1);
  }
});

test("a row's name of one word stays on one line on a wide screen, and a phone breaks it at a hyphen", async ({
  page,
}) => {
  const header = (name: string) => page.getByRole("main").getByRole("rowheader", { name, exact: true });
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/learn/timeouts/explanation/`);
    for (const name of ["Schedule-To-Start", "Schedule-To-Close"]) {
      await expect(header(name)).toHaveAttribute("data-word", "");
      // Each broke at its last hyphen, with room in its row.
      for (const width of [768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await linesOf(header(name)), `${name} at ${width}px`).toEqual([name]);
      }
      await page.setViewportSize({ width: 390, height: 900 });
      expect(await linesOf(header(name)), lang).toEqual(["Schedule-", name.slice(9)]);
    }
  }
});

test("only a row's name that is one word of plain text is marked", async ({ page }) => {
  const main = page.getByRole("main");
  const cell = (text: string) => main.locator("table :is(th, td)").filter({ hasText: new RegExp(`^${text}$`) });
  const unmarked = async (text: string) => {
    await expect(cell(text)).toHaveCount(1);
    await expect(cell(text)).not.toHaveAttribute("data-word");
  };
  // Words wrap between them.
  await page.goto("/en/learn/when-not-to-use-temporal/");
  await unmarked("Standalone Activity");
  // Code, alone or with words and a line break.
  await page.goto("/es/learn/schedules/explanation/");
  await unmarked("TERMINATE_OTHER");
  await page.goto("/en/learn/patching/explanation/");
  await unmarked("1\\.\\sif \\(patched\\(…\\)\\)and both paths");
  // A word that heads a column, or that is a cell's value, is no row's name.
  await page.goto("/en/learn/cloud-or-self-hosted/");
  await unmarked("Self-hosted");
  await page.goto("/en/learn/bottlenecks/explanation/");
  await unmarked("Slots");
});

test("a cell does not end in a line of one word, and takes no more lines for it", async ({ page }) => {
  const main = page.getByRole("main");
  // "primero?" alone on a phone, and "one" alone on a desktop. And a cell with
  // a name in code as well: "nuevo" alone, under the two lines of its name.
  for (const [width, path, text, count] of [
    [390, "/es/learn/architecture-review/explanation/", "¿Qué límite encuentra primero?", 2],
    [1440, "/en/learn/schedules/explanation/", "Cancels the previous one", 2],
    [390, "/es/learn/patching/explanation/", "y solo el camino nuevo", 4],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    const lines = await linesOf(main.locator("table :is(th, td)", { hasText: text }));
    expect(lines.length, text).toBe(count);
    expect(lines[count - 1].trim(), text).toContain(" ");
  }
});

test("the cells of a table sit closer on a phone than on a wider screen", async ({ page }) => {
  // There each cell holds a few words a line, and every pixel of a gap is one
  // its words do not have. The room between where the words of a cell may end
  // and the next cell: a block put in a cell fills the room its words have.
  const gaps = () =>
    page.getByRole("main").locator("table tr > :not(:last-child)").evaluateAll((cells) =>
      cells.map((cell) => {
        const probe = cell.appendChild(document.createElement("div"));
        const { right } = probe.getBoundingClientRect();
        probe.remove();
        return Math.round(cell.nextElementSibling!.getBoundingClientRect().left - right);
      }),
    );
  await page.goto("/es/learn/idempotency/");
  for (const [width, gap] of [
    [320, 8],
    [480, 8],
    [481, 12],
    [1440, 12],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const found = await gaps();
    expect(found.length, `at ${width}px`).toBeGreaterThan(5);
    expect(new Set(found), `at ${width}px`).toEqual(new Set([gap]));
  }
});

test("a name that is all its cell says stays whole where its column has room, and one in a sentence leaves its column to the words", async ({
  page,
}) => {
  const main = page.getByRole("main");
  const name = (text: string) => main.locator("table code").filter({ hasText: new RegExp(`^${text}$`) });
  const open = async (width: number, path: string) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
  };
  // With three columns, a phone keeps a name of 12 characters or fewer whole
  // from 22.5rem, and none below; from 30rem, one of 20 or fewer.
  await open(320, "/en/learn/workflows-and-activities/explanation/");
  expect(await linesOf(name("textCustomer"))).toEqual(["text", "Customer"]);
  await open(360, "/en/learn/workflows-and-activities/explanation/");
  expect(await linesOf(name("textCustomer"))).toEqual(["textCustomer"]);
  await open(390, "/es/learn/schedules/explanation/");
  expect(await linesOf(name("CANCEL_OTHER"))).toEqual(["CANCEL_OTHER"]);
  expect(await linesOf(name("TERMINATE_OTHER"))).toEqual(["TERMINATE_", "OTHER"]);
  await open(480, "/es/learn/schedules/explanation/");
  expect(await linesOf(name("TERMINATE_OTHER"))).toEqual(["TERMINATE_OTHER"]);
  await open(641, "/es/learn/test-days-in-seconds/practice/");
  expect(await linesOf(name("expired.test.ts"))).toEqual(["expired.test.ts"]);
  // And one of 18, in the last row: from 30rem every marked name is whole,
  // not only those of 16 or fewer.
  expect(await linesOf(name("activities.test.ts"))).toEqual(["activities.test.ts"]);
  // With two, 16 characters or fewer below 22.5rem, and 20 from there.
  await open(320, "/es/learn/patching/");
  expect(await linesOf(name("MarkerRecorded"))).toEqual(["MarkerRecorded"]);
  await open(320, "/es/learn/workflow-id/explanation/");
  expect(await linesOf(name("'REJECT_DUPLICATE'"))).toEqual(["'REJECT_", "DUPLICATE'"]);
  await open(360, "/es/learn/workflow-id/explanation/");
  expect(await linesOf(name("'REJECT_DUPLICATE'"))).toEqual(["'REJECT_DUPLICATE'"]);
  // A cell with words around its name is not marked: the name breaks as in a sentence.
  const cell = main.locator("table th", { hasText: "'ALLOW_DUPLICATE', por defecto" });
  await expect(cell).toHaveCount(1);
  await expect(cell).not.toHaveAttribute("data-only");
  // Nor is a cell that holds only a link.
  await page.goto("/en/learn/architecture-review/explanation/");
  const link = main.locator("table td").filter({ has: page.getByRole("link", { name: "Alerts", exact: true }) });
  await expect(link).toHaveCount(1);
  await expect(link).toHaveText("Alerts");
  await expect(link).not.toHaveAttribute("data-only");
  // Code of a few names is marked by the longest: beside "await" and "quote)",
  // "remindCustomer(id," has 18 characters, within the step of 20 alone.
  await page.goto("/es/learn/replay-and-determinism/");
  await expect(main.locator("table th", { hasText: /^await remindCustomer\(id, quote\)$/ })).toHaveAttribute(
    "data-only",
    "20",
  );

  // A short name in a sentence used to widen its column, and the row's name
  // beside it took four lines, "longer" alone on one.
  await open(1440, "/en/learn/first-five-alerts/");
  const row = main.locator("table th", { hasText: /^The code no longer matches the history$/ });
  expect((await linesOf(row)).length).toBe(3);
});

test("in code, a number stays with its unit, and other words break at their spaces", async ({
  page,
}) => {
  const main = page.getByRole("main");
  const code = (text: string) => main.locator("code", { hasText: text }).first();
  const runsOf = (element: Locator) => element.locator(":scope > span").allTextContents();
  await page.setViewportSize({ width: 390, height: 900 });

  // A table on a phone: the call moves to the next line with its wait, where
  // the line used to end with "sleep('3".
  await page.goto("/es/learn/replay-and-determinism/");
  const wait = main.locator("table code", { hasText: "await sleep('3 days')" });
  expect(await runsOf(wait)).toEqual(["await", "sleep('3 days')"]);
  expect(await partsOf(wait)).toEqual(["await", "sleep('3 days')"]);
  expect(await linesOf(wait)).toEqual(["await", "sleep('3 days')"]);
  // Nothing is put in its place: the space is copied as a space.
  expect(await wait.textContent()).toBe("await sleep('3 days')");
  await page.goto("/es/learn/replay-and-determinism/recap/");
  expect(await linesOf(code("'5 days'"))).toEqual(["'5 days'"]);

  // Each unit, as the lessons write it.
  await page.goto("/es/learn/durable-timers/practice/");
  expect(await runsOf(main.locator("li code", { hasText: "1 day" }).first())).toEqual(["1 day"]);
  await page.goto("/es/learn/cancel-or-terminate/explanation/");
  expect(await runsOf(code("CancellationScope.withTimeout"))).toEqual([
    "CancellationScope.withTimeout('1 hour',",
    "fn)",
  ]);
  await page.goto("/es/learn/test-days-in-seconds/recap/");
  expect(await runsOf(code("'12 hours'"))).toEqual(["'12 hours'"]);
  await page.goto("/es/learn/timeouts/recap/");
  expect(await runsOf(code("'1 minute'"))).toEqual(["'1 minute'"]);
  expect(await runsOf(code("'10 seconds'"))).toEqual(["'10 seconds'"]);
  await page.goto("/es/learn/retries/recap/");
  expect(await runsOf(code("maximumInterval"))).toEqual(["maximumInterval:", "'15 minutes'"]);
  await page.goto("/es/learn/first-workflow/");
  expect(await runsOf(code("phone: 85 USD"))).toEqual(["phone:", "85 USD"]);
  // A unit is a whole word: "2 starts" is a number and a word.
  await page.goto("/es/learn/heartbeat/recap/");
  expect(await runsOf(code("attempt 2 starts"))).toEqual(
    ["attempt", "2", "starts", "at", "51 s,", "after", "block", "44"],
  );

  // What a Timer waits, in a history on the narrowest phone.
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/es/learn/workflow-id/explanation/");
  expect(await linesOf(main.locator("figure code", { hasText: /^3 days$/ }).first())).toEqual([
    "3 days",
  ]);
  // Words with no number still break at their spaces: a pixel narrower than
  // itself, the last word goes to the next line.
  await page.goto("/es/learn/workflows-and-activities/recap/");
  const words = main.locator("code", { hasText: /^not worth it$/ });
  await words.evaluate((code) => {
    code.style.display = "inline-block";
    code.style.width = `${code.getBoundingClientRect().width - 1}px`;
  });
  expect(await linesOf(words)).toEqual(["not worth", "it"]);
});

test("an address shown as a link breaks before a slash or a hyphen, never inside a word", async ({
  page,
}) => {
  const main = page.getByRole("main");
  await page.setViewportSize({ width: 320, height: 900 });
  // Each broke inside a word: ".../t" and "emporal-client", ".../types" and "cript/...".
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/learn/who-does-what/recap/`);
    // Its name is the address, as it was: no space is added between its parts.
    const client = main.getByRole("link", {
      name: "docs.temporal.io/encyclopedia/temporal-client",
      exact: true,
    });
    expect(await partsOf(client)).toEqual([
      "docs",
      ".temporal",
      ".io",
      "/encyclopedia",
      "/temporal",
      "-client",
    ]);
    expect(await linesOf(client)).toEqual(["docs.temporal.io/encyclopedia", "/temporal-client"]);
    await page.goto(`/${lang}/learn/workflows-and-activities/recap/`);
    expect(
      await linesOf(
        main.getByRole("link", { name: "docs.temporal.io/develop/typescript/workflows/basics" }),
      ),
    ).toEqual(["docs.temporal.io/develop", "/typescript/workflows/basics"]);
  }

  // The lesson's project moves to the next line whole, where it lost its last word.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/learn/workflow-id/recap/");
  const project = main.getByRole("link", { name: "examples/workflow-id", exact: true });
  expect(await partsOf(project)).toEqual(["examples", "/workflow", "-id"]);
  expect(await linesOf(project)).toEqual(["examples/workflow-id"]);
});

for (const { path, questions: asked, right } of questionPages.filter(({ slug }) => sampled(slug)))
  test(`${path} has questions with one right answer, explained either way`, async ({ page }) => {
    await page.goto(path);
    // An experiment is a group of radio buttons too, with nothing to get right.
    const questions = page.getByRole("group").filter({ has: page.locator("input[data-right]") });
    await expect(questions).toHaveCount(asked.length);
    for (const [index, question] of (await questions.all()).entries()) {
      const { options, why } = asked[index];
      // An explanation may show a history or a drawing after its first paragraph.
      const explanation = question.locator("[aria-live=polite] p:visible");
      await expect(explanation).toHaveCount(0);
      // The verdict, and not a word the explanation sets in bold.
      const verdict = question.locator("[aria-live=polite] > div > strong:visible");
      const verdicts = [];
      for (const [option, radio] of (await question.getByRole("radio").all()).entries()) {
        await radio.check();
        // Where each option has its reason, that of this one comes first.
        await expect(explanation.first()).toHaveText(why[option] ?? /\S/);
        await expect(verdict).toHaveCount(1);
        verdicts.push(await verdict.textContent());
      }
      expect(verdicts).toHaveLength(options.length);
      expect(verdicts.filter((verdict) => verdict === right)).toHaveLength(1);
    }
    // Each question keeps its own answer.
    await expect(questions.getByRole("radio", { checked: true })).toHaveCount(asked.length);
  });

// What the reader could guess by habit, without reading.
test("every question ends asking, and its right answer is not always in the same place", async ({ request }) => {
  const places: Record<string, number[]> = {};
  for (const { slug, path, questions } of questionPages.filter(({ path }) => path.startsWith("/es/"))) {
    const html = await (await request.get(path)).text();
    const asked = html.split("<fieldset").filter((group) => group.includes("data-right="));
    expect(asked, path).toHaveLength(questions.length);
    for (const group of asked) {
      expect(/<legend>([^]*?)<\/legend>/.exec(group)![1], path).toMatch(/\?”?$/);
      const right = [...group.matchAll(/data-right="(\w+)"/g)].findIndex(([, is]) => is === "true");
      (places[slug] ??= []).push(right);
    }
  }
  const all = Object.values(places).flat();
  for (const place of [0, 1, 2]) {
    const share = all.filter((right) => right === place).length / all.length;
    expect(share, `the right answer in place ${place + 1}`).toBeGreaterThan(0.25);
    expect(share, `the right answer in place ${place + 1}`).toBeLessThan(0.42);
  }
  // In no lesson with more than two questions is it always the same.
  const same = Object.entries(places).filter(([, rights]) => rights.length > 2 && new Set(rights).size === 1);
  expect(same.map(([slug]) => slug)).toEqual([]);
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  test("an answer says why that option, which one was right and what holds for all, in sight of what was tapped", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    for (const [lang, verdict, wrong, correct] of [
      ["es", "Así es.", "No es así.", "La correcta es: "],
      ["en", "That's right.", "Not quite.", "The right one is: "],
    ]) {
      const path = `/${lang}/learn/who-does-what/practice/`;
      const { options, why, right } = questionPages.find((page) => page.path === path)!.questions[0];
      await page.goto(path);
      const question = page.getByRole("group").first();
      const answer = question.locator("[aria-live=polite]");
      // Read as a whole: another wrong option changes the reason alone.
      await expect(answer).toHaveAttribute("aria-atomic", "true");
      const closing = (await answer.locator(":scope > div > p").textContent())!;
      const said = async () => (await answer.innerText()).replaceAll(nbsp, " ").split(/\n+/);
      expect(await said()).toEqual([""]);
      for (const [index, option] of options.entries()) {
        const radio = question.getByRole("radio", { name: option });
        await radio.evaluate((input) => input.scrollIntoView({ block: "center" }));
        await radio.check();
        expect(await said()).toEqual(
          index + 1 === right
            ? [verdict, why[index], closing]
            : [wrong, why[index], correct + options[right - 1], closing],
        );
        await expect(answer.locator("p:visible").first()).toBeInViewport({ ratio: 1 });
      }
      // Of the reasons, search reads that of the right option alone. It leaves
      // out the line that says which was right too, and reads the closing one.
      expect(
        await answer
          .locator("p, b")
          .evaluateAll((all) => all.map((text) => !text.closest('[data-pagefind-ignore=""]'))),
      ).toEqual([...options.map((_, index) => index + 1 === right), false, true]);
    }
  });
});

// The word of 1.4 that opens a definition, and what it opens.
const opened = (page: Page, name: string, id: string) => ({
  word: page.getByRole("button", { name, exact: true }),
  definition: page.locator(`#term-${id}`),
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  test("a word that another lesson teaches opens what the glossary says of it, and takes the focus back", async ({
    page,
  }) => {
    for (const [lang, glossary, lesson, entry] of [
      ["es", glossaryEs, "Se aprende en la lección 3.6", "Verlo en el glosario"],
      ["en", glossaryEn, "Taught in lesson 3.6", "See it in the glossary"],
    ] as const) {
      await page.goto(`/${lang}/learn/workflow-id/explanation/`);
      const { word, definition } = opened(page, "Continue-As-New", "continue-as-new");
      const codec = opened(page, "Payload Codec", "payload-codec");
      await expect(definition).toBeHidden();
      // With the keyboard: it opens, its links come next, and Escape closes it.
      await word.focus();
      await page.keyboard.press("Enter");
      await expect(definition).toBeVisible();
      // Its first sentence, and not the ones that go further.
      const [sentence, ...more] = glossary["continue-as-new"].definition.split(". ");
      expect(more).not.toEqual([]);
      await expect(definition.locator("strong")).toHaveText("Continue-As-New");
      await expect(definition.locator("p")).toHaveText(`${sentence}.`);
      // It has the focus: a screen reader says both without looking for them.
      await expect(definition).toBeFocused();
      await expect(definition).toHaveRole("group");
      await expect(definition).toHaveAccessibleName("Continue-As-New");
      await expect(definition).toHaveAccessibleDescription(`${sentence}.`);
      const links = definition.getByRole("link");
      await expect(links).toHaveText([lesson, entry]);
      expect(await hrefs(definition)).toEqual([
        `/${lang}/learn/continue-as-new/`,
        `/${lang}/reference/glossary/#continue-as-new`,
      ]);
      await page.keyboard.press("Tab");
      await expect(links.first()).toBeFocused();
      // The box is no stop of the Tab key: from the word it goes to the links.
      await page.keyboard.press("Shift+Tab");
      await expect(word).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(links.first()).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(definition).toBeHidden();
      await expect(word).toBeFocused();
      // With a click, and another word closes the one before. Names look like code.
      await word.click();
      await expect(definition).toBeVisible();
      await codec.word.click();
      await expect(definition).toBeHidden();
      await expect(codec.definition.locator("code")).toHaveText(["encode", "decode"]);
    }
  });
});

test("the comma or the full stop after a word that opens a definition does not start a line alone", async ({
  page,
}) => {
  for (const [path, marks] of [
    ["/es/learn/idempotency/explanation/", [",", "."]],
    ["/en/learn/first-five-alerts/", [","]],
  ] as const) {
    await page.goto(path);
    const found = await page.locator("[popovertarget]").evaluateAll((words) => {
      const after: string[] = [];
      const alone: string[] = [];
      for (const word of words) {
        const text = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        text.currentNode = word;
        while (text.nextNode() && word.contains(text.currentNode));
        const mark = text.currentNode.textContent![0];
        if (!/[,.;:)]/.test(mark)) continue;
        after.push(mark);
        // In a paragraph of any width, it is on the line where the word ends.
        const range = document.createRange();
        range.setStart(text.currentNode, 0);
        range.setEnd(text.currentNode, 1);
        const paragraph = word.closest<HTMLElement>("p, li, [role=note]")!;
        for (let width = 240; width <= 640; width += 2) {
          paragraph.style.width = `${width}px`;
          if (range.getBoundingClientRect().top > word.getBoundingClientRect().bottom - 4)
            alone.push(`${mark} after ${word.textContent} at ${width}px`);
        }
      }
      return { after, alone };
    });
    expect(found).toEqual({ after: marks, alone: [] });
  }
});

test("a definition takes the focus in a page that a link of the site opened too, and leads to its lesson", async ({
  page,
}) => {
  let loaded = 0;
  page.on("load", () => loaded++);
  await page.goto("/es/learn/workflow-id/practice/");
  // The browser makes the next page: it does not come as HTML.
  const stages = page.getByRole("navigation", { name: "Etapas de la lección" });
  await stages.getByRole("link", { name: "Explicación" }).click();
  const { word, definition } = opened(page, "Continue-As-New", "continue-as-new");
  await word.click();
  await expect(definition).toBeFocused();
  // After a click, with no ring around it.
  await expect(definition).toHaveCSS("outline-style", "none");
  await definition.getByRole("link", { name: "Se aprende en la lección 3.6" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(pathEs.lessons["continue-as-new"].title);
  expect(loaded).toBe(1);
});

test("a definition closes when the focus leaves it, and the focus goes where it was going", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await page.goto("/es/learn/workflow-id/explanation/");
  const { word, definition } = opened(page, "Continue-As-New", "continue-as-new");
  const links = definition.getByRole("link");
  // What the page left for a moment later has run.
  const settled = () => page.evaluate(() => new Promise((done) => setTimeout(done)));
  const open = async () => {
    await word.press("Enter");
    await expect(definition).toBeFocused();
  };

  // Forward, past its last link, to the next one of the lesson.
  await open();
  for (const link of await links.all()) {
    await page.keyboard.press("Tab");
    await settled();
    await expect(link).toBeFocused();
  }
  await page.keyboard.press("Tab");
  await expect(definition).toBeHidden();
  await expect(word.locator("xpath=following::a[1]")).toBeFocused();

  // And back, to its word.
  await open();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(definition).toBeHidden();
  await expect(word).toBeFocused();

  // A press takes the focus to the word before the click, which closes it.
  await open();
  await word.hover();
  await page.mouse.down();
  await settled();
  await page.mouse.up();
  await expect(definition).toBeHidden();

  // A window that loses the focus takes it nowhere.
  await open();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await settled();
  await expect(definition).toBeVisible();
  expect(errors).toEqual([]);
});

test("a definition opens beside its word, whole on the screen, and in the middle where they cannot be tied", async ({
  page,
}) => {
  for (const [lang, width, height] of [
    ["es", 320, 640],
    ["en", 1280, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/${lang}/learn/workflow-id/explanation/`);
    const { word, definition } = opened(page, "Continue-As-New", "continue-as-new");
    // Under the word, and over it where there is no room under it.
    for (const [block, side] of [
      ["start", "under"],
      ["end", "over"],
    ] as const) {
      await word.evaluate((word, block) => word.scrollIntoView({ block }), block);
      await word.click();
      await expect(definition).toBeInViewport({ ratio: 1 });
      const at = (await word.boundingBox())!;
      const box = (await definition.boundingBox())!;
      const gap = side === "under" ? box.y - (at.y + at.height) : at.y - (box.y + box.height);
      expect(gap, `${side} at ${width}px`).toBeGreaterThan(0);
      expect(gap, `${side} at ${width}px`).toBeLessThan(12);
      expect(box.x, `${side} at ${width}px`).toBeLessThan(at.x + at.width);
      expect(box.x + box.width, `${side} at ${width}px`).toBeGreaterThan(at.x);
      await page.keyboard.press("Escape");
    }
    await word.click();
    // Its two links share a line where they fit, and each has its own on a phone.
    const [first, second] = await definition
      .getByRole("link")
      .evaluateAll((links) => links.map((link) => link.getBoundingClientRect()));
    if (width === 320) expect(second.top).toBeGreaterThan(first.bottom);
    else expect(second.top).toBe(first.top);
    const { violations } = await new AxeBuilder({ page }).setLegacyMode().analyze();
    expect(violations, `at ${width}px`).toEqual([]);
    // A browser that knows no areas, and one that does not tie a popover to the
    // button that opens it.
    for (const untied of ["position-area: none", "position-anchor: --none"]) {
      await definition.evaluate((element, untied) => (element.style.cssText = untied), untied);
      const middle = (await definition.boundingBox())!;
      const where = `${untied} at ${width}px`;
      expect(Math.abs(middle.x * 2 + middle.width - width), where).toBeLessThanOrEqual(2);
      expect(Math.abs(middle.y * 2 + middle.height - height), where).toBeLessThanOrEqual(2);
    }
  }
});

test("each word that a lesson marks opens its own definition, out of its paragraph and of search", async ({
  page,
}) => {
  await page.goto("/es/");
  // The pages as they are published, all of them from this one.
  const pages = await page.evaluate(
    (paths) =>
      Promise.all(
        paths.map(async (path) => {
          const html = await (await fetch(path)).text();
          const page = new DOMParser().parseFromString(html, "text/html");
          return {
            path,
            words: [...page.querySelectorAll("[popovertarget]")].map((word) =>
              word.getAttribute("popovertarget"),
            ),
            definitions: [...page.querySelectorAll('main > [popover][data-pagefind-ignore=""]')].map(
              ({ id }) => id,
            ),
          };
        }),
      ),
    termPages.map(({ path }) => path),
  );
  expect(pages).toEqual(
    termPages.map(({ path, terms }) => {
      const targets = terms.map((id) => `term-${id}`);
      return { path, words: targets, definitions: [...new Set(targets)] };
    }),
  );
});

// What the tab remembers: by question, the options that were opened, all of
// them by their place in the page.
const saved = (page: Page) => page.evaluate(() => sessionStorage.getItem("perdura.answers"));
const option = (page: Page, group: number, index: number) =>
  page.locator("fieldset").nth(group).getByRole("radio").nth(index);
// The options that were opened, and the case that starts chosen: each of these
// pages has one. The page marks them once its scripts run.
const marked = (page: Page) => page.locator("fieldset [data-seen]");
const answerable = async (page: Page, path: string) => {
  await page.goto(path);
  await expect(marked(page)).toHaveCount(1);
};

// On a slow network the scripts arrive long after the page was drawn: here,
// when the function that this gives is called.
const holdScripts = async (page: Page) => {
  let arrive = () => {};
  const wait = new Promise<void>((resolve) => (arrive = resolve));
  await page.route("**/*.js", async (route) => {
    await wait;
    await route.continue();
  });
  return arrive;
};

test("what was chosen is there again after another stage and after a reload, and it is not announced", async ({
  page,
}) => {
  // Each change of a region that announces, in every page that loads.
  await page.addInitScript(() => {
    const regions: string[] = [];
    Object.assign(globalThis, { regions });
    new MutationObserver((changes) =>
      regions.push(...changes.map(({ target }) => (target as Element).getAttribute("aria-live")!)),
    ).observe(document, { subtree: true, attributeFilter: ["aria-live"] });
  });
  const regions = () => page.evaluate(() => (globalThis as unknown as { regions: string[] }).regions);

  // A question, and a group of three cases, which are all opened. The first one
  // starts chosen, which is nothing to remember.
  await answerable(page, "/es/learn/workflow-id/practice/");
  for (const index of [2, 1, 2]) await option(page, 0, index).check();
  for (const index of [2, 0, 1]) await option(page, 2, index).check();
  const kept = JSON.stringify({ "workflow-id/practice": { 0: [1, 2], 2: [2, 0, 1] } });
  expect(await saved(page)).toBe(kept);
  // What is chosen, and the cases that show they were opened.
  const state = () =>
    page
      .locator("fieldset label")
      .evaluateAll((labels) =>
        labels.map((label) => [
          label.querySelector("input")!.checked,
          getComputedStyle(label.lastElementChild!).visibility,
        ]),
      );
  const before = await state();
  expect(before.map(([checked]) => checked)).toEqual([
    ...[false, false, true],
    ...[false, false, false],
    ...[false, true, false],
  ]);
  expect(await regions()).toEqual([]);

  const stages = page.getByRole("navigation", { name: "Etapas de la lección" });
  await stages.getByRole("link", { name: "Explicación" }).click();
  await expect(page).toHaveURL(/\/explanation\/$/);
  await stages.getByRole("link", { name: "Práctica" }).click();
  await expect(page).toHaveURL(/\/practice\/$/);
  await expect.poll(state).toEqual(before);
  // Both say nothing while they come back. After that, they announce again.
  await expect.poll(regions).toEqual(["off", "off", "polite", "polite"]);
  await page.reload();
  await expect.poll(state).toEqual(before);
  // Loaded again, the page has them from the start: there is nothing to silence.
  expect(await regions()).toEqual([]);
  expect(await saved(page)).toBe(kept);
});

test("an answer given while the page loads wins over the one of before", async ({ page }) => {
  await answerable(page, "/es/learn/timeouts/practice/");
  await option(page, 0, 0).check();
  await option(page, 1, 1).check();
  const arrive = await holdScripts(page);
  await page.reload({ waitUntil: "domcontentloaded" });
  // Both are back before any script arrives.
  await expect(option(page, 0, 0)).toBeChecked();
  await expect(option(page, 1, 1)).toBeChecked();
  await option(page, 0, 1).check();
  // The case that starts chosen is a choice too, and this question had no answer.
  await option(page, 1, 0).check();
  await option(page, 2, 2).check();
  arrive();
  await expect
    .poll(() => saved(page))
    .toBe(JSON.stringify({ "timeouts/practice": { 0: [0, 1], 1: [1, 0], 2: [2] } }));
  for (const [group, index] of [[0, 1], [1, 0], [2, 2]])
    await expect(option(page, group, index)).toBeChecked();
});

test("what was answered is answered in the other language too", async ({ page }) => {
  await answerable(page, "/es/learn/timeouts/practice/");
  await option(page, 0, 1).check();
  await option(page, 1, 1).check();
  await page.getByRole("link", { name: "EN, English" }).click();
  await expect(page).toHaveURL("/en/learn/timeouts/practice/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  for (const group of [0, 1]) await expect(option(page, group, 1)).toBeChecked();
  // Both cases of the group, and the one option opened of the question.
  await expect(marked(page)).toHaveCount(3);
  await expect(page.locator("fieldset strong:visible")).toHaveText("Not quite.");
});

test("a page that was answered does not move when it is loaded again", async ({ page }) => {
  await page.addInitScript(() => {
    const moved: number[] = [];
    Object.assign(globalThis, { moved });
    new PerformanceObserver((shifts) =>
      moved.push(...shifts.getEntries().map((shift) => (shift as unknown as { value: number }).value)),
    ).observe({ type: "layout-shift", buffered: true });
  });
  // Until what the page has now was drawn, and measured.
  const drawn = () =>
    page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done)))),
    );
  await answerable(page, "/es/learn/timeouts/practice/");
  const asked = page.locator("fieldset");
  for (const group of await asked.all()) await group.getByRole("radio").last().check();
  const all = await marked(page).count();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await asked.first().evaluate((group) => group.scrollIntoView());
    const arrive = await holdScripts(page);
    await page.reload({ waitUntil: "domcontentloaded" });
    await drawn();
    arrive();
    await expect(marked(page)).toHaveCount(all);
    await drawn();
    const moved = await page.evaluate(() => (globalThis as unknown as { moved: number[] }).moved);
    expect(moved, `at ${width}px`).toEqual([]);
  }
});

test("the arrows go through the options of a question, and only Space or Enter answers it", async ({
  page,
}) => {
  await answerable(page, "/es/learn/timeouts/practice/");
  const question = page.locator("fieldset").first();
  const chosen = question.getByRole("radio", { checked: true });
  const verdict = question.locator("strong:visible");
  await option(page, 0, 0).focus();
  // After the last one comes the first, both ways, as the browser does it.
  for (const [key, index] of [
    ["ArrowDown", 1],
    ["ArrowRight", 2],
    ["ArrowDown", 0],
    ["ArrowUp", 2],
    ["ArrowLeft", 1],
    // With one of these an arrow is the browser's: Alt and left go back a page.
    ["Alt+ArrowDown", 1],
    ["Control+ArrowDown", 1],
    ["Meta+ArrowDown", 1],
  ] as const) {
    await page.keyboard.press(key);
    await expect(option(page, 0, index), key).toBeFocused();
  }
  await expect(chosen).toHaveCount(0);
  await expect(verdict).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(option(page, 0, 1)).toBeChecked();
  await expect(verdict).toHaveText("No es así.");
  await page.keyboard.press("ArrowDown");
  await expect(option(page, 0, 2)).toBeFocused();
  await expect(option(page, 0, 1)).toBeChecked();
  await page.keyboard.press("Enter");
  await expect(option(page, 0, 2)).toBeChecked();
  await expect(verdict).toHaveText("Así es.");
  // Tab leaves it. In a group of cases, to choose is to look: an arrow does.
  await page.keyboard.press("Tab");
  await expect(option(page, 1, 0)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(option(page, 1, 1)).toBeChecked();
});

test("a question works with anything saved in the place of its answers, or with nothing", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await page.goto("/es/learn/who-does-what/practice/");
  const radios = page.locator("fieldset").getByRole("radio");
  const chosen = page.getByRole("radio", { checked: true });
  for (const garbage of [
    // An option and a question that are gone, and what is not a list.
    JSON.stringify({ "who-does-what/practice": { 0: [9], 9: [0], 2: 1 } }),
    "{",
  ]) {
    await page.evaluate((garbage) => sessionStorage.setItem("perdura.answers", garbage), garbage);
    await page.reload();
    await radios.last().check();
    await expect.poll(() => saved(page)).toMatch(/"2":\[2\]/);
    await expect(chosen).toHaveCount(1);
  }
  // A browser can refuse to give the storage at all.
  await page.addInitScript(() =>
    Object.defineProperty(globalThis, "sessionStorage", {
      get: () => {
        throw new Error("blocked");
      },
    }),
  );
  await page.reload();
  await radios.first().check();
  await expect(page.locator("fieldset strong:visible")).toHaveText("No es así.");
  await expect(chosen).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("the right answers are the right ones, and names look like code", async ({ page }) => {
  for (const [path, answers] of [
    [
      "/es/learn/who-does-what/practice/",
      [
        "Termina bien y la reparación queda pedida.",
        "Sigue esperando, y no aparece ningún error.",
        "El Worker, en cuanto pregunta.",
      ],
    ],
    [
      "/es/learn/who-does-what/recap/",
      [
        "En el Worker, que llama a ese sistema.",
        "Sigue sin la API.",
        "Sí: es él quien se conecta al servicio.",
      ],
    ],
    [
      "/es/learn/first-workflow/practice/",
      ["85 USD.", "Se queda esperando.", "Ninguna."],
    ],
    [
      "/es/learn/first-workflow/recap/",
      [
        "El servidor de desarrollo, el Worker y el Client, los tres en tu máquina.",
        "Porque pide que se ejecute la Activity en vez de ejecutarla.",
        "Unas veces 85 USD y otras 95 USD: depende del Worker.",
      ],
    ],
    [
      "/es/learn/workflows-and-activities/practice/",
      ["Tres.", "Una.", "Se detiene ahí hasta que corrijas el código."],
    ],
    [
      "/es/learn/workflows-and-activities/recap/",
      [
        "En el Workflow.",
        "Cobra otra vez.",
        "No: corre dentro del Workflow y no es una Activity.",
      ],
    ],
    [
      "/es/learn/read-an-event-history/practice/",
      [
        "TimerFired, cuando pasen los dos días.",
        "Que orderPart no terminó.",
        "El repuesto ya no se fabrica.",
      ],
    ],
    [
      "/es/learn/read-an-event-history/recap/",
      [
        "Nada: está esperando.",
        "Tres intentos no salieron bien y el cuarto sí.",
        "Que haya un Worker corriendo en esa Task Queue.",
      ],
    ],
    [
      "/es/learn/replay-and-determinism/recap/",
      [
        "Porque un Worker las retomó el jueves.",
        "Quedan trabadas cuando un Worker las retoma.",
        "Sigue, con el presupuesto que ya tenía.",
      ],
    ],
    [
      "/es/learn/half-finished-process/practice/",
      [
        "Crea un segundo presupuesto.",
        "El aviso sale con un día de atraso.",
        "Agrega el mismo aviso por segunda vez.",
      ],
    ],
  ] as const) {
    await page.goto(path);
    for (const [index, answer] of answers.entries())
      await page.locator("fieldset").nth(index).getByRole("radio", { name: answer }).check();
    await expect(page.locator("fieldset strong:visible")).toHaveText(Array(3).fill("Así es."));
  }
  await expect(page.locator("legend").first().locator("code")).toHaveText([
    "createQuote",
    "db.save",
  ]);
});

test("a right answer and a wrong one differ in their mark, their stroke and their words", async ({
  page,
}) => {
  // A drawing as the page has it, and its size before any style.
  const drawing = (svg: Locator) =>
    svg.evaluate((element) =>
      ["viewBox", "width", "height"]
        .map((name) => element.getAttribute(name))
        .concat(element.innerHTML),
    );
  // One drawing for one meaning: the marks a timeline uses for finished and failed.
  await page.goto("/es/learn/durable-execution/explanation/");
  const done = await drawing(page.locator("li[data-as=done] svg").first());
  const failed = await drawing(page.locator("li[data-as=failed] svg").first());
  for (const [path, right, wrong] of [
    ["/es/learn/who-does-what/practice/", "Así es.", "No es así."],
    ["/en/learn/who-does-what/practice/", "That's right.", "Not quite."],
  ] as const) {
    await page.goto(path);
    const question = page.locator("fieldset").first();
    const answer = question.locator("[aria-live=polite] > div");
    const verdict = answer.locator(":scope > strong:visible");
    const seen = async () => ({
      words: await verdict.textContent(),
      mark: await drawing(verdict.locator("svg")),
      // The mark comes before the words: the first node, text included.
      first: await verdict.evaluate((element) => element.firstChild!.nodeName),
      stroke: await answer.evaluate((element) => getComputedStyle(element).borderStyle),
      // How they are painted: the stroke of the box and the mark in the colour
      // of the words, a disc filled with it, and its check in the colour of the
      // box, so that it shows on the disc.
      paint: await verdict.locator("svg").evaluate((svg) => {
        const box = getComputedStyle(svg.closest("[aria-live] > div")!);
        const paint = (name: string) => {
          const shape = svg.querySelector(`[data-${name}]`);
          return shape && getComputedStyle(shape);
        };
        return {
          box: box.borderTopColor === box.color,
          mark: getComputedStyle(svg).stroke === box.color,
          disc: paint("fill")?.fill === box.color,
          check: paint("cut")?.stroke === box.backgroundColor,
        };
      }),
    });
    await question.locator("input[data-right=false]").first().check();
    // A cross in an empty circle, with no disc and no check.
    expect(await seen()).toEqual({
      words: wrong,
      mark: failed,
      first: "svg",
      stroke: "dashed",
      paint: { box: true, mark: true, disc: false, check: false },
    });
    await question.locator("input[data-right=true]").check();
    expect(await seen()).toEqual({
      words: right,
      mark: done,
      first: "svg",
      stroke: "solid",
      paint: { box: true, mark: true, disc: true, check: true },
    });
    // The words already say it to a screen reader.
    await expect(answer.locator("svg")).toHaveCount(2);
    for (const mark of await answer.locator("svg").all())
      await expect(mark).toHaveAttribute("aria-hidden", "true");
  }
  // Forced colours paint the disc in the colour of the text: the check must
  // not be painted alike, or only a disc is left.
  await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
  const mark = page.locator("fieldset").first().locator("strong:visible svg");
  const [disc, check] = await mark.evaluate((element) => [
    getComputedStyle(element.querySelector("[data-fill]")!).fill,
    getComputedStyle(element.querySelector("[data-cut]")!).stroke,
  ]);
  expect(check).not.toBe(disc);
});

test("code in the words of an answer or of a panel sits on a chip, and in a legend it is bare", async ({
  page,
}) => {
  // Its background, and its padding in ems of its own size.
  const chip = (code: Locator) =>
    code.evaluate((element) => {
      const { backgroundColor, paddingTop, paddingLeft, fontSize } = getComputedStyle(element);
      const em = (length: string) => (parseFloat(length) / parseFloat(fontSize)).toFixed(2);
      return [backgroundColor, em(paddingTop), em(paddingLeft)];
    });
  const tint = "rgb(224, 239, 250)";
  await page.goto("/es/learn/workflows-and-activities/practice/");
  const question = page.locator("fieldset").first();
  await question.getByRole("radio").first().check();
  // The box is white in every stage: the chip is the one of a paragraph on a
  // white page.
  expect(await chip(question.locator("[aria-live=polite] p code").first())).toEqual([
    tint,
    "0.10",
    "0.25",
  ]);
  expect(await chip(question.locator("legend code").first())).toEqual([
    "rgba(0, 0, 0, 0)",
    "0.00",
    "0.00",
  ]);
  // The name of a choice is a label too.
  await page.goto("/es/learn/schedules/practice/");
  const overlap = page.getByRole("group", { name: "¿Qué Overlap Policy tiene el Schedule?" });
  expect(await chip(overlap.locator("label code").first())).toEqual([
    "rgba(0, 0, 0, 0)",
    "0.00",
    "0.00",
  ]);

  // A panel lies on the page: its chip is the one of the paragraphs around it.
  await page.goto("/es/learn/signal-query-update/practice/");
  const [paragraph] = await chip(page.getByRole("main").locator("p > code").first());
  const panel = page.getByRole("group", { name: "¿Qué le enviás a la reparación 17?" });
  expect(await chip(panel.locator("[aria-live=polite] p code").first())).toEqual([
    paragraph,
    "0.10",
    "0.25",
  ]);
});

test("a question leaves no word alone on its last line, and a history stands apart from its answer", async ({
  page,
}) => {
  // The line of each of the last two words of a text.
  const lines = (text: Locator) =>
    text.evaluate((element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let last = walker.currentNode;
      while (walker.nextNode()) last = walker.currentNode;
      const text = last.textContent!;
      const words = text.trim().split(" ").slice(-2);
      return words.map((word) => {
        const range = document.createRange();
        range.setStart(last, text.lastIndexOf(word));
        range.setEnd(last, text.lastIndexOf(word) + word.length);
        return range.getBoundingClientRect().top;
      });
    });
  await page.setViewportSize({ width: 390, height: 900 });
  // A question, which left "repair?" alone at this width.
  await page.goto("/en/learn/who-does-what/practice/");
  const [the, repair] = await lines(
    page.locator("legend").filter({ hasText: "What happens to the repair?" }),
  );
  expect(repair).toBe(the);
  // And the question of a group of options, which left "have?" alone.
  await page.goto("/en/learn/schedules/practice/");
  const [schedule, have] = await lines(
    page.locator("legend").filter({ hasText: "Which Overlap Policy does the Schedule have?" }),
  );
  expect(have).toBe(schedule);
  // On a small phone, the line that counts its cases left "compare." alone.
  await page.setViewportSize({ width: 320, height: 900 });
  const [and, compare] = await lines(page.getByText("Open them all and compare."));
  expect(compare).toBe(and);
  await page.setViewportSize({ width: 390, height: 900 });

  // As in the lesson, 1.25rem between a paragraph and the figure under it.
  await page.goto("/es/learn/continue-as-new/practice/");
  const question = page.locator("fieldset").first();
  await question.locator("input[data-right=true]").check();
  const answer = question.locator("[aria-live=polite] > div");
  const paragraph = (await answer.locator(":scope > p").boundingBox())!;
  const figure = (await answer.locator(":scope > figure").boundingBox())!;
  expect(figure.y - (paragraph.y + paragraph.height)).toBe(20);

  // The line that question 3 says someone deletes is pointed out in its code.
  const deleted = page
    .getByRole("figure", { name: "workflows.ts deviceFileWorkflow", exact: true })
    .locator("pre code > span:has([role=img])");
  expect(await deleted.allTextContents()).toEqual(["  await condition(allHandlersFinished);\n"]);
  await expect(deleted.getByRole("img")).toHaveAccessibleName("borrada");
});

test("the pieces sit on the side of the line where they live", async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/es/learn/durable-execution/");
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
  // The map takes the whole width.
  expect(await left("Activity")).toBeGreaterThan((await left("Workflow")) + 400);
});

test("a sentence that leads into a question sits with it, and a figure has room under it", async ({
  page,
}) => {
  // The space above an element of the lesson and below it.
  const space = (text: string | RegExp) =>
    page
      .getByRole("main")
      .getByText(text, { exact: true })
      .evaluate((element) => {
        const box = element.getBoundingClientRect();
        return {
          above: box.top - element.previousElementSibling!.getBoundingClientRect().bottom,
          below: element.nextElementSibling!.getBoundingClientRect().top - box.bottom,
        };
      });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, text] of [
      ["/es/learn/schedules/practice/", "Son ejecuciones reales, en las que un minuto duró un segundo:"],
      [
        "/en/learn/cancel-or-terminate/practice/",
        "These are runs recorded on a real server: see how each one closes and whether it releases the part.",
      ],
      [
        "/es/learn/replay-in-ci/practice/",
        "Estas son las salidas de los dos tests en cada caso, para que las reconozcas en tu consola:",
      ],
    ]) {
      await page.goto(path);
      const { above, below } = await space(text);
      expect(below, `${path} at ${width}px`).toBeLessThan(above);
    }
    await page.goto("/es/learn/durable-timers/explanation/");
    // Below the dark band of the timeline, and below the paragraph under it.
    const afterFigure = await space(/^sleep no espera dentro de tu proceso\./);
    const afterParagraph = await space("De ahí salen tres reglas:");
    expect(afterFigure.above, `at ${width}px`).toBeGreaterThan(afterParagraph.above);
  }
});

for (const path of ["/es/path/", "/en/path/"])
  test(`${path} is accessible and fits on a phone and a desktop`, ({ page }) => fits(page, path));

for (const { slug, number } of lessons.filter(({ slug }) => sampled(slug)))
  test(`${number} is accessible and fits on a phone and a desktop, in every stage and language`, async ({
    page,
  }) => {
    for (const lang of ["es", "en"])
      for (const stage of stages) await fits(page, `/${lang}/learn/${slug}/${stage}`);
  });
