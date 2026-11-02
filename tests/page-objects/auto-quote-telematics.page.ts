import { expect, type Page } from "@playwright/test";
import AutoQuoteBasePage from "./auto-quote-base.page";

type YesNo = "Yes" | "No";

export default class AutoQuoteTelematicsPage extends AutoQuoteBasePage {
  constructor(page: Page) {
    super(page);
  }

  get continueButton() {
    return this.page.getByRole("button", { name: "Continue", exact: true });
  }

  async continueToDiscounts(participation: YesNo = "Yes") {
    await this.waitForScreenReady(this.page.locator("app-telematics"));
    await expect(this.page.locator("app-telematics")).toContainText(
      "AAADrive measures your driving behaviors",
    );
    const radios = this.page.getByRole("radio");
    await expect(radios).toHaveCount(2);
    const choice = radios.nth(participation === "Yes" ? 0 : 1);
    await this.checkAfterLoading(choice);
    await expect(choice).toBeChecked();
    await this.clickAfterLoading(this.continueButton);
  }
}
