import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { handleOAuthUserInfo } from "better-auth/oauth2";
import { eq } from "drizzle-orm";
import { database } from "@/db";
import { account, lessonProgress, session, user, verification } from "@/db/schema";

// Google cannot be driven by a test. This plugin stands in for its answer, and
// src/auth/index.ts adds it only when testing() is true: on a server started
// with PERDURA_E2E=1, with no DATABASE_URL and outside Vercel. Anywhere else
// these addresses do not exist, and tests/account.spec.ts checks it.
export const testSignIn = () => ({
  id: "perdura-test-sign-in",
  endpoints: {
    // What Google's callback does with the person it names, with tokens like
    // Google's, so that a test can see they are not kept.
    testSignIn: createAuthEndpoint("/test/sign-in", { method: "POST" }, async (ctx) => {
      const { name, email, image = null } = ctx.body as { name: string; email: string; image?: string | null };
      const googleId = `test-${email}`;
      const { data } = await handleOAuthUserInfo(ctx, {
        userInfo: { id: googleId, name, email, emailVerified: true, image },
        account: {
          providerId: "google",
          accountId: googleId,
          accessToken: "test-access-token",
          refreshToken: "test-refresh-token",
          idToken: "test-id-token",
          accessTokenExpiresAt: new Date(Date.now() + 3_600_000),
          scope: "openid,email,profile",
        },
      });
      if (!data) throw new APIError("BAD_REQUEST");
      await setSessionCookie(ctx, data);
      return ctx.json({ id: data.user.id });
    }),
    // Every row the database holds about a person, by their id, as it holds it.
    testRows: createAuthEndpoint("/test/rows", { method: "GET" }, async (ctx) => {
      const db = await database();
      const id = String(ctx.query?.id);
      return ctx.json({
        user: (await db.select().from(user).where(eq(user.id, id)))[0] ?? null,
        sessions: await db.select().from(session).where(eq(session.userId, id)),
        accounts: await db.select().from(account).where(eq(account.userId, id)),
        progress: await db.select().from(lessonProgress).where(eq(lessonProgress.userId, id)),
        verifications: (await db.select().from(verification)).length,
      });
    }),
  },
});
