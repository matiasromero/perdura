import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { database, testing } from "@/db";
import { schema } from "@/db/schema";
import { testSignIn } from "./testing";

// Google's tokens let a site act at Google for the person. This one never
// does: it only needs to know who signed in. Better Auth would keep them, so
// every account is written without them.
const withoutTokens = async <Account>(account: Account) => ({
  data: {
    ...account,
    accessToken: null,
    refreshToken: null,
    idToken: null,
    accessTokenExpiresAt: null,
    refreshTokenExpiresAt: null,
    scope: null,
  },
});

async function create() {
  return betterAuth({
    // BETTER_AUTH_URL and BETTER_AUTH_SECRET come from the environment.
    // Stryker disable next-line StringLiteral: Better Auth reads the provider only for UUID, JSON and array columns and for searches by part of a text, and the site has none of them.
    database: drizzleAdapter(await database(), { provider: "pg", schema }),
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        // Google asks for openid, email and profile, and nothing else: left
        // alone, it adds every scope the person ever granted the site.
        includeGrantedScopes: false,
      },
    },
    // The state of a sign-in waits for Google in an encrypted cookie, not in
    // the database.
    account: { storeStateStrategy: "cookie" },
    databaseHooks: {
      // Better Auth writes the IP address and the browser of each session.
      // The site does not need them.
      session: {
        create: { before: async (session) => ({ data: { ...session, ipAddress: null, userAgent: null } }) },
      },
      account: { create: { before: withoutTokens }, update: { before: withoutTokens } },
    },
    // A sign-in that fails before the language is known, such as one with an
    // expired state, ends on the account page in English: x-default.
    onAPIError: { errorURL: "/en/account/" },
    plugins: testing() ? [testSignIn()] : undefined,
  });
}

// Made on first use, with the database: a page never waits for it.
let auth: ReturnType<typeof create> | undefined;
export const getAuth = () => (auth ??= create());
