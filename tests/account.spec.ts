import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page, Route } from "@playwright/test";
import { lessons } from "../src/content/path";
import { pathEs } from "../src/content/path.es";
import { dated, expired, full, nothing, rows, signIn, someone, starts, stored } from "./people";
import { expect, fits, test } from "./test";

const slugs = lessons.map(({ slug }) => slug);
const [first, second, third] = slugs;
const repository = "https://github.com/matiasromero/perdura";

const accountLink = (page: Page) => page.getByRole("banner").getByRole("link", { name: /^(Entrar|Cuenta|Sign in|Account)$/ });

// What every page says instead of a count, once the session expired.
const notice = "Tu sesión venció. Tu progreso sigue guardado en tu cuenta: entrá con Google para verlo.";

// Who is signed in: the email by itself. The page says it once more, beside
// the button that signs out.
const who = (page: Page, email: string) => page.getByText(email, { exact: true });

// How many lessons the account page says are done, and where that is kept.
const saysDone = async (page: Page, done: number, kept = "Guardado en tu cuenta") => {
  const progress = page.getByRole("region", { name: "Tu progreso" });
  await expect(progress.getByText(`${done} de 35 lecciones completadas`, { exact: true })).toBeVisible();
  const place = progress.getByText(kept, { exact: true });
  await expect(place).toBeVisible();
  // With the tick of what is saved.
  await expect(place.locator("svg path")).toHaveCount(1);
};

const complete = (page: Page) => page.getByRole("button", { name: "Marcar la lección como completada" }).click();

// What a page says only after something is done on it, `fits` does not see.
const accessible = async (page: Page) =>
  expect((await new AxeBuilder({ page }).setLegacyMode().analyze()).violations).toEqual([]);

// The account cannot take a lesson for now: the server still says who is signed in.
const noRoom = (route: Route) =>
  route.request().method() === "POST" ? route.fulfill({ status: 503 }) : route.fallback();

// The server answers this page once, and the answer waits for `arrive`.
async function late(page: Page) {
  let arrive!: () => void;
  const held = new Promise<void>((resolve) => (arrive = resolve));
  let answered!: () => void;
  const answer = new Promise<void>((resolve) => (answered = resolve));
  await page.route(
    "**/api/progress",
    async (route) => {
      const response = await route.fetch();
      answered();
      await held;
      await route.fulfill({ response });
    },
    { times: 1 },
  );
  return { answer, arrive };
}

// The lessons done, as the account page lists them.
const listed = (page: Page) => page.getByRole("region", { name: "Lecciones completadas" }).getByRole("listitem");
// These and no other, in this order.
const lists = (page: Page, done: typeof slugs) =>
  expect(listed(page).getByRole("link")).toHaveText(done.map((slug) => pathEs.lessons[slug].title));

test("signing in starts at Google with openid, email and profile, and comes back to its callback", async ({
  page,
  baseURL,
}) => {
  const response = await page.request.post("/api/auth/sign-in/social", {
    data: { provider: "google", callbackURL: "/es/account/" },
    headers: { origin: baseURL! },
  });
  expect(response.status()).toBe(200);
  const google = new URL((await response.json()).url);
  expect(`${google.origin}${google.pathname}`).toBe("https://accounts.google.com/o/oauth2/v2/auth");
  expect(google.searchParams.get("scope")!.split(" ").sort()).toEqual(["email", "openid", "profile"]);
  // Not every scope the person ever granted the site: only these.
  expect(google.searchParams.has("include_granted_scopes")).toBe(false);
  expect(google.searchParams.get("client_id")).toBe("test-client-id.apps.googleusercontent.com");
  expect(google.searchParams.get("redirect_uri")).toBe(`${baseURL}/api/auth/callback/google`);
  // The state waits in an encrypted cookie, not in the database.
  const cookies = await page.context().cookies();
  expect(cookies.find(({ name }) => name === "better-auth.oauth_state")?.httpOnly).toBe(true);

  // Google comes back to the address as it is registered, without a slash:
  // it is answered there, not sent to another address. This answer, with a
  // state that is not the browser's, ends on the account page.
  const back = await page.request.get(`/api/auth/callback/google?code=test&state=${google.searchParams.get("state")}x`, {
    maxRedirects: 0,
  });
  expect(back.status()).toBe(302);
  expect(new URL(back.headers().location, baseURL).pathname).toBe("/en/account/");
});

test("pages still get their slash, files lose it, and the API is left as it is", async ({ request }) => {
  const location = async (path: string) => {
    const response = await request.get(path, { maxRedirects: 0 });
    return [response.status(), response.headers().location ?? null];
  };
  expect(await location("/es/account")).toEqual([308, "/es/account/"]);
  expect(await location("/es/learn/retries/recap")).toEqual([308, "/es/learn/retries/recap/"]);
  expect(await location("/robots.txt/")).toEqual([308, "/robots.txt"]);
  expect((await location("/api/progress"))[0]).toBe(200);
});

test("the header leads to signing in, and to the account once signed in", async ({ page, baseURL }) => {
  // The account page is seldom opened: no page loads it ahead.
  const ahead: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/account")) ahead.push(request.url());
  });
  await page.goto("/es/", { waitUntil: "networkidle" });
  expect(ahead).toEqual([]);
  await expect(accountLink(page)).toHaveAccessibleName("Entrar");
  await expect(accountLink(page)).toHaveAttribute("href", "/es/account/");
  await expect(accountLink(page)).not.toHaveAttribute("aria-current");
  await accountLink(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tu cuenta");
  await expect(accountLink(page)).toHaveAttribute("aria-current", "page");
  const before = (await accountLink(page).boundingBox())!.width;
  await expect(page.getByText(/^Sin cuenta, tu progreso se guarda solo en este navegador/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "privacidad", exact: true })).toHaveAttribute("href", "/es/privacy/");

  const person = await signIn(page, baseURL!);
  await page.reload();
  await expect(who(page, person.email)).toBeVisible();
  await expect(accountLink(page)).toHaveAccessibleName("Cuenta");
  // The two words take the same place.
  expect((await accountLink(page).boundingBox())!.width).toBe(before);

  // Known before the site's scripts run.
  await page.route(/\/_next\/static\/chunks\/[^?]*\.js(\?|$)/, (route) => route.abort());
  await page.goto("/en/path/");
  await expect(accountLink(page)).toHaveAccessibleName("Account");
});

test("the languages stay on the row of the wordmark, however narrow the window", async ({ page }) => {
  const middle = async (part: Locator) => {
    const { y, height } = (await part.boundingBox())!;
    return y + height / 2;
  };
  for (const [lang, name] of [
    ["es", "Idioma"],
    ["en", "Language"],
  ]) {
    await page.goto(`/${lang}/privacy/`);
    const header = page.getByRole("banner");
    for (const width of [500, 545, 560, 592, 640]) {
      await page.setViewportSize({ width, height: 800 });
      const apart =
        (await middle(header.getByRole("navigation", { name }))) - (await middle(header.getByRole("link", { name: "Perdura" })));
      expect(Math.abs(apart), `${lang} at ${width}px`).toBeLessThan(4);
    }
  }
});

test("the first sign-in adds this browser's lessons to the account's", async ({ page, browser, baseURL }) => {
  const person = someone();
  // The account already has a lesson, completed somewhere else.
  const elsewhere = await browser.newPage({ baseURL });
  await signIn(elsewhere, baseURL!, person);
  await elsewhere.request.post("/api/progress", {
    data: { lessons: [{ id: third, completedAt: "2026-01-02T03:04:05.000Z" }] },
  });
  await elsewhere.close();

  // This browser has two, without an account.
  for (const slug of [first, second]) {
    await page.goto(`/es/learn/${slug}/recap/`);
    await page.getByRole("button", { name: "Marcar la lección como completada" }).click();
  }
  const { id } = await signIn(page, baseURL!, person);
  await page.goto("/es/account/");
  await saysDone(page, 3);
  // The last one completed first.
  await lists(page, [second, first, third]);
  await expect(page.getByRole("main").getByRole("link", { name: pathEs.lessons[second].title })).toHaveAttribute(
    "href",
    `/es/learn/${second}/`,
  );
  const saved = (await rows(page.request, id)).progress;
  expect(saved.map(({ lessonId }) => lessonId).sort()).toEqual([first, second, third].sort());
  // A lesson the account had keeps its date.
  expect(saved.find(({ lessonId }) => lessonId === third)?.completedAt).toMatch(/^2026-01-02T03:04:05/);
  expect((await stored(page)).owner).toBe(id);
});

test("signed in, a completed lesson is saved in the account", async ({ page, baseURL }) => {
  const { id } = await signIn(page, baseURL!);
  // Only a change is sent.
  let sent = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("/api/progress")) sent++;
  });
  await page.goto("/es/account/");
  await saysDone(page, 0);
  expect(sent).toBe(0);
  await expect(page.getByText(/^Todavía no completaste ninguna lección/)).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: `Empezar: ${pathEs.lessons[first].title}` }),
  ).toHaveAttribute("href", `/es/learn/${first}/`);
  await expect(page.getByRole("heading", { name: "Lecciones completadas" })).toHaveCount(0);

  await page.goto(`/es/learn/${second}/recap/`);
  await page.getByRole("button", { name: "Marcar la lección como completada" }).click();
  await expect(page.getByText("Completaste esta lección. Guardado en tu cuenta.")).toBeVisible();
  expect(sent).toBe(1);
  // No invitation to sign in: already in.
  await expect(page.getByText("¿Estudiás en más de un dispositivo?")).toHaveCount(0);
  expect((await rows(page.request, id)).progress.map(({ lessonId }) => lessonId)).toEqual([second]);

  await page.goto("/en/path/");
  await expect(page.getByText("1 of 35 lessons completed · Saved in your account")).toBeVisible();
});

test("the account page shows each level, what comes next and when each lesson was done", async ({ page, baseURL }) => {
  const { email } = await signIn(page, baseURL!);
  // Lessons are done in any order: the whole first level, and two further on.
  await page.request.post("/api/progress", {
    data: { lessons: dated(["idempotency", ...slugs.slice(0, 4), "nexus"]) },
  });
  await page.goto("/es/account/");
  await saysDone(page, 6);
  const progress = page.getByRole("region", { name: "Tu progreso" });
  // The line fills the lessons done, not the ones before them, and marks the next.
  const segments = progress.locator("[aria-hidden] i");
  await expect(segments).toHaveCount(35);
  const marked = (mark: string) =>
    segments.evaluateAll((all, mark) => all.flatMap((segment, index) => (segment.matches(mark) ? [index] : [])), mark);
  expect(await marked("[data-done]")).toEqual([0, 1, 2, 3, 11, 32]);
  expect(await marked("[data-next]")).toEqual([4]);
  await expect(segments.nth(4)).toHaveCSS("border-top-width", "2px");
  await expect(segments.nth(5)).toHaveCSS("border-top-width", "1px");
  await expect(segments.nth(11)).toHaveCSS("background-color", "rgb(4, 41, 92)");
  await expect(segments.nth(10)).not.toHaveCSS("background-color", "rgb(4, 41, 92)");
  // Under it, the number of each level.
  await expect(progress.getByText("0123456", { exact: true })).toBeVisible();
  await expect(progress).toContainText("Sigue la lección 1.1, del nivel Construir.");
  await expect(progress.getByRole("link")).toHaveText(`Continuar: ${pathEs.lessons["first-workflow"].title}`);
  await expect(progress.getByRole("link")).toHaveAttribute("href", "/es/learn/first-workflow/");

  const levels = page.getByRole("region", { name: "Por nivel" });
  await expect(levels.getByRole("listitem")).toHaveText([
    "0Orientarse4 de 4",
    "1Construir0 de 4",
    "2Resistir1 de 6",
    "3Esperar0 de 6",
    "4Cambiar0 de 5",
    "5Operar0 de 6",
    "6Diseñar1 de 4",
  ]);
  // The link's name says the whole row. Only a whole level has the tick.
  const level = levels.getByRole("link", { name: "Nivel 2, Resistir: 1 de 6 lecciones completadas", exact: true });
  await expect(level).toHaveAttribute("href", "/es/path/#level-endure");
  await expect(levels.getByRole("listitem").filter({ has: page.locator("svg") })).toHaveText("0Orientarse4 de 4");
  await expect(levels.locator("i[data-done]")).toHaveCount(6);
  await expect(levels.getByText("4 de 4")).toHaveCSS("font-weight", "600");
  await expect(levels.getByText("1 de 6")).toHaveCSS("font-weight", "400");

  // The last one done first, with its number and its day.
  await lists(page, ["nexus", ...slugs.slice(0, 4).reverse(), "idempotency"]);
  await expect(listed(page).first()).toHaveText(`6.2${pathEs.lessons.nexus.title}4 mar 2026`);
  await expect(listed(page).first().locator("time")).toHaveAttribute("datetime", "2026-03-04T15:00:00.000Z");
  await expect(listed(page).first().getByRole("link")).toHaveAttribute("href", "/es/learn/nexus/");

  const diploma = page.getByRole("region", { name: "Diploma" });
  await expect(diploma).toContainText("Te faltan 29 lecciones. Cuando estén las 35, Worker\u00a0B firma tu diploma.");
  await expect(diploma.getByRole("link", { name: "Ver cómo viene" })).toHaveAttribute("href", "/es/diploma/");

  // On a wide screen, what is about the account goes beside the progress.
  const session = page.getByRole("region", { name: "Sesión" });
  await expect(session).toContainText(`Entraste con Google como ${email}.`);
  const beside = async () => {
    const [left, right] = [(await progress.boundingBox())!, (await session.boundingBox())!];
    return right.x > left.x + left.width;
  };
  expect(await beside()).toBe(true);
  await page.setViewportSize({ width: 1100, height: 800 });
  expect(await beside()).toBe(false);
  // In one column, the list goes last, as long as it can be. So does the focus.
  const parts = page.getByRole("main").getByRole("region");
  await expect(parts).toHaveCount(6);
  for (const [index, name] of ["Tu progreso", "Por nivel", "Diploma", "Sesión", "Borrar tu cuenta", "Lecciones completadas"].entries())
    await expect(parts.nth(index)).toHaveAccessibleName(name);
  const tops = await parts.evaluateAll((all) => all.map((part) => part.getBoundingClientRect().y));
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
});

test("with the last lesson done, the account leads to the diploma, whichever lesson it was", async ({
  page,
  baseURL,
}) => {
  await signIn(page, baseURL!);
  const all = dated([...slugs.filter((slug) => slug !== "saga"), "saga"]);
  await page.request.post("/api/progress", { data: { lessons: all.slice(0, -1) } });
  await page.goto("/es/account/");
  await saysDone(page, 34);
  await expect(page.getByRole("region", { name: "Diploma" })).toContainText("Te falta 1 lección. Cuando estén las 35");

  await page.request.post("/api/progress", { data: { lessons: all.slice(-1) } });
  await page.reload();
  await saysDone(page, 35);
  const progress = page.getByRole("region", { name: "Tu progreso" });
  await expect(progress).toContainText(
    "Completaste las 35 lecciones el 4 de marzo de 2026. Ya podés tener tu diploma, con tu nombre y la firma de Worker\u00a0B.",
  );
  await expect(progress.getByRole("link")).toHaveText("Ver tu diploma");
  await expect(progress.getByRole("link")).toHaveAttribute("href", "/es/diploma/");
  // Said once.
  await expect(page.getByRole("region", { name: "Diploma" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Sesión" })).toBeVisible();
  await expect(listed(page)).toHaveCount(35);
  await expect(listed(page).first()).toContainText("2.6Saga");
});

test("without an account, the page shows this browser's progress under the way in", async ({ page }) => {
  // Two of them at the same time, as the account dates those of a computer
  // whose clock is ahead: the one further on in the path goes first.
  const [before, last] = dated([second, first]).map(({ completedAt }) => completedAt);
  await page.addInitScript(
    (progress) => localStorage.setItem("perdura.progress", progress),
    JSON.stringify({ owner: null, done: { [second]: before, [third]: before, [first]: last }, pending: [] }),
  );
  await page.goto("/es/account/");
  await saysDone(page, 3, "Guardado en este navegador");
  await lists(page, [first, third, second]);
  await expect(page.getByRole("region")).toHaveCount(4);
  await expect(page.getByRole("region", { name: "Diploma" })).toContainText("Te faltan 32 lecciones.");
  // Nothing to sign out of or to delete, and nobody just did.
  await expect(page.getByRole("main").getByRole("button")).toHaveText(["Entrar con Google"]);
  await expect(page.getByRole("main").getByRole("status")).toHaveCount(0);
  const way = (await page.getByRole("button", { name: "Entrar con Google" }).boundingBox())!;
  expect(way.y).toBeLessThan((await page.getByRole("region", { name: "Tu progreso" }).boundingBox())!.y);

  // On a phone with the text twice as large, all of it fits, and no name of a
  // single word is broken to do so.
  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => void (document.documentElement.style.fontSize = "200%"));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const names = page
    .getByRole("region", { name: "Por nivel" })
    .getByRole("link")
    .or(page.getByRole("heading", { name: "Diploma" }));
  await expect(names).toHaveCount(8);
  const lines = await names.evaluateAll((all) =>
    all.map((name) => Math.round(name.clientHeight / parseFloat(getComputedStyle(name).lineHeight))),
  );
  expect(new Set(lines)).toEqual(new Set([1]));
});

test("a person reads and changes only their own progress, whatever id the browser sends", async ({
  page,
  browser,
  baseURL,
}) => {
  const other = await browser.newPage({ baseURL });
  const them = await signIn(other, baseURL!);
  await other.request.post("/api/progress", { data: { lessons: [{ id: first, completedAt: new Date() }] } });

  const me = await signIn(page, baseURL!);
  const mine = await page.request.get(`/api/progress?userId=${them.id}&id=${them.id}`);
  expect(await mine.json()).toEqual({
    user: { id: me.id, name: me.name, email: me.email, image: null },
    lessons: [],
  });
  expect(mine.headers()["cache-control"]).toBe("private, no-store");
  await page.request.post(`/api/progress?userId=${them.id}`, {
    data: { userId: them.id, user_id: them.id, lessons: [{ id: second, completedAt: new Date() }] },
  });
  expect((await rows(page.request, me.id)).progress.map(({ lessonId }) => lessonId)).toEqual([second]);
  expect((await rows(page.request, them.id)).progress.map(({ lessonId }) => lessonId)).toEqual([first]);
  // Deleting deletes the person signed in, never the one named.
  expect((await rows(page.request, them.id)).user).not.toBeNull();

  await other.close();

  // A browser that holds the other person's copy: signed in as me, it shows
  // mine and gives the account nothing of theirs. (The fixture's page, which
  // also runs the mutant of a mutation test in the browser.)
  await signIn(page, baseURL!, them);
  await page.goto("/es/account/");
  await expect(who(page, them.email)).toBeVisible();
  await signIn(page, baseURL!, me);
  await page.goto("/es/account/");
  await expect(who(page, me.email)).toBeVisible();
  await lists(page, [second]);
  expect((await rows(page.request, me.id)).progress.map(({ lessonId }) => lessonId)).toEqual([second]);

  // Without a session there is no one to read or to change.
  const nobody = await browser.newContext({ baseURL });
  expect(await (await nobody.request.get("/api/progress")).json()).toEqual({ user: null });
  const write = await nobody.request.post("/api/progress", {
    data: { userId: me.id, lessons: [{ id: third, completedAt: new Date() }] },
  });
  expect(write.status()).toBe(401);
  expect((await nobody.request.delete(`/api/account?userId=${me.id}`)).status()).toBe(401);
  await nobody.close();
  expect((await rows(page.request, me.id)).progress.map(({ lessonId }) => lessonId)).toEqual([second]);
});

test("the account keeps only lessons the site has, never dated in the future", async ({ page, baseURL }) => {
  const { id } = await signIn(page, baseURL!);
  const response = await page.request.post("/api/progress", {
    data: {
      lessons: [
        { id: "no-such-lesson", completedAt: "2026-01-01T00:00:00Z" },
        { id: first, completedAt: "2999-01-01T00:00:00Z" },
        { id: second },
        { id: third, completedAt: "2026-03-04T05:06:07Z" },
      ],
    },
  });
  const now = Date.now();
  const { lessons } = (await response.json()) as { lessons: { id: string; completedAt: string }[] };
  expect(lessons.map(({ id }) => id).sort()).toEqual([first, second, third].sort());
  const at = (slug: string) => Date.parse(lessons.find(({ id }) => id === slug)!.completedAt);
  expect(now - at(first)).toBeLessThan(60_000);
  expect(now - at(first)).toBeGreaterThanOrEqual(0);
  expect(now - at(second)).toBeLessThan(60_000);
  expect(at(third)).toBe(Date.parse("2026-03-04T05:06:07Z"));
  // A body that is not JSON, or has no list of lessons, adds nothing.
  const broken = await page.request.post("/api/progress", { data: "not json", headers: { "content-type": "text/plain" } });
  expect(broken.status()).toBe(400);
  expect(broken.headers()["set-cookie"]).toBeUndefined();
  // A list with no lesson the site has adds nothing, and is no error.
  const unknown = await page.request.post("/api/progress", { data: { lessons: [{ id: "no-such-lesson" }, null] } });
  expect(unknown.status()).toBe(200);
  expect((await page.request.post("/api/progress", { data: { lessons: first } })).status()).toBe(400);
  expect((await rows(page.request, id)).progress).toHaveLength(3);

  // Nor does a browser that has one go on waiting to save it.
  await page.addInitScript(
    (progress) => localStorage.setItem("perdura.progress", progress),
    JSON.stringify({ owner: null, done: { "no-such-lesson": "2026-01-01T00:00:00Z" }, pending: [] }),
  );
  await page.goto("/es/account/");
  await saysDone(page, 3);
  const { done, pending } = await stored(page);
  expect([Object.keys(done).sort(), pending]).toEqual([[first, second, third].sort(), []]);
});

test("the database keeps no IP address, no browser and no Google tokens", async ({ page, baseURL }) => {
  const { id, name, email } = await signIn(page, baseURL!, someone(), {
    "user-agent": "Mozilla/5.0 (test browser)",
    "x-forwarded-for": "203.0.113.7",
  });
  // Reading the session renews nothing and writes nothing more.
  await page.goto("/es/account/");
  await expect(who(page, email)).toBeVisible();
  // Google gave no photo: none is shown.
  await expect(page.getByRole("main").locator("img")).toHaveCount(0);
  const { user, sessions, accounts, verifications } = await rows(page.request, id);
  // Nothing else is kept: what the privacy page says is all there is.
  const some = expect.any(String);
  const dates = { createdAt: some, updatedAt: some };
  expect(user).toEqual({ id, name, email, emailVerified: true, image: null, ...dates });
  expect(sessions).toEqual([
    { id: some, token: some, userId: id, expiresAt: some, ipAddress: null, userAgent: null, ...dates },
  ]);
  expect(accounts).toEqual([
    {
      id: some,
      userId: id,
      providerId: "google",
      accountId: `test-${email}`,
      accessToken: null,
      refreshToken: null,
      idToken: null,
      accessTokenExpiresAt: null,
      refreshTokenExpiresAt: null,
      scope: null,
      password: null,
      ...dates,
    },
  ]);
  // The state of a sign-in waits in a cookie: this table stays empty.
  expect(verifications).toBe(0);

  // Signing in again updates the account: still without tokens.
  await signIn(page, baseURL!, { name, email });
  const again = await rows(page.request, id);
  expect(again.accounts).toHaveLength(1);
  expect(again.accounts[0]).toMatchObject({ accessToken: null, idToken: null, refreshToken: null, scope: null });
  // When someone last signed in is kept, then.
  expect(again.accounts[0].updatedAt).not.toBe(accounts[0].updatedAt);
});

test("signing out clears this browser's copy of the account's progress, and the name on the diploma", async ({ page, baseURL }) => {
  // On a phone, the button is far down the page.
  await page.setViewportSize({ width: 390, height: 800 });
  const { id } = await signIn(page, baseURL!);
  // The account page is where this browser learns it is signed in.
  await page.goto("/es/account/");
  await expect(page.getByText("Guardado en tu cuenta")).toBeVisible();
  await page.goto(`/es/learn/${first}/recap/`);
  await page.getByRole("button", { name: "Marcar la lección como completada" }).click();
  await expect(page.getByText("Completaste esta lección. Guardado en tu cuenta.")).toBeVisible();

  await page.goto("/es/account/");
  await expect(
    page.getByText("Al cerrar sesión se borran de este navegador la copia de tu progreso y el nombre de tu diploma."),
  ).toBeVisible();
  await page.evaluate(() => localStorage.setItem("perdura.diploma", '{"name":"Ada"}'));
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  // Said on top, where the focus goes: what had it is gone.
  const out = page.getByRole("status");
  await expect(out).toHaveText("Cerraste sesión. Tu progreso sigue guardado en tu cuenta.");
  await expect(out).toBeFocused();
  await expect(out).toBeInViewport();
  await accessible(page);
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeInViewport();
  await saysDone(page, 0, "Guardado en este navegador");
  await expect(accountLink(page)).toHaveAccessibleName("Entrar");
  expect(await stored(page)).toEqual(nothing);
  expect(await page.evaluate(() => localStorage.getItem("perdura.diploma"))).toBeNull();
  expect((await rows(page.request, id)).sessions).toEqual([]);
  // The account keeps its progress.
  expect((await rows(page.request, id)).progress).toHaveLength(1);
  await page.goto(`/es/learn/${first}/recap/`);
  await expect(page.getByRole("button", { name: "Marcar la lección como completada" })).toBeVisible();
});

test("signing out leaves this browser the lessons the account never got", async ({ page, baseURL }) => {
  const { id } = await signIn(page, baseURL!);
  await page.request.post("/api/progress", { data: { lessons: dated([first]) } });
  await page.goto("/es/account/");
  await saysDone(page, 1);
  // The account cannot take the next one, and is slow to say so.
  let fail!: () => void;
  const failing = new Promise<void>((resolve) => (fail = resolve));
  await page.route("**/api/progress", async (route) => {
    if (route.request().method() === "POST") await failing;
    await noRoom(route);
  });
  await page.goto(`/es/learn/${second}/recap/`);
  await complete(page);
  await expect(
    page.getByText("Completaste esta lección. Guardado en este navegador hasta poder guardarlo en tu cuenta."),
  ).toBeVisible();
  await accountLink(page).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Cerraste sesión. Tu progreso sigue guardado en tu cuenta, menos lo que no llegó a guardarse ahí: es lo que ves abajo.",
  );
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  await saysDone(page, 1, "Guardado en este navegador");
  await lists(page, [second]);
  // That failure was about the account: it is no news once signed out.
  const failure = page.waitForResponse((response) => response.status() === 503);
  fail();
  await (await failure).finished();
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)));
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await page.goto(`/es/learn/${second}/recap/`);
  await expect(page.getByText("Completaste esta lección. Guardado en este navegador.")).toBeVisible();
  expect(await stored(page)).toMatchObject({ owner: null, pending: [] });
  expect((await rows(page.request, id)).progress.map(({ lessonId }) => lessonId)).toEqual([first]);
});

test("whoever signed out is not told that the progress is in the account once another tab deletes it", async ({ page, context, baseURL }) => {
  const person = await signIn(page, baseURL!);
  await page.goto("/es/account/");
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  const out = page.getByText("Cerraste sesión. Tu progreso sigue guardado en tu cuenta.", { exact: true });
  await expect(out).toBeVisible();
  const other = await context.newPage();
  await signIn(other, baseURL!, person);
  await other.goto("/es/account/");
  await expect(who(page, person.email)).toBeVisible();
  await other.getByRole("button", { name: "Borrar mi cuenta" }).click();
  await other.getByRole("button", { name: "Sí, borrar mi cuenta" }).click();
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  await expect(out).toHaveCount(0);
});

test("signing in or out in a tab shows in another one already open", async ({ page, context, baseURL }) => {
  const other = await context.newPage();
  await Promise.all([page.goto("/es/account/"), other.goto("/es/account/")]);
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  const { answer, arrive } = await late(page);
  const { email } = await signIn(other, baseURL!);
  await other.reload();
  // Until the server says who it is, not that nobody is.
  await answer;
  await expect(page.getByRole("status")).toHaveText("Buscando tu cuenta…");
  arrive();
  await expect(who(page, email)).toBeVisible();
  await expect(accountLink(page)).toHaveAccessibleName("Cuenta");

  // What the same person does there is shown here without asking the server.
  await page.route("**/api/progress", (route) => route.abort());
  await other.goto(`/es/learn/${first}/recap/`);
  await other.getByRole("button", { name: "Marcar la lección como completada" }).click();
  await saysDone(page, 1);
  await expect(who(page, email)).toBeVisible();
  // Signed out there, signed out here.
  await other.goto("/es/account/");
  await other.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  await expect(page.getByText(email)).toHaveCount(0);
  await expect(accountLink(page)).toHaveAccessibleName("Entrar");
});

test("a page without progress on it follows another tab too: its header says who is in", async ({ page, context, baseURL }) => {
  await signIn(page, baseURL!);
  const lesson = await context.newPage();
  await lesson.goto(`/es/learn/${first}/explanation/`);
  await expect(accountLink(lesson)).toHaveAccessibleName("Entrar");
  await page.goto("/es/account/");
  await expect(accountLink(lesson)).toHaveAccessibleName("Cuenta");
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(accountLink(lesson)).toHaveAccessibleName("Entrar");
});

test("an answer that arrives after signing out in another tab brings nothing back", async ({ page, context, baseURL }) => {
  await signIn(page, baseURL!);
  await page.request.post("/api/progress", { data: { lessons: dated([first]) } });
  const other = await context.newPage();
  await other.goto("/es/account/");
  await saysDone(other, 1);
  // The server answers before the sign-out, and the answer arrives after it.
  const { answer, arrive } = await late(page);
  await page.goto("/es/account/");
  await answer;
  await other.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(other.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  // Closed: open, that tab would put it right by itself.
  await other.close();
  arrive();
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  expect(await stored(page)).toEqual(nothing);
});

test("nor does the answer to a page just back from Google, which asked before this browser had an account", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/es/privacy/");
  await page.evaluate(
    (progress) => localStorage.setItem("perdura.progress", progress),
    JSON.stringify({ ...nothing, signingIn: true }),
  );
  await signIn(page, baseURL!);
  const { answer, arrive } = await late(page);
  await page.goto("/es/account/");
  await answer;
  const other = await context.newPage();
  await other.goto("/es/account/");
  await other.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(other.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  await other.close();
  arrive();
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  expect(await stored(page)).toEqual(nothing);
});

test("an answer from before another tab saved a lesson does not leave it waiting", async ({ page, context, baseURL }) => {
  const { id, email } = await signIn(page, baseURL!);
  await page.goto("/es/account/");
  await saysDone(page, 0);
  const { answer, arrive } = await late(page);
  await page.reload();
  await answer;
  const other = await context.newPage();
  await other.goto(`/es/learn/${first}/recap/`);
  await complete(other);
  await expect(other.getByText("Completaste esta lección. Guardado en tu cuenta.")).toBeVisible();
  await expect(who(page, email)).toHaveCount(0);
  arrive();
  await expect(who(page, email)).toBeVisible();
  await saysDone(page, 1);
  expect((await stored(page)).pending).toEqual([]);
  expect((await rows(page.request, id)).progress).toHaveLength(1);
});

test("a tab whose browser keeps nothing more still follows the others", async ({ page, context, baseURL }) => {
  const { id } = await signIn(page, baseURL!);
  await page.goto("/es/account/");
  await saysDone(page, 0);
  await context.route("**/api/progress", noRoom);
  const other = await context.newPage();
  await Promise.all([page.goto(`/es/learn/${first}/recap/`), other.goto(`/es/learn/${second}/recap/`)]);
  await expect(page.getByRole("button", { name: "Marcar la lección como completada" })).toBeVisible();
  await full(page);
  // Refused, and not on its way: the next page would share that request, and not ask again.
  const refused = page.waitForResponse((response) => response.status() === 503);
  await complete(page);
  await (await refused).finished();
  await complete(other);
  await expect(page.getByText("Llevás 2 de 35.")).toBeVisible();
  // Its own lesson and the other tab's reach the account from here.
  await context.unroute("**/api/progress", noRoom);
  await page.getByRole("link", { name: "Ver el camino completo" }).click();
  await expect(page.getByText("2 de 35 lecciones completadas · Guardado en tu cuenta", { exact: true })).toBeVisible();
  expect((await rows(page.request, id)).progress.map(({ lessonId }) => lessonId).sort()).toEqual([first, second].sort());
  // Signed out there, signed out here.
  await other.goto("/es/account/");
  await other.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByText("0 de 35 lecciones completadas · Guardado en este navegador", { exact: true })).toBeVisible();
  await expect(accountLink(page)).toHaveAccessibleName("Entrar");
});

test("a lesson the browser cannot keep, its storage being full, still reaches the account", async ({ page, baseURL }) => {
  const { id } = await signIn(page, baseURL!);
  await page.goto("/es/account/");
  await expect(page.getByText("Guardado en tu cuenta")).toBeVisible();
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("QuotaExceededError");
    };
  });
  await page.route("**/api/progress", noRoom);
  await page.goto(`/es/learn/${first}/recap/`);
  await complete(page);
  // Until the account has it, only this page does.
  await expect(
    page.getByText("Completaste esta lección. Este navegador no lo pudo guardar: se pierde al cerrar la página."),
  ).toBeVisible();
  await page.unroute("**/api/progress");
  await page.getByRole("link", { name: "Ver el camino completo" }).click();
  await expect(page.getByText("1 de 35 lecciones completadas · Guardado en tu cuenta", { exact: true })).toBeVisible();
  expect((await rows(page.request, id)).progress.map(({ lessonId }) => lessonId)).toEqual([first]);
});

test("a lesson reaches the account from a browser that never keeps anything", async ({ page, baseURL }) => {
  const { id } = await signIn(page, baseURL!);
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("SecurityError");
    };
  });
  await page.goto("/es/account/");
  await saysDone(page, 0);
  // Only this page knows whose account it is: the next ones open by their links.
  await page.getByRole("banner").getByRole("link", { name: "Camino" }).click();
  await page.getByRole("link", { name: pathEs.lessons[first].title, exact: true }).click();
  await page.getByRole("link", { name: "Repaso", exact: true }).click();
  await complete(page);
  await expect(page.getByText("Completaste esta lección. Guardado en tu cuenta.")).toBeVisible();
  expect((await rows(page.request, id)).progress.map(({ lessonId }) => lessonId)).toEqual([first]);
});

test("a session that expires leaves this browser what it had not saved, and every page says where the rest is", async ({ page, baseURL }) => {
  const person = await signIn(page, baseURL!);
  await page.request.post("/api/progress", { data: { lessons: dated([first]) } });
  await page.goto("/es/account/");
  await saysDone(page, 1);
  // The database does not answer this once: the lesson waits in the browser.
  await page.route("**/api/progress", (route) => route.fulfill({ status: 503 }), { times: 2 });
  await page.goto(`/es/learn/${second}/recap/`);
  await complete(page);
  await expect(
    page.getByText("Completaste esta lección. Guardado en este navegador hasta poder guardarlo en tu cuenta."),
  ).toBeVisible();
  expect((await stored(page)).expired).toBe(false);
  // Then the session ends by itself, as its cookie does when its days are over.
  await page.context().clearCookies();
  const main = page.getByRole("main");
  const says = main.getByText(notice, { exact: true });
  const google = main.getByRole("button", { name: "Entrar con Google" });
  const counts = main.getByText(/\d de \d|Te faltan|Llevás|Todavía no/);
  await page.goto("/es/path/");
  await expect(says).toBeVisible();
  expect(await stored(page)).toEqual({ ...expired, done: { [second]: expect.any(String) } });

  // The end of a lesson, completed here or not, with nothing to say no to.
  await page.goto(`/es/learn/${second}/recap/`);
  await expect(page.getByText("Completaste esta lección. Guardado en este navegador.")).toBeVisible();
  await expect(says).toBeVisible();
  await expect(google).toBeVisible();
  await expect(main.getByRole("button", { name: "No, gracias" })).toHaveCount(0);
  await expect(counts).toHaveCount(0);
  await expect(main.locator("i")).toHaveCount(0);
  // The last lesson of the path does not say what was left behind.
  await page.goto(`/es/learn/${slugs.at(-1)}/recap/`);
  await expect(says).toBeVisible();
  await expect(main.getByText("Esta es la última lección del camino.", { exact: true })).toBeVisible();
  await expect(counts).toHaveCount(0);
  // The diploma is not one unsigned, nor is the account one with nothing done.
  // Neither needs the server any more to say so.
  await page.goto("/es/diploma/");
  await expect(says).toBeVisible();
  await expect(google).toBeVisible();
  await expect(main.getByRole("article")).toHaveCount(0);
  await expect(counts).toHaveCount(0);
  // Short as it is, the foot of the page does not come up when it is drawn.
  const foot = page.getByRole("contentinfo");
  await expect(foot).not.toBeInViewport();
  await page.route("**/api/progress", (route) => route.abort(), { times: 1 });
  await page.goto("/es/account/");
  await expect(says).toBeVisible();
  await expect(google).toBeVisible();
  await expect(main.getByRole("region")).toHaveCount(0);
  await expect(counts).toHaveCount(0);
  await expect(foot).not.toBeInViewport();

  // Signing in again brings it all back, with what was waiting here.
  await signIn(page, baseURL!, person);
  await page.reload();
  await saysDone(page, 2);
  await lists(page, [second, first]);
  await expect(says).toHaveCount(0);
  expect(await stored(page)).toMatchObject({ owner: person.id, pending: [], expired: false });
});

test("whoever does not want the account whose session expired goes on without it, in every tab", async ({ page, context, baseURL }) => {
  await signIn(page, baseURL!);
  await page.request.post("/api/progress", { data: { lessons: dated([first]) } });
  await page.goto("/es/account/");
  await saysDone(page, 1);
  const other = await context.newPage();
  await other.goto("/es/path/");
  await expect(other.getByText("1 de 35 lecciones completadas · Guardado en tu cuenta", { exact: true })).toBeVisible();
  await context.clearCookies();
  await page.reload();
  for (const tab of [page, other]) await expect(tab.getByText(notice, { exact: true })).toBeVisible();

  // On a phone it goes under the other button, and its words start where that one does.
  await page.setViewportSize({ width: 320, height: 640 });
  const [google, without] = await Promise.all(
    ["Entrar con Google", "Seguir sin cuenta"].map((name) => page.getByRole("button", { name }).boundingBox()),
  );
  expect(without!.y).toBeGreaterThan(google!.y + google!.height);
  expect(without!.x).toBe(google!.x - 4);
  await page.getByRole("button", { name: "Seguir sin cuenta" }).click();
  // The focus goes to what there is in the place of the notice.
  await expect(page.locator(":focus")).toHaveText(/^Sin cuenta, tu progreso se guarda solo en este navegador\./);
  await saysDone(page, 0, "Guardado en este navegador");
  await expect(other.getByText("0 de 35 lecciones completadas · Guardado en este navegador", { exact: true })).toBeVisible();
  for (const tab of [page, other]) await expect(tab.getByText(notice, { exact: true })).toHaveCount(0);
  expect(await stored(page)).toEqual(nothing);

  // Also while the server does not answer, which is then what the page says first.
  await page.evaluate((progress) => localStorage.setItem("perdura.progress", progress), JSON.stringify(expired));
  await page.route("**/api/progress", (route) => route.abort());
  await page.reload();
  await page.getByRole("button", { name: "Seguir sin cuenta" }).click();
  await expect(page.locator(":focus")).toHaveText(/^No se pudo cargar tu cuenta\./);
});

test("back from Google after a session that expired, nothing says so while the server answers", async ({ page, baseURL }) => {
  await signIn(page, baseURL!);
  await page.request.post("/api/progress", { data: { lessons: dated([first]) } });
  for (const [path, meanwhile, ready] of [
    [`learn/${first}/recap/`, "Marcar la lección como completada", "Completaste esta lección. Guardado en tu cuenta."],
    ["diploma/", "Buscando tu progreso…", "Te faltan 34 lecciones."],
  ]) {
    // As the browser that left for Google.
    await page.goto("/es/privacy/");
    await page.evaluate(
      (progress) => localStorage.setItem("perdura.progress", progress),
      JSON.stringify({ ...expired, signingIn: true }),
    );
    const { answer, arrive } = await late(page);
    await page.goto(`/es/${path}`);
    await answer;
    await expect(page.getByText(meanwhile)).toBeVisible();
    await expect(page.getByText(notice, { exact: true })).toHaveCount(0);
    arrive();
    await expect(page.getByText(ready)).toBeVisible();
    await expect(page.getByText(notice, { exact: true })).toHaveCount(0);
  }
});

test("deleting the account says what goes, and then everything goes", async ({ page, baseURL }) => {
  const { id } = await signIn(page, baseURL!);
  await page.request.post("/api/progress", { data: { lessons: [{ id: first, completedAt: new Date() }] } });
  await page.goto("/es/account/");
  await saysDone(page, 1);
  await page.evaluate(() => localStorage.setItem("perdura.diploma", '{"name":"Ada"}'));

  // It looks like a link: a way out that nothing invites to.
  await expect(page.getByRole("button", { name: "Borrar mi cuenta" })).toHaveCSS("text-decoration-line", "underline");
  await page.getByRole("button", { name: "Borrar mi cuenta" }).click();
  const warning = page.getByText(/^Se borran tu nombre, tu mail, la dirección de tu foto, tu identificador de Google, tus sesiones y tu progreso\. Sin tu progreso, tu diploma vuelve a quedar sin firmar\. No se puede deshacer\.$/);
  await expect(warning).toBeVisible();
  // The focus goes to what is asked, and from there to the answers.
  await expect(page.locator(":focus")).toContainText("No se puede deshacer.");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Sí, borrar mi cuenta" })).toBeFocused();
  // Cancelling changes nothing, and goes back to the button that asked.
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(warning).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Borrar mi cuenta" })).toBeFocused();
  expect((await rows(page.request, id)).user).not.toBeNull();

  // Not even a lesson the account never got stays in this browser.
  await page.evaluate((id) => {
    const progress = JSON.parse(localStorage.getItem("perdura.progress")!);
    localStorage.setItem(
      "perdura.progress",
      JSON.stringify({ ...progress, done: { ...progress.done, [id]: "2026-01-02T03:04:05.000Z" }, pending: [id] }),
    );
  }, second);
  await page.getByRole("button", { name: "Borrar mi cuenta" }).click();
  await page.getByRole("button", { name: "Sí, borrar mi cuenta" }).click();
  await expect(page.getByRole("status")).toHaveText("Tu cuenta se borró, con todos sus datos.");
  await expect(page.getByRole("status")).toBeFocused();
  await accessible(page);
  const gone = await rows(page.request, id);
  expect([gone.user, gone.sessions, gone.accounts, gone.progress]).toEqual([null, [], [], []]);
  expect(await stored(page)).toEqual(nothing);
  expect(await page.evaluate(() => localStorage.getItem("perdura.diploma"))).toBeNull();
  await expect(accountLink(page)).toHaveAccessibleName("Entrar");
  // The browser's cookie is gone too.
  expect(await (await page.request.get("/api/progress")).json()).toEqual({ user: null });
});

test("the warning before deleting an account is not there for whoever signs in next", async ({ page, context, baseURL }) => {
  await signIn(page, baseURL!);
  await page.goto("/es/account/");
  await page.getByRole("button", { name: "Borrar mi cuenta" }).click();
  await expect(page.getByRole("button", { name: "Sí, borrar mi cuenta" })).toBeVisible();
  const other = await context.newPage();
  await other.goto("/es/account/");
  await other.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(other.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  const next = await signIn(other, baseURL!);
  await other.reload();
  await expect(page.getByText(next.email, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Borrar mi cuenta", exact: true })).toBeVisible();
});

test("deleting or signing out that fails says so, and keeps everything", async ({ page, baseURL }) => {
  const { id } = await signIn(page, baseURL!);
  await page.request.post("/api/progress", { data: { lessons: dated([first]) } });
  await page.goto("/es/account/");
  await page.route("**/api/account", (route) => route.fulfill({ status: 503 }));
  await page.route("**/api/auth/sign-out", (route) => route.fulfill({ status: 503 }));
  await page.evaluate(() => localStorage.setItem("perdura.diploma", '{"name":"Ada"}'));
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toHaveText("No se pudo cerrar la sesión. Probá de nuevo.");
  // Beside what was asked.
  await expect(page.getByRole("region", { name: "Sesión" }).getByRole("alert")).toBeVisible();
  await page.getByRole("button", { name: "Borrar mi cuenta" }).click();
  await page.getByRole("button", { name: "Sí, borrar mi cuenta" }).click();
  await expect(alert).toHaveText("No se pudo borrar tu cuenta. Probá de nuevo.");
  await expect(page.getByRole("region", { name: "Borrar tu cuenta" }).getByRole("alert")).toBeVisible();
  // With all of that beside them, the lessons done still follow the levels.
  const above = (await page.getByRole("region", { name: "Por nivel" }).boundingBox())!;
  const list = (await page.getByRole("heading", { name: "Lecciones completadas" }).boundingBox())!;
  expect(list.y - (above.y + above.height)).toBe(48);
  expect((await stored(page)).owner).toBe(id);
  expect(await page.evaluate(() => localStorage.getItem("perdura.diploma"))).toBe('{"name":"Ada"}');
  expect((await rows(page.request, id)).sessions).toHaveLength(1);
});

test("the account page waits for the server, and says when it cannot answer", async ({ page, baseURL }) => {
  let answer!: () => void;
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route(
    "**/api/progress",
    async (route) => {
      await held;
      await route.fulfill({ status: 503, json: { error: "unavailable" } });
    },
    { times: 3 },
  );
  await page.goto("/es/account/");
  // Nothing to choose until the server says who is signed in.
  await expect(page.getByRole("status")).toHaveText("Buscando tu cuenta…");
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toHaveCount(0);
  // The foot of the page waits out of sight: it does not jump when it comes.
  await expect(page.getByRole("contentinfo")).not.toBeInViewport();
  answer();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "No se pudo cargar tu cuenta. Tu progreso sigue guardado en este navegador.",
  );
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toHaveCount(0);
  // Each time it fails again it is said again: an alert that stays says nothing.
  const retry = page.getByRole("button", { name: "Reintentar" });
  const still = page.locator("[role=alert]:not([data-said])").filter({ hasText: "Sigue sin cargar. Probá de nuevo en un momento." });
  for (let failure = 1; failure <= 2; failure++) {
    await retry.press("Enter");
    await still.evaluate((alert) => alert.setAttribute("data-said", ""));
  }
  await expect(retry).toBeFocused();
  await accessible(page);
  // Then the server answers, and the button is gone: the focus goes to what the
  // page says first. Nobody is in; someone is; their session expired.
  await retry.press("Enter");
  await expect(page.locator(":focus")).toHaveText(/^Sin cuenta, tu progreso se guarda solo en este navegador\./);
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  const { email } = await signIn(page, baseURL!);
  for (const says of [email, notice]) {
    await page.route("**/api/progress", (route) => route.fulfill({ status: 503 }), { times: 1 });
    await page.goto("/es/account/");
    await retry.press("Enter");
    await expect(page.locator(":focus")).toContainText(says);
    await page.context().clearCookies();
  }
});

test("a lesson completed while the account is still being read is saved too", async ({ page, baseURL }) => {
  const { id } = await signIn(page, baseURL!);
  await page.goto("/es/account/");
  await expect(page.getByText("Guardado en tu cuenta")).toBeVisible();
  // The lesson page asks for the account as it opens; the answer is held
  // until the lesson is completed.
  let answer!: () => void;
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route(
    "**/api/progress",
    async (route) => {
      await held;
      await route.continue();
    },
    { times: 1 },
  );
  await page.goto(`/es/learn/${first}/recap/`);
  await page.getByRole("button", { name: "Marcar la lección como completada" }).click();
  answer();
  await expect(page.getByText("Completaste esta lección. Guardado en tu cuenta.")).toBeVisible();
  await expect
    .poll(async () => (await rows(page.request, id)).progress.map(({ lessonId }) => lessonId))
    .toEqual([first]);
});

test("a sign-in that Google refuses ends on the account page, which says so", async ({ page }) => {
  // As the browser that left for Google.
  await page.goto("/es/privacy/");
  await page.evaluate(
    (progress) => localStorage.setItem("perdura.progress", progress),
    JSON.stringify({ ...nothing, signingIn: true }),
  );
  await page.goto("/es/account/?error=access_denied");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("No se pudo entrar con Google. Probá de nuevo.");
  // It is not there any more: no other page asks the server for an account.
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  expect(await stored(page)).toEqual(nothing);
  await page.goto("/es/account/");
  await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  // Whoever left because the session had expired still has it expired.
  await page.evaluate(
    (progress) => localStorage.setItem("perdura.progress", progress),
    JSON.stringify({ ...expired, signingIn: true }),
  );
  await page.goto("/es/account/?error=access_denied");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("No se pudo entrar con Google. Probá de nuevo.");
  await expect(page.getByText(notice, { exact: true })).toBeVisible();
  expect(await stored(page)).toEqual(expired);
});

test("the privacy page says what is kept, where, and how to delete it, in both languages", async ({ page }) => {
  await page.goto("/es/privacy/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacidad");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Sin cuenta",
    "Con cuenta",
    "Lo que no se guarda",
    "Dónde",
    "Cómo borrarlo",
    "Quién lo hace",
  ]);
  const main = page.getByRole("main");
  await expect(main).toContainText("openid, email, profile");
  await expect(main.getByRole("list").first().getByRole("listitem")).toHaveText([
    "tu nombre y tu mail, y si Google verificó ese mail",
    "la dirección de tu foto en Google",
    "tu identificador de Google",
    "cuándo se creó tu cuenta, cuándo cambió y cuándo entraste por última vez",
    "tus sesiones: un código para cada una, cuándo empezó, cuándo se actualizó por última vez y cuándo vence",
    "las lecciones que completaste, con su fecha",
  ]);
  await expect(main).toContainText("tu navegador se la pide directamente a Google");
  await expect(main).toContainText("Revisado el 23 de diciembre de 2026.");
  // What stays in the browser: while the tab is open, and the name on the diploma.
  await expect(main).toContainText(
    "Mientras la pestaña está abierta, el navegador recuerda también lo que elegiste en las preguntas y lo que recorriste en los simuladores. Al cerrarla, se borra.",
  );
  await expect(main).toContainText("El nombre que escribís para tu diploma también queda solo en este navegador, tengas cuenta o no.");
  await expect(main).toContainText(
    "Al cerrar sesión o borrar la cuenta, este navegador borra también su copia de tu progreso y el nombre de tu diploma.",
  );
  await expect(main).toContainText(
    "Si tu sesión vence, los borra la próxima vez que abrís una página con tu progreso, y anota que venció para avisarte. Esa nota se va cuando entrás o elegís “Seguir sin cuenta”.",
  );
  await expect(main).toContainText(
    "Las lecciones que tu cuenta no llegó a recibir quedan en el navegador, para que no las pierdas. Si borrás la cuenta, esas también se borran.",
  );
  await expect(main).toContainText("tu dirección IP ni tu navegador");
  await expect(main).toContainText("En una base de datos Postgres de Neon. El sitio está alojado en Vercel.");
  await expect(main.getByRole("link", { name: "tu cuenta" })).toHaveAttribute("href", "/es/account/");
  await expect(main.getByRole("link", { name: "su repositorio de GitHub" })).toHaveAttribute(
    "href",
    `${repository}/issues`,
  );
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Privacidad" })).toHaveAttribute(
    "href",
    "/es/privacy/",
  );

  await page.goto("/en/privacy/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Without an account",
    "With an account",
    "What is not kept",
    "Where",
    "How to delete it",
    "Who runs it",
  ]);
  await expect(page.getByRole("main")).toContainText("your IP address or your browser");
  await expect(page.getByRole("main")).toContainText(
    "While the tab is open, the browser also remembers what you chose in the questions and what you went through in the simulators. Closing it erases that.",
  );
  await expect(page.getByRole("main")).toContainText(
    "The name you type for your diploma also stays in this browser only, whether you have an account or not.",
  );
  await expect(page.getByRole("main")).toContainText(
    "If your session expires, it deletes them the next time you open a page with your progress, and notes that it expired so that it can tell you.",
  );
  await expect(page.getByRole("main")).toContainText("Reviewed on December 23, 2026.");
  await expect(page.getByRole("main").getByRole("link", { name: "your account" })).toHaveAttribute(
    "href",
    "/en/account/",
  );
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Privacy" })).toHaveAttribute(
    "href",
    "/en/privacy/",
  );
});

test("the account, privacy and diploma pages give their own address and their translation", async ({ page }) => {
  for (const path of ["account/", "privacy/", "diploma/"])
    for (const [lang, other] of [
      ["es", "en"],
      ["en", "es"],
    ]) {
      await page.goto(`/${lang}/${path}`);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/${lang}/${path}$`));
      await expect(page.locator(`link[rel="alternate"][hreflang="${other}"]`)).toHaveAttribute(
        "href",
        new RegExp(`/${other}/${path}$`),
      );
    }
});

for (const path of ["/es/privacy/", "/en/privacy/", "/es/account/", "/en/account/"])
  test(`${path} is accessible and fits`, async ({ page }) => {
    await fits(page, path, (page) =>
      (path.includes("account") ? page.getByRole("button", { name: /Google$/ }) : page.getByRole("heading", { level: 2 }).first()).waitFor(),
    );
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

for (const lang of ["es", "en"])
  test(`with the session expired, every page in /${lang}/ is accessible and fits`, async ({ page }) => {
    await starts(page, expired);
    for (const path of ["", "path/", `learn/${first}/recap/`, "diploma/", "account/"])
      await fits(page, `/${lang}/${path}`, (page) => page.getByText(/^(Tu sesión venció|Your session expired)\./).waitFor());
  });

test("the account page signed in is accessible and fits", async ({ page, baseURL }) => {
  // The photo comes from Google, here from a stand-in.
  const photo = "https://lh3.googleusercontent.com/a/test-photo";
  await page.route(photo, (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="#04295c"/></svg>',
    }),
  );
  await signIn(page, baseURL!, { ...someone(), image: photo });
  await page.request.post("/api/progress", { data: { lessons: dated(slugs.slice(0, 6)) } });
  await fits(page, "/en/account/", (page) => page.getByRole("button", { name: "Sign out" }).waitFor());
  // Everything there is to press is at least 24 px tall.
  const heights = await page
    .getByRole("main")
    .locator("a, button")
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().height));
  expect(heights).toHaveLength(17);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(24);
  await expect(page.getByText("Mar 4, 2026")).toHaveCount(6);
  await expect(page.getByRole("main").locator("img")).toHaveAttribute("src", photo);
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByText(/It cannot be undone\.$/)).toBeVisible();
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});
