import { defineConfig, devices } from "@playwright/test";
import { baseConfig } from "../playwright.config.ts";
import { EnvConfig } from "../tests/helpers/config-fixture.ts";
import { getAutoQuoteEnvironmentConfig } from "../tests/helpers/auto-quote-environment";
import path from "path";

const autoQuoteEnvironment = getAutoQuoteEnvironmentConfig();
console.log(`--- RUNNING AUTO QUOTE IN ${autoQuoteEnvironment.environment.toUpperCase()} ---`);
export default defineConfig<EnvConfig>({
  ...baseConfig, //load all existing config values
  timeout: 300_000,
  expect: {
    ...baseConfig.expect,
    timeout: 45_000,
  },
  globalSetup: "../tests/helpers/global-setup.ts",
  globalTeardown: "../tests/helpers/global-teardown.ts",
  testDir: path.resolve(process.cwd(), "./tests"),
  use: {
    ...baseConfig.use,
    actionTimeout: 45_000,
    navigationTimeout: 90_000,
    envName: "test",
    appUrl: "https://katalon-demo-cura.herokuapp.com/",
    nopCommerceWeb: "https://admin-demo.nopcommerce.com/",
    autoQuoteUrl: autoQuoteEnvironment.url,
    dbConfig: {
      server: "",
      dbname: "",
      connnectionStr: "",
    },
  },
});
