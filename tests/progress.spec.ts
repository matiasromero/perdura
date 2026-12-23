import type { Page } from "@playwright/test";
import { lessons } from "../src/content/path";
import { pathEn } from "../src/content/path.en";
import { pathEs } from "../src/content/path.es";
import { rows, signIn, stored } from "./people";
import { expect, test } from "./test";

const [first, second, third] = lessons.map(({ slug }) => slug);
const navy = "rgb(4, 41, 92)";

const complete = async (page: Page, slug: string, lang = "es") => {
  await page.goto(`/${lang}/learn/${slug}/recap/`);
  await page.getByRole("button", { name: lang === "es" ? "Marcar la lección como completada" : "Mark the lesson as completed" }).click();
};

// Without JavaScript from the site: only what the HTML does by itself.
const withoutScripts = (page: Page) => page.route(/\/_next\/static\/chunks\/[^?]*\.js(\?|$)/, (route) => route.abort());

test("a lesson completed without an account is saved in this browser, by its id", async ({ page }) => {
  // Without an account there is no one to ask: the server hears nothing.
  const asked: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/")) asked.push(request.url());
  });
  await complete(page, first);
  const saved = page.getByText("Completaste esta lección. Guardado en este navegador.");
  await expect(saved).toBeVisible();
  // The button gives way to the line that says so, and the focus goes with it.
  await expect(saved).toBeFocused();
  await expect(page.getByRole("button", { name: "Marcar la lección como completada" })).toHaveCount(0);
  // Dark blue: saved.
  await expect(saved).toHaveCSS("background-color", navy);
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

test("the path shows the state of each lesson and where progress is kept", async ({ page }) => {
  await page.goto("/es/path/");
  const rows = page.getByRole("main").getByRole("listitem");
  await expect(rows.first()).toContainText("Sin completar");
  await expect(rows.first()).not.toHaveCSS("background-color", navy);
  await expect(page.getByText("0 de 35 lecciones completadas · Guardado en este navegador", { exact: true })).toBeVisible();

  await complete(page, second);
  await page.goto("/es/path/");
  await expect(page.getByText("1 de 35 lecciones completadas · Guardado en este navegador", { exact: true })).toBeVisible();
  const done = rows.filter({ hasText: pathEs.lessons[second].title });
  await expect(done).toContainText("Completada");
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

test("the home page continues with the next lesson to do, from its first paint", async ({ page }) => {
  await page.goto("/es/");
  const start = page.getByRole("main").getByRole("link", { name: /^(Empezar|Continuar): / });
  await expect(start).toHaveText([`Empezar: ${pathEs.lessons[first].title}`, `Empezar: ${pathEs.lessons[first].title}`]);

  await complete(page, first);
  await complete(page, third);
  await page.goto("/es/");
  // The first lesson not done: the second.
  const next = `Continuar: ${pathEs.lessons[second].title}`;
  await expect(start).toHaveText([next, next]);
  for (const link of await start.all()) await expect(link).toHaveAttribute("href", `/es/learn/${second}/`);

  // Coming from another page of the site, React draws the link by itself.
  await page.goto(`/es/learn/${third}/recap/`);
  await page.getByRole("banner").getByRole("link", { name: "Perdura" }).click();
  await expect(page).toHaveURL(/\/es\/$/);
  await expect(start).toHaveText([next, next]);

  // The page's own script does it before React runs, so the link never
  // changes under the reader's eyes.
  await withoutScripts(page);
  await page.goto("/en/");
  const english = `Continue: ${pathEn.lessons[second].title}`;
  const continueLinks = page.getByRole("main").getByRole("link", { name: /^Continue: / });
  await expect(continueLinks).toHaveText([english, english]);
  for (const link of await continueLinks.all()) await expect(link).toHaveAttribute("href", `/en/learn/${second}/`);
});

test("the home page starts with the first lesson for a browser with no progress", async ({ page }) => {
  await withoutScripts(page);
  await page.goto("/en/");
  const start = page.getByRole("main").getByRole("link", { name: /^Start: / });
  await expect(start).toHaveCount(2);
  for (const link of await start.all()) await expect(link).toHaveAttribute("href", `/en/learn/${first}/`);
});

test("after a lesson completed without an account, one invitation to sign in, closed for good", async ({
  page,
}) => {
  await complete(page, first);
  const invitation = page.getByText("¿Estudias en más de un dispositivo?");
  await expect(invitation).toBeVisible();
  // From the line that has the focus, the next stop is the invitation.
  await expect(page.getByText("Completaste esta lección. Guardado en este navegador.")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "privacidad", exact: true })).toHaveAttribute("href", "/es/privacy/");
  await page.getByRole("button", { name: "No, gracias" }).click();
  await expect(invitation).toHaveCount(0);
  expect((await stored(page)).dismissed).toBe(true);

  // Never again, after another lesson either.
  await complete(page, second);
  await expect(page.getByText("Completaste esta lección. Guardado en este navegador.")).toBeVisible();
  await expect(page.getByText("¿Estudias en más de un dispositivo?")).toHaveCount(0);
  await page.goto(`/en/learn/${first}/recap/`);
  await expect(page.getByText("You completed this lesson. Saved in this browser.")).toBeVisible();
  await expect(page.getByText("Do you study on more than one device?")).toHaveCount(0);
});

test("the invitation leads to Google and back to the same recap, with the lesson in the account", async ({
  page,
  baseURL,
}) => {
  const recap = `/en/learn/${first}/recap/`;
  // Google is never reached. Its stand-in signs the person in, as Google and
  // the site's callback would, and sends the browser back to the recap.
  let id = "";
  await page.route("https://accounts.google.com/**", async (route) => {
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
    "No se pudo conectar con Google. Prueba de nuevo en un momento.",
  );
  // Nothing waits for an answer from Google.
  expect((await stored(page)).signingIn).toBe(false);
});
