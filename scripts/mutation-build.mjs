import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

// A mutation run needs two things from the build: the search index, which is
// made from prerendered pages, and then pages that render on request, because
// prerendered ones would already be fixed. Stryker works in a copy that has no
// node_modules of its own, so Next.js is found from this file upwards.
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const run = (...args) => execFileSync(process.execPath, args, { stdio: "inherit" });

run(next, "build");
run("scripts/search-index.mjs");
run(next, "build", "--experimental-build-mode", "compile");
