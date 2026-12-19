import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/kara",
  timeout: 45_000,
  workers: 1,
  fullyParallel: false,
  outputDir: "test-results/kara",
  use: {
    baseURL: process.env.KARA_TEST_URL || "http://127.0.0.1:3186",
    channel: "chrome",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" } },
  ],
});
