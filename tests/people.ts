import type { APIRequestContext, Page } from "@playwright/test";

// A person of their own for each test, so that tests running at once never
// share an account.
let count = 0;
export const someone = () => {
  const id = `${process.pid}-${Date.now()}-${count++}`;
  return { name: `Ada ${id}`, email: `ada-${id}@example.test` };
};

// Signs in as Google would, through the stand-in of src/auth/testing.ts, at
// the server at `base`: the session cookie lands in the page's browser. Better
// Auth wants the origin of any request that carries cookies.
export async function signIn(
  page: Page,
  base: string,
  person: { name: string; email: string; image?: string } = someone(),
  headers: Record<string, string> = {},
) {
  const response = await page.request.post(`${base}/api/auth/test/sign-in`, {
    data: person,
    headers: { origin: base, ...headers },
  });
  if (!response.ok()) throw new Error(`test sign-in: ${response.status()}`);
  const { id } = (await response.json()) as { id: string };
  return { ...person, id };
}

// Every row the database holds about a person.
export async function rows(request: APIRequestContext, id: string) {
  const response = await request.get(`/api/auth/test/rows?id=${id}`);
  return (await response.json()) as {
    user: Record<string, unknown> | null;
    sessions: Record<string, unknown>[];
    accounts: Record<string, unknown>[];
    progress: { userId: string; lessonId: string; completedAt: string }[];
    verifications: number;
  };
}

// This browser's progress, as the site keeps it.
export const stored = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("perdura.progress") ?? "null"));

// What this browser keeps once the account's copy is gone. The other way
// around, once its session expired by itself: with the mark that says so.
export const nothing = { owner: null, done: {}, pending: [], signingIn: false, expired: false };
export const expired = { ...nothing, expired: true };

// This browser starts with this progress. What a test does later stays.
export const starts = (page: Page, progress: object) =>
  page.addInitScript(
    (progress) => {
      if (!localStorage.getItem("perdura.progress")) localStorage.setItem("perdura.progress", progress);
    },
    JSON.stringify(progress),
  );

// From now on this browser keeps nothing more for this page, as with its
// storage full, until there is room again. Other tabs are left as they are.
export const full = (page: Page) =>
  page.evaluate(() => {
    const { setItem } = Storage.prototype;
    Storage.prototype.setItem = () => {
      throw new DOMException("It is full.", "QuotaExceededError");
    };
    addEventListener("room", () => (Storage.prototype.setItem = setItem));
  });
export const room = (page: Page) => page.evaluate(() => dispatchEvent(new Event("room")));

// Lessons with the time each one was completed: one an hour, in this order,
// the last one on March 4, 2026.
export const dated = (lessons: string[]) =>
  lessons.map((id, index) => ({
    id,
    completedAt: new Date(Date.UTC(2026, 2, 4, 16 - lessons.length + index)).toISOString(),
  }));

// This browser already has these lessons done, without an account.
export const alreadyDone = (page: Page, lessons: string[]) =>
  starts(page, {
    owner: null,
    done: Object.fromEntries(dated(lessons).map(({ id, completedAt }) => [id, completedAt])),
    pending: [],
  });
