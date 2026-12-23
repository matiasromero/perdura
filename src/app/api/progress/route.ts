import { eq } from "drizzle-orm";
import { answer, person, unavailable } from "@/auth/session";
import { lessons } from "@/content/path";
import { database } from "@/db";
import { lessonProgress } from "@/db/schema";

const known = new Set<unknown>(lessons.map(({ slug }) => slug));

const completed = async (userId: string) =>
  (await database())
    .select({ id: lessonProgress.lessonId, completedAt: lessonProgress.completedAt })
    .from(lessonProgress)
    .where(eq(lessonProgress.userId, userId));

// Who is signed in, and the lessons of their account.
export async function GET(request: Request) {
  try {
    const { user, cookies } = await person(request);
    if (!user) return answer({ user: null }, 200, cookies);
    const { id, name, email, image } = user;
    return answer({ user: { id, name, email, image }, lessons: await completed(id) }, 200, cookies);
  } catch {
    return unavailable();
  }
}

// Adds lessons to the account: a union, so nothing is lost and a lesson
// already there keeps its date. Lessons the site does not have are left out.
export async function POST(request: Request) {
  // A body that is not JSON, or has no list of lessons, is refused.
  const sent = await request
    .json()
    .then((body) => body.lessons)
    .catch(() => {});
  if (!Array.isArray(sent)) return answer(null, 400);
  const now = Date.now();
  const rows = (sent as { id: unknown; completedAt: unknown }[])
    .filter((lesson) => known.has(lesson?.id))
    .map(({ id, completedAt }) => ({
      lessonId: id as string,
      // A date from the future is now, and so is none.
      completedAt: new Date(Math.min(new Date(String(completedAt)).getTime() || now, now)),
    }));
  try {
    const { user, cookies } = await person(request);
    if (!user) return answer(null, 401, cookies);
    if (rows.length)
      await (await database())
        .insert(lessonProgress)
        .values(rows.map((row) => ({ ...row, userId: user.id })))
        .onConflictDoNothing();
    return answer({ lessons: await completed(user.id) }, 200, cookies);
  } catch {
    return unavailable();
  }
}
