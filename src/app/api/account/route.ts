import { eq } from "drizzle-orm";
import { getAuth } from "@/auth";
import { answer, person, unavailable } from "@/auth/session";
import { database } from "@/db";
import { user } from "@/db/schema";

// Deletes the account of the person signed in: the user, and with it, by the
// database's own rule, its sessions, its link to Google and its progress.
export async function DELETE(request: Request) {
  try {
    const { user: signedIn, cookies } = await person(request);
    if (!signedIn) return answer(null, 401, cookies);
    await (await database()).delete(user).where(eq(user.id, signedIn.id));
    // Signing out of a session that is gone only clears its cookie.
    const { headers } = await (await getAuth()).api.signOut({
      headers: request.headers,
      returnHeaders: true,
    });
    return answer(null, 200, headers.getSetCookie());
  } catch {
    return unavailable();
  }
}
