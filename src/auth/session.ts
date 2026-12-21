import { getAuth } from ".";

// The person of a request, always from its session cookie: never from an id
// the browser sends. Reading the session may renew its cookie, or clear one
// whose session is gone, so the answer carries those cookies on.
export async function person(request: Request) {
  const auth = await getAuth();
  const { headers, response } = await auth.api.getSession({
    headers: request.headers,
    returnHeaders: true,
  });
  return { user: response?.user ?? null, cookies: headers.getSetCookie() };
}

// An answer about one person, which no cache may keep.
export function answer(body: unknown, status = 200, cookies: string[] = []) {
  const response = Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
  for (const cookie of cookies) response.headers.append("set-cookie", cookie);
  return response;
}

// The database did not answer. The page keeps the change in the browser.
export const unavailable = () => answer({ error: "unavailable" }, 503);
