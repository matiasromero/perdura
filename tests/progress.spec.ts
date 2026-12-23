import type { Page } from "@playwright/test";
import { lessons, path } from "../src/content/path";
import { pathEn } from "../src/content/path.en";
import { pathEs } from "../src/content/path.es";
import { alreadyDone, expired, full, room, rows, signIn, starts, stored } from "./people";
import { expect, fits, hrefs, painted, test } from "./test";

const slugs = lessons.map(({ slug }) => slug);
const [first, second, third] = slugs;
const navy = "rgb(4, 41, 92)";

const complete = async (page: Page, slug: string, lang = "es") => {
  await page.goto(`/${lang}/learn/${slug}/recap/`);
  await page.getByRole("button", { name: lang === "es" ? "Marcar la lección como completada" : "Mark the lesson as completed" }).click();
};

// The line that says a lesson is saved, at the end of its recap.
const savedLine = (page: Page) =>
  page.getByRole("paragraph").filter({ hasText: /^(Completaste esta lección|You completed this lesson)\./ });

// The home page's two ways into the path, or to the diploma.
const start = (page: Page) =>
  page.getByRole("main").getByRole("link", { name: /^(Empezar|Continuar|Start|Continue): |^(Ver tu|See your) diploma$/ });

// Without JavaScript from the site: only what the HTML does by itself.
const chunks = /\/_next\/static\/chunks\/[^?]*\.js(\?|$)/;
const withoutScripts = (page: Page) => page.route(chunks, (route) => route.abort());

test("a lesson completed without an account is saved in this browser, by its id", async ({ page }) => {
  // Without an account there is no one to ask: the server hears nothing.
  const asked: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/")) asked.push(request.url());
  });
  await complete(page, first);
  const saved = savedLine(page);
  await expect(saved).toHaveText("Completaste esta lección. Guardado en este navegador. Llevás 1 de 35.");
  // The button gives way to the line that says so, and the focus goes with it.
  await expect(saved).toBeFocused();
  await expect(page.getByRole("button", { name: "Marcar la lección como completada" })).toHaveCount(0);
  // Dark blue: saved. Under it, the line of the path, with this lesson filled in.
  await expect(saved.locator("..")).toHaveCSS("background-color", navy);
  await expect(saved.locator("..").locator("i[data-done]")).toHaveCount(1);
  const { owner, done, pending } = await stored(page);
  expect([owner, Object.keys(done), pending]).toEqual([null, [first], []]);
  expect(Date.now() - Date.parse(done[first])).toBeLessThan(60_000);

  // Still done after a reload, and in the other language too.
  await page.goto(`/en/learn/${first}/recap/`);
  await expect(page.getByText("You completed this lesson. Saved in this browser.")).toBeVisible();
  // A lesson not done yet has its button, at the end of its recap only.
  await page.goto(`/en/learn/${second}/recap/`);
  await expect(page.getByRole("button", { name: "Mark the lesson as completed" })).toBeVisible();
  await page.getByRole("link", { name: "Back to the explanation" }).click();
  await expect(page).toHaveURL(new RegExp(`/en/learn/${second}/explanation/$`));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark the lesson as completed" })).toHaveCount(0);
  expect(asked).toEqual([]);
});

const button = (page: Page) => page.getByRole("button", { name: "Marcar la lección como completada" });

test("a recap has one main button: the one that completes the lesson and, once pressed, the way on", async ({ page }) => {
  await page.goto(`/es/learn/${first}/recap/`);
  const forward = page.getByRole("navigation", { name: "Continuar" }).getByRole("link").first();
  const place = await forward.boundingBox();
  const clear = "rgba(0, 0, 0, 0)";
  await expect(button(page)).toHaveCSS("background-color", navy);
  await expect(forward).toHaveCSS("background-color", clear);
  await expect(forward).toHaveCSS("color", navy);
  await button(page).click();
  await expect(forward).not.toHaveCSS("background-color", clear);
  await expect(forward).toHaveCSS("color", "rgb(255, 255, 255)");
  expect((await forward.boundingBox())!.height).toBe(place!.height);
  // It is still so when the page is opened again.
  await page.reload();
  await expect(savedLine(page)).toBeVisible();
  await expect(forward).not.toHaveCSS("background-color", clear);
});

test("two tabs complete a lesson each: neither is lost, and a path already open shows both", async ({ page, context }) => {
  const other = await context.newPage();
  // Each tab read the progress before the other one changed it.
  await Promise.all([page.goto(`/es/learn/${first}/recap/`), other.goto(`/es/learn/${second}/recap/`)]);
  await expect(button(page)).toBeVisible();
  await button(other).click();
  await button(page).click();
  await expect(button(page)).toHaveCount(0);
  expect(Object.keys((await stored(page)).done)).toEqual([second, first]);

  await page.goto("/es/path/");
  await expect(page.getByText("2 de 35 lecciones completadas · Guardado en este navegador", { exact: true })).toBeVisible();
  await complete(other, third);
  // Without loading it again.
  await expect(page.getByText("3 de 35 lecciones completadas · Guardado en este navegador", { exact: true })).toBeVisible();
  // All of it cleared there, as the browser's settings do.
  await other.evaluate(() => localStorage.clear());
  await expect(page.getByText("0 de 35 lecciones completadas · Guardado en este navegador", { exact: true })).toBeVisible();
});

test("a change starts from what the browser holds, even if this page did not hear of it", async ({ page }) => {
  await page.goto(`/es/learn/${first}/recap/`);
  await expect(button(page)).toBeVisible();
  // No event reaches the page that writes: as if it had been away.
  const elsewhere = (slug: string) =>
    page.evaluate((slug) => {
      const progress = JSON.parse(localStorage.getItem("perdura.progress") ?? '{"owner":null,"done":{},"pending":[]}');
      progress.done[slug] = "2026-01-02T03:04:05.000Z";
      localStorage.setItem("perdura.progress", JSON.stringify(progress));
    }, slug);
  await elsewhere(second);
  await button(page).click();
  await elsewhere(third);
  await page.getByRole("button", { name: "No, gracias" }).click();
  const { done, dismissed } = await stored(page);
  expect([Object.keys(done), dismissed]).toEqual([[second, first, third], true]);
});

test("a lesson the browser cannot keep says so, and stays beside those of another tab once there is room", async ({ page, context }) => {
  const other = await context.newPage();
  await Promise.all([page.goto(`/es/learn/${first}/recap/`), other.goto(`/es/learn/${second}/recap/`)]);
  await expect(button(page)).toBeVisible();
  await full(page);
  await button(page).click();
  const lost = "Este navegador no lo pudo guardar: se pierde al cerrar la página.";
  await expect(savedLine(page)).toHaveText(`Completaste esta lección. ${lost} Llevás 1 de 35.`);
  // Dark blue is for what is saved.
  const block = savedLine(page).locator("..");
  await expect(block).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(block).toHaveCSS("border-top-style", "dashed");
  expect(await stored(page)).toBeNull();
  await button(other).click();
  await expect(savedLine(page)).toHaveText(`Completaste esta lección. ${lost} Llevás 2 de 35.`);
  // The next change takes both.
  await room(page);
  await page.getByRole("button", { name: "No, gracias" }).click();
  await expect(savedLine(page)).toHaveText("Completaste esta lección. Guardado en este navegador. Llevás 2 de 35.");
  await expect(block).toHaveCSS("background-color", navy);
  expect(Object.keys((await stored(page)).done)).toEqual([first, second]);
  // From then on, what the browser holds is all there is.
  await other.evaluate(() => localStorage.clear());
  await expect(button(page)).toBeVisible();
});

test("every page says that the progress is nowhere, if the browser keeps nothing", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("It is full.", "QuotaExceededError");
    };
  });
  const lost = "This browser could not keep it: it is lost when you close the page";
  await complete(page, first, "en");
  await expect(savedLine(page)).toHaveText(`You completed this lesson. ${lost}. That is 1 of 35.`);
  // By its links, a page of the site opens without closing the one before.
  const header = page.getByRole("banner");
  for (const link of ["Perdura", "Path"]) {
    await header.getByRole("link", { name: link }).click();
    await expect(page.getByText(`1 of 35 lessons completed · ${lost}`, { exact: true }), link).toBeVisible();
  }
  // This page asks the server first, and the first answer of all takes longer.
  const answer = page.waitForResponse("**/api/progress");
  await header.getByRole("link", { name: "Sign in" }).click();
  await answer;
  const kept = page.getByRole("region", { name: "Your progress" }).getByText(lost, { exact: true });
  await expect(kept).toBeVisible();
  // The tick is for what is saved.
  await expect(kept.locator("svg")).toHaveCount(1);
  await expect(kept.locator("svg path")).toHaveCount(0);
});

test("anything else the browser holds in the place of the progress counts as none", async ({ page }) => {
  await page.goto("/es/path/");
  const done = { [first]: "2026-01-02T03:04:05.000Z" };
  for (const other of [
    "not JSON",
    "7",
    JSON.stringify({ owner: {}, done, pending: [] }),
    JSON.stringify({ owner: "someone", done: null, pending: [] }),
    JSON.stringify({ owner: "someone", done, pending: 7 }),
  ]) {
    await page.evaluate((other) => localStorage.setItem("perdura.progress", other), other);
    await page.reload();
    await expect(
      page.getByText("0 de 35 lecciones completadas · Guardado en este navegador", { exact: true }),
      other,
    ).toBeVisible();
  }
});

test("a lesson the site no longer has, or whose date cannot be read, counts nowhere", async ({ page }) => {
  await page.addInitScript(
    (progress) => localStorage.setItem("perdura.progress", progress),
    JSON.stringify({
      owner: null,
      done: { [first]: "2026-01-02T03:04:05.000Z", [second]: "yesterday", [third]: null, "no-such-lesson": "2026-01-02T03:04:05.000Z" },
      pending: [],
    }),
  );
  const next = `Continuar: ${pathEs.lessons[second].title}`;
  const far = page.getByText("1 de 35 lecciones completadas · Guardado en este navegador", { exact: true });
  await page.goto("/es/path/");
  await expect(far).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: "Completada" })).toHaveCount(1);
  await page.goto("/es/account/");
  await expect(page.getByText("1 de 35 lecciones completadas", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Lecciones completadas" }).getByRole("listitem")).toHaveCount(1);
  await page.goto(`/es/learn/${second}/recap/`);
  await expect(button(page)).toBeVisible();
  await page.goto(`/es/learn/${first}/recap/`);
  await expect(savedLine(page)).toContainText("Llevás 1 de 35.");
  // On the home page, by React and by the page's own script.
  await page.getByRole("banner").getByRole("link", { name: "Perdura" }).click();
  await expect(start(page)).toHaveText([next, next]);
  await expect(far).toBeVisible();
  await withoutScripts(page);
  await page.goto("/es/");
  await expect(start(page)).toHaveText([next, next]);
  await expect(far).toBeVisible();
});

test("the path shows the state of each lesson and where progress is kept", async ({ page }) => {
  await page.goto("/es/path/");
  const rows = page.getByRole("main").getByRole("listitem");
  await expect(rows.first().getByText("Sin completar")).toBeVisible();
  await expect(rows.first()).not.toHaveCSS("background-color", navy);
  await expect(page.getByText("0 de 35 lecciones completadas · Guardado en este navegador", { exact: true })).toBeVisible();

  await complete(page, second);
  await page.goto("/es/path/");
  await expect(page.getByText("1 de 35 lecciones completadas · Guardado en este navegador", { exact: true })).toBeVisible();
  const done = rows.filter({ hasText: pathEs.lessons[second].title });
  await expect(done.getByText("Completada")).toBeVisible();
  await expect(done).toHaveCSS("background-color", navy);
  // A tick inside the circle of a completed lesson, none in the others.
  await expect(done.locator("svg path")).toHaveCount(1);
  await expect(rows.first().locator("svg path")).toHaveCount(0);
  await expect(rows.first()).toContainText("Sin completar");
  await expect(rows.first()).not.toHaveCSS("background-color", navy);

  await page.goto("/en/path/");
  await expect(page.getByText("1 of 35 lessons completed · Saved in this browser", { exact: true })).toBeVisible();
  await expect(rows.filter({ hasText: pathEn.lessons[second].title })).toContainText("Completed");
  await expect(rows.first()).toContainText("Not completed");
});

for (const path of ["/es/path/", "/en/"])
  test(`${path} with progress is accessible and fits`, async ({ page }) => {
    await alreadyDone(page, slugs.slice(0, 6));
    await fits(page, path, (page) => page.getByText(/^6 (de|of) 35 /).waitFor());
  });

test("the path shows how far the reader is, level by level, and what comes next", async ({ page }) => {
  // The first six, and one further on.
  await alreadyDone(page, [...slugs.slice(0, 6), "timeouts"]);
  const main = page.getByRole("main");
  // Until it is known, nothing is said of it, and its place is kept.
  await withoutScripts(page);
  await page.goto("/es/path/");
  const level = main.getByRole("heading", { name: pathEs.levels[path[0].id].name });
  const { y: place } = (await level.boundingBox())!;
  for (const unknown of [main.getByText(/ de \d+ lecciones completadas/), main.getByText(/^Sigue/), main.locator("i")])
    await expect(unknown.filter({ visible: true })).toHaveCount(0);
  await page.unrouteAll();
  await page.goto("/es/path/");
  const next = pathEs.lessons["read-an-event-history"].title;
  await expect(main.getByText(/^Sigue: /)).toHaveText(`Sigue: 1.3 ${next}`);
  await expect(main.getByRole("link", { name: `1.3 ${next}` })).toHaveAttribute("href", "/es/learn/read-an-event-history/");
  expect((await level.boundingBox())!.y).toBe(place);
  // Only one of those not done yet comes next.
  await expect(main.getByRole("listitem").filter({ hasText: "Sin completar" })).toHaveCount(28);
  const row = main.getByRole("listitem").filter({ hasText: "es la que sigue" });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(`1.3${next}`);
  await expect(main.getByRole("region").getByRole("paragraph").filter({ hasText: /^Nivel/ })).toHaveText([
    "Nivel 0 · 4 de 4 lecciones completadas",
    "Nivel 1 · 2 de 4 lecciones completadas",
    "Nivel 2 · 1 de 6 lecciones completadas",
    "Nivel 3 · 0 de 6 lecciones completadas",
    "Nivel 4 · 0 de 5 lecciones completadas",
    "Nivel 5 · 0 de 6 lecciones completadas",
    "Nivel 6 · 0 de 4 lecciones completadas",
  ]);
  // The line of the whole path, and then the piece of each level: a segment
  // for each lesson, filled if it is done.
  const segments = main.locator("[aria-hidden] i");
  const marked = (mark: string) =>
    segments.evaluateAll((all, mark) => all.flatMap((segment, index) => (segment.matches(mark) ? [index] : [])), mark);
  await expect(segments.filter({ visible: true })).toHaveCount(70);
  const done = [0, 1, 2, 3, 4, 5, 9];
  expect(await marked("[data-done]")).toEqual([...done, ...done.map((index) => 35 + index)]);
  expect(await marked("[data-next]")).toEqual([6, 41]);

  // With forced colours, the filled segments are still told from the empty.
  await page.emulateMedia({ forcedColors: "active" });
  const line = main.locator("[aria-hidden]:has(i)").first();
  const { x, y } = (await line.boundingBox())!;
  const middles = await segments.evaluateAll((all) =>
    all.slice(8, 11).map((segment) => {
      const box = segment.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }),
  );
  const [before, filled, after] = await painted(line, middles.map((point) => ({ x: point.x - x, y: point.y - y })));
  expect(before).toBe(after);
  expect(filled).not.toBe(before);
});

test("the home page continues with the next lesson to do, from its first paint", async ({ page }) => {
  await page.goto("/es/");
  const begin = `Empezar: ${pathEs.lessons[first].title}`;
  await expect(start(page)).toHaveText([begin, begin]);

  await complete(page, first);
  await complete(page, third);
  await page.goto("/es/");
  // The first lesson not done: the second.
  const next = `Continuar: ${pathEs.lessons[second].title}`;
  await expect(start(page)).toHaveText([next, next]);
  for (const link of await start(page).all()) await expect(link).toHaveAttribute("href", `/es/learn/${second}/`);
  // Under the first one, how far the reader is.
  const far = page.getByText("2 de 35 lecciones completadas · Guardado en este navegador", { exact: true });
  await expect(far).toBeVisible();
  await expect(far.getByRole("link", { name: "2 de 35 lecciones completadas" })).toHaveAttribute("href", "/es/path/");
  await expect(far).toHaveCSS("font-size", "16px");
  const { y } = (await far.boundingBox())!;
  expect(y).toBeGreaterThan((await start(page).first().boundingBox())!.y);
  expect(y).toBeLessThan((await start(page).last().boundingBox())!.y);

  // Coming from another page of the site, React draws the link by itself.
  await page.goto(`/es/learn/${third}/recap/`);
  await page.getByRole("banner").getByRole("link", { name: "Perdura" }).click();
  await expect(page).toHaveURL(/\/es\/$/);
  await expect(start(page)).toHaveText([next, next]);
  await expect(far).toBeVisible();

  // The page's own script does it before React runs, so the link never
  // changes under the reader's eyes.
  await withoutScripts(page);
  await page.goto("/en/");
  const english = `Continue: ${pathEn.lessons[second].title}`;
  await expect(start(page)).toHaveText([english, english]);
  for (const link of await start(page).all()) await expect(link).toHaveAttribute("href", `/en/learn/${second}/`);
  await expect(page.getByText("2 of 35 lessons completed · Saved in this browser", { exact: true })).toBeVisible();
});

test("the home page says where the progress is kept, in the account or still only here", async ({ page }) => {
  // The server does not answer: what this browser holds is all there is to say.
  await page.route("**/api/progress", (route) => route.abort());
  await page.goto("/es/path/");
  for (const [pending, kept] of [
    [[], "Guardado en tu cuenta"],
    [[first], "Guardado en este navegador hasta poder guardarlo en tu cuenta"],
  ] as const) {
    await page.evaluate(
      (progress) => localStorage.setItem("perdura.progress", progress),
      JSON.stringify({ owner: "someone", done: { [first]: "2026-01-02T03:04:05.000Z" }, pending }),
    );
    const far = page.getByText(`1 de 35 lecciones completadas · ${kept}`, { exact: true });
    // By the page's own script, and by React.
    await withoutScripts(page);
    await page.goto("/es/");
    await expect(far).toBeVisible();
    await page.unroute(chunks);
    await page.goto("/es/path/");
    await page.getByRole("banner").getByRole("link", { name: "Perdura" }).click();
    await expect(page).toHaveURL(/\/es\/$/);
    await expect(far).toBeVisible();
  }
});

test("once the account's session expired, the home page and the path say so instead of counting", async ({ page }) => {
  // One lesson was completed here since: how many there are, the account knows.
  await starts(page, { ...expired, done: { [first]: "2026-01-02T03:04:05.000Z" } });
  const main = page.getByRole("main");
  for (const [lang, notice, link, button] of [
    [
      "es",
      "Tu sesión venció. Tu progreso sigue guardado en tu cuenta: entrá con Google para verlo.",
      "entrá con Google",
      "Entrar a tu cuenta",
    ],
    [
      "en",
      "Your session expired. Your progress is still saved in your account: sign in with Google to see it.",
      "sign in with Google",
      "Sign in to your account",
    ],
  ]) {
    const account = `/${lang}/account/`;
    const says = main.getByText(notice, { exact: true });
    const counts = main
      .getByText(/(lecciones completadas|lessons completed) ·|\d (lecciones completadas|lessons completed)$|^(Sigue|Next):|^(Sin completar|Not completed)/)
      .filter({ visible: true });
    const inHome = async () => {
      await expect(says).toBeVisible();
      await expect(says.getByRole("link", { name: link })).toHaveAttribute("href", account);
      // Neither of the two ways in says to start, as on a first visit.
      await expect(start(page)).toHaveCount(0);
      await expect(main.getByRole("link", { name: button })).toHaveCount(2);
      expect((await hrefs(main)).filter((href) => href === account)).toHaveLength(3);
      await expect(counts).toHaveCount(0);
    };
    // From the first paint, by the page's own script.
    await withoutScripts(page);
    await page.goto(`/${lang}/`);
    await inHome();

    await page.unroute(chunks);
    await page.goto(`/${lang}/path/`);
    await expect(says).toBeVisible();
    await expect(says.getByRole("link", { name: link })).toHaveAttribute("href", account);
    await expect(main.getByText(/^(Nivel|Level) 0 · 4 (lecciones|lessons)$/)).toBeVisible();
    await expect(main.locator("i").filter({ visible: true })).toHaveCount(0);
    await expect(counts).toHaveCount(0);
    // Only what was completed here is known.
    await expect(main.getByText(/^(Completada|Completed)$/)).toHaveCount(1);

    // And by React, coming from another page.
    await page.getByRole("banner").getByRole("link", { name: "Perdura" }).click();
    await inHome();
  }
});

test("with every lesson done, the home page and the path lead to the diploma", async ({ page }) => {
  await alreadyDone(page, slugs);
  // From the first paint, and by React, coming from another page.
  for (const scripts of ["the page's own", "React"]) {
    if (scripts !== "React") {
      await withoutScripts(page);
      await page.goto("/es/");
    } else {
      await page.unrouteAll();
      await page.goto("/es/path/");
      await page.getByRole("banner").getByRole("link", { name: "Perdura" }).click();
    }
    await expect(start(page), scripts).toHaveText(["Ver tu diploma", "Ver tu diploma"]);
    for (const link of await start(page).all()) await expect(link).toHaveAttribute("href", "/es/diploma/");
    const note = page.getByText("Completaste las 35 lecciones. Ver el camino", { exact: true });
    await expect(note).toBeVisible();
    await expect(note.getByRole("link", { name: "Ver el camino" })).toHaveAttribute("href", "/es/path/");
  }
  await page.getByRole("link", { name: "Ver el camino", exact: true }).click();
  await expect(page).toHaveURL(/\/es\/path\/$/);
  const all = page.getByRole("main").getByText("Completaste las 35 lecciones. Ver tu diploma", { exact: true });
  await expect(all).toBeVisible();
  await expect(all.getByRole("link")).toHaveAttribute("href", "/es/diploma/");
  await expect(page.getByText("es la que sigue")).toHaveCount(0);
});

test("the path ends with the diploma, from the first day to the last, and does not load it ahead", async ({ page }) => {
  const ahead: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/diploma")) ahead.push(request.url());
  });
  // All of it in sight: a link is loaded ahead when it is seen.
  await page.setViewportSize({ width: 1280, height: 6000 });
  for (const [lang, title, text, link] of [
    [
      "es",
      "Al final, tu diploma",
      "Con las 35 lecciones completadas, Worker\u00a0B firma un diploma con tu nombre, para imprimir o guardar como PDF. No tiene validez legal.",
      "Ir al diploma",
    ],
    [
      "en",
      "At the end, your diploma",
      "With all 35 lessons completed, Worker\u00a0B signs a diploma with your name, to print or save as a PDF. It has no legal standing.",
      "Go to the diploma",
    ],
  ]) {
    // Once it has loaded the last lesson, it has loaded all it was going to.
    const last = page.waitForRequest(`**/${lang}/learn/${slugs.at(-1)}/**`);
    await page.goto(`/${lang}/path/`);
    await last;
    const end = page.getByRole("main").getByRole("region").last();
    await expect(end).toHaveAccessibleName(title);
    // One paragraph and a link: it counts nothing.
    await expect(end.getByRole("paragraph")).toHaveText(text);
    await expect(end.getByRole("link")).toHaveText(link);
    await expect(end.getByRole("link")).toHaveAttribute("href", `/${lang}/diploma/`);
    await expect(end.locator("i")).toHaveCount(0);
    // The next time, with every lesson done.
    await alreadyDone(page, slugs);
  }
  expect(ahead).toEqual([]);
});

test("the path fits a phone with the text twice as large", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/path/`);
    await page.evaluate(() => void (document.documentElement.style.fontSize = "200%"));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), lang).toBeLessThanOrEqual(0);
  }
});

test("the home page starts with the first lesson for a browser with no progress", async ({ page }) => {
  await withoutScripts(page);
  await page.goto("/en/");
  const begin = `Start: ${pathEn.lessons[first].title}`;
  await expect(start(page)).toHaveText([begin, begin]);
  for (const link of await start(page).all()) await expect(link).toHaveAttribute("href", `/en/learn/${first}/`);
  // Nothing to say of a progress there is not.
  await expect(page.getByText("lessons completed")).toBeHidden();
});

test("the lesson that completes the path ends the course, whichever lesson it is", async ({ page }) => {
  // Every lesson but one that is not the last of the path.
  await alreadyDone(page, slugs.filter((slug) => slug !== "saga"));
  await page.goto("/es/learn/saga/recap/");
  const main = page.getByRole("main");
  const closing = main.getByRole("region", { name: "Ahora podés" });
  await expect(button(page)).toBeVisible();
  await expect(closing).toHaveCount(0);
  await button(page).click();
  await expect(savedLine(page)).toHaveText("Completaste esta lección. Guardado en este navegador.");
  await expect(savedLine(page)).toBeFocused();
  await expect(
    main.getByText("Con esta, las\u00a035. Ya podés tener tu diploma, con tu nombre y la firma de Worker\u00a0B.", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(main.getByRole("link", { name: "Ver tu diploma" })).toBeFocused();
  await expect(main.getByRole("link", { name: "Ver tu diploma" })).toHaveAttribute("href", "/es/diploma/");
  // What each level leaves, and the reader's own design to go on with.
  await expect(closing.getByRole("listitem")).toHaveText(
    path.map(({ id }) => `${pathEs.levels[id].name} ${pathEs.levels[id].outcome}`),
  );
  await expect(closing.getByRole("link", { name: "lección 6.4" })).toHaveAttribute(
    "href",
    "/es/learn/architecture-review/recap/#apply",
  );

  // It stays there. The end of another lesson only says they are all done.
  await fits(page, "/en/learn/saga/recap/", (page) => page.getByRole("region", { name: "Now you can" }).waitFor());
  await page.goto("/es/learn/architecture-review/recap/");
  await expect(savedLine(page)).toContainText("Llevás 35 de 35. Ver tu diploma");
  await expect(main.getByRole("link", { name: "Ver tu diploma" })).toHaveAttribute("href", "/es/diploma/");
  await expect(closing).toHaveCount(0);
  await expect(main.getByText("Esta es la última lección del camino.", { exact: true })).toBeVisible();
});

test("the last one completed ends the course by a clock that is behind too, and 6.4 leads up to its own section", async ({ page }) => {
  // The others were completed later than now, by another clock.
  await page.clock.setFixedTime("2026-01-02T03:04:05Z");
  await alreadyDone(page, slugs.slice(0, -1));
  for (const [lang, now, sentence, section] of [
    ["en", "Now you can", "To go on, review your own design, further up this page.", "Review your own design"],
    ["es", "Ahora podés", "Para seguir, revisá tu propio diseño, más arriba en esta página.", "Revisá tu propio diseño"],
  ]) {
    await complete(page, slugs.at(-1)!, lang);
    const review = page.getByRole("region", { name: now }).getByRole("paragraph");
    await expect(review).toHaveText(sentence);
    await review.getByRole("link", { name: section }).click();
    await expect(page).toHaveURL(new RegExp(`/${lang}/learn/architecture-review/recap/#apply$`));
    await expect(page.getByRole("heading", { name: section })).toBeInViewport();
    await page.evaluate(() => localStorage.clear());
  }
});

test("a lesson completed before the last one does not end the course when another tab completes it", async ({ page, context }) => {
  await alreadyDone(page, slugs.slice(2));
  await complete(page, first);
  await expect(savedLine(page)).toContainText("Llevás 34 de 35.");
  const other = await context.newPage();
  await complete(other, second);
  await expect(other.getByRole("region", { name: "Ahora podés" })).toBeVisible();
  await expect(savedLine(page)).toContainText("Llevás 35 de 35. Ver tu diploma");
  await expect(page.getByRole("region", { name: "Ahora podés" })).toHaveCount(0);
});

test("the last lesson of the path says which ones were left behind", async ({ page }) => {
  const last = slugs.at(-1)!;
  const left = lessons.filter(({ slug }) => slug === "retries" || slug === "worker-versioning");
  await alreadyDone(page, slugs.filter((slug) => slug !== last && !left.some((lesson) => lesson.slug === slug)));
  await page.goto(`/es/learn/${last}/recap/`);
  const following = page.getByRole("main").getByRole("navigation", { name: "Continuar" });
  await expect(following.getByRole("paragraph")).toHaveText("Esta es la última lección del camino. Te faltan 2 más atrás:");
  await expect(following.getByRole("listitem")).toHaveText(
    left.map(({ number, slug }) => `${number} ${pathEs.lessons[slug].title}`),
  );
  expect(await hrefs(following.getByRole("list"))).toEqual(left.map(({ slug }) => `/es/learn/${slug}/`));
  await button(page).click();
  await expect(savedLine(page)).toContainText("Llevás 33 de 35.");
  await expect(following.getByRole("listitem")).toHaveCount(2);

  // One left, and more than fit in a short list: the path, linked below, has them.
  const keep = (count: number) =>
    page.evaluate((count) => {
      const progress = JSON.parse(localStorage.getItem("perdura.progress")!);
      progress.done = Object.fromEntries(Object.entries(progress.done).slice(0, count));
      localStorage.setItem("perdura.progress", JSON.stringify(progress));
    }, count);
  await complete(page, left[0].slug);
  await page.goto(`/es/learn/${last}/recap/`);
  await expect(following.getByRole("paragraph")).toHaveText("Esta es la última lección del camino. Te falta 1 más atrás:");
  await keep(24);
  await page.reload();
  await expect(following.getByRole("listitem")).toHaveCount(10);
  await keep(23);
  await page.reload();
  await expect(following.getByRole("paragraph")).toHaveText("Esta es la última lección del camino. Te faltan 11 más atrás.");
  await expect(following.getByRole("list")).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the path counts its lessons, and shows no progress it cannot know", async ({ page }) => {
    await page.goto("/es/path/");
    const main = page.getByRole("main");
    await expect(main.getByText("Nivel 1 · 4 lecciones", { exact: true })).toBeVisible();
    await expect(main.getByRole("listitem")).toHaveCount(35);
    await expect(main.getByRole("link", { name: "Ir al diploma" })).toBeVisible();
    for (const known of [main.getByText("Sin completar"), main.locator("i"), main.getByText(/^Sigue/)])
      await expect(known.filter({ visible: true })).toHaveCount(0);
    // Nor in what the page brings, which is drawn before the progress is known.
    await expect(main.getByText("es la que sigue")).toHaveCount(0);
  });

  test("the main button of a recap is the way on, as there is no other", async ({ page }) => {
    await page.goto(`/es/learn/${first}/recap/`);
    const forward = page.getByRole("navigation", { name: "Continuar" }).getByRole("link").first();
    await expect(forward).toHaveCSS("color", "rgb(255, 255, 255)");
  });

  test("the last lesson of the path says so, with nothing to press or to be left behind", async ({ page }) => {
    await page.goto(`/es/learn/${slugs.at(-1)}/recap/`);
    const main = page.getByRole("main");
    await expect(main.getByText("Esta es la última lección del camino.", { exact: true })).toBeVisible();
    await expect(button(page)).toHaveCount(0);
  });

  test("the account page says it needs it, and does not look for an account", async ({ page }) => {
    await page.goto("/es/account/");
    const needed = page.locator("main noscript > p");
    await expect(needed).toBeVisible();
    await expect(needed).toHaveText("Tu cuenta necesita JavaScript.");
    await expect(page.getByText("Buscando tu cuenta…")).toBeHidden();
  });
});

test("after a lesson completed without an account, one invitation to sign in, closed for good", async ({
  page,
}) => {
  await complete(page, first);
  const invitation = page.getByText("¿Estudiás en más de un dispositivo?");
  await expect(invitation).toBeVisible();
  // From the line that has the focus, the next stop is the invitation.
  await expect(savedLine(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "privacidad", exact: true })).toHaveAttribute("href", "/es/privacy/");
  await page.getByRole("button", { name: "No, gracias" }).click();
  await expect(invitation).toHaveCount(0);
  await expect(savedLine(page)).toBeFocused();
  expect((await stored(page)).dismissed).toBe(true);

  // Never again, after another lesson either.
  await complete(page, second);
  await expect(page.getByText("Completaste esta lección. Guardado en este navegador.")).toBeVisible();
  await expect(page.getByText("¿Estudiás en más de un dispositivo?")).toHaveCount(0);
  await page.goto(`/en/learn/${first}/recap/`);
  await expect(page.getByText("You completed this lesson. Saved in this browser.")).toBeVisible();
  await expect(page.getByText("Do you study on more than one device?")).toHaveCount(0);
});

test("the invitation leads to Google and back to the same recap, with the lesson in the account", async ({
  page,
  context,
  baseURL,
}) => {
  const recap = `/en/learn/${first}/recap/`;
  // Google is never reached. Its stand-in signs the person in, as Google and
  // the site's callback would, and sends the browser back to the recap.
  let id = "";
  await page.route("https://accounts.google.com/**", async (route) => {
    // Another tab asks meanwhile who is signed in, and nobody is yet. It keeps
    // the progress once more when it has the answer.
    const other = await context.newPage();
    await other.addInitScript(() => {
      const { setItem } = Storage.prototype;
      Storage.prototype.setItem = function (key, value) {
        setItem.call(this, key, value);
        document.documentElement.dataset.kept = "";
      };
    });
    await other.goto("/en/path/");
    await other.locator("[data-kept]").waitFor();
    await other.close();
    ({ id } = await signIn(page, baseURL!));
    await route.fulfill({ status: 302, headers: { location: `${baseURL}${recap}` } });
  });
  await complete(page, first, "en");
  const start = page.waitForRequest("**/api/auth/sign-in/social");
  const leave = page.waitForRequest("https://accounts.google.com/**");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  expect((await start).postDataJSON()).toEqual({
    provider: "google",
    callbackURL: recap,
    errorCallbackURL: "/en/account/",
  });
  const google = new URL((await leave).url());
  expect(google.searchParams.get("redirect_uri")).toBe(`${baseURL}/api/auth/callback/google`);

  // Back on the recap, the lesson of this browser goes to the account.
  await expect(page.getByText("You completed this lesson. Saved in your account.")).toBeVisible();
  expect(page.url()).toBe(`${baseURL}${recap}`);
  expect((await rows(page.request, id)).progress.map(({ lessonId }) => lessonId)).toEqual([first]);
  expect(await stored(page)).toMatchObject({ owner: id, pending: [], signingIn: false });
});

test("when Google cannot be reached, the invitation says so", async ({ page }) => {
  // Too many attempts, as Better Auth answers them.
  await page.route("**/api/auth/sign-in/social", (route) =>
    route.fulfill({ status: 429, json: { message: "Too many requests. Please try again later." } }),
  );
  await complete(page, first);
  await page.getByRole("button", { name: "Entrar con Google" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "No se pudo conectar con Google. Probá de nuevo en un momento.",
  );
  // Nothing waits for an answer from Google.
  expect((await stored(page)).signingIn).toBe(false);
});
