import { defineConfig, devices } from "@playwright/test";

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, ".env") });

/**
 * See https://playwright.dev/docs/test-configuration.
 * export default defineConfig
 */
export const baseConfig = defineConfig({
  testDir: "./tests",
  globalSetup: "./tests/helpers/global-setup.ts",
  globalTeardown: "./tests/helpers/global-teardown.ts",

  //global:
  // globalTimeout: 3 * 60 * 60 * 1000,

  /* Run tests in files in parallel */
  fullyParallel: false,

  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,

  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,

  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,

  /* Reporter to use */
  reporter: [
    [
      "html",
      {
        open: "never",
      },
    ],
    [
      "allure-playwright",
      {
        detail: true,
        suiteTitle: true,
        environmentInfo: {
          name: "QA",
          appName: "SAUCEDEMO",
          Release: "Release 1.1",
          node_version: process.version,
        },
      },
    ],
  ],

  /* Shared settings for all the projects below */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    // baseURL: "http://localhost:3000",

    /* Ignore HTTPS errors */
    ignoreHTTPSErrors: true,
    /* Ignore headed in CI */
    headless: !!process.env.CI,

    /* Collect trace when retrying the failed test */
    trace: "on-first-retry",

    /* Open browser in maximized window */
    viewport: null,
    //Capturing video for failure scenarios
    video: "retain-on-failure",
    //Always take screenshot if any failure
    screenshot: "on",
    //timeout:
    // actionTimeout: 10_000,

    launchOptions: {
      args: ["--start-maximized"],
    },
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        viewport: null,
        launchOptions: {
          args: ["--start-maximized", "--disable-blink-features=AutomationControlled", "--disable-features=IsolateOrigins,site-per-process", "--allow-no-sandbox-job"],
        },
      },
    },
    /*
    {
      name: "iPhone 13 chrome",
      // Use Chromium with the iPhone 13 device settings so this project can
      // run without requiring the separate WebKit browser installation.
      use: {
        ...devices["iPhone 13"],
        browserName: "chromium",
        channel: "chrome",
        video: "off",
      },
    },

    // {
    //   name: "firefox",
    //   use: { ...devices["Desktop Firefox"] },
    // },

    {
      name: "webkit-safari",
      use: { ...devices["Desktop Safari"], ignoreHTTPSErrors: true },
    },
    {
      name: "pixel 10 Pro",
      use: { ...devices["Pixel 10 Pro"], video: "on" },
    },

    // {
    //   name: "Mobile Chrome",
    //   use: { ...devices["Pixel 5"] },
    // },

    // {
    //   name: "Mobile Safari",
    //   use: { ...devices["iPhone 12"] },
    // },

    {
      name: "ms edge",
      use: {
        ...devices["Desktop Edge"],
        channel: "msedge",
      },
    },
*/
    // {
    //   name: "Google Chrome",
    //   use: {
    //     ...devices["Desktop Chrome"],
    //     channel: "chrome",
    //   },
    // },
  ],
});
