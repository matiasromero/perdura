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
