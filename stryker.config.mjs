import { execFileSync } from "node:child_process";

// Paths as they are, without quotes around accents. The diff of a large version
// is longer than the megabyte Node takes from a command, which stopped the run.
const git = (...args) =>
  execFileSync("git", ["-c", "core.quotePath=false", ...args], {
    encoding: "utf8",
    maxBuffer: Infinity,
  }).split("\n");
// Brackets mean something else in a pattern, and folders such as [lang] have them.
const whole = (file) => file.replace(/[[\]]/g, "?");

// With MUTATION_BASE=<branch>, only the lines that changed since that branch.
// Stryker leaves out a mutant that is only partly inside those lines, such as
// one that empties a whole function, so the full run is still the reference.
function changedLines(base) {
  const mutate = git("ls-files", "--others", "--exclude-standard", "src").map(whole);
  const diff = git("diff", "--unified=0", "--no-prefix", "--no-color", "--no-ext-diff",
    "--diff-filter=d", "--merge-base", base, "--", "src");
  let file, added, header;
  for (const line of diff) {
    if (line.startsWith("diff --git ")) [header, added] = [true, false];
    else if (header && line.startsWith("new file mode")) added = true;
    else if (header && line.startsWith("+++ ")) {
      [header, file] = [false, line.slice(4)];
      // Stryker refuses a range on a pattern, and a path with brackets is one.
      if (added || /[[\]]/.test(file)) mutate.push(whole(file));
    } else if (!header && line.startsWith("@@ ") && !mutate.includes(whole(file))) {
      const [, start, count = "1"] = /\+(\d+)(?:,(\d+))? @@/.exec(line);
      // A hunk that only deletes has no new lines to mutate.
      if (count !== "0") mutate.push(`${file}:${start}-${Number(start) + Number(count) - 1}`);
    }
  }
  return mutate.filter((entry) => /\.tsx?(:|$)/.test(entry));
}

const base = process.env.MUTATION_BASE;
const files = base ? changedLines(base) : ["src/**/*.{ts,tsx}"];

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  // Only texts and data in these.
  mutate: [
    ...files,
    "!src/fonts/**",
    "!src/i18n/{es,en}.ts",
    "!src/content/{lessons,path.es,path.en}.ts",
    "!src/content/{glossary,reference}*.ts",
    "!src/content/versions.ts",
    // The tables as Drizzle reads them, which the migrations repeat, and the
    // stand-ins the e2e suite runs on: none of it runs on the site.
    "!src/db/schema.ts",
    "!src/db/memory.ts",
    "!src/auth/testing.ts",
  ],
  // Works on a copy, so the code can be edited meanwhile.
  symlinkNodeModules: false,
  ignorePatterns: [".next", "playwright-report", "reports", "test-results", "public/pagefind"],
  // One build has every mutant. Each run turns on one of them, and pages render
  // on request: prerendered ones would already be fixed. The search index is
  // made first, from prerendered pages with no mutant on. See the script.
  buildCommand: "node scripts/mutation-build.mjs",
  testRunner: "command",
  // The CI runner has 8 GB of memory, and each copy needs about one.
  concurrency: process.env.CI ? 6 : undefined,
  commandRunner: {
    // Only a failed test detects a mutant. Any other error counts against the score.
    // The line after the count names the test that failed: the report says which
    // test detected each mutant, and a first pass that fails says where.
    command: "! playwright test --max-failures=1 --reporter=line | grep -A1 -E '^ +[0-9]+ failed'",
  },
  reporters: ["clear-text", "progress", "html"],
  // A mutant that hangs a page fails a test within its 15 s, and that stops the
  // run. So the limit of a run only has to tell a slow run from one that never
  // ends. A mutant detected late takes as long as the whole suite, and five
  // copies of it at once took up to twice as long as the first pass, alone.
  timeoutFactor: 3,
  timeoutMS: 30_000,
  // The first pass runs the whole suite once, with one worker. That takes
  // minutes, and on a busy machine more than the five that are the default,
  // which stops the run before its first mutant.
  dryRunTimeoutMinutes: 20,
  thresholds: { high: 95, low: 90, break: 90 },
};

export default config;
