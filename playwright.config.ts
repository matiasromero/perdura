import { readdirSync, readFileSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Mutation tests run several copies of this suite at once, one per mutant, each
// with its own server and one browser. Stryker gives the number of the mutant.
const mutation = process.env.MUTATION === "1";
const mutant = process.env.__STRYKER_ACTIVE_MUTANT__;
// Browsers block some ports below 10081, and systems hand out those above 32767.
// Two mutation runs on one machine need MUTANT_PORTS to tell their servers apart.
const port = mutant
  ? Number(process.env.MUTANT_PORTS ?? 20000) + Number(mutant)
  : Number(process.env.PORT ?? 3210);

// Starts with the tests most likely to notice the mutant, to finish sooner.
const inSimulator =
  mutant &&
  readdirSync("src/simulator").find(
    (file) =>
      /\.tsx?$/.test(file) && readFileSync(`src/simulator/${file}`, "utf8").includes(`("${mutant}")`),
  );
// A scenario of its own has its own tests.
const simulator = inSimulator?.startsWith("lost-answer") ? "idempotency.spec.ts" : "simulator.spec.ts";

// Runs against the production build: `pnpm build` first.
// Set BASE_URL to test a deployment instead.
export default defineConfig({
  testDir: "tests",
  outputDir: `test-results/${port}`,
  fullyParallel: true,
  workers: mutation ? 1 : undefined,
  timeout: mutation ? 15_000 : undefined,
  expect: { timeout: mutation ? 2_000 : undefined },
  projects: inSimulator
    ? [
        { name: "simulator", testMatch: simulator },
        { name: "rest", testIgnore: simulator, dependencies: ["simulator"] },
      ]
    : [{ name: "all" }],
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    // Locally, use the installed Chrome instead of downloading a test browser.
    channel: process.env.CI ? undefined : "chrome",
    baseURL: process.env.BASE_URL ?? `http://localhost:${port}`,
    trace: mutation ? "off" : "retain-on-failure",
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `next start --port ${port}`,
        port,
        // Never test a stale server.
        reuseExistingServer: false,
      },
});
