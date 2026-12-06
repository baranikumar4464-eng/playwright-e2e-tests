import { test, expect } from "@playwright/test";

test("Homequote", async ({ page }) => {
  await page.goto("https://memberapps.qa1.acg.aaa.com/auto-quote/home-quote?p=home");
  // await page.locator('label.radio-label:has(input[name="insurance"][value="HO3"]) span.radio-mark').click();
  // await expect(page.locator('input[name="insurance"][value="HO3"]')).toBeChecked();
  const loadIndicators = [".spinner", ".loader"].join(",");
  async function waitForLoad() {
    const spinner = page.locator(loadIndicators).filter({ visible: true }).first();
    // const waitForLoading = page.locator(`${loadIndicators}:visible`).first();
    await spinner.waitFor({ state: "visible", timeout: 10_000 }).catch(() => {});
    await spinner.waitFor({ state: "hidden", timeout: 30_000 });
  }

  async function address_suggest() {
    const firstSuggestion = page.locator(".pac-container:visible .pac-item").first();
    await firstSuggestion.waitFor({ state: "visible" });
    await firstSuggestion.click();
  }
  await waitForLoad();
  await page.locator('label.radio-label:has(input[value="HO3"][name="insurance"]) span.radio-mark').click();
  const priamry_address = await page.getByRole("textbox", { name: "Street address, city, state" });
  await priamry_address.pressSequentially("459 Napoleon Road, Michigan Center, MI 49254");
  await address_suggest();
  await waitForLoad();
  await page.locator(".form-control").nth(1).click();
  await page.getByRole("textbox", { name: "First name" }).fill("Tester");
  await page.getByRole("textbox", { name: "Last name" }).fill("Tester");
  await page.getByRole("textbox", { name: "Email address" }).fill("test@test.com");
  await page.getByRole("textbox", { name: "Date of Birth (mm/dd/yyyy)" }).fill("10/10/2000");
  await page.getByText("Married", { exact: true }).click();
  // const married = page.locator("span.marital-status-container:has(.option-married) input");
  // await married.check();
  await page.getByText(" Male", { exact: true }).click();
  await page.getByRole("textbox", { name: "Preferred contact number" }).fill("9999999999");
  await page.locator("#ismobile").click();
  await page.getByText(" Continue ", { exact: true }).click();
});

test("Test Home HO3 Quote", async ({ page }) => {
  await page.goto("https://memberapps.qa1.acg.aaa.com/auto-quote/home-quote?p=home");
  await expect(page.getByRole(""));
});

test("Complete home quote form", async ({ page }) => {
  test.setTimeout(120_000);

  const loadingIndicators = ['[aria-busy="true"]', '[role="progressbar"]', "app-spinner", "app-loader", ".spinner", '[class*="spinner"]', '[id*="spinner"]', ".loader", ".loading-overlay", ".loading-indicator"].join(", ");
  const waitForLoadingToFinish = async () => {
    const visibleLoadingIndicator = page.locator(loadingIndicators).filter({ visible: true }).first();
    await visibleLoadingIndicator.waitFor({ state: "visible", timeout: 30_000 });
    await visibleLoadingIndicator.waitFor({ state: "hidden", timeout: 60_000 });
  };

  await Promise.all([
    page.goto("https://memberapps.qa1.acg.aaa.com/auto-quote/home-quote?p=home", {
      waitUntil: "domcontentloaded",
    }),
    waitForLoadingToFinish(),
  ]);

  const homeInsuranceOption = page.locator('label.radio-label:has(input[name="insurance"][value="HO3"]) span.radio-mark');
  await expect(homeInsuranceOption).toBeVisible({ timeout: 30_000 });
  await homeInsuranceOption.click();

  const addressInput = page.getByRole("textbox", {
    name: "Street address, city, state",
  });
  await expect(addressInput).toBeVisible();
  await addressInput.fill("459 Napoleon Road, Michigan Center, MI 49254");

  const firstAddressSuggestion = page.locator(".pac-container:visible .pac-item").first();
  await expect(firstAddressSuggestion).toBeVisible({ timeout: 30_000 });
  await firstAddressSuggestion.click();
  await waitForLoadingToFinish();

  const noAnswerText = page.getByText("No", { exact: true });
  const livedAtAddressLessThanThreeYearsNo = noAnswerText.locator("xpath=..").locator('input[type="radio"]');
  await livedAtAddressLessThanThreeYearsNo.check();
  await expect(livedAtAddressLessThanThreeYearsNo).toBeChecked();

  const firstNameInput = page.getByRole("textbox", { name: "First name" });
  await expect(firstNameInput).toBeVisible({ timeout: 30_000 });
  await firstNameInput.fill("Tester");
  await page.getByRole("textbox", { name: "Last name" }).fill("Tester");
  await page.getByRole("textbox", { name: "Email address" }).fill("test@test.com");
  await page.getByRole("textbox", { name: "Date of Birth (mm/dd/yyyy)" }).fill("10/10/2000");

  const marriedRadio = page.locator('input[name="maritalStatus"]').nth(1);
  await marriedRadio.check();
  await expect(marriedRadio).toBeChecked();

  const maleRadio = page.getByRole("radio", { name: "Gender" });
  await maleRadio.check();
  await expect(maleRadio).toBeChecked();

  await page.getByRole("textbox", { name: "Preferred contact number" }).fill("9999999999");
  const mobilePhoneCheckbox = page.locator("#ismobile");
  if (!(await mobilePhoneCheckbox.isChecked())) {
    await page.locator("label.cov-info .checkmark").click();
  }
  await expect(mobilePhoneCheckbox).toBeChecked();

  await page.getByRole("button", { name: "Continue", exact: true }).click();
});
