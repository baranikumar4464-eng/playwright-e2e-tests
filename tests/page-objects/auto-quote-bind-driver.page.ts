import { expect, type Page } from "@playwright/test";
import type { AutoQuoteTestData } from "../helpers/auto-quote-test-data";
import AutoQuoteBasePage from "./auto-quote-base.page";

export default class AutoQuoteBindDriverPage extends AutoQuoteBasePage {
  constructor(page: Page) {
    super(page);
  }

  private get licenseNumberInput() {
    return this.page.getByRole("textbox", { name: "Driver license number", exact: true });
  }

  private get emailInput() {
    return this.page.getByRole("textbox", { name: "Email address", exact: true });
  }

  private get phoneInput() {
    return this.page.getByRole("textbox", { name: "Mobile phone number", exact: true });
  }

  async completeDriverInformation(data: AutoQuoteTestData) {
    if (!data.driverLicenseNumber || !data.licenseState) {
      throw new Error(`Auto Quote data row "${data.testId}" must include DL Number and DL State.`);
    }

    await this.waitForScreenReady(this.licenseNumberInput, 120_000);
    await this.fillAfterLoading(this.licenseNumberInput, data.driverLicenseNumber);
    await expect(this.licenseNumberInput).toHaveValue(data.driverLicenseNumber);

    const licenseState = this.page.getByRole("combobox");
    await expect(licenseState).toHaveCount(1);
    const tagName = await licenseState.evaluate((element) => element.tagName);
    const currentState =
      tagName === "INPUT" ? await licenseState.inputValue() : (await licenseState.innerText()).trim();

    if (currentState.toUpperCase() !== data.licenseState.toUpperCase()) {
      if (tagName === "INPUT") {
        await this.fillAfterLoading(licenseState, data.licenseState);
      } else {
        await this.clickAfterLoading(licenseState);
      }

      const stateOption = this.page.getByRole("option", {
        name: data.licenseState,
        exact: true,
      });
      await expect(stateOption).toBeVisible();
      await this.clickAfterLoading(stateOption);
    }

    await expect(licenseState).toContainText(data.licenseState);
    await expect(this.emailInput).toHaveValue(data.email);
    const actualPhone = (await this.phoneInput.inputValue()).replace(/\D/g, "");
    const expectedPhone = data.phone.replace(/\D/g, "");
    if (actualPhone !== expectedPhone) {
      throw new Error(`Auto Quote data row "${data.testId}" has a phone number that differs from the driver screen.`);
    }

    await this.clickAfterLoading(this.page.getByRole("button", { name: "Continue", exact: true }));
    await this.waitForScreenReady(this.page.getByText(/let’s review your selections/i), 120_000);
  }
}
