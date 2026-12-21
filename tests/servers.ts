import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";

// What the server under test gets. The values are fake: Google is never
// reached, and the secret signs only test sessions. With PERDURA_E2E and no
// DATABASE_URL, outside Vercel, the server keeps its data in memory (PGlite)
// and has a stand-in for Google's answer (src/auth/testing.ts).
export const testServer = (port: number): Record<string, string> => ({
  PERDURA_E2E: "1",
  // Empty, whatever the shell running the tests has.
  DATABASE_URL: "",
  VERCEL: "",
  BETTER_AUTH_URL: `http://localhost:${port}`,
  BETTER_AUTH_SECRET: "test-secret-for-e2e-only-not-used-anywhere-else",
  GOOGLE_CLIENT_ID: "test-client-id.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "test-client-secret",
});

const free = () =>
  new Promise<number>((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => resolve(port));
    });
  });

// Wherever node_modules is: mutation tests run a copy two folders below it.
const next = require.resolve("next/dist/bin/next");

// Another server of the same build, with `change` on top of the test server's
// environment: a port the system says is free, and its address once it answers.
export async function start(change: Record<string, string>) {
  const port = await free();
  const server: ChildProcess = spawn(process.execPath, [next, "start", "--port", String(port)], {
    env: { ...process.env, ...testServer(port), ...change },
    stdio: "ignore",
  });
  const url = `http://localhost:${port}`;
  for (let tries = 0; ; tries++) {
    try {
      await fetch(`${url}/en/privacy/`);
      break;
    } catch (error) {
      if (tries > 200 || server.exitCode !== null) throw error;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
  return { url, stop: () => server.kill() };
}
