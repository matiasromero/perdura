import { readdirSync, readFileSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";
import { testServer } from "./tests/servers";

// Mutation tests run several copies of this suite at once, one per mutant, each
// with its own server and one browser. Stryker gives the number of the mutant.
const mutation = process.env.MUTATION === "1";
const mutant = process.env.__STRYKER_ACTIVE_MUTANT__;
// Browsers block some ports below 10081, and systems hand out those above 32767.
// Two mutation runs on one machine need MUTANT_PORTS to tell their servers apart.
// The first pass, with no mutant, takes the port below them.
const port = mutation
  ? Number(process.env.MUTANT_PORTS ?? 20000) + Number(mutant ?? -1)
  : Number(process.env.PORT ?? 3210);

// Each part of src/, and the specs that know it best. The first match wins. A
// wrong entry costs time, never a detection: every test still runs.
const specs = [
  // What each step marks, in every simulator.
  ["simulator/changes", "story.spec.ts"],
  ["simulator/change", "change.spec.ts"],
  ["simulator/lost-answer", "idempotency.spec.ts"],
  ["simulator/saga", "saga.spec.ts", "story.spec.ts"],
  ["simulator/replay-test", "replay-test.spec.ts"],
  // How the lessons load them: the home page imports its own directly.
  [
    "simulator/lazy",
    "simulator.spec.ts",
    "change.spec.ts",
    "idempotency.spec.ts",
    "saga.spec.ts",
    "replay-test.spec.ts",
    "lessons.spec.ts",
  ],
  // The home page's simulator and the others are built on these files. The
  // home page's tests are the quickest, and then those that go through every step.
  [
    "simulator/",
    "home.spec.ts",
    "story.spec.ts",
    "simulator.spec.ts",
    "change.spec.ts",
    "idempotency.spec.ts",
    "saga.spec.ts",
    "replay-test.spec.ts",
  ],
  ["components/timeline", "visuals.spec.ts"],
  ["components/pieces", "visuals.spec.ts"],
  ["components/options", "visuals.spec.ts"],
  ["components/header", "base.spec.ts", "account.spec.ts", "reference.spec.ts"],
  // What a link shows where it is shared, the sitemap and robots.txt.
  ["app/[lang]/share.png", "share.spec.ts"],
  ["app/sitemap", "share.spec.ts"],
  ["app/robots", "share.spec.ts"],
  ["components/footer", "base.spec.ts", "account.spec.ts"],
  // Progress, the account and what keeps them.
  ["db/", "guard.spec.ts", "account.spec.ts"],
  ["auth/", "account.spec.ts", "guard.spec.ts"],
  ["app/api/", "account.spec.ts", "guard.spec.ts"],
  ["progress/diploma", "diploma.spec.ts"],
  ["progress/sheet", "diploma.spec.ts"],
  ["progress/name", "diploma.spec.ts"],
  ["progress/signature", "diploma.spec.ts"],
  // These need no account, and neither do most of their tests.
  ["progress/closing", "progress.spec.ts", "account.spec.ts", "diploma.spec.ts"],
  ["progress/complete", "progress.spec.ts", "account.spec.ts", "diploma.spec.ts"],
  ["progress/continue", "progress.spec.ts", "home.spec.ts", "account.spec.ts"],
  ["progress/path", "progress.spec.ts", "account.spec.ts", "diploma.spec.ts"],
  ["progress/", "account.spec.ts", "progress.spec.ts", "diploma.spec.ts"],
  ["app/[lang]/account", "account.spec.ts", "share.spec.ts"],
  ["app/[lang]/privacy", "account.spec.ts", "share.spec.ts"],
  ["app/[lang]/diploma", "diploma.spec.ts", "share.spec.ts"],
  ["app/[lang]/layout", "base.spec.ts", "share.spec.ts", "account.spec.ts"],
  ["app/global-not-found", "base.spec.ts"],
  ["metadata", "share.spec.ts", "base.spec.ts"],
  ["site", "share.spec.ts", "base.spec.ts"],
  ["i18n/fill", "reference.spec.ts", "base.spec.ts"],
  ["i18n/", "base.spec.ts"],
  ["app/[lang]/page", "home.spec.ts", "progress.spec.ts", "base.spec.ts"],
  ["components/reference", "reference.spec.ts", "share.spec.ts"],
  ["components/search-form", "search.spec.ts", "reference.spec.ts"],
  ["components/search", "search.spec.ts"],
  ["components/table", "reference.spec.ts", "lessons.spec.ts"],
  ["app/[lang]/reference", "reference.spec.ts", "share.spec.ts"],
  ["app/[lang]/search", "search.spec.ts", "share.spec.ts"],
  ["components/code-block", "code.spec.ts", "lessons.spec.ts"],
  ["components/code-in-view", "code.spec.ts", "lessons.spec.ts"],
  ["components/copy-code", "code.spec.ts"],
  ["components/reveal", "lessons.spec.ts"],
  ["components/example-code", "code.spec.ts", "replay-test.spec.ts", "lessons.spec.ts"],
  ["components/", "lessons.spec.ts"],
  ["content/", "lessons.spec.ts"],
  // A lesson page also holds its way into the reference, what search reads of
  // it, and the button that completes it.
  ["app/[lang]/learn", "lessons.spec.ts", "progress.spec.ts", "reference.spec.ts", "share.spec.ts"],
  ["app/[lang]/path", "progress.spec.ts", "share.spec.ts", "lessons.spec.ts"],
  ["app/", "lessons.spec.ts"],
];
// lessons.spec.ts is long, and it gets late to the tests that know these parts:
// the words in the titles of those to start with.
const words: Record<string, RegExp> = {
  "components/answers.tsx": /\banswer|\bchosen\b/,
  "components/question.tsx": /\banswer|\bquestion/,
  "components/term.tsx": /\bdefinition/,
  "components/popover.tsx": /\bdefinition/,
  "components/event-history.tsx": /\bhistor/,
};
// After those specs, the others: the quick ones that look at many pages first,
// the simulators last. Then any spec this list does not name.
const rest = [
  "visuals.spec.ts",
  "code.spec.ts",
  "lessons.spec.ts",
  "base.spec.ts",
  "home.spec.ts",
  "share.spec.ts",
  "reference.spec.ts",
  "search.spec.ts",
  "story.spec.ts",
  "simulator.spec.ts",
  "change.spec.ts",
  "idempotency.spec.ts",
  "saga.spec.ts",
  "replay-test.spec.ts",
  "progress.spec.ts",
  "diploma.spec.ts",
  "account.spec.ts",
  // Starts servers of its own: last.
  "guard.spec.ts",
];
// The tests that repeat once per lesson take most of the time: always last.
const perLesson =
  / (\d+\.\d+ is accessible and fits|\d+\.\d+ shows its code whole|\S+ has questions with one right answer|the recap of \d+\.\d+ says)/;
// The file that holds the mutant, to start with the tests most likely to
// notice it and finish sooner.
const mutated =
  mutant &&
  readdirSync("src", { recursive: true, encoding: "utf8" }).find(
    (file) =>
      /\.tsx?$/.test(file) &&
      readFileSync(`src/${file}`, "utf8").includes(`stryMutAct_9fa48("${mutant}")`),
  );
const [, ...first] = (mutated && specs.find(([part]) => mutated.startsWith(part))) || [];
// A file that the table does not name runs the suite in its usual order.
const order = first.length ? [...first, ...rest.filter((spec) => !first.includes(spec))] : [];
const known = words[mutated ?? ""];

// Runs against the production build: `pnpm build` first.
// Set BASE_URL to test a deployment instead.
export default defineConfig({
  testDir: "tests",
  outputDir: `test-results/${port}`,
  fullyParallel: true,
  // When the network of the machine changes, as on a PC that has just started,
  // the browser drops what it is loading. Only that failure is tried again, once,
  // after the tests still to run in its project: by then the network has usually
  // had time to settle.
  retries: [{ count: 1, condition: /net::ERR_NETWORK_CHANGED/ }],
  retryStrategy: "deferred",
  workers: mutation ? 1 : undefined,
  timeout: mutation ? 15_000 : undefined,
  expect: { timeout: mutation ? 2_000 : undefined },
  projects: mutation
    ? [
        ...(known
          ? [{ name: "known", testMatch: order[0], grep: known, grepInvert: perLesson }]
          : []),
        ...order.map((spec, index) => ({
          name: spec,
          testMatch: spec,
          grepInvert: known && !index ? [perLesson, known] : perLesson,
          dependencies: index ? [order[index - 1]] : known ? ["known"] : [],
        })),
        { name: "rest", testIgnore: order, grepInvert: perLesson, dependencies: order.slice(-1) },
        { name: "each lesson", grep: perLesson, dependencies: ["rest"] },
      ]
    : [{ name: "all" }],
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    // Locally, use the installed Chrome instead of downloading a test browser.
    channel: process.env.CI ? undefined : "chrome",
    // The test browser of the CI is a headless shell on Linux. Left alone it
    // hints its fonts in full, which gives every letter a whole number of
    // pixels: a line would break elsewhere than in a browser with a window,
    // which does not round them. Chrome itself ignores the switch.
    launchOptions: { args: ["--font-render-hinting=none"] },
    baseURL: process.env.BASE_URL ?? `http://localhost:${port}`,
    trace: mutation ? "off" : "retain-on-failure",
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `next start --port ${port}`,
        port,
        // tests/servers.ts starts others, each without one of these.
        env: testServer(port),
        // Never test a stale server.
        reuseExistingServer: false,
      },
});
