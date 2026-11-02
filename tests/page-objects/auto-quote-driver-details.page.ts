import { expect, type Page } from "@playwright/test";
import AutoQuoteBasePage from "./auto-quote-base.page";

type YesNo = "Yes" | "No";

export type AutoQuoteDriverAnswers = {
  gender?: "Male" | "Female";
  maritalStatus?: "Single" | "Married" | "Widowed";
  defensiveCourse?: YesNo;
  currentlyInsured?: YesNo;
  incidentsLastFiveYears?: YesNo;
};

export default class AutoQuoteDriverDetailsPage extends AutoQuoteBasePage {
  constructor(page: Page) {
    super(page);
  }

  get continueButton() {
    return this.page.getByRole("button", { name: "Continue", exact: true });
  }

  private dropdown(label: string) {
    return this.page
      .locator("mat-form-field")
      .filter({ has: this.page.getByText(label, { exact: true }) })
      .getByRole("combobox");
  }

  private async selectDropdown(label: string, option: string) {
    const dropdown = this.dropdown(label);
    await expect(dropdown).toHaveCount(1);

    const optionLocator = this.page.getByRole("option", { name: option, exact: true });
    const tagName = await dropdown.evaluate((element) => element.tagName);

    if (tagName === "INPUT") {
      await this.fillAfterLoading(dropdown, option);
    } else {
      await this.clickAfterLoading(dropdown);
    }

    await expect(optionLocator).toBeVisible();
    await this.clickAfterLoading(optionLocator);

    if (tagName === "INPUT") {
      await expect(dropdown).toHaveValue(option);
    } else {
      await expect(dropdown).toContainText(option);
    }
  }

  private async selectYesNoRadio(yesIndex: number, answer: YesNo) {
    const radio = this.page.getByRole("radio").nth(yesIndex + (answer === "Yes" ? 0 : 1));
    await this.checkAfterLoading(radio);
    await expect(radio).toBeChecked();
  }

  async completeDriverDetails(answers?: AutoQuoteDriverAnswers) {
    const radios = this.page.getByRole("radio");
    await this.waitForScreenReady(radios.first());
    await expect(radios).toHaveCount(11);

    const gender = answers?.gender ?? "Male";
    const maritalStatus = answers?.maritalStatus ?? "Single";
    const genderIndex = gender === "Male" ? 0 : 1;
    const maritalStatusIndex = ["Single", "Married", "Widowed"].indexOf(maritalStatus) + 2;
    await this.checkAfterLoading(radios.nth(genderIndex));
    await this.checkAfterLoading(radios.nth(maritalStatusIndex));

    if (answers?.defensiveCourse) await this.selectYesNoRadio(5, answers.defensiveCourse);
    if (answers?.currentlyInsured) await this.selectYesNoRadio(7, answers.currentlyInsured);
    if (answers?.incidentsLastFiveYears) await this.selectYesNoRadio(9, answers.incidentsLastFiveYears);

    await this.selectDropdown("Industry", "Information Technology");
    await this.selectDropdown("Education Level", "Graduate Work or Degree");
    await this.selectDropdown("Occupation", "Analyst");
    await this.selectDropdown("Current insurance company", "21st Century Casualty Company");
    await this.selectDropdown("Years With Current Insurance Company", "1");
    await this.selectDropdown("Bodily injury limits", "15,000/30,000");
    await this.selectDropdown("Current coverage", "Continuous for prior 6 months or more");

    await this.clickAfterLoading(this.continueButton);

    const driverSummaryHeading = this.page.getByRole("heading", {
      name: /here is who is listed on your quote/i,
    });
    await this.waitForScreenReady(driverSummaryHeading);
    await this.clickAfterLoading(this.continueButton);
  }
}
