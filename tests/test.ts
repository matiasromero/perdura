import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";

// Stryker chooses the mutant with an environment variable, which only the
// server can read. Without this, mutants in browser code would never run.
const mutant = process.env.__STRYKER_ACTIVE_MUTANT__;

export const test = base.extend({
  page: async ({ page }, provide) => {
    if (mutant) {
      await page.addInitScript((activeMutant) => {
        Object.assign(globalThis, { __stryker__: { activeMutant } });
      }, mutant);
    }
    await provide(page);
  },
});
