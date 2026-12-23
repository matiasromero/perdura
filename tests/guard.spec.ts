import { signIn, someone } from "./people";
import { start } from "./servers";
import { expect, test } from "./test";

// Each test starts a server of its own, of the same build: a few seconds each.
test.describe.configure({ timeout: 60_000 });

// The stand-in for Google signs in anyone. src/db/index.ts allows it only with
// PERDURA_E2E=1, no DATABASE_URL and outside Vercel: a server that lacks any
// one of the three does not have it. The server of the other tests has all three.
const unreachable = "postgresql://test:test@database.invalid/none";
for (const [where, change] of [
  ["without PERDURA_E2E", { PERDURA_E2E: "" }],
  ["on Vercel", { VERCEL: "1" }],
  ["with a DATABASE_URL", { DATABASE_URL: unreachable }],
] as const)
  test(`the stand-in for Google does not exist ${where}`, async ({ request }) => {
    const server = await start(change);
    try {
      const sign = await request.post(`${server.url}/api/auth/test/sign-in`, {
        data: someone(),
        headers: { origin: server.url },
      });
      expect(sign.status()).toBe(404);
      expect((await request.get(`${server.url}/api/auth/test/rows?id=x`)).status()).toBe(404);
      // The rest of Better Auth is there.
      const google = await request.post(`${server.url}/api/auth/sign-in/social`, {
        data: { provider: "google", callbackURL: "/en/" },
        headers: { origin: server.url },
      });
      expect(new URL((await google.json()).url).hostname).toBe("accounts.google.com");
    } finally {
      server.stop();
    }
  });

test("when the database does not answer, lessons still read and progress waits in the browser", async ({
  page,
  baseURL,
}) => {
  const server = await start({ DATABASE_URL: unreachable });
  try {
    // A real session, from the server with a database. Cookies do not tell
    // ports apart: the other server gets it too, and has to ask its database.
    const { id } = await signIn(page, baseURL!);
    const progress = await page.request.get(`${server.url}/api/progress`);
    expect(progress.status()).toBe(503);
    expect(await progress.json()).toEqual({ error: "unavailable" });
    const write = await page.request.post(`${server.url}/api/progress`, {
      data: { lessons: [{ id: "retries", completedAt: new Date() }] },
    });
    expect(write.status()).toBe(503);
    expect((await page.request.delete(`${server.url}/api/account`)).status()).toBe(503);

    // This browser was signed in there.
    await page.addInitScript((id) => {
      localStorage.setItem("perdura.progress", JSON.stringify({ owner: id, done: {}, pending: [] }));
    }, id);
    const lesson = await page.goto(`${server.url}/es/learn/retries/recap/`);
    expect(lesson?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("button", { name: "Marcar la lección como completada" }).click();
    await expect(
      page.getByText("Completaste esta lección. Guardado en este navegador hasta poder guardarlo en tu cuenta."),
    ).toBeVisible();

    await page.goto(`${server.url}/es/account/`);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "No se pudo cargar tu cuenta. Tu progreso sigue guardado en este navegador.",
    );
    await page.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText([
      "No se pudo cargar tu cuenta.",
      "Sigue sin cargar.",
    ]);
  } finally {
    server.stop();
  }
});
