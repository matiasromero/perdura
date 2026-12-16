import { defineConfig, devices } from "@playwright/test";

const port = 3210;

// Runs against the production build: `pnpm build` first.
// Set BASE_URL to test a deployment instead.
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    // Locally, use the installed Chrome instead of downloading a test browser.
    channel: process.env.CI ? undefined : "chrome",
    baseURL: process.env.BASE_URL ?? `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `pnpm start --port ${port}`,
        url: `http://localhost:${port}/es/`,
        // Never test a stale server.
        reuseExistingServer: false,
      },
});
