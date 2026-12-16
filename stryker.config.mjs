import { execFileSync } from "node:child_process";

// With MUTATION_BASE=<branch>, only the files that changed since that branch.
const base = process.env.MUTATION_BASE;
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).split("\n");
const files = base
  ? [
      ...git("diff", "--name-only", "--diff-filter=d", "--merge-base", base, "--", "src"),
      ...git("ls-files", "--others", "--exclude-standard", "src"),
    ]
      .filter((file) => /\.tsx?$/.test(file))
      // Brackets mean something else in a pattern, and folders such as [lang] have them.
      .map((file) => file.replace(/[[\]]/g, "?"))
  : ["src/**/*.{ts,tsx}"];

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  // Only texts and data in these.
  mutate: [
    ...files,
    "!src/fonts/**",
    "!src/i18n/{es,en}.ts",
    "!src/content/{lessons,path.es,path.en}.ts",
  ],
  // Works on a copy, so the code can be edited meanwhile.
  symlinkNodeModules: false,
  ignorePatterns: [".next", "playwright-report", "reports", "test-results"],
  // One build has every mutant. Each run turns on one of them, and pages render
  // on request: prerendered ones would already be fixed.
  buildCommand: "next build --experimental-build-mode compile",
  testRunner: "command",
  // The CI runner has 8 GB of memory, and each copy needs about one.
  concurrency: process.env.CI ? 6 : undefined,
  commandRunner: {
    // Only a failed test detects a mutant. Any other error counts against the score.
    command: "! playwright test --max-failures=1 --reporter=line | grep -E '^ +[0-9]+ failed'",
  },
  reporters: ["clear-text", "progress", "html"],
  timeoutMS: 60_000,
  thresholds: { high: 95, low: 90, break: 90 },
};

export default config;
