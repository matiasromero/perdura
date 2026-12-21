import { getAuth } from "@/auth";

// Better Auth's own routes, Google's callback among them. next.config.ts keeps
// them free of the redirect that adds a trailing slash.
const handle = async (request: Request) => (await getAuth()).handler(request);

export { handle as GET, handle as POST };
