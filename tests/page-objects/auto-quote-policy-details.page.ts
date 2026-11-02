import { expect, type Locator, type Page } from "@playwright/test";
import AutoQuoteBasePage from "./auto-quote-base.page";

type YesNo = "Yes" | "No";

export type AutoQuotePolicyQualificationAnswers = {
  canceledDeniedOrNonRenewed: YesNo;
  sr22OrFr44: YesNo;
  anyDriverOutOfState: YesNo;
  allDriversStateResidents: YesNo;
  anyInvalidLicense: YesNo;
  insuranceFraudHistory: YesNo;
  educationCommunityEmployment: YesNo;
};

const QUESTION_LABELS = [
  "Have any drivers been canceled, denied or non-renewed, including cancellation for non-payment of premium?",
  "Does any household resident or driver require a SR22 <FR44> Financial Responsibility filing?",
  "Do any drivers live out of state full-time?",
  "Are all drivers residents of the state?",
  "Are there any household residents or drivers with an expired, suspended, canceled or revoked license, regardless of issuing state?",
  "Has any driver been successfully denied payment by an insurer where there was evidence of fraud or material misrepresentation; convicted of fraud, or intent to defraud an insurance company?",
  "Are you or anyone in your household employed in the educational community?",
];

export default class AutoQuotePolicyDetailsPage extends AutoQuoteBasePage {
  constructor(page: Page) {
    super(page);
  }

  private get effectiveDateInput() {
    return this.page.getByRole("textbox", { name: "MM/DD/YYYY", exact: true });
  }

  private async availableDateButtons(): Promise<Array<{ locator: Locator; label: string; timestamp: number }>> {
    const buttons = this.page.locator('button[aria-label]');
    const available: Array<{ locator: Locator; label: string; timestamp: number }> = [];

    for (let index = 0; index < (await buttons.count()); index += 1) {
      const button = buttons.nth(index);
      const label = await button.getAttribute("aria-label");
      const match = label?.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (!label || !match || (await button.isDisabled())) continue;

      const [, month, day, year] = match;
      available.push({
        locator: button,
        label,
        timestamp: Date.UTC(Number(year), Number(month) - 1, Number(day)),
      });
    }

    return available.sort((left, right) => left.timestamp - right.timestamp);
  }

  async selectFirstAvailableEffectiveDate() {
    await this.waitForScreenReady(this.effectiveDateInput, 120_000);
    await this.clickAfterLoading(this.page.getByRole("button", { name: "Open calendar", exact: true }));

    const previousMonthButton = this.page.getByRole("button", { name: "Previous month", exact: true });
    await expect(previousMonthButton).toHaveCount(1);
    const canGoToPreviousMonth = !(await previousMonthButton.isDisabled());

    if (canGoToPreviousMonth) {
      await this.clickAfterLoading(previousMonthButton);
    }

    let availableDates = await this.availableDateButtons();
    if (availableDates.length === 0 && canGoToPreviousMonth) {
      await this.clickAfterLoading(this.page.getByRole("button", { name: "Next month", exact: true }));
      availableDates = await this.availableDateButtons();
    }

    const firstAvailableDate = availableDates[0];
    if (!firstAvailableDate) {
      throw new Error("The policy effective date picker has no enabled dates to select.");
    }

    await this.clickAfterLoading(firstAvailableDate.locator);
    await expect(this.effectiveDateInput).toHaveValue(firstAvailableDate.label);
    return firstAvailableDate.label;
  }

  async answerQualificationQuestions(answers: AutoQuotePolicyQualificationAnswers) {
    await this.waitForScreenReady(this.effectiveDateInput, 120_000);
    await this.selectFirstAvailableEffectiveDate();

    for (const question of QUESTION_LABELS) {
      await expect(this.page.getByText(question, { exact: true })).toBeVisible();
    }

    const answerValues = [
      answers.canceledDeniedOrNonRenewed,
      answers.sr22OrFr44,
      answers.anyDriverOutOfState,
      answers.allDriversStateResidents,
      answers.anyInvalidLicense,
      answers.insuranceFraudHistory,
      answers.educationCommunityEmployment,
    ];
    const radios = this.page.getByRole("radio");
    await expect(radios).toHaveCount(answerValues.length * 2);

    for (let questionIndex = 0; questionIndex < answerValues.length; questionIndex += 1) {
      const answerIndex = questionIndex * 2 + (answerValues[questionIndex] === "Yes" ? 0 : 1);
      const answer = radios.nth(answerIndex);
      await this.checkAfterLoading(answer);
      await expect(answer).toBeChecked();
    }

    await this.clickAfterLoading(this.page.getByRole("button", { name: "Continue", exact: true }));
    await this.waitForScreenReady(
      this.page.getByText(/please provide additional details for each vehicle/i),
      120_000,
    );
  }
}
